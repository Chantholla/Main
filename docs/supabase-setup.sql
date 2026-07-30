-- Plenty (static/Supabase edition) — one-time setup.
-- Paste this whole file into Supabase: Project → SQL Editor → New query → Run.

-- Profile row per user. Created automatically on signup (see trigger below).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  daily_goal int not null default 5,
  weekly_goal int not null default 30,
  monthly_goal int not null default 50,
  favorites text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- One row per product logged for a given calendar day.
create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  logged_for date not null,
  created_at timestamptz not null default now(),
  points int not null,
  first_ever boolean not null default false,
  source text not null default 'manual'
);
create index if not exists logs_user_day_idx on public.logs (user_id, logged_for);

-- Individual achievement badges earned (catalog lives client-side in data/badges.json).
create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_key text not null,
  earned_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.logs enable row level security;
alter table public.user_badges enable row level security;

-- Everyone can only ever see/change their own rows — the anon key is public,
-- these policies are what actually keep testers' data private from each other.
create policy "profiles: owner select" on public.profiles for select using (auth.uid() = id);
create policy "profiles: owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: owner update" on public.profiles for update using (auth.uid() = id);

create policy "logs: owner select" on public.logs for select using (auth.uid() = user_id);
create policy "logs: owner insert" on public.logs for insert with check (auth.uid() = user_id);
create policy "logs: owner delete" on public.logs for delete using (auth.uid() = user_id);

create policy "user_badges: owner select" on public.user_badges for select using (auth.uid() = user_id);
create policy "user_badges: owner insert" on public.user_badges for insert with check (auth.uid() = user_id);

-- Auto-create a profile row the moment someone signs up, using the display
-- name passed in from the signup form (see app.js signUp options.data.name).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
