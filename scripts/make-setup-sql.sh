#!/usr/bin/env bash
# Joins the database files into one script to paste into Supabase's SQL Editor on a new, empty project.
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
