-- ============================================================================
-- BUDDHA THE PLUG: SUPABASE SETUP (run this first)
-- Supabase dashboard > SQL Editor > New query > paste all of this > Run.
-- It is safe to run again: it never deletes your products or settings.
--
-- What it makes
--   products        one row per product
--   site_settings   shop details, valuation (tradein) and repairs
--   shop_state      a counter that stops two devices overwriting each other
--   admins          who may use the admin (nobody else can change anything)
--   backups         automatic old copies of the whole shop
--   product-photos  the storage folder for product photos
-- ============================================================================

create schema if not exists private;   -- helpers the public API can't reach
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tables -----
create table if not exists public.admins (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  email    text,
  added_at timestamptz not null default now()
);

create table if not exists public.products (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  position   integer not null default 0,           -- order in the shop
  name       text    not null check (length(trim(name)) between 1 and 200),
  brand      text    not null default '',
  category   text    not null check (category in ('phones','laptops','cases','charging','audio','protection','wearables')),
  condition  text    not null default 'new' check (condition in ('new','pre-owned')),
  grade      text    check (grade in ('A','B','C')),
  battery    integer check (battery between 0 and 100),
  price      bigint  not null default 0 check (price >= 0),   -- naira
  stock      integer not null default 0 check (stock >= 0),   -- 0 = sold out
  tag        text,                                 -- sticker, e.g. New in
  specs      text,
  blurb      text    not null default '',
  art        text    not null default 'phone',     -- drawing used when there is no photo
  camera     text,
  os         text,
  colours    jsonb   not null default '[]' check (jsonb_typeof(colours) = 'array'),
  options    jsonb   check (options is null or jsonb_typeof(options) = 'array'),
  details    jsonb   check (details is null or jsonb_typeof(details) = 'array'),
  in_box     jsonb   check (in_box  is null or jsonb_typeof(in_box)  = 'array'),
  photos     jsonb   check (photos  is null or jsonb_typeof(photos)  = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_position_idx on public.products (position);

-- "json" (not jsonb) on purpose: it keeps the order of the repair device groups
create table if not exists public.site_settings (
  key        text primary key check (key in ('shop','tradein','repairs')),
  value      json not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_state (
  id         integer primary key default 1 check (id = 1),
  revision   bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.shop_state (id) values (1) on conflict (id) do nothing;

create table if not exists public.backups (
  id       bigint generated always as identity primary key,
  made_at  timestamptz not null default now(),
  revision bigint not null,
  data     json not null
);

-- -------------------------------------------------------------- security -----
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

alter table public.admins        enable row level security;
alter table public.products      enable row level security;
alter table public.site_settings enable row level security;
alter table public.shop_state    enable row level security;
alter table public.backups       enable row level security;

revoke all on public.admins, public.products, public.site_settings, public.shop_state, public.backups from anon, authenticated;
grant select on public.products, public.site_settings, public.shop_state to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update on public.site_settings to authenticated;
grant update on public.shop_state to authenticated;
grant select, insert, delete on public.backups to authenticated;
grant select on public.admins to authenticated;

-- everyone can read what the shop shows
drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products" on public.products for select to anon, authenticated using (true);
drop policy if exists "Anyone can read settings" on public.site_settings;
create policy "Anyone can read settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "Anyone can read state" on public.shop_state;
create policy "Anyone can read state" on public.shop_state for select to anon, authenticated using (true);

-- only admins can change it
drop policy if exists "Admins add products" on public.products;
create policy "Admins add products" on public.products for insert to authenticated with check ((select private.is_admin()));
drop policy if exists "Admins edit products" on public.products;
create policy "Admins edit products" on public.products for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products for delete to authenticated using ((select private.is_admin()));

drop policy if exists "Admins add settings" on public.site_settings;
create policy "Admins add settings" on public.site_settings for insert to authenticated with check ((select private.is_admin()));
drop policy if exists "Admins edit settings" on public.site_settings;
create policy "Admins edit settings" on public.site_settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "Admins update state" on public.shop_state;
create policy "Admins update state" on public.shop_state for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "Admins use backups" on public.backups;
create policy "Admins use backups" on public.backups for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- a signed-in person can only see whether they themselves are an admin.
-- nobody can add an admin from the website: that only happens here in the SQL Editor.
drop policy if exists "See your own admin row" on public.admins;
create policy "See your own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- -------------------------------------------------------- read the shop ------
create or replace function public.get_shop()
returns json language sql stable security invoker set search_path = '' as $$
  select json_build_object(
    'revision', (select revision from public.shop_state where id = 1),
    'updatedAt', (select updated_at from public.shop_state where id = 1),
    'settings', (select json_object_agg(key, value) from public.site_settings),
    'dates', (select coalesce(json_object_agg(id, updated_at), '{}'::json) from public.products),
    'products', (select coalesce(json_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', id, 'name', name, 'brand', brand, 'category', category, 'condition', condition,
        'grade', grade, 'battery', battery, 'price', price, 'stock', stock, 'tag', tag,
        'specs', specs, 'blurb', blurb, 'art', art, 'camera', camera, 'os', os,
        'colours', colours, 'options', options, 'details', details, 'inBox', in_box, 'photos', photos
      )) order by position, id), '[]'::json) from public.products)
  );
$$;
revoke all on function public.get_shop() from public;
grant execute on function public.get_shop() to anon, authenticated;

-- -------------------------------------------------------- save the shop ------
-- writes the products and settings it is given (everything or nothing)
create or replace function private.apply_shop(p_products json, p_settings json)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_products is null or json_typeof(p_products) <> 'array' then raise exception 'The product list is missing'; end if;
  if (select count(*) <> count(distinct x->>'id') from json_array_elements(p_products) x) then
    raise exception 'Two products have the same ID';
  end if;
  if json_typeof(p_settings->'shop') is distinct from 'object' or json_typeof(p_settings->'tradein') is distinct from 'object'
     or json_typeof(p_settings->'repairs') is distinct from 'object' then
    raise exception 'The shop settings are missing';
  end if;
  if coalesce(p_settings->'shop'->>'siteUrl', '') !~ '^https://[^/\s]+' then
    raise exception 'Website address must start with https://';
  end if;

  delete from public.products p
   where not exists (select 1 from json_array_elements(p_products) x where x->>'id' = p.id);

  insert into public.products as t
    (id, position, name, brand, category, condition, grade, battery, price, stock, tag, specs, blurb, art, camera, os,
     colours, options, details, in_box, photos)
  select x->>'id', n::integer, x->>'name', coalesce(x->>'brand', ''), x->>'category', coalesce(x->>'condition', 'new'),
         x->>'grade', (x->>'battery')::integer, coalesce((x->>'price')::bigint, 0), coalesce((x->>'stock')::integer, 0),
         x->>'tag', x->>'specs', coalesce(x->>'blurb', ''), coalesce(x->>'art', 'phone'), x->>'camera', x->>'os',
         coalesce((x->'colours')::jsonb, '[]'::jsonb), (x->'options')::jsonb, (x->'details')::jsonb, (x->'inBox')::jsonb, (x->'photos')::jsonb
    from json_array_elements(p_products) with ordinality as e(x, n)
  on conflict (id) do update set
    position = excluded.position, name = excluded.name, brand = excluded.brand, category = excluded.category,
    condition = excluded.condition, grade = excluded.grade, battery = excluded.battery, price = excluded.price,
    stock = excluded.stock, tag = excluded.tag, specs = excluded.specs, blurb = excluded.blurb, art = excluded.art,
    camera = excluded.camera, os = excluded.os, colours = excluded.colours, options = excluded.options,
    details = excluded.details, in_box = excluded.in_box, photos = excluded.photos,
    -- the date only moves when something customers see has changed (Google reads it)
    updated_at = case when (t.name, t.brand, t.category, t.condition, t.grade, t.battery, t.price, t.stock, t.tag, t.specs,
                            t.blurb, t.art, t.camera, t.os, t.colours, t.options, t.details, t.in_box, t.photos)
                 is distinct from
                           (excluded.name, excluded.brand, excluded.category, excluded.condition, excluded.grade, excluded.battery,
                            excluded.price, excluded.stock, excluded.tag, excluded.specs, excluded.blurb, excluded.art, excluded.camera,
                            excluded.os, excluded.colours, excluded.options, excluded.details, excluded.in_box, excluded.photos)
                 then now() else t.updated_at end;

  insert into public.site_settings as s (key, value)
  select k, p_settings->k from unnest(array['shop','tradein','repairs']) k
  on conflict (key) do update set value = excluded.value, updated_at = now()
   where s.value::text is distinct from excluded.value::text;
end;
$$;

-- keeps a copy of the shop as it is right now (the newest 200 are kept)
create or replace function private.make_backup()
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.site_settings) then
    insert into public.backups (revision, data) select revision, public.get_shop() from public.shop_state where id = 1;
    delete from public.backups where id not in (select id from public.backups order by id desc limit 200);
  end if;
