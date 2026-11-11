import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

interface UsePagedListOptions {
  resetOn?: readonly unknown[]
}

function readPage(searchParams: URLSearchParams): number {
  const raw = searchParams.get('page')
  if (!raw) return 1
  const parsed = Number.parseInt(raw, 10)
  if (Number.isNaN(parsed) || parsed < 1) return 1
  return parsed
}

// URL-bound pagination state. `page` is read from ?page= (default 1), setPage
// writes it back (removing the param entirely on page 1 so page-1 URLs stay
// clean), and every page change scrolls back to the top since the app has no
// ScrollRestoration. When a `resetOn` dependency changes (e.g. a new
// category/tag slug or search query), the page is reset to 1 immediately.
export function usePagedList(options: UsePagedListOptions = {}): {
  page: number
  setPage: (page: number) => void
} {
  const [searchParams, setSearchParams] = useSearchParams()
  const serializedReset = JSON.stringify(options.resetOn ?? [])
  const [lastReset, setLastReset] = useState(serializedReset)
  if (lastReset !== serializedReset && !searchParams.has('page')) {
    setLastReset(serializedReset)
  }
  const needsReset = lastReset !== serializedReset

  useEffect(() => {
    if (!needsReset) return
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('page')
      return next
    })
  }, [needsReset, serializedReset, setSearchParams])

  const setPage = useCallback(
    (nextPage: number) => {
      const target = Math.max(1, nextPage)
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (target === 1) {
          next.delete('page')
        } else {
          next.set('page', String(target))
        }
        return next
      })
    },
    [setSearchParams],
  )

  const page = needsReset ? 1 : readPage(searchParams)
  const previousPage = useRef(page)

  // Only a page *change* jumps to the top: on mount the router's scroll
  // restoration decides where to land (back/forward must keep its offset).
  useEffect(() => {
    if (previousPage.current === page) {
      return
    }
    previousPage.current = page
    window.scrollTo(0, 0)
  }, [page])

  return { page, setPage }
}