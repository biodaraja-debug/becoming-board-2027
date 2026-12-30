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
