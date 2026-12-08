import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { resolveDownloadLinkBySlug, recordDownloadClick, recordProductDownloadEvent } from '../lib/supabase/queries'
import { getVisitorCountryCode } from '../lib/country'
import { usePageMeta } from '../lib/usePageMeta'

// Only http(s) destinations are ever followed. Anything else (javascript:,
// data:, file:, relative, malformed) is treated as invalid so a bad row can
// never turn the redirect into an open redirect or an active-content sink.
// (the DB CHECK from 0054 already enforces http(s) on download_links; this is
// the defense-in-depth guard on the client side before navigation.)
function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

export function DownloadRedirectPage() {
  usePageMeta({ title: 'جاري التحويل…', robots: 'noindex,follow' })
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function run() {
      if (!slug) {
        setMissing(true)
        return
      }

      const link = await resolveDownloadLinkBySlug(slug)
      if (cancelled) return

      if (!link || !isSafeHttpUrl(link.destinationUrl)) {
        setMissing(true)
        return
      }

      const rawArticle = searchParams.get('article')
      const articleId = rawArticle && isUuid(rawArticle) ? rawArticle : null
      const countryCode = await getVisitorCountryCode()
      // Record the click/analytics as a best-effort signal, then redirect.
      await Promise.allSettled([
        recordDownloadClick(link.linkId, articleId),
        recordProductDownloadEvent({
          linkId: link.linkId,
          articleId,
          countryCode,
          sourcePath: `/go/d/${slug}`,
        }),
      ])
      if (cancelled) return

      // replace() so the /go/d/{slug} hop does not linger in browser history.
      window.location.replace(link.destinationUrl)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [slug, searchParams])

  if (missing) {
    return (
      <section className="section">
        <Container>
          <div className="section__head">
            <span className="eyebrow">رابط غير متاح</span>
            <h1>هذا الرابط غير موجود أو غير متاح حالياً</h1>
            <p>تحقق من الرابط أو عُد إلى الصفحة السابقة.</p>
          </div>
        </Container>
      </section>
    )
  }

  return (
    <section className="section">
      <Container>
        <div className="section__head">
          <span className="eyebrow">جارٍ التحويل</span>
          <h1>يتم تحويلك الآن…</h1>
          <p>لحظات من فضلك.</p>
        </div>
      </Container>
    </section>
  )
}
