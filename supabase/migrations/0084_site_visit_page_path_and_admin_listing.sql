-- 0084_site_visit_page_path_and_admin_listing.sql
-- Additive: capture visited page path (no PII) and expose admin-only aggregates/listing.

begin;

alter table public.site_visits
  add column if not exists page_path text;

create index if not exists site_visits_page_path_idx
  on public.site_visits (page_path) where page_path is not null;

create or replace function public.record_site_visit(
    p_visitor_id text,
    p_country_code text default null,
    p_page_path text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
    v_visitor_id   text;
    v_country_code text;
    v_visit_date   date := (now() at time zone 'Africa/Algiers')::date;
    v_path text;
begin
    v_visitor_id := left(btrim(coalesce(p_visitor_id, '')), 100);
    if v_visitor_id = '' then
        return false;
    end if;

    v_country_code := upper(btrim(coalesce(p_country_code, '')));
    if v_country_code = '' or v_country_code !~ '^[A-Z]{2}$' then
        v_country_code := null;
    end if;

    v_path := left(nullif(btrim(coalesce(p_page_path, '')), ''), 300);
    if v_path is not null and left(v_path, 1) <> '/' then
      v_path := null;
    end if;

    insert into public.site_visits (visitor_id, country_code, visit_date, page_path)
    values (v_visitor_id, v_country_code, v_visit_date, v_path)
    on conflict (visitor_id, visit_date) do nothing;

    return found;
end;
$$;

revoke execute on function public.record_site_visit(text, text, text) from public;
grant execute on function public.record_site_visit(text, text, text) to anon, authenticated;

create or replace function public.get_site_visit_top_pages(p_days int, p_limit int default 20)
returns table(page_path text, visitors bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sv.page_path, '(unknown)') as page_path, count(*) as visitors
  from public.site_visits sv
  where public.is_admin()
    and sv.visit_date >= (now() at time zone 'Africa/Algiers')::date - (greatest(1, least(coalesce(p_days, 30), 366)) - 1)
  group by coalesce(sv.page_path, '(unknown)')
  order by visitors desc, page_path asc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke execute on function public.get_site_visit_top_pages(int, int) from public;
grant execute on function public.get_site_visit_top_pages(int, int) to authenticated;

-- Admin-only listing: no visitor_id returned.
create or replace function public.get_site_visit_recent(p_limit int default 100)
returns table(visited_at timestamptz, visit_date date, country_code text, page_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select sv.created_at as visited_at, sv.visit_date, sv.country_code, sv.page_path
  from public.site_visits sv
  where public.is_admin()
  order by sv.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;

revoke execute on function public.get_site_visit_recent(int) from public;
grant execute on function public.get_site_visit_recent(int) to authenticated;

commit;
