import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { useAuth } from '../lib/auth-context'
import { getOfficialReleaseUrl, type OfficialReleaseAppKey } from '../lib/supabase/queries/release'
import { usePageMeta } from '../lib/usePageMeta'

const APP_KEYS = new Set<OfficialReleaseAppKey>([
  'tech-vision-dz-android',
  'noor-android',
  'notey-android',
])

function isAppKey(value: string | undefined): value is OfficialReleaseAppKey {
  return value === 'tech-vision-dz-android' || value === 'noor-android' || value === 'notey-android'
}

export function AppReleaseRedirectPage() {
  usePageMeta({ title: 'التحقق من الوصول', robots: 'noindex,follow' })
  const { appKey } = useParams()
  const { loading, session } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  const validKey = isAppKey(appKey) && APP_KEYS.has(appKey)

  useEffect(() => {
    if (loading) return
    if (!validKey) return

    if (!session) {
      navigate('/auth/login', {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      })
      return
    }

    let cancelled = false
    void (async () => {
      const url = await getOfficialReleaseUrl(appKey)
      if (cancelled) return
      if (!url) {
        setError('unavailable')
        return
      }
      window.location.replace(url)
    })()
    return () => { cancelled = true }
  }, [appKey, loading, session, validKey, location.pathname, location.search, navigate])

  const resolvedError = !validKey ? 'not-found' : error
  const title = resolvedError === 'unavailable' ? 'تعذر فتح رابط الإصدار' : 'رابط غير متاح'
  const message = resolvedError === 'unavailable'
    ? 'لم نتمكن من التحقق من رابط الإصدار الرسمي حالياً.'
    : 'هذا الرابط غير موجود أو غير متاح.'

  if (resolvedError) {
    return (
      <section className="section">
        <Container>
          <div className="section__head">
            <span className="eyebrow">GitHub Release</span>
            <h1>{title}</h1>
            <p>{message}</p>
            <p><Link className="button button--secondary" to="/app">العودة</Link></p>
          </div>
        </Container>
      </section>
    )
  }

  return (
    <section className="section">
      <Container>
        <div className="section__head">
          <span className="eyebrow">GitHub Release</span>
          <h1>جارٍ التحقق ثم التحويل…</h1>
          <p>سيتم تحويلك إلى صفحة الإصدار الرسمية على GitHub بعد التحقق.</p>
        </div>
      </Container>
    </section>
  )
}
