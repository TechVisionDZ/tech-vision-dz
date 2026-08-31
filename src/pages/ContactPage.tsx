import { StaticPage } from '../components/StaticPage'
import { useSite } from '../lib/site'
import { usePageMeta } from '../lib/usePageMeta'

function paragraphs(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function ContactPage() {
  usePageMeta({
    title: 'اتصل بنا',
    description: 'تواصل مع فريق TECH VISION DZ لأي استفسار أو ملاحظة.',
    canonicalPath: '/contact',
  })

  const { settings } = useSite()
  const contactLines = settings.contact_content
    ? paragraphs(settings.contact_content)
    : []

  return (
    <StaticPage title="اتصل بنا">
      {contactLines.length > 0 ? (
        contactLines.map((line, index) => <p key={index}>{line}</p>)
      ) : (
        <>
          <p>
            يسعدنا التواصل معك. يمكنك مراسلتنا على البريد الإلكتروني التالي
            لأي استفسار أو ملاحظات:
          </p>
          <p>
            <a href="mailto:contact@techvision.dz">contact@techvision.dz</a>
          </p>
          <p>
            نرحب أيضاً بمساهماتكم ومقترحاتكم حول المواضيع التي ترغبون في
            قراءتها.
          </p>
        </>
      )}
    </StaticPage>
  )
}
