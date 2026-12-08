-- =============================================================================
-- Tahanan Rentals — Apartment Rental Management System
-- Supabase / PostgreSQL schema
--
-- Run this once in the Supabase SQL editor on a new project.
-- It creates the tables, constraints, indexes, derived-balance view, triggers
-- and Row Level Security policies used by the application.
--
-- Payment status is NOT stored as a column. It is always derived from
-- amount_due, the payment transactions and the due date (see the
-- rental_period_balances view at the end of this file).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Enumerations
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'room_status') then
    create type room_status as enum ('available', 'occupied', 'maintenance');
  end if;
  if not exists (select 1 from pg_type where typname = 'contract_status') then
    create type contract_status as enum ('active', 'ended');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- Users (administrator profile, mirrors auth.users)
--
-- A profile row is created automatically for every auth user, but only rows
-- with is_admin = true can read or change rental records. New accounts are
-- therefore harmless until an owner promotes them with SQL (see the end of
-- this file). This keeps RLS safe even when public sign-ups are enabled.
-- -----------------------------------------------------------------------------
create table if not exists public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (length(trim(full_name)) > 0),
  email      text not null,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Rooms
-- -----------------------------------------------------------------------------
create table if not exists public.rooms (
  id           uuid primary key default gen_random_uuid(),
  room_number  text not null unique check (length(trim(room_number)) > 0),
  description  text not null default '',
  monthly_rent numeric(12, 2) not null check (monthly_rent > 0),
  status       room_status not null default 'available',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Tenants
-- -----------------------------------------------------------------------------
create table if not exists public.tenants (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null check (length(trim(full_name)) > 0),
  contact_number    text not null check (length(trim(contact_number)) > 0),
  address           text not null default '',
  emergency_contact text not null default '',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists tenants_full_name_idx on public.tenants (full_name);

-- -----------------------------------------------------------------------------
-- Rental contracts
-- Historical records are preserved: ending an agreement only sets end_date
-- and status. Rows are never deleted by the application.
-- -----------------------------------------------------------------------------
create table if not exists public.rental_contracts (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references public.tenants (id) on delete restrict,
  room_id          uuid not null references public.rooms (id) on delete restrict,
  start_date       date not null,
  end_date         date,
  monthly_rent     numeric(12, 2) not null check (monthly_rent > 0),
  due_day          smallint not null check (due_day between 1 and 31),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  advance_payment  numeric(12, 2) not null default 0 check (advance_payment >= 0),
  status           contract_status not null default 'active',
  created_at       timestamptz not null default now(),
  constraint rental_contracts_end_after_start check (end_date is null or end_date >= start_date),
  constraint rental_contracts_ended_has_end_date check (status <> 'ended' or end_date is not null)
);

create index if not exists rental_contracts_tenant_idx on public.rental_contracts (tenant_id);
create index if not exists rental_contracts_room_idx on public.rental_contracts (room_id);
create index if not exists rental_contracts_status_idx on public.rental_contracts (status);

-- A room can only have one active tenant, and a tenant only one active room.
create unique index if not exists rental_contracts_one_active_per_room
  on public.rental_contracts (room_id) where status = 'active';
create unique index if not exists rental_contracts_one_active_per_tenant
  on public.rental_contracts (tenant_id) where status = 'active';

-- -----------------------------------------------------------------------------
-- Rental periods (one rent record per contract per month)
-- -----------------------------------------------------------------------------
create table if not exists public.rental_periods (
  id                 uuid primary key default gen_random_uuid(),
  rental_contract_id uuid not null references public.rental_contracts (id) on delete cascade,
  period_month       smallint not null check (period_month between 1 and 12),
  period_year        smallint not null check (period_year between 2000 and 2100),
  amount_due         numeric(12, 2) not null check (amount_due >= 0),
  due_date           date not null,
  created_at         timestamptz not null default now(),
  constraint rental_periods_unique_month unique (rental_contract_id, period_year, period_month)
);

create index if not exists rental_periods_contract_idx on public.rental_periods (rental_contract_id);
create index if not exists rental_periods_month_idx on public.rental_periods (period_year, period_month);
create index if not exists rental_periods_due_date_idx on public.rental_periods (due_date);

-- -----------------------------------------------------------------------------
-- Payments (append-only transaction history)
-- Multiple payments per rental period are allowed; earlier transactions are
-- never overwritten. Amounts are validated to stay above zero.
-- -----------------------------------------------------------------------------
create table if not exists public.payments (
  id               uuid primary key default gen_random_uuid(),
  rental_period_id uuid not null references public.rental_periods (id) on delete restrict,
  amount_paid      numeric(12, 2) not null check (amount_paid > 0),
  payment_date     date not null default current_date,
  payment_method   text not null check (payment_method in ('cash', 'gcash', 'bank_transfer', 'other')),
  reference_number text,
  notes            text,
  recorded_by      text,
  created_at       timestamptz not null default now()
);

create index if not exists payments_period_idx on public.payments (rental_period_id);
create index if not exists payments_date_idx on public.payments (payment_date);

-- -----------------------------------------------------------------------------
-- updated_at maintenance
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists rooms_set_updated_at on public.rooms;
create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

drop trigger if exists tenants_set_updated_at on public.tenants;
create trigger tenants_set_updated_at
  before update on public.tenants
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Keep room occupancy in sync with rental contracts
-- (prevents a room being left "available" while a tenant is active, or vice
-- versa, even if a write is made outside the app)
-- -----------------------------------------------------------------------------
create or replace function public.sync_room_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_room uuid;
  has_active boolean;
begin
  target_room := coalesce(new.room_id, old.room_id);

  select exists (
    select 1 from public.rental_contracts
    where room_id = target_room and status = 'active'
  ) into has_active;

  if has_active then
    update public.rooms set status = 'occupied' where id = target_room;
  else
    update public.rooms set status = 'available'
    where id = target_room and status = 'occupied';
  end if;

  return null;
end;
$$;

drop trigger if exists rental_contracts_sync_room on public.rental_contracts;
create trigger rental_contracts_sync_room
  after insert or update of status, room_id or delete on public.rental_contracts
  for each row execute function public.sync_room_status();

-- -----------------------------------------------------------------------------
-- Create the administrator profile automatically for new auth users
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Derived balances and payment status
-- Paid    : payments cover amount_due
-- Overdue : due date passed and a balance remains
-- Partial : something paid, balance remains, not yet due
-- Unpaid  : nothing paid, not yet due
-- -----------------------------------------------------------------------------
create or replace view public.rental_period_balances
with (security_invoker = on) as
select
  p.id                 as rental_period_id,
  p.rental_contract_id,
  p.period_year,
  p.period_month,
  p.amount_due,
  p.due_date,
  coalesce(sum(pay.amount_paid), 0)::numeric(12, 2) as amount_paid,
  greatest(p.amount_due - coalesce(sum(pay.amount_paid), 0), 0)::numeric(12, 2) as balance,
  case
    when coalesce(sum(pay.amount_paid), 0) >= p.amount_due then 'paid'
    when p.due_date < current_date then 'overdue'
    when coalesce(sum(pay.amount_paid), 0) > 0 then 'partial'
    else 'unpaid'
  end as payment_status
from public.rental_periods p
left join public.payments pay on pay.rental_period_id = p.id
group by p.id;

-- -----------------------------------------------------------------------------
-- Privileges
-- The anon key gets nothing. Signed-in users get the table rights the app
-- needs; RLS below narrows every query to administrators.
-- -----------------------------------------------------------------------------
revoke all on public.rooms, public.tenants, public.rental_contracts,
  public.rental_periods, public.payments from anon;
revoke all on public.users from anon;

grant select, insert, update, delete
  on public.rooms, public.tenants, public.rental_contracts,
     public.rental_periods, public.payments
  to authenticated;

grant select on public.rental_period_balances to authenticated;

-- A profile row may be updated, but never its is_admin flag: promotion is
-- deliberately restricted to SQL run by the project owner.
revoke all on public.users from authenticated;
grant select on public.users to authenticated;
grant update (full_name, email) on public.users to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- Only a signed-in administrator (is_admin = true) may read or change rental
-- records. The anon key alone grants no access.
-- -----------------------------------------------------------------------------
create or replace function public.is_administrator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and is_admin
  );
$$;

revoke all on function public.is_administrator() from public;
grant execute on function public.is_administrator() to authenticated;

alter table public.users            enable row level security;
alter table public.rooms            enable row level security;
alter table public.tenants          enable row level security;
alter table public.rental_contracts enable row level security;
alter table public.rental_periods   enable row level security;
alter table public.payments         enable row level security;

-- Users: an administrator may read and update only their own profile row.
drop policy if exists "Users read own profile" on public.users;
create policy "Users read own profile"
  on public.users for select to authenticated
  using (id = auth.uid());

drop policy if exists "Users update own profile" on public.users;
create policy "Users update own profile"
  on public.users for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Rooms
drop policy if exists "Administrators manage rooms" on public.rooms;
create policy "Administrators manage rooms"
  on public.rooms for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

-- Tenants
drop policy if exists "Administrators manage tenants" on public.tenants;
create policy "Administrators manage tenants"
  on public.tenants for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

-- Rental contracts
drop policy if exists "Administrators manage contracts" on public.rental_contracts;
create policy "Administrators manage contracts"
  on public.rental_contracts for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

-- Rental periods
drop policy if exists "Administrators manage periods" on public.rental_periods;
create policy "Administrators manage periods"
  on public.rental_periods for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

-- Payments
drop policy if exists "Administrators manage payments" on public.payments;
create policy "Administrators manage payments"
  on public.payments for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

-- -----------------------------------------------------------------------------
-- One-time setup after creating the owner login in Authentication → Users:
--
--   update public.users
--      set is_admin = true
--    where email = 'owner@example.com';
--
-- The app refuses to open rental records until this is done. Public sign-ups
-- can also be turned off under Authentication → Providers → Email.
-- -----------------------------------------------------------------------------
