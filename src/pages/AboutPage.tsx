import { StaticPage } from '../components/StaticPage'
import { usePageMeta } from '../lib/usePageMeta'

export function AboutPage() {
  usePageMeta({
    title: 'حول',
    description:
      'تعرف على TECH VISION DZ، منصة إخبارية تقنية جزائرية تغطي التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.',
    canonicalPath: '/about',
  })

  return (
    <StaticPage title="حول TECH VISION DZ">
      <p>
        TECH VISION DZ منصة إخبارية تقنية جزائرية تهدف إلى تقديم محتوى
        متخصص حول التكنولوجيا والذكاء الاصطناعي والشركات الناشئة باللغة
        العربية.
      </p>
      <p>
        نؤمن أن التكنولوجيا أداة للتمكين والتنمية، ونعمل على توثيق نبض الابتكار
        في الجزائر والمنطقة العربية وربطه بأحدث التطورات العالمية.
      </p>
    </StaticPage>
  )
}
