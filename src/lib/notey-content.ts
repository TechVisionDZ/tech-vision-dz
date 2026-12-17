// Localized copy for the Notey landing page. Content is authored per language
// and every value shown on the page lives here, so the page component stays
// free of untranslated display strings.

export type NoteyLanguage = 'ar' | 'en' | 'fr' | 'ru'

export interface NoteyLanguageOption {
  code: NoteyLanguage
  label: string
}

export const NOTEY_LANGUAGES: NoteyLanguageOption[] = [
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' },
]

interface TitledBody {
  title: string
  body: string
}

interface LabelledValue {
  name: string
  value: string
}

export interface NoteyCopy {
  langSwitchLabel: string
  metaTitle: string
  metaDescription: string
  heroBadge: string
  heroTitle: string
  heroSubtitle: string
  downloadCta: string
  releaseCta: string
  privacyCta: string
  facts: string[]
  overview: {
    title: string
    lead: string
    points: TitledBody[]
    stats: LabelledValue[]
  }
  whatsNew: {
    title: string
    lead: string
    items: string[]
  }
  showcase: {
    title: string
    lead: string
    note: string
    cards: TitledBody[]
    paletteLabel: string
    palette: LabelledValue[]
  }
  features: {
    title: string
    lead: string
    items: TitledBody[]
  }
  philosophy: {
    title: string
    lead: string
    items: TitledBody[]
  }
  appearance: {
    title: string
    lead: string
    light: TitledBody
    dark: TitledBody
    note: string
  }
  specs: {
    title: string
    labels: Record<
      | 'appName'
      | 'platform'
      | 'version'
      | 'versionCode'
      | 'minAndroid'
      | 'category'
      | 'developer'
      | 'packageName'
      | 'format'
      | 'apkName'
      | 'apkSize'
      | 'releaseDate',
      string
    >
    categoryValue: string
  }
  download: {
    title: string
    lead: string
    note: string
    primaryLabel: string
    releaseLabel: string
    versionLabel: string
    versionCodeLabel: string
    sizeLabel: string
    shaTitle: string
    shaText: string
    copyLabel: string
    copiedLabel: string
    copyError: string
  }
  security: {
    title: string
    lead: string
    items: string[]
    note: string
  }
  install: {
    title: string
    steps: string[]
  }
  privacySummary: {
    title: string
    lead: string
    items: string[]
    linkLabel: string
  }
  links: {
    title: string
    items: { label: string; note: string }[]
  }
  privacyFooter: string
}

const PALETTE_VALUES = [
  { name: '#FFD65C', value: '#FFD65C' },
  { name: '#FFA132', value: '#FFA132' },
  { name: '#F2691C', value: '#F2691C' },
  { name: '#FBEFDD', value: '#FBEFDD' },
]

