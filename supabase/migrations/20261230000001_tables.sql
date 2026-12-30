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
