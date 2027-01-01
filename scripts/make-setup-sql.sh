#!/usr/bin/env bash
# Makes the two scripts to paste into Supabase's SQL Editor: setup.sql (new, empty project)
# and then setup-2.sql (essentials history and email reminders).
set -euo pipefail
cd "$(dirname "$0")/.."
{
  cat <<'SQL'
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

SQL
  cat supabase/migrations/20261230*.sql
  cat <<'SQL'

commit;

select 'Your board is ready' as result,
  (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity) as locked_tables;
SQL
} > supabase/setup.sql
{
  cat <<'SQL'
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

SQL
  cat supabase/migrations/20270101*.sql
  cat <<'SQL'

commit;

select 'Reminders are ready' as result, (select count(*) from public.reminder_settings) as reminders,
  (select count(*) from cron.job where jobname = 'becoming-board-reminders') as schedules;
SQL
} > supabase/setup-2.sql
