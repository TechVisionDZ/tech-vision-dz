import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { resolveAffiliateLinkBySlug, recordAffiliateClick } from '../lib/supabase/queries'
import { usePageMeta } from '../lib/usePageMeta'

export function AffiliateRedirectPage() {
  const { slug } = useParams<{ slug: string }>()
  const [state, setState] = useState<'loading' | 'not-found'>('loading')

  usePageMeta({ title: 'روابط الإحالة', robots: 'noindex,follow' })

  useEffect(() => {
    let active = true

    async function redirect() {
      if (!slug) {
        if (active) setState('not-found')
        return
      }
      const link = await resolveAffiliateLinkBySlug(slug)
      if (!active || !link) {
        if (active) setState('not-found')
        return
      }
      // Click is recorded best-effort; the redirect proceeds regardless.
      await recordAffiliateClick(link.linkId, null)
      if (active) {
        window.location.replace(link.destinationUrl)
      }
    }

    void redirect()
    return () => {
      active = false
    }
  }, [slug])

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