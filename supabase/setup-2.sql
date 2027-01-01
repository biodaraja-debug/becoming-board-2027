-- The 2027 Becoming Board, part 2: essentials history and email reminders.
-- Paste all of this into Supabase > SQL Editor, then press Run. It only adds things: nothing you wrote is changed.
-- If anything is wrong it stops and changes nothing.
begin;

do $$ begin
  if to_regclass('public.habits') is null then
    raise exception 'Stopped, nothing changed: run setup.sql first, or check you are in the right project.';
  end if;
  if to_regclass('public.reminder_settings') is not null then
    raise exception 'Nothing to do: this was already added.';
  end if;
end $$;

-- Which habits were essential on which days, so changing them never rewrites past scores.
create table public.essential_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  habit_id uuid not null,
  from_day date not null,
  until_day date check (until_day >= from_day), -- empty: still essential
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade,
  unique (habit_id, from_day)
);
create index on public.essential_periods (user_id);
create index on public.essential_periods (habit_id, user_id);

insert into public.essential_periods (user_id, habit_id, from_day)
select user_id, id, '2027-01-01' from public.habits where is_essential and archived_at is null;

-- The database keeps this up to date by itself whenever a habit changes.
create function public.track_essentials() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone coalesce(
    (select timezone from public.settings where user_id = new.user_id), 'Europe/Athens'))::date;
  counts boolean := new.is_essential and new.archived_at is null;
  counted boolean := exists (select 1 from public.essential_periods where habit_id = new.id and until_day is null);
begin
  today := greatest(today, '2027-01-01');
  if counts and not counted then
    -- Switched off and on again on the same day: carry on as if nothing happened.
    update public.essential_periods set until_day = null where habit_id = new.id and until_day = today - 1;
    if not found then
      insert into public.essential_periods (user_id, habit_id, from_day) values (new.user_id, new.id, today);
    end if;
  elsif counted and not counts then
    delete from public.essential_periods where habit_id = new.id and until_day is null and from_day >= today;
    update public.essential_periods set until_day = today - 1 where habit_id = new.id and until_day is null;
  end if;
  return null;
end $$;
revoke execute on function public.track_essentials() from public, anon, authenticated;
create trigger track_essentials after insert or update on public.habits
  for each row execute function public.track_essentials();

-- A timezone the database does not know would break the reminders, so it is refused.
create function public.check_timezone() returns trigger language plpgsql set search_path = '' as $$
begin perform now() at time zone new.timezone; return new; end $$;
revoke execute on function public.check_timezone() from public, anon, authenticated;
create trigger check_timezone before insert or update on public.settings
  for each row execute function public.check_timezone();

-- Email reminders: one row for each kind, with its own switch and time.
create table public.reminder_settings (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('priorities','reflection','weekly','monthly','quarterly')),
  enabled boolean not null default true,
  send_at time not null check (extract(minute from send_at)::int % 15 = 0 and extract(second from send_at) = 0),
  primary key (user_id, kind)
);

create function public.add_reminders() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.reminder_settings (user_id, kind, send_at) values
    (new.user_id, 'priorities', '06:15'), (new.user_id, 'reflection', '20:30'), (new.user_id, 'weekly', '19:00'),
    (new.user_id, 'monthly', '09:00'), (new.user_id, 'quarterly', '09:00')
  on conflict do nothing;
  return null;
end $$;
revoke execute on function public.add_reminders() from public, anon, authenticated;
create trigger add_reminders after insert on public.settings for each row execute function public.add_reminders();

insert into public.reminder_settings (user_id, kind, send_at)
select s.user_id, v.kind, v.send_at::time from public.settings s cross join (values
  ('priorities', '06:15'), ('reflection', '20:30'), ('weekly', '19:00'), ('monthly', '09:00'), ('quarterly', '09:00')) v(kind, send_at);

-- One row per reminder per day. This is what stops the same reminder going out twice.
create table public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  local_day date not null,
  attempts smallint not null default 1,
  claimed_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, kind, local_day)
);

