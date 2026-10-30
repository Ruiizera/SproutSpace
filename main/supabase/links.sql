-- Run once in the Supabase SQL Editor to create the tables used by the Links tab.
create table if not exists public.link_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists link_categories_user_name_idx
  on public.link_categories (user_id, lower(name));

create index if not exists link_categories_user_idx on public.link_categories (user_id);

alter table public.link_categories enable row level security;

create policy "Users manage their own link categories"
  on public.link_categories
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  url text not null,
  category_id uuid references public.link_categories (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists links_user_created_idx on public.links (user_id, created_at desc);

alter table public.links enable row level security;

create policy "Users manage their own links"
  on public.links
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.link_categories
        where id = category_id
          and user_id = auth.uid()
      )
    )
  );
