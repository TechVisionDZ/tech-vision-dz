import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { unsubscribeNewsletter } from '../lib/supabase/queries/newsletter'
import { usePageMeta } from '../lib/usePageMeta'

type UnsubscribeStatus = 'pending' | 'success' | 'already' | 'invalid' | 'error'

export function NewsletterUnsubscribePage() {
  const [searchParams] = useSearchParams()
  const token = (searchParams.get('token') ?? '').trim()
  const [status, setStatus] = useState<UnsubscribeStatus>(
    token.length > 0 ? 'pending' : 'invalid',
  )

  usePageMeta({
    title: 'إلغاء الاشتراك في النشرة البريدية',
    description: 'إلغاء الاشتراك في النشرة البريدية لموقع Tech Vision DZ.',
    robots: 'noindex,follow',
  })

  useEffect(() => {
    if (token.length === 0) return
    let cancelled = false
    unsubscribeNewsletter(token)
      .then((deactivated) => {
        if (cancelled) return
        setStatus(deactivated ? 'success' : 'already')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <div className="page-section">
      <Container>
        <div className="unsubscribe">
          {status === 'pending' && <p>جارٍ إلغاء الاشتراك…</p>}

          {status === 'success' && (
            <>
              <h1>تم إلغاء الاشتراك</h1>
              <p className="unsubscribe__message">
                تم إلغاء اشتراكك في النشرة البريدية بنجاح. يمكنك الاشتراك مجدداً في أي وقت
                من الصفحة الرئيسية.
              </p>
              <Link to="/" className="unsubscribe__link">
                <Button>العودة إلى الصفحة الرئيسية</Button>
              </Link>
            </>
          )}

          {status === 'already' && (
            <>
              <h1>تم إلغاء الاشتراك مسبقاً</h1>
              <p className="unsubscribe__message">
                هذا العنوان غير مشترك حالياً في النشرة البريدية، أو كان قد أُلغي مسبقاً.
              </p>
              <Link to="/" className="unsubscribe__link">
                <Button>العودة إلى الصفحة الرئيسية</Button>
              </Link>
            </>
          )}

          {status === 'invalid' && (
            <>
              <h1>رابط غير صالح</h1>
              <p className="unsubscribe__message">
                رابط إلغاء الاشتراك غير صالح أو ناقص. تأكد من استخدام الرابط الموجود في
                أسفل الرسائل البريدية.
              </p>
              <Link to="/" className="unsubscribe__link">
                <Button>العودة إلى الصفحة الرئيسية</Button>
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <h1>حدث خطأ ما</h1>
              <p className="unsubscribe__message">
                تعذّرت معالجة طلب إلغاء الاشتراك. حاول مرة أخرى لاحقاً.
              </p>
              <Link to="/" className="unsubscribe__link">
                <Button>العودة إلى الصفحة الرئيسية</Button>
              </Link>
            </>
          )}
        </div>
      </Container>
    </div>
  )
}