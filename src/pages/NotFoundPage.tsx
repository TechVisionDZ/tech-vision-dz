import { Link } from 'react-router-dom'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import { usePageMeta } from '../lib/usePageMeta'

export function NotFoundPage() {
  usePageMeta({
    title: 'الصفحة غير موجودة',
    description: 'عذراً، لم نتمكن من العثور على الصفحة التي تبحث عنها.',
    robots: 'noindex,follow',
  })

  return (
    <div className="page-section">
      <Container>
        <div className="not-found">
          <p className="not-found__code">404</p>
          <h1>الصفحة غير موجودة</h1>
          <p className="not-found__message">
            عذراً، لم نتمكن من العثور على الصفحة التي تبحث عنها.
          </p>
          <Link to="/" className="not-found__link">
            <Button>العودة إلى الرئيسية</Button>
          </Link>
        </div>
      </Container>
    </div>
  )
}