end;
$$;

-- what the admin's Save button calls
create or replace function public.save_shop(p_products json, p_settings json, p_revision bigint, p_auto boolean default false)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare now_rev bigint; new_rev bigint;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select revision into now_rev from public.shop_state where id = 1 for update;
  if now_rev is distinct from p_revision then raise exception 'stale_revision' using errcode = 'P0001'; end if;

  -- autosaves happen often, so they keep a copy at most every 10 minutes
  if not p_auto or not exists (select 1 from public.backups where made_at > now() - interval '10 minutes') then
    perform private.make_backup();
  end if;

  perform private.apply_shop(p_products, p_settings);
  update public.shop_state set revision = revision + 1, updated_at = now(), updated_by = (select auth.uid())
   where id = 1 returning revision into new_rev;
  return new_rev;
end;
$$;

-- ---------------------------------- helpers you run here in the SQL Editor ---
--   select private.add_admin('someone@example.com');
--   select id, made_at from public.backups order by id desc;
--   select private.restore_backup(12);
create or replace function private.add_admin(p_email text)
returns text language plpgsql security invoker set search_path = '' as $$
declare u record;
begin
  select id, email into u from auth.users where lower(email) = lower(trim(p_email));
  if not found then
    raise exception 'No login found for %. First add it in Authentication > Users > Add user.', p_email;
  end if;
  insert into public.admins (user_id, email) values (u.id, u.email) on conflict (user_id) do nothing;
  return u.email || ' can now use the admin';
