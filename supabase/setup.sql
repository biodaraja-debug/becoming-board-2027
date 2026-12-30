-- The 2027 Becoming Board: database setup. Paste all of this into Supabase > SQL Editor, then press Run.
-- It works on a new, empty project only. If anything is wrong it stops and changes nothing.
begin;

do $$ begin
  if to_regclass('public.settings') is not null or to_regclass('public.goals') is not null then
    raise exception 'Stopped, nothing changed: this project already has board tables.';
  end if;
  if exists (select 1 from auth.users) then
    raise exception 'Stopped, nothing changed: this project already has a user. Tell Claude before going on.';
  end if;
end $$;

-- The 2027 Becoming Board: tables.
-- Rules used everywhere: money is whole cents, dates are plain calendar dates,
-- and every row carries the user_id of its owner.

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  timezone text not null default 'Europe/Athens',
  starting_savings_cents bigint not null default 280000 check (starting_savings_cents >= 0),
  minimum_target_cents bigint not null default 650000 check (minimum_target_cents > 0),
  stretch_target_cents bigint not null default 800000 check (stretch_target_cents > 0),
  savings_deadline date not null default '2027-05-31',
  internship_deadline date not null default '2027-04-30',
  weekly_applications_target smallint not null default 5 check (weekly_applications_target > 0),
  internship_hosts_target smallint not null default 30 check (internship_hosts_target > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  emoji text not null default '',
  name text not null check (length(trim(name)) > 0),
  area text not null check (area in ('Morning','Spiritual','Discipline','Career','Finance','Intellectual','Health','Confidence','Digital')),
  is_essential boolean not null default false,
  sort_order smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index on public.habits (user_id);

-- One row per day for the written parts of the Today page.
create table public.daily_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  priority_1 text not null default '',
  priority_2 text not null default '',
  priority_3 text not null default '',
  courage text not null default '',
  learned text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- A row means "ticked". No row means "not ticked".
create table public.habit_ticks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  habit_id uuid not null,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, habit_id),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index on public.habit_ticks (habit_id, user_id);

create table public.weekly_reviews (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sunday date not null check (extract(isodow from sunday) = 7),
  savings boolean not null default false,
  internship boolean not null default false,
  european_jobs boolean not null default false,
  extra_income boolean not null default false,
  spiritual boolean not null default false,
  self_care boolean not null default false,
  learning boolean not null default false,
  visible boolean not null default false,
  fun boolean not null default false,
  social_media boolean not null default false,
  win_1 text not null default '',
  win_2 text not null default '',
  win_3 text not null default '',
  failed text not null default '',
  next_1 text not null default '',
  next_2 text not null default '',
  next_3 text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, sunday)
);

