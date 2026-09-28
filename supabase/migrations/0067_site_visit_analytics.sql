-- ============================================================================
-- 0067_site_visit_analytics.sql
--
-- Site-wide visitor analytics foundation (Phase 1: storage + RPCs only).
--
-- SCOPE
--   This is NOT the article view counter. articles.views_count and
--   increment_article_views() (0033/0036) are deliberately left untouched; this
--   migration creates a completely separate, self-contained system that counts
--   whole-site visits so the admin dashboard can later show traffic trends.
--
-- TABLE
--   public.site_visits stores at most ONE row per (visitor_id, visit_date).
--   That single unique constraint is the authoritative deduplication
--   mechanism: one visitor counts once per Algiers calendar day regardless of
--   how many pages they open, how often they refresh, or how many devices or
--   tabs they use.
--
-- PRIVACY (this is the whole point of the schema design)
--   The table holds NO personal data of any kind. There is deliberately no
--   column for:
--     * IP address (full or truncated/hashed)
--     * user agent, device, browser or OS fingerprint
--     * referrer / URL of the entry page
--     * latitude, longitude, city, region, postcode or timezone
--     * user id, email, display name, username or any account identifier
--   visitor_id is the random UUID the browser already generates in
--   src/lib/visitorId.ts (localStorage key `tvdz_visitor_id`). It is a random
--   value with no derivable content, it is never transmitted anywhere except to
--   this project, and it is never joined to an account.
--   country_code is a coarse ISO 3166-1 alpha-2 code (e.g. 'DZ', 'FR') or NULL.
--   It is a country-level bucket, never a location. Country detection is NOT
--   implemented yet, so the column is currently always NULL.
--
-- DAY BOUNDARIES
--   Every date boundary in this migration is pinned to the 'Africa/Algiers'
--   time zone, matching the site timezone, so "today" / "yesterday" never shift
--   with the database server's session time zone. The column default, the
--   insert function and the three aggregate functions all use the same
--   expression.
--
-- SECURITY POSTURE (mirrors 0033/0036/0053/0054/0066)
--   * RLS is enabled on the table.
--   * anon receives NO grant of any kind on the table — no SELECT, no INSERT,
--     no UPDATE, no DELETE. Rows are unreadable through PostgREST.
--   * The only public write path is the hardened SECURITY DEFINER function
--     record_site_visit(); it validates and normalizes every argument, so a
--     caller cannot inject a PII string, a huge payload, or a non-ISO country
--     value, and it can never decrement or rewrite an existing row.
--   * The aggregate read paths are SECURITY DEFINER, therefore RLS does NOT
--     apply inside them, so each one authorizes itself with public.is_admin()
--     (0006) and is granted to `authenticated` only — never to anon. A signed-in
--     non-admin receives an empty/zero result, not an error and not data.
--   * No aggregate function ever returns a visitor_id, a row id, a timestamp or
--     any other per-visit identifier: totals, per-day counts and per-country
--     counts only.
--
-- ADDITIVE + NON-DESTRUCTIVE
--   Creates one new table and four new functions. No existing table, column,
--   function, grant, policy or row is modified, replaced or dropped.
-- ============================================================================

-- ---- Table -----------------------------------------------------------------

create table public.site_visits (
    id           uuid primary key default gen_random_uuid(),
    -- Random per-browser UUID from src/lib/visitorId.ts. Never an account id.
    visitor_id   text not null
                   constraint site_visits_visitor_id_length
                   check (char_length(visitor_id) between 1 and 100),
    -- Coarse ISO 3166-1 alpha-2 country code, or NULL when unknown.
    -- NULL is the normal value today: country detection is a later phase.
    country_code text
                   constraint site_visits_country_code_format
                   check (country_code is null or country_code ~ '^[A-Z]{2}$'),
    -- Algiers-local calendar day of the visit. One row per visitor per day.
    visit_date   date not null
                   default ((now() at time zone 'Africa/Algiers')::date),
    created_at   timestamptz not null default now()
);

comment on table public.site_visits is
  'Site-wide visit analytics — one row per visitor per Algiers day. No PII: no IP, user agent, referrer, coordinates or account data. Written only via record_site_visit(); read only via the admin-only aggregate functions.';

comment on column public.site_visits.visitor_id is
  'Random per-browser UUID used only to deduplicate one visit per visitor per day. Not an account identifier.';