const ar: NoteyCopy = {
  langSwitchLabel: 'اختيار لغة الصفحة',
  metaTitle: 'Notey — تطبيق الملاحظات الهادئ لأندرويد',
  metaDescription:
    'حمّل Notey 2.1.1 الرسمي لأندرويد: ملاحظات دون اتصال ومجلدات ووسوم ومرفقات وتذكيرات، بهوية Sunlit Paper الجديدة. يعمل دون إنترنت ولا يجمع بياناتك.',
  heroBadge: 'التطبيق الرسمي · الإصدار {version} · Sunlit Paper',
  heroTitle: 'Notey — دفتر ملاحظاتك الهادئ',
  heroSubtitle:
    'Notey تطبيق أندرويد للملاحظات يعمل دون اتصال، ويحفظ كل ملاحظة ومجلد ووسم ومرفق وتذكير على جهازك وحده. الإصدار 2.1.1 يقدّم هوية Sunlit Paper: ورق دافئ، وأسطح زجاجية، وتدرّجات ذهبية ومرجانية.',
  downloadCta: 'تحميل Notey {version} (APK)',
  releaseCta: 'عرض الإصدار على GitHub',
  privacyCta: 'سياسة الخصوصية',
  facts: [
    'المنصة: Android',
    'الفئة: الإنتاجية والملاحظات',
    'المطوّر: TECH VISION DZ',
    'يعمل دون اتصال بالكامل',
  ],
  overview: {
    title: 'ملاحظاتك تبقى على جهازك',
    lead:
      'بُني Notey حول فكرة واحدة: ما تكتبه يبقى لك. لا حساب ولا خادم ولا مزامنة سحابية، ولا يطلب التطبيق إذن الإنترنت أصلًا، لذلك لا يمكنه إرسال محتواك إلى أي جهة.',
    points: [
      {
        title: 'محلي من الأساس',
        body: 'تُحفظ الملاحظات والمجلدات والوسوم والمرفقات في مساحة التطبيق الخاصة، وتُفتح فورًا دون انتظار شبكة.',
      },
      {
        title: 'تنظيم كامل',
        body: 'مجلدات ووسوم وتثبيت ومفضّلة وأرشيف وسلة محذوفات، مع بحث عربي يراعي اختلافات الحروف.',
      },
      {
        title: 'تذكيرات من الجهاز',
        body: 'تذكير على أي ملاحظة يُجدول محليًا عبر WorkManager ويظهر في وقته دون أي خدمة خارجية.',
      },
    ],
    stats: [
      { name: 'حسابات', value: '0' },
      { name: 'خدمات سحابية', value: '0' },
      { name: 'لغات واجهة', value: '4' },
      { name: 'عمل دون اتصال', value: '100%' },
    ],
  },
  whatsNew: {
    title: 'ما الجديد في Notey 2.1.1',
    lead:
      'هذا الإصدار إعادة تصميم كاملة وليس تحديثًا سطحيًا. بقي سلوك الملاحظات والمجلدات والوسوم والمرفقات والتذكيرات والنسخ الاحتياطي كما هو، وتغيّر كل ما تراه وتلمسه.',
    items: [
      'واجهة معاد تصميمها بالكامل، من الشاشة الرئيسية إلى أصغر نافذة حوار.',
      'هوية بصرية جديدة باسم Sunlit Paper مبنية على الشعار الرسمي الجديد.',
      'شعار رسمي جديد: بلاطة شروق ذهبية إلى مرجانية تحمل صفحة كريمية وحرف N أبيض.',
      'شاشة رئيسية بمظهر العنوان الكبير، ومحرّر ملاحظات ولوحة بيانات معاد تصميمهما.',
      'تقويم ولوحة معلومات بمظهر جديد ومؤشرات أوضح.',
      'إعدادات وشاشات النسخ الاحتياطي والأذونات والإشعارات والخصوصية معاد تصميمها.',
      'سمتان فاتحة وداكنة محدّثتان: ورق كريمي دافئ، وغرافيت دافئ بضوء كهرماني.',
      'أيقونة مشغّل جديدة وشاشة بدء وأيقونة إشعارات مبنية على الشعار الرسمي.',
    ],
  },
  showcase: {
    title: 'هوية Sunlit Paper',
    lead:
      'هوية واحدة تربط الشعار بالواجهة: ضوء شروق دافئ على ورق هادئ. الألوان والأسطح والخطوط صُمّمت معًا للوضعين الفاتح والداكن.',
    note:
      'لا تنشر مستودعات Notey حاليًا لقطات شاشة حقيقية من الجهاز، لذلك لا تعرض هذه الصفحة صورًا للواجهة. ما تراه هنا هو الهوية الرسمية واللوحة والأسطح، وليس محاكاة لشاشات التطبيق.',
    cards: [
      {
        title: 'بلاطة الشروق',
        body: 'تدرّج من الذهبي إلى المرجاني يحمل صفحة كريمية مطوية الزاوية وحرف N أبيض.',
      },
      {
        title: 'زجاج مصنفر',
        body: 'أسطح شبه شفافة بضبابية خفيفة وحدود ضوئية رقيقة تمنح المحتوى عمقًا بلا ضجيج.',
      },
      {
        title: 'ظلال ناعمة',
        body: 'ضوء منتشر وظلال قصيرة على أسطح الورق، بإحساس iOS حديث ومتوازن.',
      },
      {
        title: 'زوايا مستمرة',
        body: 'زوايا دائرية متسقة في البطاقات والأزرار والأيقونات، مع تباعد مريح للقراءة.',
      },
    ],
    paletteLabel: 'لوحة الهوية الرسمية',
    palette: PALETTE_VALUES.map((color, index) => ({
      name: ['ذهبي شروق', 'عسلي', 'مرجاني', 'كريمي'][index],
      value: color.value,
    })),
  },
  features: {
    title: 'قدرات التطبيق',
    lead: 'كل ما يلي موجود في الإصدار 2.1.1 وموثّق في مستودع Notey الرسمي.',
    items: [
      {
        title: 'تحرير منسّق',
        body: 'عريض ومائل وتسطير، وقوائم نقطية ومرقّمة وقوائم مهام، تُحفظ بصيغة Markdown مبسّطة داخل الملاحظة.',
      },
      {
        title: 'صور وملفات PDF',
        body: 'أضف الصور وملفات PDF عبر منتقي النظام، ويُنسخ كل ملف إلى مساحة التطبيق الخاصة.',
      },
      {
        title: 'صور داخل النص',
        body: 'أدرج صورة مرفقة داخل الملاحظة، مع عارض بملء الشاشة ومعالجة آمنة للمرفقات المحذوفة.',
      },
      {
        title: 'مجلدات ووسوم',
        body: 'ضع الملاحظة في مجلد واحد وأضف إليها أي عدد من الوسوم، وأعد تسمية المجلدات والوسوم أو احذفها.',
      },
      {
        title: 'أرشيف وسلة محذوفات',
        body: 'أرشف الملاحظات بدل حذفها، واستعد ما حذفته أو احذفه نهائيًا أو أفرغ السلة بخطوة واحدة.',
      },
      {
        title: 'بحث عربي ذكي',
        body: 'بحث في العناوين والمحتوى وأسماء المجلدات والوسوم، مع تطبيع الألف والهمزة والتاء المربوطة والكشيدة.',
      },
      {
        title: 'فلاتر وترتيب',
        body: 'فلاتر للمفضّلة والمؤرشفة والسلة والمجلد والوسم والتاريخ، وثمانية ترتيبات مختلفة للقائمة.',
      },
      {
        title: 'تذكيرات محلية',
        body: 'اربط تاريخًا ووقتًا بأي ملاحظة؛ يُجدول التذكير محليًا ويُفتح عند النقر عليه.',
      },
      {
        title: 'تقويم ولوحة معلومات',
        body: 'شبكة شهرية تحدد أيام النشاط والتذكيرات، ولوحة تعرض الملاحظات النشطة والمفضّلة والمتأخرة.',
      },
      {
        title: 'نسخ احتياطي ZIP',
        body: 'صدّر كل شيء في ملف ZIP واحد، واستعده باستراتيجية دمج أو استبدال، مع إعادة جدولة التذكيرات.',
      },
    ],
  },
  philosophy: {
    title: 'فلسفة التصميم',
    lead: 'Notey لا يحاول أن يكون مركزًا لكل شيء. هو مكان هادئ لكتابة شيء والرجوع إليه لاحقًا.',
    items: [
      {
        title: 'الهدوء أولًا',
        body: 'واجهة بلا ضجيج: عنوان كبير، محتوى واضح، وحركة قصيرة وناعمة تتبع اتجاه القراءة.',
      },
      {
        title: 'ورق لا زجاج فقط',
        body: 'الأسطح الأساسية تشبه الورق، والزجاج المصنفر يظهر في الطبقات الثانوية فقط ليبرز المحتوى.',
      },
      {
        title: 'احترام اللغة والاتجاه',
        body: 'واجهة كاملة بالعربية والفرنسية والإنجليزية والروسية، مع دعم كامل للاتجاه من اليمين إلى اليسار.',
      },
      {
        title: 'بلا حساب',
        body: 'لا شاشة تسجيل دخول ولا اشتراك ولا بريد إلكتروني. تفتح التطبيق وتكتب.',
      },
    ],
  },
  appearance: {
    title: 'المظهر الفاتح والداكن',
    lead: 'صُمّم الوضعان معًا، وليس أحدهما تحويلًا للآخر. كل سطح وحدّ وظل مضبوط في الحالتين.',
    light: {
      title: 'ورق كريمي',
      body: 'خلفية ورقية دافئة، وزجاج مشمشي، ونص حبري داكن، وتدرّج شروق في العنوان.',
    },
    dark: {
      title: 'غرافيت دافئ',
      body: 'غرافيت داكن دافئ، وزجاج جمرة عميق، وضوء كهرماني خفيف يحفظ الراحة الليلية.',
    },
    note: 'يمكنك اتباع سمة النظام أو تثبيت الفاتح أو الداكن يدويًا من إعدادات التطبيق.',
  },
  specs: {
    title: 'معلومات التطبيق',
    labels: {
      appName: 'اسم التطبيق',
      platform: 'المنصة',
      version: 'الإصدار',
      versionCode: 'رقم النسخة (Version Code)',
      minAndroid: 'الحد الأدنى لنظام أندرويد',
      category: 'الفئة',
      developer: 'المطوّر الرسمي',
      packageName: 'اسم الحزمة',
      format: 'صيغة الملف',
      apkName: 'اسم ملف APK',
      apkSize: 'حجم ملف APK',
      releaseDate: 'تاريخ النشر',
    },
    categoryValue: 'الإنتاجية والملاحظات',
  },
  download: {
    title: 'التحميل',
    lead:
      'الإصدار 2.1.1 متاح من صفحة الإصدارات الرسمية على GitHub، وهي المصدر الوحيد الموصى به. الملف حزمة تثبيت موقّعة من TECH VISION DZ، ويمكن تثبيتها فوق النسخة السابقة دون فقدان الملاحظات.',
    note:
      'لتحديث Notey، ثبّت ملف APK الجديد فوق التطبيق الحالي ولا تلغِ التثبيت أولًا: إلغاء التثبيت يحذف مساحة التطبيق الخاصة وكل ملاحظاتك ومرفقاتك.',
    primaryLabel: 'تحميل Notey {version} (APK)',
    releaseLabel: 'صفحة الإصدار على GitHub',
    versionLabel: 'الإصدار',
    versionCodeLabel: 'رقم النسخة',
    sizeLabel: 'الحجم',
    shaTitle: 'بصمة ملف APK (SHA-256)',
    shaText:
      'قارن بصمة الملف بعد التنزيل للتأكد من أن ملف APK أصلي ولم يُعدّل. هذه بصمة الملف وليست بصمة شهادة التوقيع، وقد تحقّقنا منها مقابل ملف الإصدار المنشور.',
    copyLabel: 'نسخ البصمة',
    copiedLabel: 'تم النسخ',
    copyError: 'تعذّر النسخ تلقائيًا؛ حدّد القيمة يدويًا.',
  },
  security: {
    title: 'الأمان والأصالة',
    lead:
      'نزّل Notey من صفحة الإصدارات الرسمية على GitHub أو من هذه الصفحة. قبل التثبيت تحقّق من اسم الحزمة ورقم النسخة والبصمة، ولا تثبّت نسخًا معدّلة.',
    items: [
      'إصدار رسمي موقّع من TECH VISION DZ باسم الحزمة com.techvisiondz.notey.',
      'الإصدار 2.1.1 برقم نسخة 9، فلا يُخفَّض الإصدار عند التثبيت فوق نسخة أحدث.',
      'التطبيق لا يعلن إذن الإنترنت، لذلك لا يستطيع إرسال أي بيانات خارج الجهاز.',
      'لا يحتوي التطبيق على حزم تحليلات أو إعلانات أو تقارير أعطال أو شبكات اجتماعية.',
      'لا تثبّت نسخة من مصدر غير موثوق، وتحقّق دائمًا من بصمة الملف.',
    ],
    note: 'بعد التنزيل احسب SHA-256 للملف وقارنه بالقيمة أعلاه قبل التثبيت.',
  },
  install: {
    title: 'طريقة التثبيت',
    steps: [
      'اضغط زر التحميل أعلى الصفحة لتنزيل ملف APK الرسمي للإصدار 2.1.1 من GitHub.',
      'افتح الملف من إشعار التنزيل أو من مدير الملفات.',
      'إذا طلب Android ذلك، اسمح بالتثبيت من هذا المصدر لهذه المرة فقط.',
      'أكمل التثبيت ثم افتح Notey.',
      'لا تلغِ تثبيت النسخة القديمة قبل التحديث، حتى تبقى ملاحظاتك ومرفقاتك.',
    ],
  },
  privacySummary: {
    title: 'الخصوصية والأمان',
    lead:
      'نموذج خصوصية Notey بنيوي وليس وعدًا: القدرة على إرسال البيانات خارج الجهاز غير موجودة في التطبيق.',
    items: [
      'لا إذن إنترنت ولا خادم ولا مزامنة سحابية.',
      'لا حسابات ولا تحليلات ولا إعلانات ولا تتبع سلوكي.',
      'النسخ الاحتياطي في Android معطّل، والتصدير اليدوي هو الطريقة الوحيدة لنقل الملاحظات.',
    ],
    linkLabel: 'اقرأ سياسة خصوصية Notey',
  },
  links: {
    title: 'روابط مفيدة',
    items: [
      {
        label: 'سياسة خصوصية Notey',
        note: 'ما يحفظه التطبيق محليًا، والأذونات، والنسخ الاحتياطي، وحذف البيانات.',
      },
      {
        label: 'صفحة الإصدار الرسمية على GitHub',
        note: 'ملاحظات الإصدار v2.1.1 وملف APK الرسمي.',
      },
      {
        label: 'مستودع Notey على GitHub',
        note: 'المستودع الرسمي TechVisionDZ/notey.',
      },
      {
        label: 'صفحة تطبيق TECH VISION DZ',
        note: 'تطبيق TECH VISION DZ لأندرويد: الأخبار والمقالات التقنية.',
      },
    ],
  },
  privacyFooter: 'لمعرفة كيفية تعامل التطبيق مع بياناتك، اقرأ سياسة خصوصية Notey.',
}

