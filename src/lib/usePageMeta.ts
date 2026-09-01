import { useEffect } from 'react'
import { useSite } from './site'
import { getSiteOrigin } from './origin'

interface PageMeta {
  title?: string
  description?: string
  canonicalPath?: string
  ogImage?: string
}

export function usePageMeta(meta: PageMeta): void {
  const { settings } = useSite()

  useEffect(() => {
    const siteName = settings.site_name || 'TECH VISION DZ'
    document.title = meta.title ? `${meta.title} | ${siteName}` : siteName

    function upsertMeta(name: string, content: string): void {
      let el = document.querySelector<HTMLMetaElement>(
        `meta[name="${name}"], meta[property="${name}"]`,
      )
      if (!el) {
        el = document.createElement('meta')
        if (name.startsWith('og:')) {
          el.setAttribute('property', name)
        } else {
          el.name = name
        }
        document.head.appendChild(el)
      }
      el.content = content
    }

    if (meta.description) {
      upsertMeta('description', meta.description)
      upsertMeta('og:description', meta.description)
    }

    if (meta.title) {
      upsertMeta('og:title', meta.title)
    }

    if (meta.ogImage) {
      upsertMeta('og:image', meta.ogImage)
    }

    upsertMeta('og:site_name', siteName)

    if (meta.canonicalPath) {
      const origin = getSiteOrigin()
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = `${origin}${meta.canonicalPath}`
    }
  }, [meta.title, meta.description, meta.canonicalPath, meta.ogImage, settings.site_name])
}