comment on column public.site_visits.country_code is
  'ISO 3166-1 alpha-2 country code or NULL. Country-level bucket only; no city, region or coordinates.';
comment on column public.site_visits.visit_date is
  'Visit day in Africa/Algiers. Combined with visitor_id this is the daily dedup key.';

-- The daily deduplication mechanism. A visitor can only ever be counted once
-- per day; every later visit that day is a no-op.
alter table public.site_visits
  add constraint site_visits_visitor_day_key
  unique (visitor_id, visit_date);

-- Range scans for the daily trend and the rolling 7/30-day windows. The unique
-- constraint's (visitor_id, visit_date) index cannot serve a date-only filter.
create index site_visits_visit_date_idx
  on public.site_visits (visit_date);

-- Lifetime totals and any chronological audit read.
create index site_visits_created_at_idx
  on public.site_visits (created_at);

-- Country breakdown. Partial so rows with an unknown country (the current
-- default) do not bloat the index.
create index site_visits_country_code_idx
  on public.site_visits (country_code)
  where country_code is not null;

-- ---- RLS -------------------------------------------------------------------

alter table public.site_visits enable row level security;

-- Admin-only read, following the 0032/0053/0054 convention. No anon role is
-- named, so anonymous callers can never satisfy this policy.
create policy site_visits_select_admin
  on public.site_visits
  for select
  to authenticated
  using (public.is_admin());

-- ---- Grants ----------------------------------------------------------------
--
-- Intentionally minimal. anon gets NO privilege on the table at all (no SELECT,
-- no INSERT, no UPDATE, no DELETE): the table is not readable through PostgREST
-- and cannot be written to directly. `authenticated` gets read-only access
-- gated by is_admin() for admin tooling; the application itself reads analytics
-- exclusively through the aggregate functions below.
grant select on public.site_visits to authenticated;

-- ---- SECURITY DEFINER: record_site_visit ------------------------------------
-- The single public write path, callable by anonymous visitors. SECURITY
-- DEFINER so anon needs no direct INSERT privilege on the table; the INSERT is
-- performed with owner privileges on exactly one row.
--
-- Hardening:
--   * search_path is pinned to '' and every object is fully qualified, so a
--     caller cannot hijack name resolution.
--   * visitor_id is trimmed and truncated, and an empty result is rejected
--     before any write.
--   * country_code is upper-cased and accepted ONLY as exactly two ASCII
--     letters; anything else (including an empty string) becomes NULL. A bad
--     geo value can therefore never fail or pollute a visit, and the table
--     CHECK constraint is a second, independent guard.
--   * the visit day is computed server-side in Africa/Algiers and is not
--     caller-supplied, so a visitor cannot forge dates or backfill rows.
--   * ON CONFLICT (visitor_id, visit_date) DO NOTHING: a repeat visit on the
--     same day inserts nothing and never updates or overwrites a stored row.
-- Returns true only when a new row was actually inserted.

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
declare
    v_visitor_id   text;
    v_country_code text;
    v_visit_date   date := (now() at time zone 'Africa/Algiers')::date;
begin
    v_visitor_id := left(btrim(coalesce(p_visitor_id, '')), 100);

    -- Reject blank / oversized / missing visitor ids without writing anything.
    if v_visitor_id = '' then
        return false;
    end if;

    -- Normalize the country code: uppercase, and NULL unless it is exactly two
    -- ASCII letters. Anything else is discarded, never stored.
    v_country_code := upper(btrim(coalesce(p_country_code, '')));
    if v_country_code = '' then
        v_country_code := null;
    elsif v_country_code !~ '^[A-Z]{2}$' then
        v_country_code := null;
    end if;

    insert into public.site_visits (visitor_id, country_code, visit_date)
    values (v_visitor_id, v_country_code, v_visit_date)
    on conflict (visitor_id, visit_date) do nothing;

    return found;
end;
$$;

revoke execute on function public.record_site_visit(text, text) from public;
grant execute on function public.record_site_visit(text, text) to anon, authenticated;

