import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { getVisitorCountryCode } from '../lib/country'
import { recordSiteVisit } from '../lib/supabase/queries/analytics'

export function SiteVisitTracker() {
  const location = useLocation()
  const lastKeyRef = useRef('')

  useEffect(() => {
    const path = `${location.pathname}${location.search || ''}`.slice(0, 300)
    const key = path
    if (lastKeyRef.current === key) return
    lastKeyRef.current = key
    void (async () => {
      const country = await getVisitorCountryCode()
      await recordSiteVisit(country, path)
    })()
  }, [location.pathname, location.search])

  return null
}
