-- Пиксель-Холодильник: схема базы данных для Supabase Realtime
-- Выполните этот скрипт один раз в Supabase -> SQL Editor -> New Query

create table if not exists public.households (
  id text primary key,
  name text not null default 'Наш дом',
  updated_at timestamptz not null default now()
);

create table if not exists public.household_storages (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  name text not null,
  type text not null default 'fridge',
  theme text not null default 'mint',
  dimensions jsonb not null,
  zones jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.household_items (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  storage_id text not null,
  zone_id text not null,
  name text not null,
  sprite_key text not null,
  qty_mode text not null default 'count',
  qty_value integer not null default 1,
  unit text,
  expires_at text,
  note text,
  added_by text not null default 'Жилец',
  order_index integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.shopping_items (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  name text not null,
  sprite_key text not null,
  checked boolean not null default false,
  added_by text not null default 'Жилец',
  preferred_zone_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_name text not null,
  member_avatar text not null default 'cat',
  action text not null,
  item_name text not null,
  zone_name text,
  undo_snapshot jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_storages_household on public.household_storages(household_id);
create index if not exists idx_items_household on public.household_items(household_id);
create index if not exists idx_items_zone on public.household_items(zone_id);
create index if not exists idx_shopping_household on public.shopping_items(household_id);
create index if not exists idx_activity_household on public.activity_log(household_id, created_at desc);

-- Для DELETE-событий в Realtime включаем full replica identity
alter table public.household_storages replica identity full;
alter table public.household_items replica identity full;
alter table public.shopping_items replica identity full;
alter table public.activity_log replica identity full;

-- Явный доступ к таблицам для Data API (anon и authenticated)
grant select, insert, update, delete on
  public.households,
  public.household_storages,
  public.household_items,
  public.shopping_items,
  public.activity_log
to anon, authenticated;

-- Упрощённые политики для личного домашнего использования по коду дома.
-- Если позже решите публиковать приложение для всех, добавьте Supabase Auth
-- и проверяйте членство user_id в household_members.
alter table public.households enable row level security;
alter table public.household_storages enable row level security;
alter table public.household_items enable row level security;
alter table public.shopping_items enable row level security;
alter table public.activity_log enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'households' and policyname = 'home_access_households') then
    create policy "home_access_households" on public.households for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'household_storages' and policyname = 'home_access_storages') then
    create policy "home_access_storages" on public.household_storages for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'household_items' and policyname = 'home_access_items') then
    create policy "home_access_items" on public.household_items for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'shopping_items' and policyname = 'home_access_shopping') then
    create policy "home_access_shopping" on public.shopping_items for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'activity_log' and policyname = 'home_access_activity') then
    create policy "home_access_activity" on public.activity_log for all to anon, authenticated using (true) with check (true);
  end if;
end $$;

-- Включаем мгновенные обновления Supabase Realtime
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'household_storages'
  ) then
    alter publication supabase_realtime add table public.household_storages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'household_items'
  ) then
    alter publication supabase_realtime add table public.household_items;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shopping_items'
  ) then
    alter publication supabase_realtime add table public.shopping_items;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_log'
  ) then
    alter publication supabase_realtime add table public.activity_log;
  end if;
end $$;
