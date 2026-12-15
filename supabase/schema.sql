-- BestoPay: Esquema PostgreSQL y configuración Realtime para Supabase

-- Extensiones necesarias
create extension if not exists "pgcrypto";

-- 1. Restaurantes
create table if not exists restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

-- 2. Mesas
create table if not exists tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  table_number text not null,
  qr_slug text unique not null,
  status text not null default 'open' check (status in ('open', 'partial', 'paid')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- 3. Pagos
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references tables(id) on delete cascade,
  payer_name text,
  method text not null check (method in ('codi_qr', 'codi_push', 'cash', 'card')),
  subtotal_amount numeric(10,2) not null check (subtotal_amount >= 0),
  tip_amount numeric(10,2) not null default 0 check (tip_amount >= 0),
  total_amount numeric(10,2) not null check (total_amount > 0),
  pey_codi_id text,
  num_ref text unique,
  transaction_id text unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 4. Ítems de orden por mesa
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references tables(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null check (price > 0),
  status text not null default 'available' check (status in ('available', 'reserved', 'paid')),
  reserved_until timestamptz,
  payment_id uuid references payments(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Índices
create index if not exists idx_tables_qr_slug on tables(qr_slug);
create index if not exists idx_order_items_table_id on order_items(table_id);
create index if not exists idx_payments_table_id on payments(table_id);
create index if not exists idx_payments_pey_codi_id on payments(pey_codi_id);

-- Replica identity full para filtros y payload completo en Supabase Realtime
alter table tables replica identity full;
alter table order_items replica identity full;
alter table payments replica identity full;

-- Seguridad RLS: lectura pública para vistas en tiempo real; escrituras solo vía service_role en servidor
alter table restaurants enable row level security;
alter table tables enable row level security;
alter table payments enable row level security;
alter table order_items enable row level security;

drop policy if exists "Lectura publica de restaurantes" on restaurants;
create policy "Lectura publica de restaurantes"
  on restaurants for select
  to anon, authenticated
  using (true);

drop policy if exists "Lectura publica de mesas" on tables;
create policy "Lectura publica de mesas"
  on tables for select
  to anon, authenticated
  using (true);

drop policy if exists "Lectura publica de pagos" on payments;
create policy "Lectura publica de pagos"
  on payments for select
  to anon, authenticated
  using (true);

drop policy if exists "Lectura publica de platillos" on order_items;
create policy "Lectura publica de platillos"
  on order_items for select
  to anon, authenticated
  using (true);

-- Habilitar Realtime en Supabase de forma idempotente
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tables'
  ) then
    alter publication supabase_realtime add table tables;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_items'
  ) then
    alter publication supabase_realtime add table order_items;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'payments'
  ) then
    alter publication supabase_realtime add table payments;
  end if;
end $$;
