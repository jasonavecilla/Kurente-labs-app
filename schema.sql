create type user_role as enum ('client', 'electrician', 'admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'client',
  full_name text not null,
  phone text,
  prc_or_tesda_license text,
  is_verified boolean default false,
  service_area text,
  callout_fee numeric(10,2) default 0,
  created_at timestamptz default now()
);

create table properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) not null,
  label text not null,
  address text not null,
  lat double precision,
  lng double precision,
  supply_voltage int default 230,
  main_breaker_amps int,
  created_at timestamptz default now()
);

create table material_catalog (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  unit text not null,
  unit_price numeric(10,2) not null,
  updated_at timestamptz default now()
);

create table estimates (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties(id) not null,
  electrician_id uuid references profiles(id),
  blueprint_url text,
  pin_layout jsonb default '[]',
  status text default 'draft',
  total_materials numeric(12,2) default 0,
  total_labor numeric(12,2) default 0,
  pdf_quote_url text,
  created_at timestamptz default now()
);

create table estimate_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid references estimates(id) on delete cascade,
  material_id uuid references material_catalog(id),
  description text not null,
  qty numeric(10,2) not null,
  unit_price numeric(10,2) not null,
  subtotal numeric(12,2) generated always as (qty * unit_price) stored
);

create table fault_tickets (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties(id) not null,
  client_id uuid references profiles(id) not null,
  electrician_id uuid references profiles(id),
  urgency text not null,
  scope text not null,
  symptoms jsonb default '[]',
  description text,
  media_urls text[] default '{}',
  status text default 'open',
  resolution_notes text,
  created_at timestamptz default now(),
  resolved_at timestamptz
);

create table iot_devices (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties(id) not null,
  device_uid text unique not null,
  label text not null,
  max_load_watts int default 10000,
  is_online boolean default false,
  last_seen_at timestamptz
);

create table iot_readings (
  id bigint generated always as identity primary key,
  device_id uuid references iot_devices(id) on delete cascade,
  circuit_name text not null,
  voltage numeric(6,2),
  current_amps numeric(6,2),
  watts numeric(10,2),
  panel_temp_c numeric(5,2),
  recorded_at timestamptz default now()
);

create table iot_alerts (
  id uuid primary key default gen_random_uuid(),
  device_id uuid references iot_devices(id) on delete cascade,
  severity text not null,
  message text not null,
  is_acknowledged boolean default false,
  created_at timestamptz default now()
);

create table project_milestones (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties(id) not null,
  estimate_id uuid references estimates(id),
  stage text not null,
  status text default 'pending',
  checklist jsonb default '[]',
  megger_test_mohm numeric(8,2),
  roughin_photo_urls text[] default '{}',
  payment_amount numeric(12,2),
  is_paid boolean default false,
  signed_off_at timestamptz,
  updated_at timestamptz default now()
);
