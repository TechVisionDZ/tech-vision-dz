-- 0085_phase2_production_hardening.sql
-- Forward-only hardening for comments, visit analytics, and download tracking.

begin;

-- ---- Comments ---------------------------------------------------------------
alter table public.comments
  drop constraint if exists comments_status_check;

alter table public.comments
  add constraint comments_status_check
  check (status in ('pending', 'approved', 'rejected', 'hidden', 'deleted'))
  not valid;

alter table public.comments
  validate constraint comments_status_check;

create or replace function public.guard_comment_owner_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if new.id is distinct from old.id
     or new.author_id is distinct from old.author_id
     or new.article_id is distinct from old.article_id
     or new.parent_id is distinct from old.parent_id
     or new.status is distinct from old.status
     or new.created_at is distinct from old.created_at
     or new.moderated_by is distinct from old.moderated_by
     or new.moderated_at is distinct from old.moderated_at then
    raise exception 'not allowed';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.get_comment_like_counts(p_comment_ids uuid[])
returns table(comment_id uuid, likes_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select cl.comment_id, count(*)::bigint as likes_count
  from public.comment_likes cl
  join public.comments c
    on c.id = cl.comment_id
   and c.status = 'approved'
  where cl.comment_id = any(coalesce(p_comment_ids, array[]::uuid[]))
  group by cl.comment_id;
$$;

revoke execute on function public.get_comment_like_counts(uuid[]) from public;
grant execute on function public.get_comment_like_counts(uuid[]) to anon, authenticated;

-- ---- Shared tracking-path normalization ------------------------------------
create or replace function public.normalize_public_tracking_path(p_path text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_path text;
begin
  v_path := nullif(btrim(coalesce(p_path, '')), '');
  if v_path is null then
    return null;
  end if;

  v_path := left(split_part(split_part(v_path, '?', 1), '#', 1), 300);
  if v_path = ''
     or left(v_path, 1) <> '/'
     or left(v_path, 2) = '//'
     or position(E'\\' in v_path) > 0
     or v_path ~ '[[:cntrl:]]'
     or v_path ~* '^/(auth|account|admin)(/|$)' then
    return null;
  end if;

  return v_path;
end;
$$;

revoke all on function public.normalize_public_tracking_path(text) from public, anon, authenticated;

-- ---- Site visit recording ---------------------------------------------------
-- 0084 gave the three-argument overload defaults. PostgreSQL cannot remove
-- parameter defaults with CREATE OR REPLACE, and keeping them would make
-- two-argument calls ambiguous with the legacy wrapper created below.
drop function if exists public.record_site_visit(text, text, text);

create or replace function public.record_site_visit(
  p_visitor_id text,
  p_country_code text,
  p_page_path text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_visitor_id text;
  v_country_code text;
  v_visit_date date := (now() at time zone 'Africa/Algiers')::date;
  v_page_path text;
begin
  v_visitor_id := lower(btrim(coalesce(p_visitor_id, '')));
  if v_visitor_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    return false;
  end if;

  v_country_code := upper(btrim(coalesce(p_country_code, '')));
  if v_country_code = '' or v_country_code !~ '^[A-Z]{2}$' then
    v_country_code := null;
  end if;

  v_page_path := public.normalize_public_tracking_path(p_page_path);

  insert into public.site_visits (visitor_id, country_code, visit_date, page_path)
  values (v_visitor_id, v_country_code, v_visit_date, v_page_path)
  on conflict (visitor_id, visit_date) do nothing;

  return found;
end;
$$;

-- Keep the legacy two-argument RPC while avoiding overlapping default arguments.
create or replace function public.record_site_visit(
  p_visitor_id text,
  p_country_code text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  return public.record_site_visit(p_visitor_id, p_country_code, null);
end;
$$;

revoke execute on function public.record_site_visit(text, text, text) from public;
revoke execute on function public.record_site_visit(text, text) from public;
grant execute on function public.record_site_visit(text, text, text) to anon, authenticated;
grant execute on function public.record_site_visit(text, text) to anon, authenticated;

-- ---- Download counter hardening --------------------------------------------
-- 0082 gave the keyed overload a default. Remove that default so this hardened
-- signature requires an explicit app key; the legacy zero-argument wrapper is
-- left in place and its public execution is revoked below.
drop function if exists public.increment_app_download_count(text);

create or replace function public.increment_app_download_count(p_app_key text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_count integer;
  v_seed integer;
begin
  v_key := lower(btrim(coalesce(p_app_key, '')));
  if v_key not in ('tech-vision-dz-android', 'noor-android') then
    raise exception 'invalid app key' using errcode = '22023';
  end if;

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

revoke execute on function public.increment_app_download_count(text) from public, anon, authenticated;
revoke execute on function public.increment_app_download_count() from public, anon, authenticated;

create or replace function public.record_app_download(
  p_app_key text,
  p_source_path text default null,
  p_country_code text default null
)
returns integer
language plpgsql
volatile
security definer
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
  v_source := public.normalize_public_tracking_path(p_source_path);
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

create or replace function public.record_product_download_event(
  p_link_id uuid,
  p_source_path text default null,
  p_country_code text default null,
  p_article_id uuid default null
)
returns boolean
language plpgsql
volatile
security definer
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

  v_source := public.normalize_public_tracking_path(p_source_path);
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

commit;