do $$
declare t text;
begin
  foreach t in array array['essential_periods','reminder_settings','reminder_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "owner only" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
-- The other two are only ever written by the database itself.
grant insert, update on public.reminder_settings to authenticated;

-- A room the website and the public cannot open.
create schema private;
revoke all on schema private from public, anon, authenticated;
create table private.reminder_setup (
  only_one boolean primary key default true check (only_one),
  site text not null,
  -- A random password made here, so only this database can ask the site to send reminders.
  token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into private.reminder_setup (site) values ('https://becoming-board-2027.vercel.app');

-- Reminders due at a moment, by the clock in my own timezone (so summer time is handled).
-- A reminder that could not go out on time is still sent for up to an hour, then dropped.
create function private.reminders_due(at_time timestamptz)
returns table (user_id uuid, kind text, local_day date)
language sql stable set search_path = '' as $$
  select r.user_id, r.kind, d.day
  from public.reminder_settings r
  join public.settings s on s.user_id = r.user_id
  cross join lateral (select at_time at time zone s.timezone as clock) c
  cross join lateral (values (c.clock::date), (c.clock::date - 1)) d(day)
  where r.enabled
    and c.clock >= d.day + r.send_at
    and c.clock < d.day + r.send_at + interval '1 hour'
    and case r.kind
      when 'weekly' then extract(isodow from d.day) = 7 and d.day between '2027-01-03' and '2028-01-02'
      -- The 1st looks back on the month or quarter before, so the first ones are 1 February and 1 April.
      when 'monthly' then extract(day from d.day) = 1 and d.day between '2027-02-01' and '2028-01-01'
      when 'quarterly' then extract(day from d.day) = 1 and extract(month from d.day) in (1, 4, 7, 10)
        and d.day between '2027-04-01' and '2028-01-01'
      else d.day between '2027-01-01' and '2027-12-31'
    end
    and not exists (select 1 from public.reminder_log l where l.user_id = r.user_id and l.kind = r.kind
      and l.local_day = d.day and (l.sent_at is not null or l.claimed_at > at_time - interval '10 minutes'))
$$;

-- The site asks for what is due. Each reminder is handed out once; it can only be handed out
-- again, ten minutes later, if the email was not confirmed as sent.
create function public.claim_reminders(token text)
returns table (id uuid, kind text, local_day date, email text)
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.reminder_setup s where s.token = claim_reminders.token) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return query
    with claimed as (
      insert into public.reminder_log as l (user_id, kind, local_day)
      select d.user_id, d.kind, d.local_day from private.reminders_due(now()) d
      on conflict on constraint reminder_log_user_id_kind_local_day_key do update
        set claimed_at = now(), attempts = l.attempts + 1
        where l.sent_at is null and l.claimed_at <= now() - interval '10 minutes'
      returning l.id, l.kind, l.local_day, l.user_id)
    select c.id, c.kind, c.local_day, u.email::text from claimed c join auth.users u on u.id = c.user_id;
end $$;

create function public.reminder_sent(token text, reminder uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.reminder_setup s where s.token = reminder_sent.token) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  update public.reminder_log set sent_at = now() where id = reminder;
end $$;

revoke execute on function public.claim_reminders(text) from public, authenticated;
revoke execute on function public.reminder_sent(text, uuid) from public, authenticated;
grant execute on function public.claim_reminders(text) to anon;
grant execute on function public.reminder_sent(text, uuid) to anon;

-- Every 15 minutes: if something is due, knock on the site's door.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create function private.ask_site() returns void language sql set search_path = '' as $$
  select net.http_post(
    url := s.site || '/api/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminder-token', s.token),
    timeout_milliseconds := 30000)
  from private.reminder_setup s where exists (select 1 from private.reminders_due(now()))
$$;
revoke execute on all functions in schema private from public;

select cron.schedule('becoming-board-reminders', '*/15 * * * *', 'select private.ask_site()');
select cron.schedule('becoming-board-tidy', '20 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);

notify pgrst, 'reload schema';

commit;

select 'Reminders are ready' as result, (select count(*) from public.reminder_settings) as reminders,
  (select count(*) from cron.job where jobname = 'becoming-board-reminders') as schedules;
