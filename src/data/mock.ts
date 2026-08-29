import type { Article, Author, Category } from '../types'

export const site = {
  name: 'TECH VISION DZ',
  tagline: 'رؤية تقنية لمستقبل الجزائر',
  description:
    'منصة إخبارية تقنية جزائرية تغطي آخر أخبار التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.',
  locale: 'ar-DZ',
  dir: 'rtl' as const,
}

export const categories: Category[] = [
  {
    slug: 'ai',
    name: 'الذكاء الاصطناعي',
    description: 'آخر مستجدات الذكاء الاصطناعي وتعلم الآلة',
  },
  {
    slug: 'startups',
    name: 'الشركات الناشئة',
    description: 'قصص رواد الأعمال والشركات الناشئة الجزائرية',
  },
  {
    slug: 'gadgets',
    name: 'الأجهزة والتقنيات',
    description: 'مراجعات وأخبار الهواتف والأجهزة الذكية',
  },
  {
    slug: 'software',
    name: 'البرمجيات',
    description: 'تطوير البرمجيات وأدوات المطورين',
  },
  {
    slug: 'science',
    name: 'العلوم والتكنولوجيا',
    description: 'اكتشافات علمية وتقنيات المستقبل',
  },
]

export const authors: Author[] = [
  {
    slug: 'amin-benali',
    name: 'أمين بن علي',
    role: 'رئيس التحرير',
    bio: 'صحفي تقني متخصص في الذكاء الاصطناعي وتقنيات المستقبل منذ أكثر من عشر سنوات.',
  },
  {
    slug: 'lina-haddad',
    name: 'لينا حداد',
    role: 'مراسلة تقنية',
    bio: 'مهتمة بالشركات الناشئة والابتكار في المنطقة المغاربية.',
  },
  {
    slug: 'yacine-merzoug',
    name: 'ياسين مرزوق',
    role: 'محلل أجهزة',
    bio: 'يكتب مراجعات متعمقة عن الهواتف الذكية والأجهزة الإلكترونية.',
  },
]

