-- 爆款工具箱 · Supabase (PostgreSQL) 建表
-- 在 Supabase Dashboard > SQL Editor 里按顺序跑

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text, nickname text, avatar_url text,
  face_pref text, track_pref text,
  points int default 0, level text default '青铜',
  invite_code text unique, invited_by text,
  is_vip boolean default false, vip_until timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.points_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  points int not null, reason text not null,
  created_at timestamptz default now()
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid references public.users(id),
  invitee_id uuid references public.users(id),
  invite_code text, status text default 'pending',
  rewarded boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.favorites (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), target_type text, target_id text, created_at timestamptz default now());
create table if not exists public.todos (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), title text, done boolean default false, created_at timestamptz default now());
create table if not exists public.reviews (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), title text, views int default 0, completion numeric, likes int default 0, note text, created_at timestamptz default now());

create table if not exists public.tracks (id text primary key, name text, platforms text[], face text, difficulty text, cost text, heat int, life text, monetize text, description text, created_at timestamptz default now());
create table if not exists public.cases (id text primary key, track_id text references public.tracks(id), title text, hook text, structure text, cover text, bgm text, camera text, edit text, copy text, adapt text[], created_at timestamptz default now());

create table if not exists public.posts (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), title text, content text, track text, status text default 'pending', created_at timestamptz default now());
create table if not exists public.comments (id uuid primary key default gen_random_uuid(), post_id uuid references public.posts(id) on delete cascade, user_id uuid references public.users(id), content text, created_at timestamptz default now());
create table if not exists public.reports (id uuid primary key default gen_random_uuid(), reporter_id uuid references public.users(id), target_type text, target_id text, reason text, status text default 'pending', created_at timestamptz default now());

create table if not exists public.memberships (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id), plan text, started_at timestamptz default now(), ends_at timestamptz, status text default 'active');

alter table public.users enable row level security;
alter table public.points_logs enable row level security;
alter table public.todos enable row level security;
alter table public.reviews enable row level security;
-- RLS 正式上线前必须收紧，演示先用宽松策略