const en: NoteyCopy = {
  langSwitchLabel: 'Choose page language',
  metaTitle: 'Notey — a quiet notes app for Android',
  metaDescription:
    'Download the official Notey 2.1.1 for Android: offline notes, folders, tags, attachments and reminders in the new Sunlit Paper identity. No internet permission, no accounts, no tracking.',
  heroBadge: 'Official app · Version {version} · Sunlit Paper',
  heroTitle: 'Notey — a quiet place for your notes',
  heroSubtitle:
    'Notey is an offline-first Android notes app. Every note, folder, tag, attachment and reminder stays in private storage on your device. Version 2.1.1 introduces Sunlit Paper: warm paper, frosted glass and sunrise gold and coral gradients.',
  downloadCta: 'Download Notey {version} (APK)',
  releaseCta: 'View the release on GitHub',
  privacyCta: 'Privacy Policy',
  facts: [
    'Platform: Android',
    'Category: Productivity',
    'Developer: TECH VISION DZ',
    'Works fully offline',
  ],
  overview: {
    title: 'Your notes stay on your device',
    lead:
      'Notey is built around one idea: what you write stays yours. There is no account, no server and no cloud sync, and the app does not request the internet permission at all, so it cannot send your content anywhere.',
    points: [
      {
        title: 'Local by design',
        body: 'Notes, folders, tags and attachments live in the app private storage and open instantly with no network wait.',
      },
      {
        title: 'Full organisation',
        body: 'Folders, tags, pinned notes, favourites, an archive and a trash, with Arabic-aware search.',
      },
      {
        title: 'Reminders from the device',
        body: 'A reminder on any note is scheduled locally with WorkManager and shown on time without any external service.',
      },
    ],
    stats: [
      { name: 'Accounts', value: '0' },
      { name: 'Cloud services', value: '0' },
      { name: 'Interface languages', value: '4' },
      { name: 'Offline', value: '100%' },
    ],
  },
  whatsNew: {
    title: "What's new in Notey 2.1.1",
    lead:
      'This release is a complete redesign, not a repaint. Notes, folders, tags, attachments, reminders and backup behave as before; everything you see and touch is new.',
    items: [
      'A completely redesigned interface, from the home screen to the smallest dialog.',
      'A new visual identity called Sunlit Paper, built around the new official logo.',
      'A new official logo: a sunrise tile in gold and coral holding a cream page and a white N.',
      'A large-title home screen, plus a redesigned note editor and metadata panel.',
      'A calendar and dashboard with a new appearance and clearer indicators.',
      'Redesigned settings, backup, permissions, notifications and privacy screens.',
      'Refreshed light and dark themes: warm cream paper and warm graphite under amber light.',
      'A new launcher icon, splash screen and notification mark drawn from the official logo.',
    ],
  },
  showcase: {
    title: 'The Sunlit Paper identity',
    lead:
      'One identity ties the logo to the interface: warm sunrise light on quiet paper. Colours, surfaces and type were designed together for both light and dark.',
    note:
      'The Notey repositories do not publish real device screenshots yet, so this page shows no interface images. What you see here is the official identity, palette and surfaces, not a simulation of the app screens.',
    cards: [
      {
        title: 'The sunrise tile',
        body: 'A gradient from gold to coral carries a cream folded page and a white N.',
      },
      {
        title: 'Frosted glass',
        body: 'Translucent surfaces with a soft blur and faint light edges give content depth without noise.',
      },
      {
        title: 'Soft light',
        body: 'Diffused light and short shadows on paper surfaces, with a modern and balanced iOS feel.',
      },
      {
        title: 'Continuous corners',
        body: 'Consistent rounded corners on cards, buttons and icons, with generous reading spacing.',
      },
    ],
    paletteLabel: 'Official identity palette',
    palette: PALETTE_VALUES.map((color, index) => ({
      name: ['Sunrise gold', 'Amber', 'Coral', 'Cream'][index],
      value: color.value,
    })),
  },
  features: {
    title: 'What the app can do',
    lead: 'Everything below ships in version 2.1.1 and is documented in the official Notey repository.',
    items: [
      {
        title: 'Rich text',
        body: 'Bold, italic and underline, bullet and numbered lists and checklists, stored as a small Markdown subset.',
      },
      {
        title: 'Images and PDFs',
        body: 'Add images and PDFs through the system picker; each file is copied into private app storage.',
      },
      {
        title: 'Inline images',
        body: 'Embed an attached image in the note body, with a full-screen viewer and safe handling of deleted files.',
      },
      {
        title: 'Folders and tags',
        body: 'File a note into one folder and apply any number of tags, then rename or delete either without losing notes.',
      },
      {
        title: 'Archive and trash',
        body: 'Archive notes instead of deleting them, restore from trash, delete one permanently or empty the trash at once.',
      },
      {
        title: 'Smart Arabic search',
        body: 'Search titles, content, folder names and tag names, with folding of alef, hamza, alef maqsura, teh marbuta and tatweel.',
      },
      {
        title: 'Filters and sorting',
        body: 'Filters for favourites, archived, trash, folder, tag and dates, with eight sort orders.',
      },
      {
        title: 'Local reminders',
        body: 'Attach a date and time to any note; the reminder is scheduled on the device and opens the note when tapped.',
      },
      {
        title: 'Calendar and dashboard',
        body: 'A month grid marks active days and reminders, and a dashboard shows active, favourite and overdue notes.',
      },
      {
        title: 'ZIP backup',
        body: 'Export everything into one ZIP file and restore it with a merge or replace strategy, rescheduling reminders.',
      },
    ],
  },
  philosophy: {
    title: 'Design philosophy',
    lead: 'Notey does not try to be a hub for everything. It is a quiet place to write something down and come back to it.',
    items: [
      {
        title: 'Calm first',
        body: 'A quiet interface: a large title, clear content, and short soft motion that follows the reading direction.',
      },
      {
        title: 'Paper, not only glass',
        body: 'Primary surfaces read as paper; frosted glass appears only in secondary layers so content stays in front.',
      },
      {
        title: 'Language and direction',
        body: 'A complete interface in Arabic, French, English and Russian, with full right-to-left support.',
      },
      {
        title: 'No account',
        body: 'No sign-in screen, no subscription and no email address. You open the app and write.',
      },
    ],
  },
  appearance: {
    title: 'Light and dark appearance',
    lead: 'Both modes were designed together, not converted from one another. Every surface, border and shadow is tuned for each.',
    light: {
      title: 'Cream paper',
      body: 'A warm paper background, apricot glass, dark ink text and a sunrise gradient in the header.',
    },
    dark: {
      title: 'Warm graphite',
      body: 'Warm dark graphite, deep ember glass and a low amber light that keeps night reading comfortable.',
    },
    note: 'You can follow the system theme or force light or dark mode in the app settings.',
  },
  specs: {
    title: 'Application information',
    labels: {
      appName: 'App name',
      platform: 'Platform',
      version: 'Version',
      versionCode: 'Version code',
      minAndroid: 'Minimum Android version',
      category: 'Category',
      developer: 'Official developer',
      packageName: 'Package name',
      format: 'File format',
      apkName: 'APK file name',
      apkSize: 'APK file size',
      releaseDate: 'Release date',
    },
    categoryValue: 'Productivity and notes',
  },
  download: {
    title: 'Download',
    lead:
      'Version 2.1.1 is available from the official GitHub Releases page, the only recommended source. The file is a signed TECH VISION DZ package and installs over the previous version without losing your notes.',
    note:
      'To update Notey, install the new APK over the current app and do not uninstall first: uninstalling removes the private app storage and with it all your notes and attachments.',
    primaryLabel: 'Download Notey {version} (APK)',
    releaseLabel: 'Release page on GitHub',
    versionLabel: 'Version',
    versionCodeLabel: 'Version code',
    sizeLabel: 'Size',
    shaTitle: 'APK checksum (SHA-256)',
    shaText:
      'Compare this checksum after downloading to confirm the APK is original and unmodified. It is the file checksum, not the signing certificate fingerprint, and it was verified against the published release asset.',
    copyLabel: 'Copy checksum',
    copiedLabel: 'Copied',
    copyError: 'Could not copy automatically; select the value manually.',
  },
  security: {
    title: 'Security and authenticity',
    lead:
      'Download Notey from the official GitHub Releases page or from this page. Before installing, check the package name, version code and checksum, and never install a modified build.',
    items: [
      'An official release signed by TECH VISION DZ with the package name com.techvisiondz.notey.',
      'Version 2.1.1 with version code 9, so the version never goes backwards when installing an update.',
      'The app does not declare the internet permission, so it cannot send data off the device.',
      'No analytics, advertising, crash-reporting or social SDKs are included.',
      'Do not install a build from an untrusted source, and always verify the file checksum.',
    ],
    note: 'After downloading, compute the file SHA-256 and compare it with the value above before installing.',
  },
  install: {
    title: 'How to install',
    steps: [
      'Tap the download button above to get the official 2.1.1 APK from GitHub.',
      'Open the file from the download notification or a file manager.',
      'If Android asks, allow installation from that source for this install only.',
      'Finish the installation and open Notey.',
      'Do not uninstall the old version before updating, so your notes and attachments stay in place.',
    ],
  },
  privacySummary: {
    title: 'Privacy and security',
    lead:
      'Notey privacy is structural rather than promissory: the ability to send data off the device is not present in the app.',
    items: [
      'No internet permission, no server and no cloud sync.',
      'No accounts, analytics, advertising or behavioural tracking.',
      'Android backup is disabled, so a manual export is the only way to move your notes.',
    ],
    linkLabel: 'Read the Notey Privacy Policy',
  },
  links: {
    title: 'Useful links',
    items: [
      {
        label: 'Notey Privacy Policy',
        note: 'What the app stores locally, its permissions, backup and data deletion.',
      },
      {
        label: 'Official release page on GitHub',
        note: 'v2.1.1 release notes and the official APK file.',
      },
      {
        label: 'Notey repository on GitHub',
        note: 'The official TechVisionDZ/notey repository.',
      },
      {
        label: 'TECH VISION DZ app page',
        note: 'The TECH VISION DZ Android app for news and technology articles.',
      },
    ],
  },
  privacyFooter: 'To learn how the app handles your data, read the Notey Privacy Policy.',
}

