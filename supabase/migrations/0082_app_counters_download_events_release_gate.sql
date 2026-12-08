-- 0082_app_counters_download_events_release_gate.sql
-- Additive migration:
-- - Extends app download counters to support TECH VISION DZ (seed 80) and NOOR (seed 150)
--   without resetting existing counters.
-- - Adds privacy-conscious download event log for public download/app actions.
-- - Adds server-validated GitHub release redirect targets (auth required by RPC).
-- - Adds admin aggregate RPCs for download analytics.
-- No existing tables/functions/policies are dropped destructively.

begin;

-- ---- Counters: allow NOOR key + seed baselines (never reset) ----------------
alter table public.app_download_stats
  drop constraint if exists app_download_stats_app_key_allowlist;

alter table public.app_download_stats
  add constraint app_download_stats_app_key_allowlist
  check (app_key in ('tech-vision-dz-android', 'noor-android'));

-- Seed NOOR row. ON CONFLICT DO NOTHING never overwrites.
insert into public.app_download_stats (app_key, download_count)
values ('noor-android', 150)
on conflict (app_key) do nothing;

-- Set initial display baselines only when counters are still at the original
-- zero seed (meaning no recorded increments yet). This never resets real data
-- and never re-applies a reset.
update public.app_download_stats
set download_count = 80, updated_at = now()
where app_key = 'tech-vision-dz-android' and download_count = 0;

update public.app_download_stats
set download_count = 150, updated_at = now()
where app_key = 'noor-android' and download_count = 0;

-- ---- Keyed increment (atomic) ----------------------------------------------
create or replace function public.increment_app_download_count(p_app_key text default 'tech-vision-dz-android')
returns integer
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_key text;
  v_count integer;
  v_seed integer;
begin
  v_key := case
    when p_app_key = 'noor-android' then 'noor-android'
    else 'tech-vision-dz-android'
  end;
  v_seed := case when v_key = 'noor-android' then 150 else 80 end;

  insert into public.app_download_stats (app_key, download_count)
  values (v_key, v_seed)
  on conflict (app_key) do nothing;

  update public.app_download_stats
  set download_count = download_count + 1,
      updated_at = now()
  where app_key = v_key
  returning download_count into v_count;

  return v_count;
end;
$$;

revoke execute on function public.increment_app_download_count(text) from public;
grant execute on function public.increment_app_download_count(text) to anon, authenticated;

-- Keep no-arg wrapper for backward compatibility.
create or replace function public.increment_app_download_count()
returns integer
language plpgsql volatile security definer
set search_path = ''
as $$
begin
  return public.increment_app_download_count('tech-vision-dz-android');
end;
$$;

revoke execute on function public.increment_app_download_count() from public;
grant execute on function public.increment_app_download_count() to anon, authenticated;

-- ---- Download events (privacy-conscious, no raw IP) -------------------------
create table if not exists public.download_events (
  id uuid primary key default gen_random_uuid(),
  event_kind text not null check (event_kind in ('app_download', 'product_download')),
  product_key text not null,
  product_name text not null,
  source_path text,
  country_code text
    constraint download_events_country_code_format
    check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  download_link_id uuid references public.download_links(id) on delete set null,
  article_id uuid references public.articles(id) on delete set null,
  occurred_at timestamptz not null default now()
);

comment on table public.download_events is
  'Authorized/public download initiation events. No IP, no user agent, no fingerprint, no account id.';

create index if not exists download_events_occurred_at_idx on public.download_events (occurred_at desc);
create index if not exists download_events_product_idx on public.download_events (product_key, occurred_at desc);
create index if not exists download_events_country_idx on public.download_events (country_code) where country_code is not null;
create index if not exists download_events_link_idx on public.download_events (download_link_id) where download_link_id is not null;

alter table public.download_events enable row level security;

create policy download_events_select_admin
  on public.download_events
  for select
  to authenticated
  using (public.is_admin());

grant select on public.download_events to authenticated;

-- ---- Record app download (public, no auth, atomic counter + event) ----------
create or replace function public.record_app_download(
  p_app_key text,
  p_source_path text default null,
  p_country_code text default null
)
returns integer
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_key text;
  v_name text;
  v_country text;
  v_source text;
  v_total integer;
begin
  v_key := case
    when p_app_key = 'noor-android' then 'noor-android'
    when p_app_key = 'tech-vision-dz-android' then 'tech-vision-dz-android'
    else null
  end;
  if v_key is null then
    raise exception 'invalid app key';
  end if;

  v_name := case when v_key = 'noor-android' then 'NOOR' else 'TECH VISION DZ' end;
  v_source := left(nullif(btrim(coalesce(p_source_path, '')), ''), 300);
  v_country := upper(nullif(btrim(coalesce(p_country_code, '')), ''));
  if v_country is null or v_country !~ '^[A-Z]{2}$' then
    v_country := null;
  end if;

  v_total := public.increment_app_download_count(v_key);

  insert into public.download_events (event_kind, product_key, product_name, source_path, country_code)
  values ('app_download', v_key, v_name, v_source, v_country);

  return v_total;
end;
$$;

revoke execute on function public.record_app_download(text, text, text) from public;
grant execute on function public.record_app_download(text, text, text) to anon, authenticated;

-- ---- Record product download (public, category/software links) --------------
create or replace function public.record_product_download_event(
  p_link_id uuid,
  p_source_path text default null,
  p_country_code text default null,
  p_article_id uuid default null
)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_name text;
  v_slug text;
  v_country text;
  v_source text;
