import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// After the page title has been written by the route's own usePageMeta effect,
// move focus to the main landmark and read the new page title through a polite
// live region. Both are the standard SPA equivalent of a full page load, and
// neither steals focus visually (programmatic focus does not trigger
// :focus-visible) or scrolls the page.
const ANNOUNCEMENT_DELAY_MS = 120

export function RouteAnnouncer() {
  const { pathname, search } = useLocation()
  const routeKey = `${pathname}${search}`
  const lastAnnounced = useRef(routeKey)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (routeKey === lastAnnounced.current) {
      return
    }
    lastAnnounced.current = routeKey

    const timer = window.setTimeout(() => {
      const main = document.getElementById('main')
      if (main) {
        main.focus({ preventScroll: true })
      }
      const title = document.title.trim()
      if (title) {
        setMessage(title)
      }
    }, ANNOUNCEMENT_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [routeKey])

  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  )
}