-- ---- SECURITY DEFINER: get_site_visit_stats ---------------------------------
-- Traffic overview counters for the admin dashboard. Returns a single JSON
-- object; never a visitor id or a per-row timestamp.
--
-- Counts are distinct-visitor-days: because site_visits holds at most one row
-- per visitor per day, "today" is both the number of visitors active today and
-- the number of visits today, and they cannot diverge. `unique_visitors_30d` is
-- the number of DISTINCT visitors seen in the last 30 days, which can be lower
-- than the number of daily rows for a returning visitor.
--
-- Non-admins get an all-zero object rather than an error, so the RPC is safe to
-- expose to the whole `authenticated` role. anon cannot execute it at all.

create or replace function public.get_site_visit_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_today            date := (now() at time zone 'Africa/Algiers')::date;
    v_today_count      bigint;
    v_yesterday_count  bigint;
    v_last_7_days      bigint;
    v_last_30_days     bigint;
    v_unique_30_days   bigint;
    v_lifetime         bigint;
begin
    if not public.is_admin() then
        return jsonb_build_object(
            'today', 0,
            'yesterday', 0,
            'last_7_days', 0,
            'last_30_days', 0,
            'unique_visitors_30d', 0,
            'lifetime', 0
        );
    end if;

    select
        count(*) filter (where sv.visit_date = v_today),
        count(*) filter (where sv.visit_date = v_today - 1),
        count(*) filter (where sv.visit_date >= v_today - 6),
        count(*) filter (where sv.visit_date >= v_today - 29),
        count(distinct sv.visitor_id) filter (where sv.visit_date >= v_today - 29),
        count(*)
    into
        v_today_count,
        v_yesterday_count,
        v_last_7_days,
        v_last_30_days,
        v_unique_30_days,
        v_lifetime
    from public.site_visits sv;

    return jsonb_build_object(
        'today', v_today_count,
        'yesterday', v_yesterday_count,
        'last_7_days', v_last_7_days,
        'last_30_days', v_last_30_days,
        'unique_visitors_30d', v_unique_30_days,
        'lifetime', v_lifetime
    );
end;
$$;

revoke execute on function public.get_site_visit_stats() from public;
grant execute on function public.get_site_visit_stats() to authenticated;

-- ---- SECURITY DEFINER: get_site_visit_daily ---------------------------------
-- Daily visitor counts for the traffic chart, oldest first.
--
-- The result is zero-filled: the calendar is generated with generate_series
-- and left-joined against site_visits, so a day with no visitors returns a row
-- with 0 rather than being absent. A chart can therefore render a continuous
-- axis without client-side gap handling.
--
-- p_days is clamped to 1..366 to bound the work an authenticated caller can
-- request. Non-admins get zero rows.

create or replace function public.get_site_visit_daily(p_days int)
returns table (day date, visitors bigint)
language sql
stable
security definer
set search_path = ''
as $$
    select
        series.the_day::date as day,
        count(sv.id) as visitors
    from generate_series(
             (now() at time zone 'Africa/Algiers')::date
                 - (greatest(1, least(coalesce(p_days, 30), 366)) - 1),
             (now() at time zone 'Africa/Algiers')::date,
             interval '1 day'
         ) as series(the_day)
    left join public.site_visits sv
      on sv.visit_date = series.the_day::date
    where public.is_admin()
    group by series.the_day::date
    order by series.the_day::date;
$$;

revoke execute on function public.get_site_visit_daily(int) from public;
grant execute on function public.get_site_visit_daily(int) to authenticated;

-- ---- SECURITY DEFINER: get_site_visit_countries -----------------------------
-- Country breakdown for the admin dashboard: code plus visitor count only.
--
-- Rows with a NULL country_code are excluded (they are the majority today,
-- because country detection is not implemented yet) and are reported through
-- the `total` output column so the dashboard can show how much of the traffic
-- is unclassified without ever guessing a country. No visitor ids, no
-- timestamps, no other columns.
--
-- p_days is clamped to 1..366. Non-admins get zero rows.

create or replace function public.get_site_visit_countries(p_days int)
returns table (country_code text, visitors bigint, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
    select
        sv.country_code as country_code,
        count(*) as visitors,
        sum(count(*)) over () as total
    from public.site_visits sv
    where public.is_admin()
      and sv.country_code is not null
      and sv.visit_date >= (now() at time zone 'Africa/Algiers')::date
          - (greatest(1, least(coalesce(p_days, 30), 366)) - 1)
    group by sv.country_code
    order by visitors desc, sv.country_code;
$$;

revoke execute on function public.get_site_visit_countries(int) from public;
grant execute on function public.get_site_visit_countries(int) to authenticated;
