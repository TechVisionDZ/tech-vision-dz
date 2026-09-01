// Stable per-browser visitor identifier used to deduplicate article view
// counts. Anonymous visitors get a random UUID persisted in localStorage so a
// given device counts each article at most once (server-side unique index).
// Authenticated sessions may pass their auth UID instead; see
// incrementArticleViews.
const STORAGE_KEY = 'tvdz_visitor_id'

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') {
    return ''
  }
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY)
    if (existing) {
      return existing
    }
    const created = crypto.randomUUID()
    window.localStorage.setItem(STORAGE_KEY, created)
    return created
  } catch {
    // localStorage unavailable (private mode / disabled): fall back to an
    // in-memory id so at least this page session deduplicates client-side.
    return crypto.randomUUID()
  }
}
