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
  },
  {
    name: 'Android Authority',
    url: 'https://www.androidauthority.com/',
    description: 'أخبار أندرويد والهواتف والتطبيقات والأجهزة الذكية.',
    categoryId: 'smartphones-android',
  },
  {
    name: '9to5Google',
    url: 'https://9to5google.com/',
    description: 'تغطية أخبار Google وأندرويد والمنتجات والخدمات المرتبطة بها.',
    categoryId: 'smartphones-android',
  },
  {
    name: 'SamMobile',
    url: 'https://www.sammobile.com/',
    description: 'أخبار أجهزة Samsung وبرامجها وتحديثاتها.',
    categoryId: 'smartphones-android',
  },
  {
    name: 'The Verge',
    url: 'https://www.theverge.com/',
    description: 'أخبار التكنولوجيا والمنتجات والثقافة الرقمية.',
    categoryId: 'technology-news',
  },
  {
    name: 'TechCrunch',
    url: 'https://techcrunch.com/',
    description: 'أخبار شركات التقنية والشركات الناشئة والابتكار.',
    categoryId: 'technology-news',
  },
  {
    name: 'Engadget',
    url: 'https://www.engadget.com/',
    description: 'أخبار الأجهزة والإلكترونيات الاستهلاكية والتقنية.',
    categoryId: 'technology-news',
  },
  {
    name: 'WIRED',
    url: 'https://www.wired.com/',
    description: 'تغطية التكنولوجيا والعلوم وتأثيرهما في المجتمع.',
    categoryId: 'technology-news',
  },
  {
    name: 'Reuters',
    url: 'https://www.reuters.com/',
    description: 'تغطية إخبارية دولية تشمل الشركات والاقتصاد والتكنولوجيا.',
    categoryId: 'international-news',
  },
  {
    name: 'Bloomberg',
    url: 'https://www.bloomberg.com/',
    description: 'أخبار الأعمال والأسواق والشركات وقطاع التكنولوجيا.',
    categoryId: 'international-news',
  },
  {
    name: 'Associated Press',
    url: 'https://apnews.com/',
    description: 'تغطية إخبارية دولية وتقارير عن مستجدات التقنية.',
    categoryId: 'international-news',
  },
  {
    name: 'TechPowerUp',
    url: 'https://www.techpowerup.com/',
    description: 'أخبار ومراجعات بطاقات الرسوميات ومكونات الحاسوب.',
    categoryId: 'computer-hardware',
  },
  {
    name: "Tom's Hardware",
    url: 'https://www.tomshardware.com/',
    description: 'أخبار ومراجعات الحواسيب والمعالجات ومكونات العتاد.',
    categoryId: 'computer-hardware',
  },
  {
    name: 'VideoCardz',
    url: 'https://videocardz.com/',
    description: 'أخبار بطاقات الرسوميات ومعالجاتها وتقنيات العرض.',
    categoryId: 'computer-hardware',
  },
]
