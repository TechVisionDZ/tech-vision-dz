export interface SourceCategory {
  id: string
  title: string
  description: string
}

export interface TechnologySource {
  name: string
  url: string
  description: string
  categoryId: SourceCategory['id']
  logoPath?: string
  logoBackground?: 'dark'
}

export const sourceCategories: SourceCategory[] = [
  {
    id: 'smartphones-android',
    title: 'الهواتف الذكية وأندرويد',
    description: 'أخبار الهواتف ومراجعاتها وتحديثات أندرويد.',
  },
  {
    id: 'technology-news',
    title: 'أخبار التكنولوجيا والابتكار الرقمي',
    description: 'تغطيات مستجدات التقنية والشركات والابتكار الرقمي.',
  },
  {
    id: 'international-news',
    title: 'الأخبار والتغطيات الدولية',
    description: 'متابعة التطورات العالمية التي تتقاطع مع قطاع التكنولوجيا.',
  },
  {
    id: 'computer-hardware',
    title: 'مكونات الحاسوب والرسوميات',
    description: 'أخبار العتاد ومعالجات الرسوميات ومكونات الحاسوب.',
  },
]

export const technologySources: TechnologySource[] = [
  {
    name: 'GSMArena',
    url: 'https://www.gsmarena.com/',
    description: 'معلومات ومراجعات وأخبار الهواتف المحمولة.',
    categoryId: 'smartphones-android',
    logoPath: '/images/sources/gsmarena.ico',
  },
  {
    name: 'Android Authority',
    url: 'https://www.androidauthority.com/',
    description: 'أخبار أندرويد والهواتف والتطبيقات والأجهزة الذكية.',
    categoryId: 'smartphones-android',
    logoPath: '/images/sources/android-authority.ico',
  },
  {
    name: '9to5Google',
    url: 'https://9to5google.com/',
    description: 'تغطية أخبار Google وأندرويد والمنتجات والخدمات المرتبطة بها.',
    categoryId: 'smartphones-android',
    logoPath: '/images/sources/9to5google.png',
  },
  {
    name: 'SamMobile',
    url: 'https://www.sammobile.com/',
    description: 'أخبار أجهزة Samsung وبرامجها وتحديثاتها.',
    categoryId: 'smartphones-android',
    logoPath: '/images/sources/sammobile.png',
  },
  {
    name: 'The Verge',
    url: 'https://www.theverge.com/',
    description: 'أخبار التكنولوجيا والمنتجات والثقافة الرقمية.',
    categoryId: 'technology-news',
    logoPath: '/images/sources/the-verge.png',
  },
  {
    name: 'TechCrunch',
    url: 'https://techcrunch.com/',
    description: 'أخبار شركات التقنية والشركات الناشئة والابتكار.',
    categoryId: 'technology-news',
    logoPath: '/images/sources/techcrunch.webp',
  },
  {
    name: 'Engadget',
    url: 'https://www.engadget.com/',
    description: 'أخبار الأجهزة والإلكترونيات الاستهلاكية والتقنية.',
    categoryId: 'technology-news',
    logoPath: '/images/sources/engadget.png',
  },
  {
    name: 'WIRED',
    url: 'https://www.wired.com/',
    description: 'تغطية التكنولوجيا والعلوم وتأثيرهما في المجتمع.',
    categoryId: 'technology-news',
    logoPath: '/images/sources/wired.ico',
  },
  {
    name: 'Reuters',
    url: 'https://www.reuters.com/',
    description: 'تغطية إخبارية دولية تشمل الشركات والاقتصاد والتكنولوجيا.',
    categoryId: 'international-news',
    logoPath: '/images/sources/reuters.ico',
  },
  {
    name: 'Bloomberg',
    url: 'https://www.bloomberg.com/',
    description: 'أخبار الأعمال والأسواق والشركات وقطاع التكنولوجيا.',
    categoryId: 'international-news',
    logoPath: '/images/sources/bloomberg.ico',
  },
  {
    name: 'Associated Press',
    url: 'https://apnews.com/',
    description: 'تغطية إخبارية دولية وتقارير عن مستجدات التقنية.',
    categoryId: 'international-news',
    logoPath: '/images/sources/associated-press.png',
  },
  {
    name: 'TechPowerUp',
    url: 'https://www.techpowerup.com/',
    description: 'أخبار ومراجعات بطاقات الرسوميات ومكونات الحاسوب.',
    categoryId: 'computer-hardware',
    logoPath: '/images/sources/techpowerup.ico',
  },
  {
    name: "Tom's Hardware",
    url: 'https://www.tomshardware.com/',
    description: 'أخبار ومراجعات الحواسيب والمعالجات ومكونات العتاد.',
    categoryId: 'computer-hardware',
    logoPath: '/images/sources/toms-hardware.ico',
  },
  {
    name: 'VideoCardz',
    url: 'https://videocardz.com/',
    description: 'أخبار بطاقات الرسوميات ومعالجاتها وتقنيات العرض.',
    categoryId: 'computer-hardware',
    logoPath: '/images/sources/videocardz.png',
    logoBackground: 'dark',
  },
]
