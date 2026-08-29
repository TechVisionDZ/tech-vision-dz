import { StaticPage } from '../components/StaticPage'

export function ContactPage() {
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
