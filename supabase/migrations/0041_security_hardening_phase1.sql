-- ============================================================================
-- 0041_security_hardening_phase1.sql
--
-- Phase 1 of the security hardening plan: three focused, additive fixes.
--
--   C1. SECURE MEDIA STORAGE UPLOADS
--       The public `media` bucket previously accepted uploads from ANY
--       authenticated user (the storage.objects INSERT policy let the
--       uploading user self-attest as "owner") with an open MIME allowlist
--       (NULL = all types). A public-read bucket plus open authenticated write
--       lets any registered user host arbitrary files on the trusted domain
--       and exhaust the storage quota.
--       Fix:
--         * storage.objects INSERT for the media bucket now requires
--           public.is_admin() only. UPDATE/DELETE stay owner-or-admin so an
--           object's owner can always clean up their own objects. Anonymous
--           readers are unaffected (the public site renders covers and
--           attachments straight from the bucket URL, so public READ must
--           stay).
--         * The bucket's allowed_mime_types is narrowed to the exact set the
--           application actually uploads: admin cover/gallery/inline images,
--           article video, and PDF/zip download blocks. Script-capable types
--           (image/svg+xml, text/html) and the catch-all
--           (application/octet-stream) are deliberately NOT allowed.
--
--   C2. AUTHORS MAY NOT MODIFY TAGS/MEDIA OF PUBLISHED ARTICLES
--       `article_media_*_author` and `article_tags_*_author` only checked
--       `is_author_of(article_id)`, so an author could re-arrange covers,
--       videos, downloads and tags on articles that were already live.
--       Mirroring the draft-only author model already enforced for articles
--       and article_translations (0011), these policies now additionally
--       require the parent article to still be status = 'draft'. Admins keep
--       their existing full control.
--
--   D1. articles.video_url / download_url MUST BE https://
--       Mirrors the social_links_url_https_check convention (0026). Any
--       already-stored value that is not https:// is explicitly NULLed first
--       (not silently deleted — only those cells change, no rows are removed)
--       so the CHECK can be added without failing on legacy data.
--
-- SAFE ON AN ALREADY-DEPLOYED DATABASE:
--   * Only the policies this file re-creates are dropped; every other policy
--     and grant is untouched.
--   * The bucket is updated in place; no objects are moved or deleted.
--   * Fresh-applied databases get exactly the same end state (0022's
--     media_storage_insert_owner_or_admin is dropped, then redefined).
-- ============================================================================

-- ============================================================================
-- C1. Media storage: admin-only uploads + strict MIME allowlist
-- ============================================================================

-- Supabase Storage sets storage.objects.owner_id to the uploading user, so the
-- old INSERT policy allowed every authenticated user to self-own and upload.
-- Require an actual admin for any new object in the media bucket.
drop policy if exists "media_storage_insert_owner_or_admin" on storage.objects;

create policy "media_storage_insert_admin"
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'media'
    and public.is_admin()
);

-- Narrow the MIME allowlist to the types genuinely required by the app:
-- images (covers/gallery/inline), mp4/webm video, and PDF/zip downloads.
-- image/gif, image/svg+xml, text/html and application/octet-stream are
-- excluded by design.
update storage.buckets
set allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'video/mp4',
    'video/webm',
    'application/pdf',
    'application/zip'
]
where id = 'media';

-- ============================================================================
-- C2. Draft-only author control over article media and tags
-- ============================================================================

-- ---- article_media: authors need a DRAFT parent article ---------------------
drop policy if exists "article_media_insert_author" on public.article_media;
create policy "article_media_insert_author" on public.article_media
    for insert
    to authenticated
    with check (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

drop policy if exists "article_media_update_author" on public.article_media;
create policy "article_media_update_author" on public.article_media
    for update
    to authenticated
    using (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    )
    with check (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

drop policy if exists "article_media_delete_author" on public.article_media;
create policy "article_media_delete_author" on public.article_media
    for delete
    to authenticated
    using (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

-- ---- article_tags: same draft-only rule for the author branch ----------------
drop policy if exists "article_tags_insert_author" on public.article_tags;
create policy "article_tags_insert_author" on public.article_tags
    for insert
    to authenticated
    with check (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

drop policy if exists "article_tags_delete_author" on public.article_tags;
create policy "article_tags_delete_author" on public.article_tags
    for delete
    to authenticated
    using (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

-- ============================================================================
-- D1. Enforce https:// on articles.video_url and articles.download_url
-- ============================================================================

-- Explicitly clear any non-HTTPS values that may already be stored (columns
-- were added in 0039; a non-HTTPS value would be a broken download link or an
-- unsafe scheme, so NULLing the cell is the safe remediation — never delete
-- the article row). No-op on a clean database.
update public.articles
   set video_url = null
 where video_url is not null
   and video_url !~ '^https:\/\/';

update public.articles
   set download_url = null
 where download_url is not null
   and download_url !~ '^https:\/\/';

-- Mirror the social_links URL convention (0026): NULL is allowed, any stored
-- value must be an https:// URL.
alter table public.articles
    add constraint articles_video_url_https_check
        check (video_url is null or video_url ~ '^https:\/\/');

alter table public.articles
    add constraint articles_download_url_https_check
        check (download_url is null or download_url ~ '^https:\/\/');