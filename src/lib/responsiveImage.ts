import { resizeTransformedImageUrl } from './mediaUrl'

// Width ladders for the two places article artwork is rendered. They are fed to
// the same Supabase Image Transformations endpoint the single-size URLs already
// use (`resize=contain`, WebP q70), so a browser downloads exactly one
// derivative at the width its layout needs instead of a fixed 640/1200px file.
//
// The ladder stops at the widest width the site ever renders a cover at. The
// endpoint never upscales, so asking for more would only produce descriptors
// that overstate the real pixel width.
export const CARD_IMAGE_SRCSET_WIDTHS = [320, 480, 640, 960] as const
export const COVER_IMAGE_SRCSET_WIDTHS = [480, 768, 1024, 1200] as const

const WIDTH_PARAM_RE = /[?&]width=(\d+)/

// Build a `srcset` value from an already transformed derivative URL.
//
// Returns undefined when the URL is not a Supabase render URL (data: URI
// placeholders, external hosts, untransformed originals): those all collapse to
// the same candidate, and a one-candidate srcset carries no information. The
// caller then falls back to a plain `src`, exactly as before.
export function buildImageSrcSet(
  url: string,
  widths: readonly number[],
): string | undefined {
  if (!url || !url.includes('/render/image/')) {
    return undefined
  }
  const seen = new Set<string>()
  const candidates: string[] = []
  for (const width of widths) {
    const candidate = resizeTransformedImageUrl(url, width)
    if (seen.has(candidate)) {
      continue
    }
    const match = WIDTH_PARAM_RE.exec(candidate)
    if (!match) {
      continue
    }
    seen.add(candidate)
    candidates.push(`${candidate} ${match[1]}w`)
  }
  return candidates.length > 0 ? candidates.join(', ') : undefined
}