end;
$$;

create or replace function private.restore_backup(p_id bigint)
returns text language plpgsql security invoker set search_path = '' as $$
declare b record;
begin
  select * into b from public.backups where id = p_id;
  if not found then raise exception 'There is no backup number %', p_id; end if;
  perform private.make_backup();
  perform private.apply_shop(b.data->'products', b.data->'settings');
  update public.shop_state set revision = revision + 1, updated_at = now() where id = 1;
  return 'Restored the shop as it was on ' || b.made_at;
end;
$$;

revoke all on function private.apply_shop(json, json), private.make_backup(), private.add_admin(text), private.restore_backup(bigint) from public;
grant execute on function private.apply_shop(json, json), private.make_backup() to authenticated;
revoke all on function public.save_shop(json, json, bigint, boolean) from public, anon;
grant execute on function public.save_shop(json, json, bigint, boolean) to authenticated;

-- ---------------------------------------------------------------- photos -----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins see product photos" on storage.objects;
create policy "Admins see product photos" on storage.objects for select to authenticated
  using (bucket_id = 'product-photos' and (select private.is_admin()));
drop policy if exists "Admins add product photos" on storage.objects;
create policy "Admins add product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (select private.is_admin()));
drop policy if exists "Admins delete product photos" on storage.objects;
create policy "Admins delete product photos" on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and (select private.is_admin()));

-- tell the API about the new tables and functions straight away
notify pgrst, 'reload schema';

select 'Setup finished. Next: run 2-data.sql' as result;
