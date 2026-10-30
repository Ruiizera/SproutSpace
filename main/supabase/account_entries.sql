-- Run once in the Supabase SQL Editor.
-- One row each time an amount is added in the Budget tab.
-- Editing an account's balance does not insert a row here.
create table if not exists public.account_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id bigint references public.accounts (id) on delete set null,
  account_name text not null,
  account_description text not null default '',
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  constraint account_entries_name check (char_length(trim(account_name)) > 0)
);

create index if not exists account_entries_user_created_idx
  on public.account_entries (user_id, created_at desc);

alter table public.account_entries enable row level security;

create policy "Users manage their own account entries"
  on public.account_entries
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      account_id is null
      or exists (
        select 1
        from public.accounts
        where id = account_id
          and user_id = auth.uid()
      )
    )
  );
