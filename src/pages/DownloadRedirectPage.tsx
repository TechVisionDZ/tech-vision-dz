import { useEffect, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { resolveDownloadLinkBySlug, recordDownloadClick } from '../lib/supabase/queries'
import { usePageMeta } from '../lib/usePageMeta'

// Loose UUID v4 pattern. Values that don't look like an article id are
// treated as absent (attribution is best-effort and never authoritative).
const ARTICLE_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Defense-in-depth: ensure the destination URL is http(s) before navigating.
// Prevents stored XSS if a javascript:/data: URL were ever to reach the DB
// (the DB CHECK from 0054 already enforces http(s) on download_links; this is
// the final client-side guard).
function isSafeRedirectUrl(url: string): boolean {
  try {
    const protocol = new URL(url).protocol
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

export function DownloadRedirectPage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const [state, setState] = useState<'loading' | 'not-found'>('loading')

  usePageMeta({ title: 'روابط التحميل', robots: 'noindex,follow' })

  // Downloads are public: any visitor, signed in or not, resolves the link and
  // is redirected. The resolving RPC is granted to the anon role, so no session
  // is required and none is awaited. The destination stays server-owned (the
  // slug is public, the destination is not) and the http(s) guard below still
  // refuses to navigate anywhere unsafe.
  useEffect(() => {
    let active = true

    async function redirect() {
      if (!slug) {
        if (active) setState('not-found')
        return
      }
      const link = await resolveDownloadLinkBySlug(slug)
      if (!active || !link) {
        if (active) setState('not-found')
        return
      }
      const articleParam = searchParams.get('article')
      const articleId = articleParam && ARTICLE_ID_RE.test(articleParam) ? articleParam : null
      // Click is recorded best-effort; the redirect proceeds regardless.
      await recordDownloadClick(link.linkId, articleId)
      if (active) {
        if (isSafeRedirectUrl(link.destinationUrl)) {
          window.location.replace(link.destinationUrl)
        } else {
          setState('not-found')
        }
      }
    }

    void redirect()
    return () => {
      active = false
    }
  }, [slug, searchParams])

  if (state === 'not-found') {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <p className="empty-state">جاري التحويل...</p>
      </Container>
    </div>
  )
}