export const articles: Article[] = [
  {
    slug: 'algiers-ai-hub-announcement',
    title: 'إطلاق أول مركز وطني متخصص في الذكاء الاصطناعي بالجزائر',
    excerpt:
      'أعلنت الحكومة عن إنشاء مركز وطني جديد يهدف إلى تطوير أبحاث الذكاء الاصطناعي ودعم الابتكار المحلي.',
    coverImage: 'https://picsum.photos/seed/ai-hub/1200/800',
    category: categories[0],
    author: authors[0],
    publishedAt: '2026-08-25T09:00:00Z',
    tags: ['ذكاء اصطناعي', 'سياسة', 'بحث علمي'],
    readingTimeMinutes: 6,
    featured: true,
    hero: true,
    trending: true,
    content: [
      'أعلنت السلطات الجزائرية رسمياً عن إنشاء مركز وطني جديد متخصص في الذكاء الاصطناعي، في خطوة وصفها الخبراء بأنها الأولى من نوعها في المنطقة.',
      'يهدف المركز إلى تجميع الخبرات المحلية ودعم المشاريع البحثية في مجالات تعلم الآلة ومعالجة اللغة الطبيعية والرؤية الحاسوبية.',
    ],
  },
  {
    slug: 'startup-funding-record',
    title: 'الشركات الناشئة الجزائرية تسجل رقماً قياسياً جديداً في التمويل',
    excerpt:
      'شهدت الشركات الناشئة الجزائرية خلال السنة الجارية استثمارات قياسية بفضل صندوق دعم الابتكار الجديد.',
    coverImage: 'https://picsum.photos/seed/startup/1200/800',
    category: categories[1],
    author: authors[1],
    publishedAt: '2026-08-24T14:30:00Z',
    tags: ['استثمار', 'شركات ناشئة', 'اقتصاد'],
    readingTimeMinutes: 4,
    trending: true,
    content: [
      'سجّلت الشركات الناشئة الجزائرية مستويات تمويل غير مسبوقة خلال النصف الأول من العام، مدفوعة بإصلاحات قانونية جديدة.',
      'توقع المحللون استمرار هذا النمو في ظل تحسن المناخ الاستثماري المحلي.',
    ],
  },
  {
    slug: 'smartphone-review-sony',
    title: 'مراجعة: هاتف Vision X10 يخطف الأنظار بكاميراته المذهلة',
    excerpt:
      'اختبرنا هاتف Vision X10 الجديد لنرى إن كان يستحق مكانته ضمن أفضل الأجهزة الذكية لهذا العام.',
    coverImage: 'https://picsum.photos/seed/phone/1200/800',
    category: categories[2],
    author: authors[2],
    publishedAt: '2026-08-22T10:00:00Z',
    tags: ['مراجعة', 'هواتف', 'كاميرا'],
    readingTimeMinutes: 8,
    trending: true,
    content: [
      'يأتي هاتف Vision X10 بتصميم أنيق ومعالج قوي وكاميرا احترافية تتحدى المنافسين في نفس الفئة السعرية.',
      'على الرغم من بعض الملاحظات حول عمر البطارية، يبقى الجهاز خياراً ممتازاً لعشاق التصوير.',
    ],
  },
  {
    slug: 'open-source-arabic-tools',
    title: 'مجتمع المطورين العرب يطلق أدوات مفتوحة المصدر للغة العربية',
    excerpt:
      'مجموعة من المطورين تطلق أدوات مفتوحة المصدر لدعم معالجة اللغة العربية في التطبيقات الحديثة.',
    coverImage: 'https://picsum.photos/seed/opensource/1200/800',
    category: categories[3],
    author: authors[0],
    publishedAt: '2026-08-21T08:15:00Z',
    tags: ['مصدر مفتوح', 'لغة عربية', 'مطورون'],
    readingTimeMinutes: 5,
    content: [
      'أطلق مجتمع المطورين العرب مجموعة أدوات مفتوحة المصدر تهدف إلى تسهيل بناء تطبيقات تدعم اللغة العربية بشكل كامل.',
    ],
  },
  {
    slug: 'quantum-computing-breakthrough',
    title: 'باحثون يحققون إنجازاً في الحوسبة الكمومية',
    excerpt:
      'فريق دولي يعلن عن تقدم كبير في تصحيح أخطاء الحوسبة الكمومية، مما قد يسّرع تطوير الحواسيب الكمومية العملية.',
    coverImage: 'https://picsum.photos/seed/quantum/1200/800',
    category: categories[4],
    author: authors[1],
    publishedAt: '2026-08-19T16:45:00Z',
    tags: ['حوسبة', 'بحث علمي', 'فيزياء'],
    readingTimeMinutes: 7,
    content: [
      'نشر فريق دولي من الباحثين نتائج واعدة في مجال تصحيح أخطاء الحوسبة الكمومية، وهو أحد أكبر العوائق أمام التطبيق العملي.',
    ],
  },
  {
    slug: 'electric-vehicles-algeria',
    title: 'الجزائر تسرّع خطط التحول نحو السيارات الكهربائية',
    excerpt:
      'مشاريع جديدة لشبكات الشحن وخطوط تجميع محلية تلامح ببداية حقبة السيارات الكهربائية في الجزائر.',
    coverImage: 'https://picsum.photos/seed/ev/1200/800',
    category: categories[4],
    author: authors[2],
    publishedAt: '2026-08-18T11:00:00Z',
    tags: ['سيارات', 'طاقة', 'بيئة'],
    readingTimeMinutes: 5,
    content: [
      'تتجه الجزائر نحو تعزيز بنية السيارات الكهربائية عبر مشاريع شحن جديدة وخطوط تجميع محلية.',
    ],
  },
]
