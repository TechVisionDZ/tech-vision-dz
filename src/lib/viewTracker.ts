import { incrementArticleViews } from './supabase/queries/articles'
import { getOrCreateVisitorId } from './visitorId'

// Client-side view-count guard. Combines two independent protections with the
// server-side (article_id, visitor_id) unique index:
//   1. a per-article cooldown so rapid refreshes in a short window only count
//      once, and
//   2. failure isolation — a view-tracking error must never break the page.
//
// ArticlePage renders in React StrictMode which double-invokes effects in
// development; the in-flight guard also absorbs that duplicate call.

const COOLDOWN_MS = 60_000 // 60 seconds
const PRUNE_INTERVAL = 1_000 * 60 * 30

interface TrackedArticle {
  lastTrackedAt: number
  inFlight: Promise<void> | null
}

const tracked = new Map<string, TrackedArticle>()
let lastPrunedAt = Date.now()

export function resetViewTracking(): void {
  tracked.clear()
  lastPrunedAt = Date.now()
}

function prune(): void {
  const now = Date.now()
  for (const [slug, entry] of tracked) {
    if (now - entry.lastTrackedAt > COOLDOWN_MS) {
      tracked.delete(slug)
    }
  }
  lastPrunedAt = now
}

export function trackArticleView(articleId: string, slug: string): void {
  if (!articleId) {
    return
  }
  const now = Date.now()
  if (now - lastPrunedAt > PRUNE_INTERVAL) {
    prune()
  }

  const existing = tracked.get(slug)
  const withinCooldown =
    existing !== undefined && now - existing.lastTrackedAt < COOLDOWN_MS
  const alreadyInFlight = existing?.inFlight != null

  if (withinCooldown || alreadyInFlight) {
    return
  }

  const promise = incrementArticleViews(articleId, getOrCreateVisitorId())
    .catch(() => {
      // Best-effort: a failed view count must never surface to the UI.
    })
    .finally(() => {
      const entry = tracked.get(slug)
      if (entry) {
        entry.inFlight = null
        entry.lastTrackedAt = Date.now()
      }
    })

  tracked.set(slug, { lastTrackedAt: now, inFlight: promise })
}
