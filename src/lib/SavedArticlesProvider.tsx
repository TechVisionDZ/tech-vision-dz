import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth-context'
import { SavedArticlesContext, type SavedArticlesValue } from './saved-articles-context'
import {
  getSavedArticleIds,
  saveArticle,
  unsaveArticle,
} from './supabase/queries/savedArticles'

// Provides the current user's saved-article id set and toggle helpers. The
// actual authorization is enforced server-side by RLS on saved_articles; this
// only mirrors state for the UI and must never be treated as a security gate.
export function SavedArticlesProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      if (!session?.user?.id) {
        if (active) {
          setSavedIds(new Set())
          setLoaded(true)
        }
        return
      }
      setLoaded(false)
      const ids = await getSavedArticleIds()
      if (!active) return
      setSavedIds(new Set(ids))
      setLoaded(true)
    }
    void load()
    return () => {
      active = false
    }
  }, [session?.user?.id])

  const value: SavedArticlesValue = {
    savedIds,
    loaded,
    isSaved: (articleId) => savedIds.has(articleId),
    toggle: async (articleId) => {
      const currently = savedIds.has(articleId)
      const next = new Set(savedIds)
      if (currently) {
        next.delete(articleId)
      } else {
        next.add(articleId)
      }
      // Optimistic update, rolled back on failure (server RLS is authoritative).
      setSavedIds(next)
      const ok = currently
        ? await unsaveArticle(articleId)
        : await saveArticle(articleId)
      if (!ok) {
        setSavedIds(new Set(savedIds))
        return false
      }
      return true
    },
  }

  return (
    <SavedArticlesContext.Provider value={value}>
      {children}
    </SavedArticlesContext.Provider>
  )
}
