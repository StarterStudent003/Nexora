begin;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users on delete cascade,
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users on delete cascade,
  email_enabled boolean not null default false,
  push_enabled boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.instruments (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique,
  name text not null,
  asset_class text not null check (asset_class in ('forex','metal','crypto','index')),
  provider text,          -- null: no data source connected yet
  provider_symbol text,
  price_decimals int not null default 2,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, name), unique (id, user_id));

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  watchlist_id uuid not null,
  instrument_id uuid not null references public.instruments on delete cascade,
  position int not null default 0,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (watchlist_id, instrument_id),
  foreign key (watchlist_id, user_id) references public.watchlists (id, user_id) on delete cascade);

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  instrument_id uuid not null references public.instruments on delete cascade,
  direction text not null check (direction in ('above','below')),
  target numeric not null check (target > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.chart_layouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  layout jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, name), unique (id, user_id));

create table if not exists public.chart_drawings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  layout_id uuid not null,
  instrument_id uuid not null references public.instruments on delete cascade,
  timeframe text not null,
  drawing jsonb not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (layout_id, user_id) references public.chart_layouts (id, user_id) on delete cascade);

create table if not exists public.trading_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  instrument_id uuid references public.instruments on delete set null,
  title text not null,
  notes text,
  traded_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create index if not exists watchlist_items_order on public.watchlist_items (watchlist_id, position);
create index if not exists watchlist_items_user on public.watchlist_items (user_id);
create index if not exists price_alerts_user on public.price_alerts (user_id, active);
create index if not exists chart_drawings_lookup on public.chart_drawings (user_id, instrument_id, timeframe);
create index if not exists trading_journal_user on public.trading_journal (user_id, traded_at desc);

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text; own constant text := '((select auth.uid()) = user_id)';
begin
  foreach t in array array['profiles','user_preferences','notification_preferences','instruments',
    'watchlists','watchlist_items','price_alerts','chart_layouts','chart_drawings','trading_journal']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t = 'instruments' then continue; end if;
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists own_select on public.%I', t);
    execute format('drop policy if exists own_insert on public.%I', t);
    execute format('drop policy if exists own_update on public.%I', t);
    execute format('drop policy if exists own_delete on public.%I', t);
    execute format('create policy own_select on public.%I for select to authenticated using %s', t, own);
    execute format('create policy own_insert on public.%I for insert to authenticated with check %s', t, own);
    execute format('create policy own_update on public.%I for update to authenticated using %s with check %s', t, own, own);
    execute format('create policy own_delete on public.%I for delete to authenticated using %s', t, own);
  end loop;
end $$;

-- Instrument directory: everyone reads, nobody writes from the app
grant select on public.instruments to anon, authenticated;
drop policy if exists public_read on public.instruments;
create policy public_read on public.instruments for select to anon, authenticated using (true);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  insert into public.notification_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Rows for accounts that already exist
insert into public.profiles (user_id) select id from auth.users on conflict do nothing;
insert into public.user_preferences (user_id) select id from auth.users on conflict do nothing;
insert into public.notification_preferences (user_id) select id from auth.users on conflict do nothing;

commit;
