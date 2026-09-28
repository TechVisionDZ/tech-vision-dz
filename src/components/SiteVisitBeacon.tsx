import { useEffect } from 'react'
import { trackSiteVisit } from '../lib/siteVisitTracker'

// Site-wide visit beacon. Mounted once, inside PublicLayout, so it covers every
// public route and none of the admin / auth / account / redirect routes.
//
// Renders nothing: it exists purely to fire one best-effort analytics call when
// the public site mounts. Any error inside tracking is swallowed by
// trackSiteVisit(), so this can never break rendering.
export function SiteVisitBeacon() {
  useEffect(() => {
    trackSiteVisit()
  }, [])

  return null
}