const fr: NoteyCopy = {
  langSwitchLabel: 'Choisir la langue de la page',
  metaTitle: 'Notey — une application de notes sereine pour Android',
  metaDescription:
    'Téléchargez Notey 2.1.1 officiel pour Android : notes hors ligne, dossiers, étiquettes, pièces jointes et rappels dans la nouvelle identité Sunlit Paper. Sans permission internet, sans compte, sans suivi.',
  heroBadge: 'Application officielle · Version {version} · Sunlit Paper',
  heroTitle: 'Notey — un endroit calme pour vos notes',
  heroSubtitle:
    'Notey est une application Android de notes qui fonctionne hors ligne. Chaque note, dossier, étiquette, pièce jointe et rappel reste dans le stockage privé de votre appareil. La version 2.1.1 introduit Sunlit Paper : papier chaleureux, verre dépoli et dégradés or et corail.',
  downloadCta: 'Télécharger Notey {version} (APK)',
  releaseCta: 'Voir la version sur GitHub',
  privacyCta: 'Politique de confidentialité',
  facts: [
    'Plateforme : Android',
    'Catégorie : Productivité',
    'Développeur : TECH VISION DZ',
    'Fonctionne entièrement hors ligne',
  ],
  overview: {
    title: 'Vos notes restent sur votre appareil',
    lead:
      'Notey repose sur une idée simple : ce que vous écrivez reste à vous. Aucun compte, aucun serveur, aucune synchronisation, et l’application ne demande même pas la permission internet : elle ne peut donc rien envoyer.',
    points: [
      {
        title: 'Local par conception',
        body: 'Les notes, dossiers, étiquettes et pièces jointes vivent dans le stockage privé de l’application et s’ouvrent instantanément.',
      },
      {
        title: 'Organisation complète',
        body: 'Dossiers, étiquettes, notes épinglées, favoris, archive et corbeille, avec une recherche adaptée à l’arabe.',
      },
      {
        title: 'Rappels depuis l’appareil',
        body: 'Un rappel est planifié localement avec WorkManager et s’affiche à l’heure choisie sans service externe.',
      },
    ],
    stats: [
      { name: 'Comptes', value: '0' },
      { name: 'Services cloud', value: '0' },
      { name: 'Langues d’interface', value: '4' },
      { name: 'Hors ligne', value: '100%' },
    ],
  },
  whatsNew: {
    title: 'Nouveautés de Notey 2.1.1',
    lead:
      'Cette version est une refonte complète, pas un simple rafraîchissement. Les notes, dossiers, étiquettes, pièces jointes, rappels et sauvegardes fonctionnent comme avant ; tout ce que vous voyez est nouveau.',
    items: [
      'Une interface entièrement repensée, de l’écran d’accueil au plus petit dialogue.',
      'Une nouvelle identité visuelle, Sunlit Paper, construite autour du nouveau logo officiel.',
      'Un nouveau logo officiel : une tuile soleil levant or et corail portant une page crème et un N blanc.',
      'Un écran d’accueil à grand titre et un éditeur de notes repensé.',
      'Un calendrier et un tableau de bord avec une nouvelle apparence.',
      'Des écrans réglages, sauvegarde, permissions, notifications et confidentialité repensés.',
      'Des thèmes clair et sombre actualisés : papier crème chaleureux et graphite chaud sous une lumière ambrée.',
      'Une nouvelle icône, un écran de démarrage et une icône de notification issus du logo officiel.',
    ],
  },
  showcase: {
    title: 'L’identité Sunlit Paper',
    lead:
      'Une seule identité relie le logo à l’interface : une lumière de lever de soleil sur un papier calme. Couleurs, surfaces et typographie sont pensées ensemble pour les deux thèmes.',
    note:
      'Les dépôts Notey ne publient pas encore de captures d’écran réelles, cette page n’affiche donc aucune image d’interface. Ce que vous voyez est l’identité officielle, la palette et les surfaces, et non une simulation des écrans.',
    cards: [
      {
        title: 'La tuile du soleil',
        body: 'Un dégradé d’or vers corail porte une page crème pliée et un N blanc.',
      },
      {
        title: 'Verre dépoli',
        body: 'Des surfaces translucides avec un flou doux et de fines arêtes lumineuses donnent du relief au contenu.',
      },
      {
        title: 'Lumière douce',
        body: 'Une lumière diffuse et des ombres courtes sur les surfaces de papier, avec une sensation iOS moderne et équilibrée.',
      },
      {
        title: 'Angles continus',
        body: 'Des coins arrondis cohérents sur les cartes, boutons et icônes, avec un espacement de lecture généreux.',
      },
    ],
    paletteLabel: 'Palette officielle de l’identité',
    palette: PALETTE_VALUES.map((color, index) => ({
      name: ['Or du matin', 'Ambre', 'Corail', 'Crème'][index],
      value: color.value,
    })),
  },
  features: {
    title: 'Ce que l’application sait faire',
    lead: 'Tout ce qui suit est présent dans la version 2.1.1 et documenté dans le dépôt officiel Notey.',
    items: [
      {
        title: 'Texte enrichi',
        body: 'Gras, italique et souligné, listes à puces, numérotées et cases à cocher, enregistrés en Markdown simplifié.',
      },
      {
        title: 'Images et PDF',
        body: 'Ajoutez des images et des PDF avec le sélecteur du système ; chaque fichier est copié dans le stockage privé.',
      },
      {
        title: 'Images intégrées',
        body: 'Insérez une image jointe dans le corps de la note, avec une visionneuse plein écran et une gestion sûre des fichiers supprimés.',
      },
      {
        title: 'Dossiers et étiquettes',
        body: 'Classez une note dans un dossier et ajoutez autant d’étiquettes que vous voulez, sans perdre de notes.',
      },
      {
        title: 'Archive et corbeille',
        body: 'Archivez au lieu de supprimer, restaurez, supprimez définitivement ou videz la corbeille en une action.',
      },
      {
        title: 'Recherche arabe intelligente',
        body: 'Recherchez dans les titres, le contenu, les dossiers et les étiquettes, avec normalisation des variantes de lettres arabes.',
      },
      {
        title: 'Filtres et tri',
        body: 'Filtres pour favoris, archives, corbeille, dossier, étiquette et dates, avec huit ordres de tri.',
      },
      {
        title: 'Rappels locaux',
        body: 'Associez une date et une heure à une note ; le rappel est planifié sur l’appareil et ouvre la note.',
      },
      {
        title: 'Calendrier et tableau de bord',
        body: 'Une grille mensuelle marque les jours actifs et les rappels, et un tableau de bord résume vos notes.',
      },
      {
        title: 'Sauvegarde ZIP',
        body: 'Exportez tout dans un seul fichier ZIP et restaurez-le en fusionnant ou en remplaçant, rappels replanifiés.',
      },
    ],
  },
  philosophy: {
    title: 'Philosophie de design',
    lead: 'Notey ne cherche pas à tout centraliser. C’est un endroit calme pour écrire quelque chose et y revenir.',
    items: [
      {
        title: 'Le calme d’abord',
        body: 'Une interface silencieuse : un grand titre, un contenu clair et des animations courtes qui suivent le sens de lecture.',
      },
      {
        title: 'Du papier, pas seulement du verre',
        body: 'Les surfaces principales évoquent le papier ; le verre dépoli n’apparaît que dans les couches secondaires.',
      },
      {
        title: 'Langue et direction',
        body: 'Une interface complète en arabe, français, anglais et russe, avec une prise en charge totale de la droite à gauche.',
      },
      {
        title: 'Sans compte',
        body: 'Aucun écran de connexion, aucun abonnement, aucune adresse e-mail. Vous ouvrez l’application et vous écrivez.',
      },
    ],
  },
  appearance: {
    title: 'Apparence claire et sombre',
    lead: 'Les deux modes sont conçus ensemble, et non dérivés l’un de l’autre. Chaque surface, bordure et ombre est ajustée.',
    light: {
      title: 'Papier crème',
      body: 'Un fond papier chaleureux, un verre abricot, un texte encre foncée et un dégradé de lever de soleil.',
    },
    dark: {
      title: 'Graphite chaud',
      body: 'Un graphite sombre et chaud, un verre braise profond et une faible lumière ambrée pour lire la nuit.',
    },
    note: 'Vous pouvez suivre le thème du système ou forcer le mode clair ou sombre dans les réglages.',
  },
  specs: {
    title: 'Informations sur l’application',
    labels: {
      appName: 'Nom',
      platform: 'Plateforme',
      version: 'Version',
      versionCode: 'Code de version',
      minAndroid: 'Version Android minimale',
      category: 'Catégorie',
      developer: 'Développeur officiel',
      packageName: 'Nom du package',
      format: 'Format du fichier',
      apkName: 'Nom du fichier APK',
      apkSize: 'Taille du fichier APK',
      releaseDate: 'Date de publication',
    },
    categoryValue: 'Productivité et notes',
  },
  download: {
    title: 'Téléchargement',
    lead:
      'La version 2.1.1 est disponible sur la page officielle GitHub Releases, la seule source recommandée. Le fichier est un paquet signé TECH VISION DZ et s’installe par-dessus la version précédente sans perdre vos notes.',
    note:
      'Pour mettre à jour Notey, installez le nouvel APK par-dessus l’application et ne désinstallez pas d’abord : la désinstallation supprime le stockage privé et donc toutes vos notes et pièces jointes.',
    primaryLabel: 'Télécharger Notey {version} (APK)',
    releaseLabel: 'Page de version sur GitHub',
    versionLabel: 'Version',
    versionCodeLabel: 'Code de version',
    sizeLabel: 'Taille',
    shaTitle: 'Empreinte du fichier APK (SHA-256)',
    shaText:
      'Comparez cette empreinte après le téléchargement pour confirmer que l’APK est original. C’est l’empreinte du fichier, pas du certificat de signature, et elle a été vérifiée sur le fichier publié.',
    copyLabel: 'Copier l’empreinte',
    copiedLabel: 'Copié',
    copyError: 'Copie automatique impossible ; sélectionnez la valeur manuellement.',
  },
  security: {
    title: 'Sécurité et authenticité',
    lead:
      'Téléchargez Notey depuis la page GitHub Releases officielle ou depuis cette page. Avant l’installation, vérifiez le nom du package, le code de version et l’empreinte, et n’installez jamais une version modifiée.',
    items: [
      'Une version officielle signée par TECH VISION DZ avec le package com.techvisiondz.notey.',
      'La version 2.1.1 avec le code 9, donc jamais de version rétrogradée lors d’une mise à jour.',
      'L’application ne déclare pas la permission internet : elle ne peut pas envoyer de données.',
      'Aucun SDK d’analyse, de publicité, de rapport de plantage ou de réseau social.',
      'N’installez pas de version d’une source non fiable et vérifiez toujours l’empreinte.',
    ],
    note: 'Après le téléchargement, calculez le SHA-256 du fichier et comparez-le à la valeur ci-dessus.',
  },
  install: {
    title: 'Installation',
    steps: [
      'Touchez le bouton de téléchargement pour obtenir l’APK officiel 2.1.1 depuis GitHub.',
      'Ouvrez le fichier depuis la notification ou un gestionnaire de fichiers.',
      'Si Android le demande, autorisez l’installation depuis cette source pour cette fois.',
      'Terminez l’installation et ouvrez Notey.',
      'Ne désinstallez pas l’ancienne version avant la mise à jour, pour garder vos notes.',
    ],
  },
  privacySummary: {
    title: 'Confidentialité et sécurité',
    lead:
      'La confidentialité de Notey est structurelle : la capacité d’envoyer des données hors de l’appareil n’existe pas dans l’application.',
    items: [
      'Aucune permission internet, aucun serveur, aucune synchronisation cloud.',
      'Aucun compte, aucune analyse, aucune publicité, aucun suivi comportemental.',
      'La sauvegarde Android est désactivée : l’export manuel est le seul moyen de déplacer vos notes.',
    ],
    linkLabel: 'Lire la politique de confidentialité de Notey',
  },
  links: {
    title: 'Liens utiles',
    items: [
      {
        label: 'Politique de confidentialité de Notey',
        note: 'Ce que l’application stocke localement, ses permissions, la sauvegarde et la suppression.',
      },
      {
        label: 'Page de version officielle sur GitHub',
        note: 'Notes de la version v2.1.1 et fichier APK officiel.',
      },
      {
        label: 'Dépôt Notey sur GitHub',
        note: 'Le dépôt officiel TechVisionDZ/notey.',
      },
      {
        label: 'Page de l’application TECH VISION DZ',
        note: 'L’application Android TECH VISION DZ pour l’actualité technologique.',
      },
    ],
  },
  privacyFooter: 'Pour savoir comment l’application traite vos données, lisez la politique de confidentialité de Notey.',
}

