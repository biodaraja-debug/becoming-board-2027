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
