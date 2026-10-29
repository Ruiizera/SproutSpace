-- Run once in the Supabase SQL Editor to create the table used by the Schedule tab.
-- day: 0 = Monday through 6 = Sunday. Blocks repeat every week.
create table if not exists public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day smallint not null check (day between 0 and 6),
  start_time time not null,
  end_time time not null,
  title text not null,
  created_at timestamptz not null default now(),
  constraint schedule_blocks_time_order check (end_time > start_time),
  constraint schedule_blocks_title check (
    char_length(trim(title)) > 0
    and char_length(title) <= 200
  )
);

create index if not exists schedule_blocks_user_day_idx
  on public.schedule_blocks (user_id, day, start_time);

alter table public.schedule_blocks enable row level security;

create policy "Users manage their own schedule"
  on public.schedule_blocks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