begin
  if p_link_id is null then
    return false;
  end if;

  select dl.name, dl.slug
  into v_name, v_slug
  from public.download_links dl
  where dl.id = p_link_id and dl.status = 'active';

  if not found then
    return false;
  end if;

  v_source := left(nullif(btrim(coalesce(p_source_path, '')), ''), 300);
  v_country := upper(nullif(btrim(coalesce(p_country_code, '')), ''));
  if v_country is null or v_country !~ '^[A-Z]{2}$' then
    v_country := null;
  end if;

  insert into public.download_events (
    event_kind, product_key, product_name, source_path, country_code, download_link_id, article_id
  ) values (
    'product_download',
    coalesce(v_slug, p_link_id::text),
    coalesce(nullif(btrim(v_name), ''), 'Download'),
    v_source,
    v_country,
    p_link_id,
    p_article_id
  );

  return true;
end;
$$;

revoke execute on function public.record_product_download_event(uuid, text, text, uuid) from public;
grant execute on function public.record_product_download_event(uuid, text, text, uuid) to anon, authenticated;

-- ---- Official GitHub release targets (auth required) ------------------------
create table if not exists public.app_release_targets (
  app_key text primary key
    constraint app_release_targets_key_check
    check (app_key in ('tech-vision-dz-android', 'noor-android')),
  release_url text not null
    constraint app_release_targets_https_check check (release_url ~* '^https://'),
  updated_at timestamptz not null default now()
);

insert into public.app_release_targets (app_key, release_url) values
  ('tech-vision-dz-android', 'https://github.com/TechVisionDZ/tech-vision-dz-android/releases/latest'),
  ('noor-android', 'https://github.com/TechVisionDZ/Noor/releases/latest')
on conflict (app_key) do update
set release_url = excluded.release_url, updated_at = now()
where public.app_release_targets.release_url is distinct from excluded.release_url;

alter table public.app_release_targets enable row level security;

create policy app_release_targets_select_admin
  on public.app_release_targets for select to authenticated
  using (public.is_admin());

grant select on public.app_release_targets to authenticated;

-- Returns official release URL only for an authenticated caller.
create or replace function public.get_official_release_url(p_app_key text)
returns text
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_url text;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select t.release_url into v_url
  from public.app_release_targets t
  where t.app_key = p_app_key;

  return v_url;
end;
$$;

revoke execute on function public.get_official_release_url(text) from public;
grant execute on function public.get_official_release_url(text) to authenticated;

-- ---- Admin download analytics RPCs -----------------------------------------
create or replace function public.get_download_analytics_summary()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Africa/Algiers')::date;
  v_total bigint;
  v_today_count bigint;
  v_7d bigint;
  v_30d bigint;
begin
  if not public.is_admin() then
    return jsonb_build_object('total', 0, 'today', 0, 'last_7_days', 0, 'last_30_days', 0);
  end if;

  select
    count(*),
    count(*) filter (where (occurred_at at time zone 'Africa/Algiers')::date = v_today),
    count(*) filter (where (occurred_at at time zone 'Africa/Algiers')::date >= v_today - 6),
    count(*) filter (where (occurred_at at time zone 'Africa/Algiers')::date >= v_today - 29)
  into v_total, v_today_count, v_7d, v_30d
  from public.download_events;

  return jsonb_build_object(
    'total', v_total,
    'today', v_today_count,
    'last_7_days', v_7d,
    'last_30_days', v_30d
  );
end;
$$;

revoke execute on function public.get_download_analytics_summary() from public;
grant execute on function public.get_download_analytics_summary() to authenticated;

create or replace function public.get_download_analytics_daily(p_days int)
returns table(day date, downloads bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    series.the_day::date as day,
    count(e.id) as downloads
  from generate_series(
      (now() at time zone 'Africa/Algiers')::date - (greatest(1, least(coalesce(p_days, 30), 366)) - 1),
      (now() at time zone 'Africa/Algiers')::date,
      interval '1 day'
    ) as series(the_day)
  left join public.download_events e
    on (e.occurred_at at time zone 'Africa/Algiers')::date = series.the_day::date
  where public.is_admin()
  group by series.the_day::date
  order by series.the_day::date;
$$;

revoke execute on function public.get_download_analytics_daily(int) from public;
grant execute on function public.get_download_analytics_daily(int) to authenticated;

create or replace function public.get_download_analytics_top_products(p_days int, p_limit int default 20)
returns table(product_key text, product_name text, downloads bigint)
language sql stable security definer
set search_path = ''
as $$
  select e.product_key, max(e.product_name) as product_name, count(*) as downloads
  from public.download_events e
  where public.is_admin()
    and e.occurred_at >= ((now() at time zone 'Africa/Algiers')::date - (greatest(1, least(coalesce(p_days, 30), 366)) - 1))::timestamp at time zone 'Africa/Algiers'
  group by e.product_key
  order by downloads desc, product_name asc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke execute on function public.get_download_analytics_top_products(int, int) from public;
grant execute on function public.get_download_analytics_top_products(int, int) to authenticated;

create or replace function public.get_download_analytics_countries(p_days int)
returns table(country_code text, downloads bigint)
language sql stable security definer
set search_path = ''
as $$
  select e.country_code, count(*) as downloads
  from public.download_events e
  where public.is_admin()
    and e.country_code is not null
    and e.occurred_at >= ((now() at time zone 'Africa/Algiers')::date - (greatest(1, least(coalesce(p_days, 30), 366)) - 1))::timestamp at time zone 'Africa/Algiers'
  group by e.country_code
  order by downloads desc, e.country_code asc;
$$;

revoke execute on function public.get_download_analytics_countries(int) from public;
grant execute on function public.get_download_analytics_countries(int) to authenticated;

commit;
