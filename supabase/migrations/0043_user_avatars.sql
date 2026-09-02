-- ============================================================================
-- 0043_user_avatars.sql
--
-- User profile avatars: reuses the existing public.profiles.avatar_url column
-- (0004) and its existing own-row UPDATE policy (profiles_update_own, 0004) plus
-- the column-limited UPDATE grant on avatar_url (0025). No table changes are
-- needed for the profile field.
--
-- The only addition here is a dedicated Storage bucket for user avatars.
--
-- WHY A NEW BUCKET (and not the "media" bucket)?
--   Phase 1 hardening (0041) made the public `media` bucket ADMIN-ONLY for
--   uploads with a strict MIME allowlist, so ordinary (reader) users cannot
--   upload there. Avatars must be uploadable by their OWN normal user, so they
--   need a separate bucket with owner-only policies. The `media` bucket and its
--   admin-only INSERT policy (media_storage_insert_admin) are left completely
--   untouched — this file does NOT grant normal users any admin media access,
--   and it does NOT weaken the existing media/storage policies.
--
-- Bucket design:
--   * PUBLIC read  — avatar <img> tags render straight from the bucket URL on
--     the public account/comment surfaces, same trade-off as the media bucket.
--   * owner-only write — a user may insert/update/delete ONLY their own
--     objects (auth.uid()::text = owner_id). Supabase Storage sets owner_id to
--     the authenticated uploading user.
--   * file_size_limit 2 MiB, allowed_mime_types limited to jpeg/png/webp.
--     image/svg+xml (script-capable) is deliberately EXCLUDED, matching the
--     existing security model (0041 excludes it from the media allowlist).
--
-- TYPE NOTE (matches 0022): storage.objects.owner_id is `text` while
-- auth.uid() is `uuid`, so every ownership check casts explicitly.
-- ============================================================================

-- ---- avatars Storage bucket ------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'avatars',
    'avatars',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

-- ---- storage.objects RLS (owner-only) --------------------------------------
create policy "avatars_storage_insert_owner"
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'avatars'
    and auth.uid()::text = owner_id
);

create policy "avatars_storage_update_owner"
on storage.objects
for update
to authenticated
using (
    bucket_id = 'avatars'
    and auth.uid()::text = owner_id
)
with check (
    bucket_id = 'avatars'
    and auth.uid()::text = owner_id
);

create policy "avatars_storage_delete_owner"
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'avatars'
    and auth.uid()::text = owner_id
);
