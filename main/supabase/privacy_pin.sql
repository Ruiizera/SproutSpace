-- Run once in the Supabase SQL Editor.
-- Stores a hash of the 4-digit PIN used to open Budget, Expenses, and dashboard money totals.
create table if not exists public.privacy_pins (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  pin_hash text not null,
  updated_at timestamptz not null default now(),
  constraint privacy_pins_hash check (char_length(pin_hash) = 64)
);

alter table public.privacy_pins enable row level security;

create policy "Users manage their own privacy pin"
  on public.privacy_pins
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
