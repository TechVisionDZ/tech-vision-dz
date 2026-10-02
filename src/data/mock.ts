// Fallback site identity used when Supabase is not configured or no settings
// row exists yet (see src/lib/site.ts). This is intentionally the only mock
// data kept in the app — there is no other placeholder content.
export const site = {
  name: 'TECH VISION DZ',
  tagline: 'رؤية تقنية لمستقبل الجزائر',
  description:
    'منصة متخصصة في عالم التكنولوجيا والذكاء الاصطناعي، تقدم محتوى حول أحدث الأجهزة، البرمجيات، الابتكارات والتسريبات. | A technology-focused platform covering the latest in technology, artificial intelligence, devices, software, innovations, leaks, and upcoming technologies.',
  locale: 'ar-DZ',
  dir: 'rtl' as const,
}