-- =====================================================================
-- Room scans sent from the Tyne & Tees LiDAR iPhone app.
-- One row per scanned room. The website server (secret key) saves rows
-- after checking the app's key; only admins can read them.
-- Run AFTER the earlier migrations.
-- =====================================================================

create table if not exists public.room_scans (
  id uuid primary key default gen_random_uuid(),
  customer_name text check (customer_name is null or char_length(customer_name) <= 100),
  customer_postcode text check (customer_postcode is null or char_length(customer_postcode) <= 12),
  room_name text not null check (char_length(room_name) between 1 and 80),
  notes text check (notes is null or char_length(notes) <= 2000),
  coats integer not null check (coats between 1 and 5),
  include_ceiling boolean not null default true,
  include_skirting boolean not null default false,
  -- Measurements from the scan (metres / square metres)
  wall_area_sqm numeric(8, 2) not null check (wall_area_sqm >= 0),
  ceiling_area_sqm numeric(8, 2) not null check (ceiling_area_sqm >= 0),
  skirting_m numeric(7, 2) not null check (skirting_m >= 0),
  door_trim_m numeric(7, 2) not null check (door_trim_m >= 0),
  window_trim_m numeric(7, 2) not null check (window_trim_m >= 0),
  door_count integer not null default 0 check (door_count >= 0),
  window_count integer not null default 0 check (window_count >= 0),
  walls jsonb,
  -- Worked out by the website (not trusted from the app)
  wall_paint_litres numeric(6, 1) not null,
  ceiling_paint_litres numeric(6, 1) not null,
  labour_pence integer not null check (labour_pence >= 0),
  skirting_pence integer not null check (skirting_pence >= 0),
  total_pence integer not null check (total_pence >= 0),
  created_at timestamptz not null default now()
);

create index if not exists room_scans_created_idx on public.room_scans (created_at desc);

alter table public.room_scans enable row level security;

create policy "Admins can read room scans"
  on public.room_scans for select to authenticated using (public.is_admin());

-- Same permission pattern as 20261123130000_api_grants.sql
revoke all on table public.room_scans from public, anon, authenticated, service_role;
grant select on table public.room_scans to authenticated;
grant select, insert, update, delete on table public.room_scans to service_role;
