-- ============================================================================
-- 0013_media.sql
--
-- Generic, storage-agnostic media registry. One table represents images,
-- videos, and downloadable files (programs/apps/attachments) via the `type`
-- discriminator — no separate per-type tables unless a concrete need arises.
--
-- Supabase Storage integration is FUTURE: this table stores metadata plus an
-- opaque storage_path/bucket pointer. The bytes themselves will live in a
-- Storage bucket later. No storage dependency is introduced now.
--
-- ORDER NOTE: both tables are created before any policy that references the
-- other table, because CREATE POLICY validates referenced relations.
-- ============================================================================

-- ============================================================================
-- media
-- ============================================================================
create table if not exists public.media (
    id              uuid primary key default gen_random_uuid(),
    type            text not null default 'image',
    original_name   text,
    mime_type       text,
    extension       text,
    width           integer,
    height          integer,
    duration_seconds integer,
    size_bytes      bigint,
    storage_path    text,
    bucket          text,
    alt_text        text,
    uploaded_by     uuid references public.profiles (id) on delete set null,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),

    constraint media_type_check check (type in ('image', 'video', 'file'))
);

comment on column public.media.type is
    'Discriminator: image | video | file (downloadable programs/apps/attachments).';
comment on column public.media.storage_path is
    'Future Supabase Storage object key. Actual bytes are stored in a Storage '
    'bucket; this column is populated when Storage integration is enabled.';

create index if not exists media_type_idx        on public.media (type);
create index if not exists media_bucket_path_idx on public.media (bucket, storage_path);
create index if not exists media_uploaded_by_idx on public.media (uploaded_by);

create trigger trg_media_updated_at
    before update on public.media
    for each row execute function public.set_updated_at();

-- ============================================================================
-- article_media (positioned media attached to an article)
-- ============================================================================
create table if not exists public.article_media (
    article_id uuid not null references public.articles (id) on delete cascade,
    media_id   uuid not null references public.media (id) on delete cascade,
    role       text not null default 'inline',
    sort_order integer not null default 0,
    caption    text,
    created_at timestamptz not null default now(),

    primary key (article_id, media_id),

    constraint article_media_role_check check (role in ('cover', 'inline', 'gallery', 'video', 'download', 'attachment'))
);

-- At most one COVER per article.
create unique index if not exists article_media_one_cover_idx
    on public.article_media (article_id)
    where role = 'cover';

comment on index public.article_media_one_cover_idx is
    'Partial unique index: an article may have at most one cover image.';

create index if not exists article_media_article_id_idx on public.article_media (article_id);
create index if not exists article_media_media_id_idx   on public.article_media (media_id);

-- ============================================================================
-- RLS: media
-- ============================================================================
alter table public.media enable row level security;

-- Public: media referenced by a PUBLISHED article is visible. Draft media is
-- not exposed.
create policy "media_select_public" on public.media
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.article_media am
            join public.articles a on a.id = am.article_id
            where am.media_id = id
              and a.status = 'published'
        )
    );

-- Uploader may manage their own uploaded media.
create policy "media_select_uploader" on public.media
    for select
    to authenticated
    using (uploaded_by = auth.uid());

create policy "media_insert_uploader" on public.media
    for insert
    to authenticated
    with check (uploaded_by = auth.uid());

create policy "media_update_uploader" on public.media
    for update
    to authenticated
    using (uploaded_by = auth.uid())
    with check (uploaded_by = auth.uid());

create policy "media_delete_uploader" on public.media
    for delete
    to authenticated
    using (uploaded_by = auth.uid());

-- Admin full control.
create policy "media_select_admin" on public.media
    for select
    to authenticated
    using (public.is_admin());

create policy "media_insert_admin" on public.media
    for insert
    to authenticated
    with check (public.is_admin());

create policy "media_update_admin" on public.media
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "media_delete_admin" on public.media
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- RLS: article_media
-- ============================================================================
alter table public.article_media enable row level security;

-- Authors manage media links on their own drafts; admins manage all.
create policy "article_media_insert_author" on public.article_media
    for insert
    to authenticated
    with check (public.is_admin() or public.is_author_of(article_id));

create policy "article_media_update_author" on public.article_media
    for update
    to authenticated
    using (public.is_admin() or public.is_author_of(article_id))
    with check (public.is_admin() or public.is_author_of(article_id));

create policy "article_media_delete_author" on public.article_media
    for delete
    to authenticated
    using (public.is_admin() or public.is_author_of(article_id));

create policy "article_media_select_admin" on public.article_media
    for select
    to authenticated
    using (public.is_admin());
