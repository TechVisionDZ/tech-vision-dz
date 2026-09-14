import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { useAuth } from '../lib/auth-context'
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
  const location = useLocation()
  const { loading, session } = useAuth()
  const [state, setState] = useState<'loading' | 'not-found'>('loading')

  usePageMeta({ title: 'روابط التحميل', robots: 'noindex,follow' })

  // The download must be gated by the authenticated Supabase session, not just
  // the UI. Direct access to /go/d/:slug never resolves the destination or
  // records a click for a signed-out visitor — it only offers login/register.
  const canDownload = !loading && session !== null
  const returnUrl = `${location.pathname}${location.search}`

  useEffect(() => {
    if (!canDownload) {
      return
    }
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
  }, [slug, searchParams, canDownload])

  if (canDownload && state === 'not-found') {
    return <Navigate to="/404" replace />
  }

  if (!loading && !session) {
    return (
      <div className="page-section">
        <Container>
          <div className="auth-card">
            <h1 className="auth-card__title">تسجيل الدخول للتحميل</h1>
            <p className="auth-card__subtitle">
              لازم تسجل الدخول باش تقدر تحمّل البرامج والتطبيقات.
            </p>
            <div className="auth-card__actions">
              <Link
                className="button button--primary"
                to="/auth/login"
                state={{ from: returnUrl }}
              >
                تسجيل الدخول
              </Link>
              <Link
                className="button button--secondary"
                to="/auth/register"
                state={{ from: returnUrl }}
              >
                إنشاء حساب
              </Link>
            </div>
          </div>
        </Container>
      </div>
    )
  }

  return (
    <div className="page-section">
      <Container>
        <p className="empty-state">جاري التحويل...</p>
      </Container>
    </div>
  )
}