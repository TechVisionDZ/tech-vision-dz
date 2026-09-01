// Fallback site identity used when Supabase is not configured or no settings
// row exists yet (see src/lib/site.ts). This is intentionally the only mock
// data kept in the app — there is no other placeholder content.
export const site = {
  name: 'TECH VISION DZ',
  tagline: 'رؤية تقنية لمستقبل الجزائر',
  description:
    'منصة إخبارية تقنية جزائرية تغطي آخر أخبار التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.',
  locale: 'ar-DZ',
  dir: 'rtl' as const,
}