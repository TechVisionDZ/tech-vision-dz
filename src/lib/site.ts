import { createContext, useContext } from 'react'
import type {
  PublicCategory,
  PublicSocialLink,
  PublicSiteSettings,
} from './supabase/types'
import { site as fallbackSite } from '../data/mock'
import { DEFAULT_LANGUAGE } from './locale'

export interface SiteContextValue {
  settings: PublicSiteSettings
  socialLinks: PublicSocialLink[]
  categories: PublicCategory[]
  loading: boolean
}

export const FALLBACK_SETTINGS: PublicSiteSettings = {
  site_name: fallbackSite.name,
  tagline: fallbackSite.tagline,
  description: fallbackSite.description,
  default_language: DEFAULT_LANGUAGE,
  logo_path: 'images/logo.png',
  logo_dark_path: 'images/logo-dark.png',
  about_content: null,
  contact_content: null,
}

export const SiteContext = createContext<SiteContextValue>({
  settings: FALLBACK_SETTINGS,
  socialLinks: [],
  categories: [],
  loading: true,
})

export function useSite() {
  return useContext(SiteContext)
}

export function applyDocumentMetadata(settings: PublicSiteSettings): void {
  if (settings.site_name) {
    document.title = settings.site_name
  }
  const description = settings.description
  if (description) {
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    )
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = description
  }
}
