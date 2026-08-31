import { StaticPage } from '../components/StaticPage'
import { usePageMeta } from '../lib/usePageMeta'

export function TermsPage() {
  usePageMeta({
    title: 'شروط الاستخدام',
    description: 'شروط استخدام موقع TECH VISION DZ.',
    canonicalPath: '/terms',
  })

  return (
    <StaticPage title="شروط الاستخدام">
      <p>
        باستخدامك لموقع TECH VISION DZ فإنك توافق على الالتزام بهذه الشروط.
      </p>
      <p>
        المحتوى المنشور في الموقع مخصص للأغراض الإعلامية ولا يُعد نصيحة مهنية
        متخصصة. نعمل على تقديم معلومات دقيقة قدر الإمكان، مع إخلاء مسؤوليتنا
        عن أي معلومات غير كاملة أو متأخرة.
      </p>
    </StaticPage>
  )
}
