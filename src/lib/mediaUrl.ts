// Pure URL helpers for Supabase Storage media.
//
// These functions are deliberately dependency-free (no Supabase client import) so
// they can be used from the placeholder/fallback path and from modules that tests
// already stub out `lib/supabase/storage`.
//
// Transformations use Supabase's Image Transformations endpoint, which rewrites
// the path segment `/storage/v1/object/public/` to `/storage/v1/render/image/public/`
// and takes its options as query parameters. The returned object is a resized,
// re-encoded derivative — the stored original is never modified.
//
// Safety rules enforced here:
//   * Only raster image extensions are ever transformed. Videos (mp4/webm) and
//     downloads (pdf/zip) keep their original object URL, because the render
//     endpoint would fail on them.
//   * Any URL that does not match the exact expected shape is returned
//     unchanged, so placeholders (data: URIs), external URLs and legacy
//     objects keep working exactly as before.
//   * The `upscale`/`no_upscale` options are not supported by this project's
//   Supabase configuration (verified: byte-identical output), so every width
//     and format combination below was measured to be <= the original size
//     across the live catalogue before being adopted.

const OBJECT_PUBLIC_SEGMENT = '/storage/v1/object/public/'
const RENDER_IMAGE_SEGMENT = '/storage/v1/render/image/public/'

// Display widths. 640px serves listing cards and gallery thumbnails; 1200px
// serves the single main cover on an article page.
export const CARD_IMAGE_WIDTH = 640
export const COVER_IMAGE_WIDTH = 1200

// Re-encode to WebP at q70. Measured across the live cover catalogue this was
// the only combination that never increased the byte size of any object.
const TRANSFORM_FORMAT = 'webp'
const TRANSFORM_QUALITY = 70

// The media bucket's allowed_mime_types (migration 0041) allow exactly
// jpeg/png/webp/avif, mp4/webm and pdf/zip, and both upload paths derive the
// stored extension from the original filename. Anything outside the raster set
// is therefore a video or a download and must not be transformed.
//
// The public article RPC (migration 0068) returns only `bucket` +
// `storage_path`, so the extension is the only transformability signal
// available to the browser.
const TRANSFORMABLE_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif'])

export function isTransformableImagePath(
  storagePath: string | null | undefined,
): boolean {
  if (!storagePath) {
    return false
  }
  const name = storagePath.split('/').pop() ?? ''
  const dot = name.lastIndexOf('.')
  if (dot <= 0) {
    return false
  }
  return TRANSFORMABLE_IMAGE_EXTENSIONS.has(name.slice(dot + 1).toLowerCase())
}

function isUsableWidth(width: number): boolean {
  return Number.isFinite(width) && width > 0 && Math.floor(width) === width
}

// Rewrite a Supabase public object URL into its transformed variant.
// Returns the input unchanged whenever transforming it is not provably safe:
// non-raster paths, non-Supabase hosts, URLs that already carry a query string
// and URLs that are already transformed. Callers therefore cannot accidentally
// point a video, a download or a placeholder at the render endpoint.
export function buildTransformedImageUrl(publicUrl: string, width: number): string {
  if (!publicUrl || !isUsableWidth(width)) {
    return publicUrl
  }
  if (!isTransformableImagePath(publicUrl)) {
    return publicUrl
  }
  if (!publicUrl.includes(OBJECT_PUBLIC_SEGMENT) || publicUrl.includes('?')) {
    return publicUrl
  }
  return (
    `${publicUrl.replace(OBJECT_PUBLIC_SEGMENT, RENDER_IMAGE_SEGMENT)}` +
    `?width=${width}&format=${TRANSFORM_FORMAT}&quality=${TRANSFORM_QUALITY}`
  )
}

// Swap only the width of a URL this module produced. Non-transformed URLs
// (data: URI placeholders, external hosts) pass through untouched.
export function resizeTransformedImageUrl(url: string, width: number): string {
  if (!url || !isUsableWidth(width) || !url.includes(RENDER_IMAGE_SEGMENT)) {
    return url
  }
  return url.replace(/([?&]width=)\d+/, `$1${width}`)
}

// Recover the untransformed object URL so a failed transform can fall back to
// the original bytes, which is the behaviour the site had before transforms
// existed.
export function toOriginalObjectUrl(url: string): string {
  if (!url || !url.includes(RENDER_IMAGE_SEGMENT)) {
    return url
  }
  const base = url.split('?')[0]
  return base.replace(RENDER_IMAGE_SEGMENT, OBJECT_PUBLIC_SEGMENT)
}