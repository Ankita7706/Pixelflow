-- PIXELFLOW Supabase Schema + Row Level Security (RLS)
-- Run this in your Supabase Dashboard -> SQL Editor.

-- 1. User Settings / Plan State
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_start_date text not null,
  selected_day integer not null default 1 check (selected_day >= 1 and selected_day <= 30),
  exam_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Daily Tasks & Task Completion Status
create table if not exists public.daily_tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  day integer not null check (day >= 1 and day <= 30),
  title text not null,
  category text not null check (category in ('EXAMS', 'CYBERSECURITY', 'DSA', 'FLASK')),
  planned_minutes integer not null default 0,
  actual_minutes integer not null default 0,
  completed boolean not null default false,
  notes text not null default '',
  is_custom boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 3. Daily Timetable Schedule Block Completion
create table if not exists public.schedule_blocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check (day >= 1 and day <= 30),
  block_id text not null,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, block_id)
);

-- 4. Distraction Logs
create table if not exists public.distraction_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  day integer not null check (day >= 1 and day <= 30),
  name text not null,
  category text not null,
  time_encountered text not null,
  duration_minutes integer not null default 1,
  description text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 5. Pomodoro Sessions
create table if not exists public.pomodoro_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  day integer not null check (day >= 1 and day <= 30),
  category text not null check (category in ('EXAMS', 'CYBERSECURITY', 'DSA', 'FLASK')),
  task_title text,
  duration_minutes integer not null default 25,
  completed_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 6. Daily Reflections
create table if not exists public.daily_reflections (
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check (day >= 1 and day <= 30),
  accomplished text not null default '',
  struggled text not null default '',
  improve text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- 7. Milestones
create table if not exists public.milestones (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  by_day integer not null,
  category text not null check (category in ('EXAMS', 'CYBERSECURITY', 'DSA', 'FLASK')),
  text text not null,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 8. Study History (Daily aggregated summary)
create table if not exists public.study_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check (day >= 1 and day <= 30),
  date_iso text not null,
  tasks_completed integer not null default 0,
  tasks_total integer not null default 0,
  completion_pct integer not null default 0,
  focus_minutes integer not null default 0,
  distraction_minutes integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Enable Row Level Security (RLS) on every table
alter table public.user_settings enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.schedule_blocks enable row level security;
alter table public.distraction_logs enable row level security;
alter table public.pomodoro_sessions enable row level security;
alter table public.daily_reflections enable row level security;
alter table public.milestones enable row level security;
alter table public.study_history enable row level security;

-- User-specific policies (users can only access/modify their own rows)
create policy "user_settings_own_all" on public.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_tasks_own_all" on public.daily_tasks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "schedule_blocks_own_all" on public.schedule_blocks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "distraction_logs_own_all" on public.distraction_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pomodoro_sessions_own_all" on public.pomodoro_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_reflections_own_all" on public.daily_reflections
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "milestones_own_all" on public.milestones
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "study_history_own_all" on public.study_history
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Grant Data API access to authenticated users (RLS still enforces row ownership)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.user_settings,
  public.daily_tasks,
  public.schedule_blocks,
  public.distraction_logs,
  public.pomodoro_sessions,
  public.daily_reflections,
  public.milestones,
  public.study_history
to authenticated;
