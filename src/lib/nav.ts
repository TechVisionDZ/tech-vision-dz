import { NOOR_HOME_PATH } from './noor-routes'
import { NOTEY_HOME_PATH } from './notey-routes'

export interface NavItem {
  label: string
  to: string
}

export const mainNav: NavItem[] = [
  { label: 'الرئيسية', to: '/' },
  { label: 'الأخبار', to: '/news' },
  { label: 'مواقيت الصلاة', to: '/prayer-times' },
  { label: 'التطبيق', to: '/app' },
  { label: 'تطبيق نور', to: NOOR_HOME_PATH },
  { label: 'تطبيق Notey', to: NOTEY_HOME_PATH },
  { label: 'حول', to: '/about' },
  { label: 'اتصل بنا', to: '/contact' },
]

export const footerNav: NavItem[] = [
  { label: 'الرئيسية', to: '/' },
  { label: 'الأخبار', to: '/news' },
  { label: 'مواقيت الصلاة', to: '/prayer-times' },
  { label: 'التطبيق', to: '/app' },
  { label: 'حول', to: '/about' },
  { label: 'اتصل بنا', to: '/contact' },
  { label: 'مصادرنا التقنية', to: '/sources' },
  { label: 'سياسة الخصوصية', to: '/privacy-policy' },
  { label: 'شروط الاستخدام', to: '/terms' },
  { label: 'سياسة حقوق النشر', to: '/copyright-policy' },
]
