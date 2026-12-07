// User profile avatar helpers.
//
// Reuses the existing public.profiles.avatar_url column (0004) and its own-row
// UPDATE policy (profiles_update_own, 0004) + the column-limited grant on
// avatar_url (0025). Avatar bytes live in the dedicated public `avatars`
// bucket (0043) whose storage.objects policies are owner-only, so a user can
// only ever write/delete objects they own.
import { supabase } from './supabase/client'

export const AVATAR_BUCKET = 'avatars'

// Mirror of the avatars bucket's allowed_mime_types in migration 0043. SVG is
// deliberately excluded (script-capable), matching the project's security model.
export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

export const MAX_AVATAR_SIZE = 2 * 1024 * 1024 // 2 MiB

export type AvatarMimeType = (typeof ALLOWED_AVATAR_MIME_TYPES)[number]

// Build the public URL of an avatar object. The avatars bucket is public (0043),
// so this needs no authentication and no signed URL.
export function getPublicAvatarUrl(storagePath: string | null): string | null {
  if (!storagePath) {
    return null
  }
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(storagePath)
  return data.publicUrl
}

// Validate a candidate avatar file client-side before any upload.
export function validateAvatarFile(file: File): string | null {
  const mime = file.type.toLowerCase()
  if (!(ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(mime)) {
    return 'ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ±Ø© Ø¨ØªÙ†Ø³ÙŠÙ‚ PNG Ø£Ùˆ JPEG Ø£Ùˆ WebP.'
  }
  if (file.size > MAX_AVATAR_SIZE) {
    return 'Ø­Ø¬Ù… Ø§Ù„ØµÙˆØ±Ø© ÙŠØ¬Ø¨ Ø£Ù„Ø§ ÙŠØªØ¬Ø§ÙˆØ² 2 Ù…ÙŠØ¬Ø§Ø¨Ø§ÙŠØª.'
  }
  return null
}

// Upload a user's avatar into their own folder inside the avatars bucket. The
// storage.objects INSERT policy (0043) is owner-only, so this can only succeed
// for the authenticated user's own session.
export async function uploadUserAvatar(
  userId: string,
  file: File,
): Promise<{ path: string }> {
  const validationError = validateAvatarFile(file)
  if (validationError) {
    throw new Error(validationError)
  }
  const ext = file.type.split('/').pop()?.toLowerCase() ?? ''
  const path = `${userId}/${crypto.randomUUID()}${ext ? `.${ext}` : ''}`
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  })
  if (error) {
    throw error
  }
  return { path }
}

// Delete an avatar object. Owner-only DELETE policy (0043).
export async function removeUserAvatar(storagePath: string): Promise<void> {
  const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([storagePath])
  if (error) {
    throw error
  }
}
