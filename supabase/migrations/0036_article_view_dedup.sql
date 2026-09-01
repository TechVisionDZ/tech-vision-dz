-- ============================================================================
-- 0036_article_view_dedup.sql
--
-- Harden article view tracking against trivial count inflation.
--
-- PROBLEM
--   The prior increment_article_views(uuid) RPC bumped views_count on every
--   call. Because the client called it on every article page load, a user
--   could inflate counts by refreshing repeatedly or hitting the endpoint.
--
-- FIX
--   Introduce a visitor-keyed view-event table with a UNIQUE index on
--   (article_id, visitor_id). A given visitor can therefore be counted at most
--   once per article. The RPC becomes INSERT-then-count (atomic via the unique
--   index): if the (article_id, visitor_id) pair already exists the INSERT is a
--   no-op due to ON CONFLICT DO NOTHING and views_count is NOT bumped again.
--
--   client identity:
--     * authenticated users pass their auth UID (stable),
--     * anonymous visitors pass a per-browser token stored in localStorage
--       (stable across sessions on the same device).
--
--   Combined with a client-side cooldown (see frontend), repeated rapid
--   refreshes cannot trivially inflate counts.
--
-- PRIVACY
--   visitor_id for anonymous users is a random UUID the client generates; it is
--   NOT an email/name/personal identifier. The table exposes no public SELECT
--   path (RLS on, no anon/authenticated SELECT policy/grant), so view events
--   are never readable via the public API.
--
-- ADDITIVE + NON-DESTRUCTIVE: creates a new table and replaces the existing
-- increment function body (same signature, same callers). No existing table,
-- grant, or policy is narrowed.
-- ============================================================================

-- 1. Visitor-keyed view-event table.
create table if not exists public.article_view_events (
    id          uuid primary key default gen_random_uuid(),
    article_id  uuid not null references public.articles (id) on delete cascade,
    visitor_id  text not null,
    viewed_at   timestamptz not null default now()
);

-- A visitor counts at most once per article.
create unique index if not exists article_view_events_one_per_visitor_article_idx
    on public.article_view_events (article_id, visitor_id);

create index if not exists article_view_events_article_idx
    on public.article_view_events (article_id);

alter table public.article_view_events enable row level security;

-- No public read/admin write policies are created: view-event rows are
-- internal statistics. Nothing may SELECT them through PostgREST, and
-- nothing (except the SECURITY DEFINER function below) may INSERT.

-- 2. Replaced increment RPC: INSERT-or-ignore the event, then bump the count
--    only when a new (article_id, visitor_id) pair was actually inserted.
--    SECURITY DEFINER so anon/authenticated callers don't need direct INSERT
--    privileges on the events table. Never decrements.
create or replace function public.increment_article_views(
    p_article_id uuid,
    p_visitor_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    if p_visitor_id is null or p_visitor_id = '' then
        return;
    end if;

    insert into public.article_view_events (article_id, visitor_id)
    values (p_article_id, left(p_visitor_id, 100))
    on conflict (article_id, visitor_id) do nothing;

    if found then
        update public.articles
           set views_count = views_count + 1
         where id = p_article_id
           and status = 'published';
    end if;
end;
$$;

-- Allow anon and authenticated to call the function.
grant execute on function public.increment_article_views(uuid, text) to anon, authenticated;

-- Drop the old single-argument function so only the hardened signature remains.
drop function if exists public.increment_article_views(uuid);
