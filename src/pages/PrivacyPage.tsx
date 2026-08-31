import { StaticPage } from '../components/StaticPage'
import { usePageMeta } from '../lib/usePageMeta'

export function PrivacyPage() {
  usePageMeta({
    title: 'سياسة الخصوصية',
    description: 'سياسة الخصوصية الخاصة بموقع TECH VISION DZ.',
    canonicalPath: '/privacy',
  })

  return (
    <StaticPage title="سياسة الخصوصية">
      <p>
        نحترم خصوصية زوار موقعنا. لا نجمع أي معلومات شخصية إلا عند الحاجة
        إليها بشكل صريح، مثل التسجيل في النشرة البريدية.
      </p>
      <p>
        لن تتم مشاركة بياناتك مع أي طرف ثالث دون موافقتك، وتُستخدم حصرياً
        لتحسين تجربتك في الموقع.
      </p>
    </StaticPage>
  )
}
