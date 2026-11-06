-- Run once in the Supabase SQL Editor to create the tables used by the Habit Tracker tab.
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.moods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  log_date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create table if not exists public.mood_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood_id uuid not null references public.moods (id) on delete cascade,
  log_date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create unique index if not exists habits_user_name_idx on public.habits (user_id, lower(name));
create unique index if not exists moods_user_name_idx on public.moods (user_id, lower(name));
create index if not exists habit_logs_user_date_idx on public.habit_logs (user_id, log_date);
create index if not exists mood_logs_user_date_idx on public.mood_logs (user_id, log_date);

alter table public.habits enable row level security;
alter table public.moods enable row level security;
alter table public.habit_logs enable row level security;
alter table public.mood_logs enable row level security;

create policy "Users manage their own habits"
  on public.habits
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own moods"
  on public.moods
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own habit logs"
  on public.habit_logs
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits
      where habits.id = habit_id and habits.user_id = auth.uid()
    )
  );

create policy "Users manage their own mood logs"
  on public.mood_logs
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.moods
      where moods.id = mood_id and moods.user_id = auth.uid()
    )
  );

-- Sleep hours. If you already ran the statements above, run from this line down.
create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  hours numeric(4, 2) not null check (hours >= 0 and hours <= 24),
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists sleep_logs_user_date_idx on public.sleep_logs (user_id, log_date);

alter table public.sleep_logs enable row level security;

create policy "Users manage their own sleep logs"
  on public.sleep_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
