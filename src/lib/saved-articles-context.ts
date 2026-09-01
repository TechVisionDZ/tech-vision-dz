import { createContext, useContext } from 'react'

// Shared saved-articles state: the current user's set of saved article ids and
// a toggle helper. The provider (SavedArticlesProvider) hydrates this from the
// server; authorization is enforced by RLS on saved_articles, so this state is
// for UI only and must never be treated as a security boundary.

export interface SavedArticlesValue {
  savedIds: Set<string>
  loaded: boolean
  isSaved: (articleId: string) => boolean
  toggle: (articleId: string) => Promise<boolean>
}

export const SavedArticlesContext = createContext<SavedArticlesValue>({
  savedIds: new Set<string>(),
  loaded: false,
  isSaved: () => false,
  toggle: async () => false,
})

export function useSavedArticles(): SavedArticlesValue {
  return useContext(SavedArticlesContext)
}
