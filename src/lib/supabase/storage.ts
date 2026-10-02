import { supabase } from './client'
import {
  CARD_IMAGE_WIDTH,
  buildTransformedImageUrl,
  isTransformableImagePath,
} from '../mediaUrl'

export const MEDIA_BUCKET = 'media'

// Mirror of the bucket's allowed_mime_types in migration 0041. Kept in sync so
// the admin upload picker only offers files the storage layer will accept.
export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'application/zip',
]

export type MediaKind = 'image' | 'video' | 'file'

// Build the public URL of an object in the media bucket. The bucket is public
// (see migration 0022), so this requires no authentication and no signed URL.
export function getPublicMediaUrl(
  bucket: string | null,
  storagePath: string | null,
): string | null {
  if (!bucket || !storagePath) {
    return null
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath)
  return data.publicUrl
}

// Build the URL a browser should actually download for a raster image.
//
// Returns a Supabase-transformed derivative at the requested display width when
// the object is a transformable image, and the untouched original object URL in
// every other case (videos, pdf/zip downloads, unknown or malformed paths).
// Either way the stored original is never modified, and callers that only need
// to know whether a resolvable URL exists should keep using
// `getPublicMediaUrl`.
export function getPublicImageUrl(
  bucket: string | null,
  storagePath: string | null,
  width: number = CARD_IMAGE_WIDTH,
): string | null {
  const publicUrl = getPublicMediaUrl(bucket, storagePath)
  if (!publicUrl || !storagePath || !isTransformableImagePath(storagePath)) {
    return publicUrl
  }
  return buildTransformedImageUrl(publicUrl, width)
}

// Store a file's bytes in the media bucket. The storage.objects INSERT policy
// (0022) requires the running user to be the object owner or an admin, which
// is exactly the admin session used by the admin client.
export async function uploadMediaFile(options: {
  file: File
  folder: string
}): Promise<{ path: string }> {
  const { file, folder } = options
  const name = file.name.split('.').pop()?.toLowerCase() ?? ''
  const ext = /^[a-z0-9]{1,10}$/.test(name) ? `.${name}` : ''
  const path = `${folder}/${crypto.randomUUID()}${ext}`

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  })
  if (error) {
    throw error
  }
  return { path }
}

export async function removeMediaFile(storagePath: string): Promise<void> {
  await supabase.storage.from(MEDIA_BUCKET).remove([storagePath])
}