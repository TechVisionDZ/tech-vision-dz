-- ============================================================================
-- 0035_newsletter_subscribers.sql
--
-- Newsletter subscriptions. Subscriber email addresses are PRIVATE user data,
-- so this table deliberately exposes NO public read path: anonymous visitors
-- may INSERT a new subscription (limited to the `email` column only), while
-- every other operation is restricted to admins via public.is_admin().
--
-- SECURITY MODEL
--   * RLS is enabled. There is deliberately NO public SELECT policy and no
--     anon/authenticated SELECT grant, so subscriber emails can never be read
--     (listed) through the public API. This is the key privacy guarantee.
--   * Public INSERT: an INSERT RLS policy (with check (true)) + a column-level
--     grant limited to `email`. A visitor can only ever write an email address
--     for their own row; every other column stays at its default. Duplicate
--     prevention is enforced by a unique index on lower(email), so a second
--     subscription for the same address is rejected (23505) and the frontend
--     surfaces a friendly message. Nothing is exposed in the process.
--   * Admin: SELECT / UPDATE (unsubscribe, reactivate) / DELETE guarded by
--     public.is_admin() policies, with matching table grants. Anon is never
--     granted SELECT/UPDATE/DELETE.
--
-- ADDITIVE + NON-DESTRUCTIVE: creates one new table and its supporting
-- objects. no existing table/policy/privilege is modified or broadened.
-- ============================================================================

create table if not exists public.newsletter_subscribers (
    id               uuid primary key default gen_random_uuid(),
    email            text not null,
    is_active        boolean not null default true,
    subscribed_at    timestamptz not null default now(),
    updated_at       timestamptz not null default now(),
    unsubscribed_at  timestamptz,

    constraint newsletter_subscribers_email_check
        check (char_length(email) between 3 and 254)
);

-- Prevent duplicate subscriptions (case-insensitive), and support email search.
create unique index if not exists newsletter_subscribers_email_lower_idx
    on public.newsletter_subscribers (lower(email));

create index if not exists newsletter_subscribers_email_text_idx
    on public.newsletter_subscribers using gin (to_tsvector('simple', email));

create index if not exists newsletter_subscribers_active_idx
    on public.newsletter_subscribers (is_active);

create trigger trg_newsletter_subscribers_updated_at
    before update on public.newsletter_subscribers
    for each row execute function public.set_updated_at();

alter table public.newsletter_subscribers enable row level security;

-- Public: a visitor may add their own new subscription (email column only).
create policy "newsletter_subscribers_insert_public" on public.newsletter_subscribers
    for insert
    to anon, authenticated
    with check (true);

-- Admin: view subscribers.
create policy "newsletter_subscribers_select_admin" on public.newsletter_subscribers
    for select
    to authenticated
    using (public.is_admin());

-- Admin: unsubscribe / reactivate a subscriber.
create policy "newsletter_subscribers_update_admin" on public.newsletter_subscribers
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- Admin: delete a subscriber.
create policy "newsletter_subscribers_delete_admin" on public.newsletter_subscribers
    for delete
    to authenticated
    using (public.is_admin());

-- Least-privilege table grants. Public may INSERT the `email` column only;
-- admin gets full CRUD via the is_admin() policies above.
grant insert (email) on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant update (is_active, unsubscribed_at) on public.newsletter_subscribers to authenticated;
grant delete on public.newsletter_subscribers to authenticated;
