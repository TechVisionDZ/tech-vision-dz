export interface NavItem {
  label: string
  to: string
}

export const mainNav: NavItem[] = [
  { label: 'الرئيسية', to: '/' },
  { label: 'الأخبار', to: '/news' },
  { label: 'الذكاء الاصطناعي', to: '/category/ai' },
  { label: 'الشركات الناشئة', to: '/category/startups' },
  { label: 'حول', to: '/about' },
  { label: 'اتصل بنا', to: '/contact' },
]

export const footerNav: NavItem[] = [
  { label: 'الرئيسية', to: '/' },
  { label: 'الأخبار', to: '/news' },
  { label: 'حول', to: '/about' },
  { label: 'اتصل بنا', to: '/contact' },
  { label: 'سياسة الخصوصية', to: '/privacy' },
  { label: 'شروط الاستخدام', to: '/terms' },
]

export const socialLinks: { label: string; to: string }[] = [
  { label: 'فيسبوك', to: 'https://facebook.com' },
  { label: 'تويتر', to: 'https://x.com' },
  { label: 'لينكد إن', to: 'https://linkedin.com' },
  { label: 'يوتيوب', to: 'https://youtube.com' },
]
