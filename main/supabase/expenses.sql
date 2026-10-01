-- Run once in the Supabase SQL Editor to create the table used by the Expenses tab.
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null,
  due_date date not null,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists expenses_user_due_date_idx on public.expenses (user_id, due_date);

alter table public.expenses enable row level security;

create policy "Users manage their own expenses"
  on public.expenses
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