create table public.monthly_scores (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month date not null check (extract(day from month) = 1),
  financial smallint check (financial between 1 and 5),
  career smallint check (career between 1 and 5),
  immigration smallint check (immigration between 1 and 5),
  technical smallint check (technical between 1 and 5),
  spiritual smallint check (spiritual between 1 and 5),
  health smallint check (health between 1 and 5),
  personal smallint check (personal between 1 and 5),
  social smallint check (social between 1 and 5),
  confidence smallint check (confidence between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  quarter smallint not null check (quarter between 1 and 4),
  month smallint check (month between 1 and 12),
  area text not null check (area in ('Immigration','Career','Finance','Income','Personal')),
  title text not null check (length(trim(title)) > 0),
  deadline date,
  status text not null default 'Not started' check (status in ('Not started','In progress','Done','Restrategise')),
  notes text not null default '',
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index on public.goals (user_id);

-- Keeps the original wording when a goal is restrategised.
create table public.goal_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  goal_id uuid not null,
  title text not null,
  quarter smallint not null check (quarter between 1 and 4),
  deadline date,
  changed_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index on public.goal_history (goal_id, user_id);
create index on public.goal_history (user_id);

create table public.quarter_reviews (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  quarter smallint not null check (quarter between 1 and 4),
  achieved text not null default '',
  how_near text not null default '',
  restrategise text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, quarter)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  description text not null default '',
  category text not null check (category in (
    'Stipend','Scientific support','Remote work','Biodaraja','Other income',
    'Rent & utilities','Food & transport','Phone bill','iPhone payment','Clothing',
    'Personal care','Leisure & social','Visa & documents','Emergency','Other expense')),
  direction text not null check (direction in ('In','Out')),
  amount_cents bigint not null check (amount_cents > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((direction = 'In') = (category in ('Stipend','Scientific support','Remote work','Biodaraja','Other income')))
);
create index on public.transactions (user_id, day);

create table public.planned_months (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month date not null check (extract(day from month) = 1),
  planned_in_cents bigint not null check (planned_in_cents >= 0),
  planned_out_cents bigint not null check (planned_out_cents >= 0),
  primary key (user_id, month)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  organisation text not null check (length(trim(organisation)) > 0),
  country text not null default '',
  type text not null check (type in ('Internship','Graduate job','Remote / part-time','Networking')),
  status text not null default 'To apply' check (status in ('To apply','Applied','Followed up','Interview','Offer','Rejected')),
  sent_on date,
  follow_up_on date,
  link text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.applications (user_id);
-- Every table: locked by default, and each row is only visible to its owner.
alter table public.settings enable row level security;
alter table public.habits enable row level security;
alter table public.daily_entries enable row level security;
alter table public.habit_ticks enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.monthly_scores enable row level security;
alter table public.goals enable row level security;
alter table public.goal_history enable row level security;
alter table public.quarter_reviews enable row level security;
alter table public.transactions enable row level security;
alter table public.planned_months enable row level security;
alter table public.applications enable row level security;

do $$
declare t text;
begin
  foreach t in array array['settings','habits','daily_entries','habit_ticks','weekly_reviews',
    'monthly_scores','goals','goal_history','quarter_reviews','transactions','planned_months','applications']
  loop
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner only" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Keep updated_at honest.
create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['settings','daily_entries','weekly_reviews','monthly_scores','goals',
    'quarter_reviews','transactions','applications']
  loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;
-- The board belongs to one person. The first account created gets the starting
-- content, once. Any later sign-up is refused, even if sign-ups are left on by mistake.
-- Nothing here runs again on a redeploy, so your own entries are never overwritten.

create function public.only_one_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(20270101);
  if exists (select 1 from auth.users) then
    raise exception 'This board already has its owner.';
  end if;
  return new;
end $$;

create function public.preload_board() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.settings (user_id) values (new.id);

  insert into public.habits (user_id, sort_order, emoji, name, area, is_essential)
  select new.id, v.n, v.emoji, v.name, v.area, v.essential from (values
    (1, '🙏', 'Morning prayer & gratitude', 'Spiritual', true),
    (2, '✍️', 'Write my 3 priorities', 'Discipline', true),
    (3, '🎯', 'Do my most important task', 'Discipline', true),
    (4, '🌙', 'Evening prayer & journaling', 'Spiritual', true),
    (5, '📵', 'Scrolling under 2 hours', 'Digital', true),
    (6, '⏰', 'Wake up at 6:00', 'Morning', false),
    (7, '🍳', 'Breakfast & shower', 'Morning', false),
    (8, '📖', 'Bible reading', 'Spiritual', false),
    (9, '💼', 'Career / internship action', 'Career', false),
    (10, '💶', 'Income-generating activity', 'Finance', false),
    (11, '📚', 'Read for 2 hours', 'Intellectual', false),
    (12, '🚶🏾‍♀️', 'Morning walk', 'Health', false),
    (13, '💪🏾', 'Exercise / movement', 'Health', false),
    (14, '🎥', 'Create or work on content', 'Confidence', false)
  ) as v(n, emoji, name, area, essential);

  insert into public.goals (user_id, sort_order, quarter, month, area, title, deadline)
  select new.id, v.n, v.q, v.m, v.area, v.title, v.deadline::date from (values
    (1, 1, 1, 'Immigration', 'Ask coordinator to confirm the Greek mobility notification in writing (before you travel)', '2026-12-31'),
    (2, 1, 1, 'Immigration', 'Get written proof of my permitted residence period in Greece', '2027-01-31'),
    (3, 1, 1, 'Immigration', 'Check the validity and conditions of my Spanish TIE', '2027-01-31'),
    (4, 1, 1, 'Career', 'Confirm the official internship dates (1 June or 1 July start?)', '2027-01-15'),
    (5, 1, 1, 'Finance', 'Open a dedicated savings account', '2027-01-31'),
    (6, 1, 1, 'Finance', 'Pay the remaining iPhone balance (€206.63)', '2027-01-31'),
    (7, 1, 1, 'Finance', 'Record every January expense', '2027-01-31'),
    (8, 1, 1, 'Income', 'Start testing additional income opportunities', '2027-01-31'),
    (9, 1, 1, 'Career', 'Finalise internship CV and targeted cover letter', '2027-01-31'),
    (10, 1, 1, 'Career', 'List 30 potential internship hosts', '2027-01-31'),
    (11, 1, 1, 'Career', 'Send the first 5 tailored applications or enquiries', '2027-01-31'),
    (12, 1, 1, 'Career', 'Update LinkedIn', '2027-01-31'),
    (13, 1, 1, 'Career', 'Begin identifying graduate employers', '2027-01-31'),
    (14, 1, 1, 'Personal', 'Start morning and evening spiritual routines', '2027-01-31'),
    (15, 1, 1, 'Personal', 'Complete the 30-day TikTok break', '2027-01-31'),
    (16, 1, 1, 'Personal', 'Set a content-creation schedule', '2027-01-31'),
    (17, 1, 1, 'Personal', 'Read my first book', '2027-01-31'),
    (18, 1, 1, 'Personal', 'Begin my imaging and coding learning plan', '2027-01-31'),
    (19, 1, 1, 'Personal', 'Schedule one enjoyable social activity each week', '2027-01-31'),
    (20, 1, 2, 'Career', 'Contact at least 5 potential internship hosts each week', '2027-02-28'),
    (21, 1, 2, 'Career', 'Start graduate job applications', '2027-02-28'),
    (22, 1, 2, 'Immigration', 'Check insurance and accommodation documents are in order', '2027-02-28'),
    (23, 1, 2, 'Income', 'Apply to 8 carefully selected part-time remote roles', '2027-02-28'),
    (24, 1, 2, 'Income', 'Write a scientific support service description and find 10 potential clients', '2027-02-28'),
    (25, 1, 3, 'Career', 'Prepare for technical interviews and compare hosts', '2027-03-31'),
    (26, 1, 3, 'Immigration', 'Review post-study Spanish residence options', '2027-03-31'),
    (27, 1, 3, 'Income', 'Biodaraja: test whether people will pay for one product', '2027-03-31'),
    (28, 1, 3, 'Income', 'Earn my first additional €100', '2027-03-31'),
    (29, 2, 4, 'Career', 'Get WRITTEN internship placement confirmation', '2027-04-30'),
    (30, 2, 4, 'Career', 'Confirm funding, dates and supervision; review the agreement', '2027-04-30'),
    (31, 2, 4, 'Immigration', 'Contact Spanish immigration office or adviser about after September', '2027-04-30'),
    (32, 2, 4, 'Income', 'Build towards €300 net extra income a month', '2027-06-30'),
    (33, 2, 5, 'Finance', 'Minimum target: €6,500 saved', '2027-05-31'),
    (34, 2, 5, 'Finance', 'Stretch target: €8,000 saved', '2027-05-31'),
    (35, 2, 5, 'Immigration', 'Have a documented immigration plan for the next stage', '2027-05-31'),
    (36, 2, 5, 'Career', 'Complete university paperwork, accommodation and travel', '2027-05-31'),
    (37, 2, 6, 'Career', 'Start internship and set learning objectives', '2027-06-30'),
    (38, 2, 6, 'Career', 'Start a lab / project notebook and skills record', '2027-06-30'),
    (39, 3, 7, 'Career', 'Ask my supervisor for feedback', '2027-07-31'),
    (40, 3, 7, 'Career', 'Keep applying for graduate jobs during the internship', '2027-07-31'),
    (41, 3, 8, 'Career', 'Finish internship with a report, presentation or portfolio', '2027-08-31'),
    (42, 3, 8, 'Career', 'Secure a professional reference', '2027-08-31'),
    (43, 3, 9, 'Career', 'Complete my programme requirements', '2027-09-30'),
    (44, 3, 9, 'Immigration', 'Act on my plan to stay abroad lawfully', '2027-09-30'),
    (45, 4, 10, 'Career', 'Pursue employment or another lawful route to remain abroad', '2027-10-31'),
    (46, 4, 11, 'Finance', 'Strengthen my savings and set 2028 money goals', '2027-11-30'),
    (47, 4, 12, 'Career', 'Secure a suitable paid position in Europe or North America', '2027-12-31'),
    (48, 4, 12, 'Personal', 'Evaluate the woman I have become', '2027-12-31')
  ) as v(n, q, m, area, title, deadline);

  insert into public.planned_months (user_id, month, planned_in_cents, planned_out_cents) values
    (new.id, '2027-01-01', 140000, 81163),
    (new.id, '2027-02-01', 140000, 60500),
    (new.id, '2027-03-01', 140000, 60500),
    (new.id, '2027-04-01', 140000, 60500),
    (new.id, '2027-05-01', 140000, 60500);
  return new;
end $$;

revoke execute on function public.only_one_owner() from public, anon, authenticated;
revoke execute on function public.preload_board() from public, anon, authenticated;

create trigger becoming_board_only_one_owner before insert on auth.users
  for each row execute function public.only_one_owner();
create trigger becoming_board_preload after insert on auth.users
  for each row execute function public.preload_board();

commit;

select 'Your board is ready' as result,
  (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity) as locked_tables;
