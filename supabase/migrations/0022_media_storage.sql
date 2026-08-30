-- ============================================================================
-- 0022_media_storage.sql
--
-- Phase E — Media & Cover Management: connect the media registry (0013) to
-- Supabase Storage.
--
--   1. Create a PUBLIC-read Storage bucket "media". The bytes are readable by
--      anyone (anonymous): the public site renders covers/attachments from that
--      URL directly. Only authenticated admins/owners may WRITE objects.
--
--      NOTE (trade-off): because the bucket is public, an object URL is
--      readable even if the media row is not yet attached to a published
--      article (draft covers etc.). The media TABLE keeps protecting draft
--      metadata via RLS (select only for published-article media); object URLs
--      are unlisted rather than access-controlled. Signed URLs would require
--      the service-role key, which must never reach the frontend, so a public
--      read bucket is the only safe client-only option.
--
--   2. storage.objects RLS policies: INSERT/UPDATE/DELETE by the object owner
--      (auth.uid()) or an admin (public.is_admin()). Supabase Storage sets the
--      object owner to the uploading authenticated user, so the client uploads
--      via the publishable key + the user's session — no service-role key.
--
--      TYPE NOTE: in this project (storage server v1.71.0) the column is
--      `storage.objects.owner_id text`, while `auth.uid()` returns `uuid`.
--      Comparing them directly fails with SQLSTATE 42883
--      ("operator does not exist: uuid = text"), so every ownership check
--      casts the uid explicitly: `auth.uid()::text = owner_id`. This matches
--      the actual column type; no implicit cast between uuid and text exists.
--
--   3. GRANT the write privileges on public.media / public.article_media that
--      the admin write flows (uploadMedia, deleteMedia, cover assignment) were
--      missing. Existing RLS policies (0013) restrict these to admins and to
--      uploaders managing their own rows, so the grants cannot widen access.
-- ============================================================================

-- ---- Storage bucket --------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'media',
    'media',
    true,
    52428800,
    null
)
on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

-- ---- storage.objects RLS ---------------------------------------------------
create policy "media_storage_insert_owner_or_admin"
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'media'
    and (public.is_admin() or auth.uid()::text = owner_id)
);

create policy "media_storage_update_owner_or_admin"
on storage.objects
for update
to authenticated
using (
    bucket_id = 'media'
    and (public.is_admin() or auth.uid()::text = owner_id)
)
with check (
    bucket_id = 'media'
    and (public.is_admin() or auth.uid()::text = owner_id)
);

create policy "media_storage_delete_owner_or_admin"
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'media'
    and (public.is_admin() or auth.uid()::text = owner_id)
);

-- ---- Table grants for the admin write flows ---------------------------------
-- RLS still enforces the actual authorization (0013): admins full control,
-- uploaders manage their own rows, anon gets nothing.
grant insert, update, delete on public.media to authenticated;
grant insert, update, delete on public.article_media to authenticated;