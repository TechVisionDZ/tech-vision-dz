-- ============================================================================
-- 0014_comments.sql
--
-- Comment threading + moderation. Comments enter as 'pending', are shown to
-- the public only once 'approved' or when the author views their own.
-- Readers can insert comments (forced pending) and view approved/own ones;
-- admins (and moderators via the admin role) moderate the status.
-- ============================================================================

create table if not exists public.comments (
    id          uuid primary key default gen_random_uuid(),
    article_id  uuid not null references public.articles (id) on delete cascade,
    author_id   uuid not null references public.profiles (id) on delete cascade,
    parent_id   uuid references public.comments (id) on delete cascade,
    body        text not null,
    status      text not null default 'pending',
    moderated_by uuid references public.profiles (id) on delete set null,
    moderated_at timestamptz,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),

    constraint comments_status_check check (status in ('pending', 'approved', 'rejected', 'deleted'))
);

create index if not exists comments_article_status_idx on public.comments (article_id, status);
create index if not exists comments_author_id_idx       on public.comments (author_id);

create trigger trg_comments_updated_at
    before update on public.comments
    for each row execute function public.set_updated_at();

alter table public.comments enable row level security;

-- Public: only approved comments are shown.
create policy "comments_select_public" on public.comments
    for select
    to anon, authenticated
    using (status = 'approved');

-- A non-admin user may see their own comments in any status (to track
-- moderation).
create policy "comments_select_own" on public.comments
    for select
    to authenticated
    using (author_id = auth.uid());

-- Insert: readers post comments, always entering moderation (status='pending').
create policy "comments_insert_user" on public.comments
    for insert
    to authenticated
    with check (author_id = auth.uid() and status = 'pending');

-- Moderation / admin: change status and manage all comments.
create policy "comments_update_admin" on public.comments
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "comments_delete_admin" on public.comments
    for delete
    to authenticated
    using (public.is_admin());

-- Admin can select any comment for the moderation queue.
create policy "comments_select_admin" on public.comments
    for select
    to authenticated
    using (public.is_admin());