const ru: NoteyCopy = {
  langSwitchLabel: 'Выбор языка страницы',
  metaTitle: 'Notey — спокойное приложение для заметок на Android',
  metaDescription:
    'Скачайте официальный Notey 2.1.1 для Android: заметки без интернета, папки, теги, вложения и напоминания в новом стиле Sunlit Paper. Без доступа к интернету, без аккаунтов и без слежки.',
  heroBadge: 'Официальное приложение · Версия {version} · Sunlit Paper',
  heroTitle: 'Notey — тихое место для ваших заметок',
  heroSubtitle:
    'Notey — приложение для заметок на Android, которое работает без интернета. Каждая заметка, папка, тег, вложение и напоминание хранятся в приватном хранилище на вашем устройстве. Версия 2.1.1 представляет Sunlit Paper: тёплая бумага, матовое стекло и градиенты золота и коралла.',
  downloadCta: 'Скачать Notey {version} (APK)',
  releaseCta: 'Релиз на GitHub',
  privacyCta: 'Политика конфиденциальности',
  facts: [
    'Платформа: Android',
    'Категория: продуктивность',
    'Разработчик: TECH VISION DZ',
    'Полностью работает офлайн',
  ],
  overview: {
    title: 'Ваши заметки остаются на устройстве',
    lead:
      'Notey построен вокруг одной идеи: то, что вы написали, остаётся вашим. Нет аккаунта, сервера и облачной синхронизации, и приложение даже не запрашивает доступ к интернету, поэтому не может ничего отправить.',
    points: [
      {
        title: 'Локально по своей природе',
        body: 'Заметки, папки, теги и вложения находятся в приватном хранилище приложения и открываются мгновенно.',
      },
      {
        title: 'Полная организация',
        body: 'Папки, теги, закреплённые заметки, избранное, архив и корзина, а также поиск с учётом арабского письма.',
      },
      {
        title: 'Напоминания с устройства',
        body: 'Напоминание планируется локально через WorkManager и появляется вовремя без внешних сервисов.',
      },
    ],
    stats: [
      { name: 'Аккаунты', value: '0' },
      { name: 'Облачные сервисы', value: '0' },
      { name: 'Языки интерфейса', value: '4' },
      { name: 'Офлайн', value: '100%' },
    ],
  },
  whatsNew: {
    title: 'Что нового в Notey 2.1.1',
    lead:
      'Это полный редизайн, а не косметическое обновление. Заметки, папки, теги, вложения, напоминания и резервные копии работают как раньше; всё, что вы видите и трогаете, стало новым.',
    items: [
      'Полностью переработанный интерфейс — от главного экрана до самого маленького диалога.',
      'Новая визуальная айдентика Sunlit Paper, построенная вокруг нового официального логотипа.',
      'Новый официальный логотип: плитка рассвета от золота к кораллу с кремовой страницей и белой буквой N.',
      'Главный экран с крупным заголовком и переработанный редактор заметок.',
      'Календарь и панель обзора с новым оформлением и более понятными индикаторами.',
      'Переработанные настройки, резервное копирование, разрешения, уведомления и экран конфиденциальности.',
      'Обновлённые светлая и тёмная темы: тёплая кремовая бумага и тёплый графит в свете янтаря.',
      'Новая иконка запуска, заставка и значок уведомлений на основе официального логотипа.',
    ],
  },
  showcase: {
    title: 'Айдентика Sunlit Paper',
    lead:
      'Одна айдентика связывает логотип с интерфейсом: тёплый свет рассвета на спокойной бумаге. Цвета, поверхности и шрифт созданы вместе для обеих тем.',
    note:
      'В репозиториях Notey пока нет настоящих снимков экрана, поэтому на этой странице нет изображений интерфейса. Здесь показаны официальная айдентика, палитра и поверхности, а не имитация экранов.',
    cards: [
      {
        title: 'Плитка рассвета',
        body: 'Градиент от золота к кораллу несёт кремовую страницу с загнутым углом и белую букву N.',
      },
      {
        title: 'Матовое стекло',
        body: 'Полупрозрачные поверхности с мягким размытием и тонкими светлыми гранями дают глубину без шума.',
      },
      {
        title: 'Мягкий свет',
        body: 'Рассеянный свет и короткие тени на бумажных поверхностях, современное и сбалансированное ощущение iOS.',
      },
      {
        title: 'Непрерывные углы',
        body: 'Согласованные скругления карточек, кнопок и иконок и просторные интервалы для чтения.',
      },
    ],
    paletteLabel: 'Официальная палитра',
    palette: PALETTE_VALUES.map((color, index) => ({
      name: ['Золото рассвета', 'Янтарь', 'Коралл', 'Крем'][index],
      value: color.value,
    })),
  },
  features: {
    title: 'Возможности приложения',
    lead: 'Всё перечисленное есть в версии 2.1.1 и описано в официальном репозитории Notey.',
    items: [
      {
        title: 'Форматированный текст',
        body: 'Жирный, курсив и подчёркивание, маркированные, нумерованные списки и чек-листы в упрощённом Markdown.',
      },
      {
        title: 'Изображения и PDF',
        body: 'Добавляйте изображения и PDF через системный выбор файлов; каждый файл копируется в приватное хранилище.',
      },
      {
        title: 'Изображения в тексте',
        body: 'Вставляйте вложение в текст заметки, с полноэкранным просмотром и безопасной обработкой удалённых файлов.',
      },
      {
        title: 'Папки и теги',
        body: 'Поместите заметку в одну папку и добавьте любое число тегов, переименовывайте и удаляйте их без потери заметок.',
      },
      {
        title: 'Архив и корзина',
        body: 'Отправляйте заметки в архив, восстанавливайте из корзины, удаляйте навсегда или очищайте корзину одним действием.',
      },
      {
        title: 'Умный арабский поиск',
        body: 'Поиск по заголовкам, тексту, папкам и тегам с нормализацией алифа, хамзы, аль-максуры, та-марбуты и татвиля.',
      },
      {
        title: 'Фильтры и сортировка',
        body: 'Фильтры избранного, архива, корзины, папки, тега и дат, а также восемь вариантов сортировки.',
      },
      {
        title: 'Локальные напоминания',
        body: 'Привяжите дату и время к заметке; напоминание планируется на устройстве и открывает заметку.',
      },
      {
        title: 'Календарь и обзор',
        body: 'Сетка месяца отмечает активные дни и напоминания, а панель обзора показывает активные и просроченные заметки.',
      },
      {
        title: 'Резервная копия ZIP',
        body: 'Экспортируйте всё в один ZIP-файл и восстановите его с объединением или заменой, напоминания переносятся.',
      },
    ],
  },
  philosophy: {
    title: 'Философия дизайна',
    lead: 'Notey не пытается стать центром всего. Это тихое место, чтобы записать мысль и вернуться к ней.',
    items: [
      {
        title: 'Сначала спокойствие',
        body: 'Тихий интерфейс: крупный заголовок, ясный контент и короткие мягкие движения по направлению чтения.',
      },
      {
        title: 'Бумага, а не только стекло',
        body: 'Основные поверхности похожи на бумагу; матовое стекло появляется только во вторичных слоях.',
      },
      {
        title: 'Язык и направление',
        body: 'Полный интерфейс на арабском, французском, английском и русском с поддержкой письма справа налево.',
      },
      {
        title: 'Без аккаунта',
        body: 'Нет экрана входа, подписки и адреса почты. Вы открываете приложение и пишете.',
      },
    ],
  },
  appearance: {
    title: 'Светлое и тёмное оформление',
    lead: 'Обе темы созданы вместе, а не преобразованы одна из другой. Каждая поверхность, граница и тень настроены отдельно.',
    light: {
      title: 'Кремовая бумага',
      body: 'Тёплый бумажный фон, абрикосовое стекло, тёмный чернильный текст и градиент рассвета в заголовке.',
    },
    dark: {
      title: 'Тёплый графит',
      body: 'Тёплый тёмный графит, глубокое стекло углей и мягкий янтарный свет для комфортного чтения ночью.',
    },
    note: 'Можно следовать теме системы или принудительно включить светлый либо тёмный режим в настройках.',
  },
  specs: {
    title: 'Информация о приложении',
    labels: {
      appName: 'Название',
      platform: 'Платформа',
      version: 'Версия',
      versionCode: 'Код версии',
      minAndroid: 'Минимальная версия Android',
      category: 'Категория',
      developer: 'Официальный разработчик',
      packageName: 'Имя пакета',
      format: 'Формат файла',
      apkName: 'Имя файла APK',
      apkSize: 'Размер файла APK',
      releaseDate: 'Дата выпуска',
    },
    categoryValue: 'Продуктивность и заметки',
  },
  download: {
    title: 'Загрузка',
    lead:
      'Версия 2.1.1 доступна на официальной странице GitHub Releases — единственном рекомендуемом источнике. Это подписанный пакет TECH VISION DZ, который устанавливается поверх предыдущей версии без потери заметок.',
    note:
      'Чтобы обновить Notey, установите новый APK поверх приложения и не удаляйте его заранее: удаление стирает приватное хранилище и все заметки с вложениями.',
    primaryLabel: 'Скачать Notey {version} (APK)',
    releaseLabel: 'Страница релиза на GitHub',
    versionLabel: 'Версия',
    versionCodeLabel: 'Код версии',
    sizeLabel: 'Размер',
    shaTitle: 'Контрольная сумма APK (SHA-256)',
    shaText:
      'Сравните сумму после загрузки, чтобы убедиться, что APK оригинален. Это сумма файла, а не отпечаток сертификата подписи, и она проверена по опубликованному файлу релиза.',
    copyLabel: 'Копировать сумму',
    copiedLabel: 'Скопировано',
    copyError: 'Не удалось скопировать автоматически; выделите значение вручную.',
  },
  security: {
    title: 'Безопасность и подлинность',
    lead:
      'Скачивайте Notey только со страниц GitHub Releases или с этой страницы. Перед установкой проверьте имя пакета, код версии и сумму и не устанавливайте изменённые сборки.',
    items: [
      'Официальный релиз, подписанный TECH VISION DZ, с пакетом com.techvisiondz.notey.',
      'Версия 2.1.1 с кодом 9, поэтому версия не понижается при обновлении.',
      'Приложение не объявляет разрешение на интернет и не может передавать данные.',
      'Нет SDK аналитики, рекламы, отчётов о сбоях и социальных сетей.',
      'Не устанавливайте сборки из ненадёжных источников и всегда проверяйте сумму файла.',
    ],
    note: 'После загрузки вычислите SHA-256 файла и сравните его со значением выше.',
  },
  install: {
    title: 'Установка',
    steps: [
      'Нажмите кнопку загрузки, чтобы получить официальный APK 2.1.1 с GitHub.',
      'Откройте файл из уведомления о загрузке или в файловом менеджере.',
      'Если Android запросит разрешение, разрешите установку из этого источника для текущей установки.',
      'Завершите установку и откройте Notey.',
      'Не удаляйте старую версию перед обновлением, чтобы ваши заметки и вложения сохранились.',
    ],
  },
  privacySummary: {
    title: 'Конфиденциальность и безопасность',
    lead:
      'Конфиденциальность Notey является структурной, а не декларативной: возможность отправки данных с устройства в приложении отсутствует.',
    items: [
      'Нет разрешения на интернет, сервера и облачной синхронизации.',
      'Нет аккаунтов, аналитики, рекламы и поведенческого отслеживания.',
      'Резервное копирование Android отключено: перенести заметки можно только вручную через экспорт.',
    ],
    linkLabel: 'Читать политику конфиденциальности Notey',
  },
  links: {
    title: 'Полезные ссылки',
    items: [
      {
        label: 'Политика конфиденциальности Notey',
        note: 'Что приложение сохраняет локально, разрешения, резервное копирование и удаление данных.',
      },
      {
        label: 'Страница релиза на GitHub',
        note: 'Примечания к версии v2.1.1 и официальный файл APK.',
      },
      {
        label: 'Репозиторий Notey на GitHub',
        note: 'Официальный репозиторий TechVisionDZ/notey.',
      },
      {
        label: 'Страница приложения TECH VISION DZ',
        note: 'Приложение TECH VISION DZ для Android: новости и технические статьи.',
      },
    ],
  },
  privacyFooter: 'Чтобы узнать, как приложение работает с вашими данными, прочитайте политику конфиденциальности Notey.',
}

export const noteyCopy: Record<NoteyLanguage, NoteyCopy> = {
  ar,
  en,
  fr,
  ru,
}
