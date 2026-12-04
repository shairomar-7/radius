-- Radius app — schema (Step 1+)
-- Paste into Supabase → SQL Editor → Run. Safe to re-run (idempotent).
-- Then run supabase/seed.sql to load (or reset) the demo data.
--
-- Same security model as the experiment: RLS on, no policies → the browser can't touch these
-- tables; all access goes through Next.js server routes using the secret key.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text unique,
  password_hash      text,                       -- scrypt$N$r$p$salt$hash; null = can't log in
  display_name       text not null,
  bio                text,
  interests          text[] not null default '{}',
  home_neighborhood  text,
  avatar_hue         int not null default 150,    -- for generated avatars
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now()
);

create table if not exists public.auth_sessions (
  token_hash  text primary key,                   -- sha256 of the cookie token
  user_id     uuid not null references public.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index if not exists auth_sessions_user_idx on public.auth_sessions (user_id);

create table if not exists public.activities (
  id           uuid primary key default gen_random_uuid(),
  host_id      uuid not null references public.users(id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 80),
  description  text not null default '',
  category     text not null check (category in (
                 'Sports', 'Outdoors', 'Fitness', 'Food & Drink', 'Arts & Crafts',
                 'Games', 'Books & Learning', 'Pets')),
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  venue_name   text not null,
  address      text not null default '',
  lat          double precision not null,
  lng          double precision not null,
  neighborhood text not null default 'Williamsburg',
  capacity     int not null check (capacity between 2 and 50),
  join_mode    text not null default 'open' check (join_mode in ('open', 'request')),
  recurrence   text,                              -- e.g. 'Every Sunday'; null = one-off
  status       text not null default 'open' check (status in ('open', 'cancelled', 'completed')),
  created_at   timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists activities_starts_idx on public.activities (starts_at);
create index if not exists activities_host_idx on public.activities (host_id);

-- going = confirmed spot; requested = waiting for host approval.
create table if not exists public.attendances (
  id           uuid primary key default gen_random_uuid(),
  activity_id  uuid not null references public.activities(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,
  status       text not null check (status in ('going', 'requested', 'declined', 'cancelled')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (activity_id, user_id)
);
create index if not exists attendances_user_idx on public.attendances (user_id);

-- role = the role the RATEE played: 'host' (attendee rating the host) or 'attendee' (host rating an attendee).
create table if not exists public.ratings (
  id           uuid primary key default gen_random_uuid(),
  activity_id  uuid not null references public.activities(id) on delete cascade,
  rater_id     uuid not null references public.users(id) on delete cascade,
  ratee_id     uuid not null references public.users(id) on delete cascade,
  role         text not null check (role in ('host', 'attendee')),
  stars        int not null check (stars between 1 and 5),
  comment      text,
  created_at   timestamptz not null default now(),
  unique (activity_id, rater_id, ratee_id, role),
  check (rater_id <> ratee_id)
);
create index if not exists ratings_ratee_idx on public.ratings (ratee_id, role);

-- Home location + discovery radius (added with the radius slider). Safe to re-run.
alter table public.users add column if not exists home_address text;
alter table public.users add column if not exists home_lat double precision;
alter table public.users add column if not exists home_lng double precision;
alter table public.users add column if not exists search_radius_mi numeric(4,1) not null default 2;
alter table public.users drop constraint if exists users_radius_range;
alter table public.users add constraint users_radius_range check (search_radius_mi between 0.1 and 10);

alter table public.users          enable row level security;
alter table public.auth_sessions  enable row level security;
alter table public.activities     enable row level security;
alter table public.attendances    enable row level security;
alter table public.ratings        enable row level security;

-- Profile numbers in one round trip.
create or replace function public.app_profile_stats(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'host_rating',      (select round(avg(stars)::numeric, 2) from ratings where ratee_id = p_user and role = 'host'),
    'host_reviews',     (select count(*) from ratings where ratee_id = p_user and role = 'host'),
    'attendee_rating',  (select round(avg(stars)::numeric, 2) from ratings where ratee_id = p_user and role = 'attendee'),
    'attendee_reviews', (select count(*) from ratings where ratee_id = p_user and role = 'attendee'),
    'hosted_count',     (select count(*) from activities where host_id = p_user and status = 'completed'),
    'attended_count',   (select count(*) from attendances t join activities a on a.id = t.activity_id
                          where t.user_id = p_user and t.status = 'going' and a.status = 'completed'),
    'upcoming_hosting', (select count(*) from activities where host_id = p_user and status = 'open' and starts_at > now())
  );
$$;

revoke all on function public.app_profile_stats(uuid) from public, anon, authenticated;
grant execute on function public.app_profile_stats(uuid) to service_role;

-- ============================================================================
-- Step 3: joining. All three functions lock the activity row (FOR UPDATE), so
-- capacity checks and writes are atomic: two people can't take the last spot.
-- They return {ok, status} or {ok:false, error} instead of raising.
-- ============================================================================

-- RSVP (open events) or request to join (approval events).
create or replace function public.app_join(p_user uuid, p_activity uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a activities%rowtype;
  cur text;
  going int;
  next_status text;
begin
  select * into a from activities where id = p_activity for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if a.host_id = p_user then return jsonb_build_object('ok', false, 'error', 'own_activity'); end if;
  if a.status <> 'open' or a.starts_at <= now() then return jsonb_build_object('ok', false, 'error', 'closed'); end if;

  select status into cur from attendances where activity_id = p_activity and user_id = p_user;
  if cur in ('going', 'requested') then return jsonb_build_object('ok', true, 'status', cur); end if; -- idempotent
  if cur = 'declined' then return jsonb_build_object('ok', false, 'error', 'declined'); end if;

  if a.join_mode = 'request' then
    next_status := 'requested';
  else
    select count(*) into going from attendances where activity_id = p_activity and status = 'going';
    if going >= a.capacity then return jsonb_build_object('ok', false, 'error', 'full'); end if;
    next_status := 'going';
  end if;

  insert into attendances (activity_id, user_id, status) values (p_activity, p_user, next_status)
  on conflict (activity_id, user_id) do update set status = excluded.status, updated_at = now();
  return jsonb_build_object('ok', true, 'status', next_status);
end $$;

-- Cancel an RSVP or withdraw a request (before the activity starts).
create or replace function public.app_leave(p_user uuid, p_activity uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a activities%rowtype;
  n int;
begin
  select * into a from activities where id = p_activity for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if a.starts_at <= now() then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  update attendances set status = 'cancelled', updated_at = now()
   where activity_id = p_activity and user_id = p_user and status in ('going', 'requested');
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'error', 'not_joined'); end if;
  return jsonb_build_object('ok', true, 'status', 'cancelled');
end $$;

-- Host approves (→ going, if there's room) or declines a pending request.
create or replace function public.app_decide(p_host uuid, p_activity uuid, p_user uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a activities%rowtype;
  cur text;
  going int;
begin
  select * into a from activities where id = p_activity for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if a.host_id <> p_host then return jsonb_build_object('ok', false, 'error', 'not_host'); end if;
  if a.status <> 'open' or a.starts_at <= now() then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  select status into cur from attendances where activity_id = p_activity and user_id = p_user for update;
  if cur is distinct from 'requested' then return jsonb_build_object('ok', false, 'error', 'not_pending'); end if;
  if p_approve then
    select count(*) into going from attendances where activity_id = p_activity and status = 'going';
    if going >= a.capacity then return jsonb_build_object('ok', false, 'error', 'full'); end if;
  end if;
  update attendances set status = case when p_approve then 'going' else 'declined' end, updated_at = now()
   where activity_id = p_activity and user_id = p_user;
  return jsonb_build_object('ok', true, 'status', case when p_approve then 'going' else 'declined' end);
end $$;

revoke all on function public.app_join(uuid, uuid) from public, anon, authenticated;
revoke all on function public.app_leave(uuid, uuid) from public, anon, authenticated;
revoke all on function public.app_decide(uuid, uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.app_join(uuid, uuid) to service_role;
grant execute on function public.app_leave(uuid, uuid) to service_role;
grant execute on function public.app_decide(uuid, uuid, uuid, boolean) to service_role;
