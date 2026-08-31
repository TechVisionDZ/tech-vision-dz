import { StaticPage } from '../components/StaticPage'
import { usePageMeta } from '../lib/usePageMeta'

export function ContactPage() {
  usePageMeta({
    title: 'اتصل بنا',
    description: 'تواصل مع فريق TECH VISION DZ لأي استفسار أو ملاحظة.',
    canonicalPath: '/contact',
  })

  return (
    <StaticPage title="اتصل بنا">
      <p>
        يسعدنا التواصل معك. يمكنك مراسلتنا على البريد الإلكتروني التالي لأي
        استفسار أو ملاحظات:
      </p>
      <p>
        <a href="mailto:contact@techvision.dz">contact@techvision.dz</a>
      </p>
      <p>
        نرحب أيضاً بمساهماتكم ومقترحاتكم حول المواضيع التي ترغبون في قراءتها.
      </p>
    </StaticPage>
  )
}
