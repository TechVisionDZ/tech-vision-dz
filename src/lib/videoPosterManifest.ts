// Lookup for the real MP4 preview frames produced by
// `scripts/generate-video-thumbnails.mjs`.
//
// The generator decodes a representative frame out of every published uploaded
// video with FFmpeg and writes it to `public/media/video-thumbnails/`, together
// with the `video-thumbnails.generated.json` manifest that maps the video
// object's storage path to its poster URL. Nothing here hits the network: the
// manifest is bundled at build time and the poster is served from our own
// origin, so a card never requests the video file or a third-party image.
//
// Only same-origin paths inside the generated folder are accepted, so a stale or
// hand-edited manifest entry can never inject an external image source.
import generated from './video-thumbnails.generated.json'

const POSTERS: Record<string, string> =
  (generated as { posters?: Record<string, string> }).posters ?? {}

const POSTER_URL_RE = /^\/media\/video-thumbnails\/[A-Za-z0-9._-]+\.(?:jpe?g|png|webp)$/

export function extractedVideoPoster(
  storagePath: string | null | undefined,
): string | null {
  if (!storagePath) {
    return null
  }
  const poster = POSTERS[storagePath]
  if (typeof poster !== 'string' || !POSTER_URL_RE.test(poster)) {
    return null
  }
  return poster
}
