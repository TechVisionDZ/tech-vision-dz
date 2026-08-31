import { useEffect, useState, type ReactNode } from 'react'
import { getActiveSocialLinks, getSiteSettings } from './supabase/queries'
import type { PublicSocialLink, PublicSiteSettings } from './supabase/types'
import {
  applyDocumentMetadata,
  FALLBACK_SETTINGS,
  SiteContext,
} from './site'

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] =
    useState<PublicSiteSettings>(FALLBACK_SETTINGS)
  const [socialLinks, setSocialLinks] = useState<PublicSocialLink[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [site, links] = await Promise.all([
          getSiteSettings(),
          getActiveSocialLinks(),
        ])
        if (active) {
          if (site) {
            setSettings(site)
            applyDocumentMetadata(site)
          }
          setSocialLinks(links)
        }
      } catch {
        // Keep fallback defaults on any failure.
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  return (
    <SiteContext.Provider value={{ settings, socialLinks, loading }}>
      {children}
    </SiteContext.Provider>
  )
}
