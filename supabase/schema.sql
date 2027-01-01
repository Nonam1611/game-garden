-- Vườn Mầm — Supabase schema (chạy 1 lần trong Supabase Dashboard → SQL Editor)
-- An toàn: bật Row Level Security (RLS) và không cấp quyền cho role anon/authenticated.
-- Chỉ máy chủ Vercel dùng SUPABASE_SERVICE_ROLE_KEY (secret key) mới đọc/ghi được các bảng này.

create table if not exists public.local_users (
  uid text primary key,
  username_key text not null unique,
  display_name text not null check (char_length(display_name) between 2 and 32),
  salt text not null,
  pin_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.garden_saves (
  uid text primary key references public.local_users(uid) on delete cascade,
  save_data jsonb not null,
  owned_count integer not null default 0 check (owned_count >= 0 and owned_count <= 500),
  coin integer not null default 0 check (coin >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.garden_snapshots (
  uid text primary key,
  email text not null,
  display_name text not null,
  coin integer not null default 0,
  water integer not null default 0,
  tk integer not null default 0,
  essence integer not null default 0,
  owned_count integer not null default 0,
  active_plots integer not null default 0,
  total_plots integer not null default 0,
  afk_enabled boolean not null default false,
  day integer not null default 0,
  streak integer not null default 0,
  ui_snapshot jsonb,
  updated_at timestamptz not null default now()
);

-- Bật RLS để khóa hoàn toàn truy cập trực tiếp từ trình duyệt
alter table public.local_users enable row level security;
alter table public.garden_saves enable row level security;
alter table public.garden_snapshots enable row level security;

revoke all on table public.local_users from anon, authenticated;
revoke all on table public.garden_saves from anon, authenticated;
revoke all on table public.garden_snapshots from anon, authenticated;

-- Đảm bảo service_role có toàn quyền cho máy chủ Vercel
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.local_users to service_role;
grant select, insert, update, delete on table public.garden_saves to service_role;
grant select, insert, update, delete on table public.garden_snapshots to service_role;
