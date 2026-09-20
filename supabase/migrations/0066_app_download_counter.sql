-- ============================================================================
-- Migration 0066: App Download Counter
-- ============================================================================
-- Adds a minimal, race-safe download counter for the official TECH VISION DZ
-- Android APK (the /app landing page).
--
--   - app_download_stats: single-row-per-app table holding one counter.
--   - RLS: anonymous/authenticated may READ the total (so /app can display it),
--     but there is NO public INSERT/UPDATE/DELETE policy and no DML grant to
--     anon/authenticated — the total can never be set through REST.
--   - The total is only ever increased through the SECURITY DEFINER function
--     increment_app_download_count(), which performs a single atomic UPDATE
--     (download_count = download_count + 1). That row-level lock makes
--     concurrent downloads safe: N simultaneous downloads always yield
--     N + N on the counter, never overwriting each other.
--   - The row is seeded with 0 via ON CONFLICT DO NOTHING (no invented count
--     and no production data touched).
-- ============================================================================

-- ---- Table ------------------------------------------------------------------

create table public.app_download_stats (
  app_key        text primary key
                   constraint app_download_stats_app_key_allowlist
                   check (app_key = 'tech-vision-dz-android'),
  download_count integer not null default 0
                   constraint app_download_stats_count_non_negative
                   check (download_count >= 0),
  updated_at     timestamptz not null default now()
);

comment on table public.app_download_stats
  is 'TECH VISION DZ app download counter — single row per app key. Written only via increment_app_download_count().';

-- Seed exactly one row at 0. ON CONFLICT DO NOTHING never clobbers data.
insert into public.app_download_stats (app_key, download_count)
values ('tech-vision-dz-android', 0)
on conflict (app_key) do nothing;

-- ---- RLS --------------------------------------------------------------------

alter table public.app_download_stats enable row level security;

-- Public read so /app can display the total. No INSERT/UPDATE/DELETE policies
-- exist below — anonymous/authenticated can never alter the counter via REST.
create policy app_download_stats_select_public
  on public.app_download_stats
  for select
  to anon, authenticated
  using (true);

-- ---- Grants -----------------------------------------------------------------

-- Read-only for public roles; DML grants stay with service_role/postgres only.
grant select on public.app_download_stats to anon, authenticated;

-- ---- SECURITY DEFINER: increment_app_download_count -------------------------
-- The only public write path for the counter. Adds exactly 1 to the official
-- Android app's total atomically and returns the new count. Self-heals the
-- seeded row if it was ever removed (re-creates it at 0). Never raises.

create or replace function public.increment_app_download_count()
returns integer
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.app_download_stats (app_key, download_count)
  values ('tech-vision-dz-android', 0)
  on conflict (app_key) do nothing;

  update public.app_download_stats
  set download_count = download_count + 1,
      updated_at = now()
  where app_key = 'tech-vision-dz-android'
  returning download_count into v_count;

  return v_count;
end;
$$;

revoke execute on function public.increment_app_download_count() from public;
grant execute on function public.increment_app_download_count() to anon, authenticated;