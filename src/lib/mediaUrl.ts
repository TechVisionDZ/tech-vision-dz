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
//   * `resize=contain` keeps the source aspect ratio and refuses to upscale; the
//     `upscale`/`no_upscale`/`without_enlargement` options are ignored by this
//     project's endpoint (verified: byte-identical output). Every width and
//     format combination was measured against the live catalogue to be <= the
//     original size before being adopted.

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

// This Supabase project's Image Transformations endpoint does NOT preserve
// aspect ratio when only `width` is supplied: it applies the requested width
// and leaves `height` at the source's pixel value, producing a distorted image
// (verified live: a 1080x720 source with width=640 returns 640x720).
// The existing CSS containers use `object-fit: cover`, which then crops that
// distorted result and users see a zoomed/squashed image.
//
// `resize=contain` asks the endpoint to scale the whole image inside the
// requested box, so the aspect ratio is preserved on the server without the
// client ever needing the source dimensions.
//
// Why not `width` + a client-computed `height`?
//   * The public article RPC (migration 0068) returns only `bucket` +
//     `storage_path`; it exposes no width/height.
//   * `media.width` / `media.height` exist in the schema but are NULL for all
//     495 image rows, so they cannot be relied on.
//   * Deriving the ratio client-side would need either an extra origin request
//     per image or a downloaded-original byte range probe, both of which
//     defeat the egress saving this module exists to provide.
//
// `resize=contain` also never upscales: images narrower than the target width
// come back at their original size (verified: 600x600 and 596x335 were
// unchanged by width=640 and width=1200).
const TRANSFORM_RESIZE = 'contain'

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
    `?width=${width}&resize=${TRANSFORM_RESIZE}` +
    `&format=${TRANSFORM_FORMAT}&quality=${TRANSFORM_QUALITY}`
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