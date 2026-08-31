import { useEffect, useState, type ReactNode } from 'react'
import {
  getActiveSocialLinks,
  getPublishedCategories,
  getSiteSettings,
} from './supabase/queries'
import type {
  PublicCategory,
  PublicSocialLink,
  PublicSiteSettings,
} from './supabase/types'
import {
  applyDocumentMetadata,
  FALLBACK_SETTINGS,
  SiteContext,
} from './site'

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] =
    useState<PublicSiteSettings>(FALLBACK_SETTINGS)
  const [socialLinks, setSocialLinks] = useState<PublicSocialLink[]>([])
  const [categories, setCategories] = useState<PublicCategory[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const lang = FALLBACK_SETTINGS.default_language
        const [site, links, cats] = await Promise.all([
          getSiteSettings(),
          getActiveSocialLinks(),
          getPublishedCategories(lang),
        ])
        if (active) {
          if (site) {
            setSettings(site)
            applyDocumentMetadata(site)
          }
          setSocialLinks(links)
          setCategories(cats)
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
    <SiteContext.Provider value={{ settings, socialLinks, categories, loading }}>
      {children}
    </SiteContext.Provider>
  )
}
