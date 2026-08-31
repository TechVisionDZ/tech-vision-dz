import { StaticPage } from '../components/StaticPage'
import { useSite } from '../lib/site'
import { usePageMeta } from '../lib/usePageMeta'

function paragraphs(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function AboutPage() {
  usePageMeta({
    title: 'حول',
    description:
      'تعرف على TECH VISION DZ، منصة إخبارية تقنية جزائرية تغطي التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.',
    canonicalPath: '/about',
  })

  const { settings } = useSite()
  const aboutLines = settings.about_content
    ? paragraphs(settings.about_content)
    : []

  return (
    <StaticPage title="حول TECH VISION DZ">
      {aboutLines.length > 0 ? (
        aboutLines.map((line, index) => <p key={index}>{line}</p>)
      ) : (
        <>
          <p>
            TECH VISION DZ منصة إخبارية تقنية جزائرية تهدف إلى تقديم محتوى
            متخصص حول التكنولوجيا والذكاء الاصطناعي والشركات الناشئة باللغة
            العربية.
          </p>
          <p>
            نؤمن أن التكنولوجيا أداة للتمكين والتنمية، ونعمل على توثيق نبض
            الابتكار في الجزائر والمنطقة العربية وربطه بأحدث التطورات
            العالمية.
          </p>
        </>
      )}
    </StaticPage>
  )
}
