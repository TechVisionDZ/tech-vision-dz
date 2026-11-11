import { useEffect, useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Scroll positions are kept per history entry (`location.key`), in memory only:
// they are a per-session navigation aid, not persisted state.
const positions = new Map<string, number>()

// React Router renders a route synchronously, but the list/article data it needs
// arrives afterwards, so the document can still be shorter than the saved offset
// for a while. Retry for up to two seconds instead of guessing a fixed delay.
const RESTORE_BUDGET_MS = 2000
const RESTORE_STEP_MS = 50

function restorePosition(target: number): void {
  const startedAt = performance.now()
  const step = () => {
    window.scrollTo(0, target)
    if (Math.abs(window.scrollY - target) <= 1) {
      return
    }
    if (performance.now() - startedAt < RESTORE_BUDGET_MS) {
      window.setTimeout(step, RESTORE_STEP_MS)
    }
  }
  step()
}

/**
 * SPA scroll behaviour:
 *   * a new navigation (PUSH/REPLACE) starts at the top of the page,
 *   * back/forward (POP) returns to the offset that entry was left at,
 *   * in-page `#hash` links keep the browser's own anchor scroll.
 *
 * `history.scrollRestoration` is switched to "manual" so the browser does not
 * add a competing restore on top of the router-driven one.
 */
export function useScrollRestoration(): void {
  const location = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) {
      return
    }
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = previous
    }
  }, [])

  // Record where the entry we are leaving was scrolled to. This layout cleanup
  // runs before the next entry's effect, so it still sees the outgoing offset
  // (including pages the visitor never scrolled, which stay at 0).
  useLayoutEffect(() => {
    const key = location.key
    return () => {
      positions.set(key, window.scrollY)
    }
  }, [location.key])

  useLayoutEffect(() => {
    if (location.hash) {
      return
    }
    if (navigationType === 'POP') {
      const saved = positions.get(location.key)
      if (saved !== undefined) {
        // A saved 0 is meaningful: the entry was left at the top, so returning
        // to it must clear the offset inherited from the page we came from.
        restorePosition(saved)
      }
      return
    }
    window.scrollTo(0, 0)
  }, [location.key, navigationType, location.hash])
}
