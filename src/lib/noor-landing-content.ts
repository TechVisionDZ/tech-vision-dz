// Copy for the /Noor landing page in every supported language. Arabic stays the
// default and keeps the exact strings the page always showed; the other
// languages state the same facts. Release numbers come from
// src/lib/noor-release.ts and are interpolated into the labels at render time.

import type { LegalLanguage } from './legal'
import type { LandingLink, LandingPoint } from './app-landing-content'

export interface NoorLandingCopy {
  metaTitle: string
  metaDescription: string
  languageLabel: string
  badge: string
  title: string
  subtitle: string
  downloadCta: string
  releaseCta: string
  downloadsLabel: string
  facts: string[]
  identityTitle: string
  identityNote: string
  identityPoints: LandingPoint[]
  paletteLabel: string
  paletteColors: string[]
  featuresTitle: string
  features: LandingPoint[]
  screensTitle: string
  screensNote: string
  screens: string[]
  whatsNewTitle: string
  highlights: string[]
  fullNotes: string
  infoTitle: string
  bytesUnit: string
  specLabels: {
    appName: string
    platform: string
    version: string
    versionCode: string
    minAndroid: string
    category: string
    provider: string
    packageName: string
    fileFormat: string
    apkFileName: string
    apkSize: string
    publishedAt: string
  }
  categoryValue: string
  downloadTitle: string
  downloadLead: string
  downloadSpecLabels: { version: string; versionCode: string; size: string }
  downloadPrimary: string
  downloadRelease: string
  downloadApkPure: string
  apkpureAria: string
  downloadNote: string
  shaTitle: string
  shaText: string
  copyLabel: string
  copyAria: string
  copied: string
  copyNote: string
  copyFailed: string
  certTitle: string
  certText: string
  certCopyAria: string
  securityTitle: string
  securityLead: string
  securityPoints: string[]
  securityNote: string
  installTitle: string
  installSteps: string[]
  privacyTitle: string
  privacyNote: string
  privacyButton: string
  linksTitle: string
  links: LandingLink[]
  privacyLead: string
  privacyLink: string
}

const GITHUB_REPO_URL = 'https://github.com/TechVisionDZ/Noor'

export const NOOR_LANDING: Record<LegalLanguage, NoorLandingCopy> = {
  ar: {
    metaTitle: 'NOOR — تطبيق القرآن والأذكار',
    metaDescription:
      'حمّل تطبيق NOOR الرسمي لأندرويد: القرآن الكريم كاملًا دون اتصال، والأذكار، ومواقيت الصلاة، والقبلة، والتسبيح، والتلاوة الصوتية، مع التحقق من بصمة SHA-256.',
    languageLabel: 'اختر اللغة',
    badge: 'التطبيق الرسمي · الإصدار {version}',
    title: 'NOOR — تطبيق القرآن والأذكار',
    subtitle:
      'NOOR تطبيق أندرويد للقرآن الكريم والأذكار ومواقيت الصلاة والقبلة والتسبيح، بهوية إسلامية أنيقة وتصميم زجاجي زمردي جديد في الإصدار {version}. حمّل الإصدار الرسمي وتحقّق من بصمة ملف APK قبل التثبيت.',
    downloadCta: 'تحميل NOOR {version} (APK)',
    releaseCta: 'عرض الإصدار على GitHub',
    downloadsLabel: 'تحميل',
    facts: [
      'المنصة: Android',
      'الفئة: القرآن والأذكار',
      'المطوّر: TECH VISION DZ',
      'تحديثات يدوية عبر الإصدارات الرسمية',
    ],
    identityTitle: 'هوية NOOR الجديدة',
    identityNote:
      'شهد الإصدار {version} تحولًا كاملًا في الهوية البصرية: نظام تصميم جديد يستبدل Microsoft Fluent 2، بهوية إسلامية أنيقة، وأسطح زجاجية شفافة، وتدرجات خضراء زمردية مدروسة. بقي شعار NOOR الرسمي كما هو دون أي تعديل، وأُعيد بناء كل شاشة حوله.',
    identityPoints: [
      {
        title: 'هوية إسلامية أنيقة',
        body: 'تصميم يحتفي بتراث الزخرفة الإسلامية بروح معاصرة، مع الحفاظ الكامل على شعار NOOR الرسمي دون أي تعديل.',
      },
      {
        title: 'أسطح زجاجية شفافة',
        body: 'بطاقات وأشرطة بطبقات شفافة وحدود ضوئية رقيقة، وضبابية خلفية تمنح المحتوى عمقًا.',
      },
      {
        title: 'نظام تصميم موحّد',
        body: 'نظام تصميم جديد مبني على Jetpack Compose يعيد بناء الشاشات والمكوّنات والأيقونات باتساق واحد.',
      },
      {
        title: 'طباعة وتباعد محسّنان',
        body: 'تسلسل طباعي أوضح وتباعد أرحب لقراءة مريحة للقرآن والأذكار، في الوضعين الفاتح والداكن.',
      },
    ],
    paletteLabel: 'لوحة إضاءة مستوحاة من هوية NOOR',
    paletteColors: ['زمردي', 'أخضر زمردي فاتح', 'نعناعي'],
    featuresTitle: 'مميزات التطبيق',
    features: [
      {
        title: 'القرآن الكريم كاملًا دون اتصال',
        body: 'نص القرآن مضمّن داخل التطبيق، مع عرض السور والآيات والتنقّل بينها دون الحاجة إلى إنترنت.',
      },
      {
        title: 'البحث في القرآن',
        body: 'ابحث في نص القرآن الكريم بالكلمات المفتاحية، مع فهرس سور وأرقام آيات أوضح في التصميم الجديد.',
      },
      {
        title: 'العلامات وتقدّم القراءة',
        body: 'احفظ علاماتك المرجعية في الآيات وتابع موضع القراءة للعودة إليه لاحقًا.',
      },
      {
        title: 'مواقيت الصلاة بالجدول اليومي الجديد',
        body: 'جدول يومي أنيق يعرض الصلوات الخمس، مع مؤشر للصلاة الحالية وتجربة عدّ تنازلي معاد تصميمها.',
      },
      {
        title: 'اتجاه القبلة والبوصلة',
        body: 'بوصلة محدّثة تحسب اتجاه القبلة من موقعك، مع قراءة مستشعر الدوران في الجهاز.',
      },
      {
        title: 'الأذكار وتصنيفاتها',
        body: 'أذكار مضمّنة تعمل دون اتصال، مصنّفة حسب الحالة والوقت، بواجهة تصفّح جديدة.',
      },
      {
        title: 'التسبيح الرقمي',
        body: 'عدّاد تسبيح بواجهة محدّثة، مع حفظ الجلسة والعدّاد على جهازك.',
      },
      {
        title: 'التلاوة الصوتية',
        body: 'استمع إلى التلاوة آيةً بآية لثمانية قرّاء، تُبثّ عند الطلب عبر الإنترنت.',
      },
      {
        title: 'تنبيهات الصلاة والأذان',
        body: 'تنبيه لكل صلاة في وقتها، مع إمكانية تفعيل الأذان لكل صلاة على حدة وإشعار تحكم أثناء التشغيل.',
      },
      {
        title: 'أربع واجهات لغوية',
        body: 'العربية والإنجليزية والفرنسية والروسية، مع دعم كامل للاتجاه من اليمين إلى اليسار.',
      },
      {
        title: 'الوضع الفاتح والداكن',
        body: 'اختر المظهر الفاتح أو الداكن أو حسب إعدادات النظام، مع انتقالات واجهة سلسة.',
      },
      {
        title: 'موقع تلقائي أو إحداثيات يدوية',
        body: 'استخدم موقعك لحساب المواقيت والقبلة، أو أدخل خط العرض وخط الطول يدويًا دون مشاركة الموقع.',
      },
    ],
    screensTitle: 'شاشات التطبيق',
    screensNote:
      'يعرض تطبيق NOOR في الإصدار {version} الشاشات التالية، جميعها بالتصميم الزجاجي الجديد:',
    screens: [
      'الرئيسية',
      'القرآن',
      'قراءة السورة',
      'البحث',
      'العلامات',
      'مواقيت الصلاة',
      'القبلة',
      'الأذكار',
      'التسبيح',
      'الإعدادات',
    ],
    whatsNewTitle: 'ما الجديد في {version}',
    highlights: [
      'إعادة تصميم كاملة للواجهة بنظام تصميم جديد يستبدل Microsoft Fluent 2، بأسطح زجاجية متعددة الطبقات.',
      'مواقيت الصلاة بواجهة يومية جديدة تعرض الصلوات الخمس ومؤشر الصلاة الحالية وتجربة عدّ تنازلي معاد تصميمها.',
      'مكتبة القرآن وتجربة القراءة والبحث والعلامات والتنقّل أعيد تصميمها بالكامل.',
      'واجهة بوصلة القبلة محدّثة بعناصر بصرية حديثة.',
      'تصفّح الأذكار وتصنيفاتها وتجربة التسبيح الرقمي بواجهات جديدة.',
      'الإعدادات والتشغيل الأول وشاشات «حول» و«الخصوصية» و«الأذونات» أُعيد تصميمها، ومشاركة التطبيق تستخدم صفحة NOOR الرسمية.',
      'أُزيل نظام التحديث الداخلي السابق القائم على GitHub وبنيتُه بالكامل، فلم يبقَ في التطبيق أي فحص تحديثات أو تنزيل أو تثبيت تلقائي.',
    ],
    fullNotes: 'ملاحظات الإصدار الكاملة',
    infoTitle: 'معلومات التطبيق',
    bytesUnit: 'بايت',
    specLabels: {
      appName: 'اسم التطبيق',
      platform: 'المنصة',
      version: 'الإصدار',
      versionCode: 'رقم النسخة (Version Code)',
      minAndroid: 'الحد الأدنى لنظام أندرويد',
      category: 'الفئة',
      provider: 'المطوّر الرسمي',
      packageName: 'اسم الحزمة',
      fileFormat: 'صيغة الملف',
      apkFileName: 'اسم ملف APK',
      apkSize: 'حجم ملف APK',
      publishedAt: 'تاريخ النشر',
    },
    categoryValue: 'القرآن والأذكار',
    downloadTitle: 'التحميل',
    downloadLead:
      'الإصدار الحالي ({version}) متاح للتحميل مباشرة من صفحة الإصدارات الرسمية على GitHub، وهي المصدر الرسمي الموصى به. الملف هو حزمة التثبيت الرسمية الموقّعة من TECH VISION DZ، ولا يتضمن التطبيق أي أداة تحديث تلقائي.',
    downloadSpecLabels: { version: 'الإصدار', versionCode: 'رقم النسخة', size: 'الحجم' },
    downloadPrimary: 'التحميل الرسمي — GitHub ({version})',
    downloadRelease: 'عرض الإصدار على GitHub',
    downloadApkPure: 'التحميل البديل — APKPure',
    apkpureAria: 'التحميل البديل عبر APKPure',
    downloadNote:
      'تُوزَّع تحديثات NOOR يدويًا: تنزّل الإصدار الجديد من هذه الصفحة أو من صفحة الإصدارات الرسمية وتثبّته بنفسك. أُزيل نظام التحديث الداخلي في الإصدار {version}، فلم يبقَ في التطبيق أي فحص تحديثات أو تنزيل أو تثبيت تلقائي.',
    shaTitle: 'بصمة ملف APK (SHA-256)',
    shaText:
      'قارن بصمة الملف بعد التنزيل للتأكد من أن ملف APK أصلي ولم يتم التلاعب به. هذه بصمة ملف APK وليست بصمة شهادة التوقيع.',
    copyLabel: 'نسخ البصمة',
    copyAria: 'نسخ بصمة ملف APK (SHA-256)',
    copied: 'تم النسخ',
    copyNote: 'تم النسخ إلى الحافظة.',
    copyFailed: 'تعذّر النسخ تلقائيًا؛ حدّد القيمة يدويًا.',
    certTitle: 'شهادة التوقيع الإنتاجية (بصمة الشهادة)',
    certText:
      'هذه بصمة شهادة التوقيع التي وُقّع بها الإصدار الإنتاجي، وهي مختلفة عن بصمة ملف APK أعلاه. تُستخدم للتحقق من أن الإصدارات القادمة موقّعة بالشهادة نفسها.',
    certCopyAria: 'نسخ بصمة شهادة التوقيع',
    securityTitle: 'الأمان والأصالة',
    securityLead:
      'نزّل NOOR من صفحة الإصدارات الرسمية على GitHub أو من هذه الصفحة. قبل التثبيت، تحقّق من اسم التطبيق واسم الحزمة ورقم النسخة، ولا تثبّت نسخًا مخترقة أو معدّلة.',
    securityPoints: [
      'إصدار رسمي موقّع من TECH VISION DZ، واسم الحزمة dz.techvision.noor دون تغيير.',
      'الإصدار 1.5.0 برقم النسخة 16، فلا تُخفَّض النسخة عند التثبيت فوق نسخة أحدث.',
      'ملف APK أصلي غير معدّل، وبصمة SHA-256 منشورة أدناه للمقارنة بعد التنزيل.',
      'لا يتضمن الإصدار نظام تحديث داخلي: لا يفحص NOOR التحديثات ولا ينزّل ملفات APK ولا يثبّت أي تحديث.',
      'لا يُعلن التطبيق إذن REQUEST_INSTALL_PACKAGES، ولا يثبّت أي تطبيق أو حزمة نيابةً عنك.',
      'لا تثبّت نسخة معدّلة أو من مصدر غير موثوق، وتحقّق دائمًا من بصمة الملف.',
    ],
    securityNote:
      'بعد التحميل، احسب SHA-256 للملف وقارنه بالقيمة أعلاه للتأكد من سلامته. لا تثبّت ملفات APK من مصادر غير موثوقة.',
    installTitle: 'طريقة التثبيت',
    installSteps: [
      'اضغط زر التحميل أعلى الصفحة لتنزيل ملف APK الرسمي للإصدار {version} من صفحة الإصدارات الرسمية.',
      'بعد اكتمال التنزيل، افتح الملف من إشعار التنزيل أو من مدير الملفات.',
      'إذا طلب Android ذلك، اسمح بالتثبيت من هذا المصدر (المتصفح أو مدير الملفات) لهذا التثبيت فقط.',
      'تحقّق اختياريًا من اسم الحزمة dz.techvision.noor ومن بصمة SHA-256 المعروضة في هذه الصفحة.',
      'أكمل التثبيت ثم افتح NOOR.',
    ],
    privacyTitle: 'الخصوصية',
    privacyNote:
      'يعمل NOOR دون حساب ولا إعلانات ولا تحليلات. تُحفظ إعدادات التطبيق والعلامات وتقدّم القراءة وعدّادات الأذكار والتسبيح ومواقيت الصلاة على جهازك، ويتصل التطبيق بخدمات خارجية محدّدة فقط: Aladhan لمواقيت الصلاة، وEveryAyah لبثّ التلاوة، وخدمات موقع Google Play لحساب الموقع عند تفعيل الموقع التلقائي. لا يتضمن التطبيق أي فحص تحديثات ولا إبلاغ عن الحساب.',
    privacyButton: 'سياسة خصوصية NOOR',
    linksTitle: 'روابط مفيدة',
    links: [
      {
        label: 'سياسة خصوصية NOOR',
        href: '/Noor/Privacy',
        note: 'ما يحفظه التطبيق محليًا، وأذونات الموقع والإشعارات، والخدمات الخارجية، وحذف البيانات.',
        external: false,
      },
      {
        label: 'صفحة الإصدار الرسمية على GitHub',
        href: '{releaseUrl}',
        note: 'ملاحظات الإصدار {releaseTag} وملف APK الرسمي.',
        external: true,
      },
      {
        label: 'مستودع NOOR على GitHub',
        href: GITHUB_REPO_URL,
        note: 'المستودع الرسمي TechVisionDZ/Noor.',
        external: true,
      },
      {
        label: 'صفحة تطبيق TECH VISION DZ',
        href: '/app',
        note: 'تطبيق TECH VISION DZ لأندرويد: الأخبار والمقالات التقنية.',
        external: false,
      },
    ],
    privacyLead: 'لمعرفة كيفية تعامل التطبيق مع بياناتك، اقرأ',
    privacyLink: 'سياسة خصوصية NOOR',
  },
  en: {
    metaTitle: 'NOOR — Quran and remembrance app',
    metaDescription:
      'Download the official NOOR Android app: the full Quran offline, remembrances (adhkar), prayer times, qibla, tasbih and audio recitation, with a SHA-256 fingerprint you can verify.',
    languageLabel: 'Choose language',
    badge: 'Official app · version {version}',
    title: 'NOOR — Quran and remembrance app',
    subtitle:
      'NOOR is an Android app for the Quran, remembrances, prayer times, qibla and tasbih, with an elegant Islamic identity and a new emerald glass design in version {version}. Download the official release and check the APK fingerprint before you install.',
    downloadCta: 'Download NOOR {version} (APK)',
    releaseCta: 'View the release on GitHub',
    downloadsLabel: 'downloads',
    facts: [
      'Platform: Android',
      'Category: Quran and remembrances',
      'Developer: TECH VISION DZ',
      'Manual updates through the official releases',
    ],
    identityTitle: 'The new NOOR identity',
    identityNote:
      'Version {version} brought a complete visual change: a new design system that replaces Microsoft Fluent 2, with an elegant Islamic identity, transparent glass surfaces and measured emerald green gradients. The official NOOR logo is unchanged, and every screen was rebuilt around it.',
    identityPoints: [
      {
        title: 'An elegant Islamic identity',
        body: 'A design that celebrates Islamic ornament with a modern spirit, while keeping the official NOOR logo exactly as it is.',
      },
      {
        title: 'Transparent glass surfaces',
        body: 'Cards and bars with transparent layers, thin light borders and a background blur that gives the content depth.',
      },
      {
        title: 'One design system',
        body: 'A new design system built on Jetpack Compose rebuilds the screens, components and icons with one consistency.',
      },
      {
        title: 'Better type and spacing',
        body: 'A clearer type scale and wider spacing for comfortable reading of the Quran and remembrances, in light and dark mode.',
      },
    ],
    paletteLabel: 'A palette drawn from the NOOR identity',
    paletteColors: ['Emerald', 'Light emerald', 'Mint'],
    featuresTitle: 'App features',
    features: [
      {
        title: 'The full Quran offline',
        body: 'The Quran text is built into the app, with surahs and verses to read and move between without internet.',
      },
      {
        title: 'Search the Quran',
        body: 'Search the Quran text by keyword, with a clearer surah index and verse numbers in the new design.',
      },
      {
        title: 'Bookmarks and reading progress',
        body: 'Save bookmarks on verses and keep your reading position to return to later.',
      },
      {
        title: 'Prayer times with the new daily schedule',
        body: 'A clean daily schedule with the five prayers, a current-prayer marker and a redesigned countdown.',
      },
      {
        title: 'Qibla direction and compass',
        body: 'An updated compass that calculates the qibla from your location and reads the device rotation sensor.',
      },
      {
        title: 'Remembrances and their categories',
        body: 'Remembrances that work offline, grouped by situation and time, with a new browsing interface.',
      },
      {
        title: 'Digital tasbih',
        body: 'A tasbih counter with an updated interface that keeps the session and the count on your device.',
      },
      {
        title: 'Audio recitation',
        body: 'Listen to recitation verse by verse from eight reciters, streamed on request over the internet.',
      },
      {
        title: 'Prayer and adhan notifications',
        body: 'A reminder for each prayer at its time, with the adhan switch per prayer and playback controls in the notification.',
      },
      {
        title: 'Four interface languages',
        body: 'Arabic, English, French and Russian, with full right-to-left support.',
      },
      {
        title: 'Light and dark mode',
        body: 'Choose light, dark or system appearance, with smooth interface transitions.',
      },
      {
        title: 'Automatic location or manual coordinates',
        body: 'Use your location for times and qibla, or enter latitude and longitude by hand without sharing your location.',
      },
    ],
    screensTitle: 'App screens',
    screensNote: 'Version {version} of NOOR shows the following screens, all in the new glass design:',
    screens: [
      'Home',
      'Quran',
      'Surah reading',
      'Search',
      'Bookmarks',
      'Prayer times',
      'Qibla',
      'Remembrances',
      'Tasbih',
      'Settings',
    ],
    whatsNewTitle: 'What is new in {version}',
    highlights: [
      'A complete interface redesign on a new design system that replaces Microsoft Fluent 2, with multi-layer glass surfaces.',
      'Prayer times with a new daily view showing the five prayers, the current prayer and a redesigned countdown.',
      'The Quran library and the reading, search, bookmark and navigation experience were fully redesigned.',
      'The qibla compass interface was updated with modern visual elements.',
      'Browsing remembrances and their categories and the digital tasbih got new interfaces.',
      'Settings, first run and the About, Privacy and Permissions screens were redesigned, and app sharing uses the official NOOR page.',
      'The old GitHub-based in-app update system was removed and fully disabled, so the app no longer checks for updates, downloads or installs anything.',
    ],
    fullNotes: 'Full release notes',
    infoTitle: 'App information',
    bytesUnit: 'bytes',
    specLabels: {
      appName: 'App name',
      platform: 'Platform',
      version: 'Version',
      versionCode: 'Version code',
      minAndroid: 'Minimum Android version',
      category: 'Category',
      provider: 'Official developer',
      packageName: 'Package name',
      fileFormat: 'File format',
      apkFileName: 'APK file name',
      apkSize: 'APK file size',
      publishedAt: 'Published on',
    },
    categoryValue: 'Quran and remembrances',
    downloadTitle: 'Download',
    downloadLead:
      'The current version ({version}) is available directly from the official GitHub releases page, the recommended official source. The file is the official installer signed by TECH VISION DZ, and the app contains no automatic updater.',
    downloadSpecLabels: { version: 'Version', versionCode: 'Version code', size: 'Size' },
    downloadPrimary: 'Official download — GitHub ({version})',
    downloadRelease: 'View the release on GitHub',
    downloadApkPure: 'Alternative download — APKPure',
    apkpureAria: 'Alternative download through APKPure',
    downloadNote:
      'NOOR updates are distributed by hand: download the new version from this page or the official releases page and install it yourself. The in-app update system was removed in version {version}, so the app no longer checks for updates, downloads or installs anything automatically.',
    shaTitle: 'APK file fingerprint (SHA-256)',
    shaText:
      'Compare the file fingerprint after the download to confirm the APK is original and was not modified. This is the APK fingerprint, not the signing certificate fingerprint.',
    copyLabel: 'Copy fingerprint',
    copyAria: 'Copy the APK file fingerprint (SHA-256)',
    copied: 'Copied',
    copyNote: 'Copied to the clipboard.',
    copyFailed: 'Copy failed; select the value by hand.',
    certTitle: 'Production signing certificate (certificate fingerprint)',
    certText:
      'This is the fingerprint of the signing certificate used for the production release, and it differs from the APK fingerprint above. It lets you check that future releases are signed with the same certificate.',
    certCopyAria: 'Copy the signing certificate fingerprint',
    securityTitle: 'Safety and authenticity',
    securityLead:
      'Download NOOR from the official GitHub releases page or from this page. Before installing, check the app name, package name and version code, and do not install cracked or modified copies.',
    securityPoints: [
      'An official release signed by TECH VISION DZ, with the package name dz.techvision.noor unchanged.',
      'Version 1.5.0 with version code 16, so the version is never lowered when installing over a newer build.',
      'An original, unmodified APK, with the SHA-256 fingerprint published below for comparison after download.',
      'The release has no in-app updater: NOOR does not check for updates, does not download APK files and does not install any update.',
      'The app does not declare the REQUEST_INSTALL_PACKAGES permission and does not install any app or package on your behalf.',
      'Do not install a modified copy or one from an untrusted source, and always check the file fingerprint.',
    ],
    securityNote:
      'After the download, compute the SHA-256 of the file and compare it with the value above to confirm it is intact. Do not install APK files from untrusted sources.',
    installTitle: 'How to install',
    installSteps: [
      'Press the download button at the top of this page to get the official APK for version {version} from the official releases page.',
      'When the download finishes, open the file from the download notice or from your file manager.',
      'If Android asks, allow installation from this source (the browser or file manager) for this installation only.',
      'Optionally check the package name dz.techvision.noor and the SHA-256 fingerprint shown on this page.',
      'Finish the installation and open NOOR.',
    ],
    privacyTitle: 'Privacy',
    privacyNote:
      'NOOR works without an account, ads or analytics. App settings, bookmarks, reading progress, remembrance and tasbih counters and prayer times stay on your device, and the app contacts only specific external services: Aladhan for prayer times, EveryAyah for recitation streaming, and Google Play services for location when automatic location is on. The app has no update check and no account reporting.',
    privacyButton: 'NOOR privacy policy',
    linksTitle: 'Useful links',
    links: [
      {
        label: 'NOOR privacy policy',
        href: '/Noor/Privacy',
        note: 'What the app keeps on the device, the location and notification permissions, external services and data deletion.',
        external: false,
      },
      {
        label: 'Official release page on GitHub',
        href: '{releaseUrl}',
        note: 'Release notes for {releaseTag} and the official APK file.',
        external: true,
      },
      {
        label: 'NOOR repository on GitHub',
        href: GITHUB_REPO_URL,
        note: 'The official TechVisionDZ/Noor repository.',
        external: true,
      },
      {
        label: 'TECH VISION DZ app page',
        href: '/app',
        note: 'The TECH VISION DZ Android app: news and technology articles.',
        external: false,
      },
    ],
    privacyLead: 'To see how the app handles your data, read the',
    privacyLink: 'NOOR privacy policy',
  },
  fr: {
    metaTitle: 'NOOR — application Coran et invocations',
    metaDescription:
      'Téléchargez l’application Android officielle NOOR : le Coran complet hors ligne, les invocations (adhkar), les horaires de prière, la qibla, le tasbih et la récitation audio, avec une empreinte SHA-256 vérifiable.',
    languageLabel: 'Choisir la langue',
    badge: 'Application officielle · version {version}',
    title: 'NOOR — application Coran et invocations',
    subtitle:
      'NOOR est une application Android pour le Coran, les invocations, les horaires de prière, la qibla et le tasbih, avec une identité islamique élégante et un nouveau design en verre émeraude dans la version {version}. Téléchargez la version officielle et vérifiez l’empreinte de l’APK avant l’installation.',
    downloadCta: 'Télécharger NOOR {version} (APK)',
    releaseCta: 'Voir la version sur GitHub',
    downloadsLabel: 'téléchargements',
    facts: [
      'Plateforme : Android',
      'Catégorie : Coran et invocations',
      'Développeur : TECH VISION DZ',
      'Mises à jour manuelles via les versions officielles',
    ],
    identityTitle: 'La nouvelle identité NOOR',
    identityNote:
      'La version {version} apporte un changement visuel complet : un nouveau système de design qui remplace Microsoft Fluent 2, avec une identité islamique élégante, des surfaces en verre transparent et des dégradés vert émeraude mesurés. Le logo officiel NOOR reste inchangé, et chaque écran a été reconstruit autour de lui.',
    identityPoints: [
      {
        title: 'Une identité islamique élégante',
        body: 'Un design qui célèbre l’ornement islamique avec un esprit moderne, tout en gardant le logo officiel NOOR exactement tel quel.',
      },
      {
        title: 'Surfaces en verre transparent',
        body: 'Cartes et barres avec des couches transparentes, de fines bordures lumineuses et un flou d’arrière-plan qui donne de la profondeur au contenu.',
      },
      {
        title: 'Un système de design unique',
        body: 'Un nouveau système de design bâti sur Jetpack Compose reconstruit les écrans, composants et icônes avec une seule cohérence.',
      },
      {
        title: 'Typographie et espacement améliorés',
        body: 'Une hiérarchie typographique plus claire et des espacements plus larges pour lire le Coran et les invocations, en mode clair et sombre.',
      },
    ],
    paletteLabel: 'Une palette inspirée de l’identité NOOR',
    paletteColors: ['Émeraude', 'Émeraude clair', 'Menthe'],
    featuresTitle: 'Fonctionnalités',
    features: [
      {
        title: 'Le Coran complet hors ligne',
        body: 'Le texte du Coran est intégré à l’application, avec les sourates et les versets à lire et à parcourir sans internet.',
      },
      {
        title: 'Recherche dans le Coran',
        body: 'Recherchez le texte du Coran par mot-clé, avec un index des sourates et des numéros de versets plus clairs.',
      },
      {
        title: 'Signets et progression de lecture',
        body: 'Enregistrez des signets sur les versets et gardez votre position de lecture pour y revenir plus tard.',
      },
      {
        title: 'Horaires de prière avec le nouveau programme quotidien',
        body: 'Un programme quotidien clair avec les cinq prières, un repère de la prière actuelle et un compte à rebours repensé.',
      },
      {
        title: 'Direction de la qibla et boussole',
        body: 'Une boussole mise à jour qui calcule la qibla depuis votre position et lit le capteur de rotation de l’appareil.',
      },
      {
        title: 'Invocations et catégories',
        body: 'Des invocations qui fonctionnent hors ligne, classées par situation et par moment, avec une nouvelle interface de lecture.',
      },
      {
        title: 'Tasbih numérique',
        body: 'Un compteur de tasbih avec une interface mise à jour qui garde la session et le comptage sur votre appareil.',
      },
      {
        title: 'Récitation audio',
        body: 'Écoutez la récitation verset par verset par huit récitateurs, diffusée à la demande par internet.',
      },
      {
        title: 'Notifications de prière et adhan',
        body: 'Un rappel pour chaque prière à son heure, avec l’adhan activable par prière et des commandes de lecture dans la notification.',
      },
      {
        title: 'Quatre langues d’interface',
        body: 'Arabe, anglais, français et russe, avec un support complet de droite à gauche.',
      },
      {
        title: 'Mode clair et sombre',
        body: 'Choisissez le mode clair, sombre ou selon le système, avec des transitions fluides.',
      },
      {
        title: 'Position automatique ou coordonnées manuelles',
        body: 'Utilisez votre position pour les horaires et la qibla, ou saisissez latitude et longitude à la main sans partager votre position.',
      },
    ],
    screensTitle: 'Écrans de l’application',
    screensNote:
      'La version {version} de NOOR présente les écrans suivants, tous dans le nouveau design en verre :',
    screens: [
      'Accueil',
      'Coran',
      'Lecture d’une sourate',
      'Recherche',
      'Signets',
      'Horaires de prière',
      'Qibla',
      'Invocations',
      'Tasbih',
      'Réglages',
    ],
    whatsNewTitle: 'Nouveautés de la version {version}',
    highlights: [
      'Refonte complète de l’interface sur un nouveau système de design qui remplace Microsoft Fluent 2, avec des surfaces en verre multicouches.',
      'Horaires de prière avec une nouvelle vue quotidienne montrant les cinq prières, la prière actuelle et un compte à rebours repensé.',
      'La bibliothèque du Coran et l’expérience de lecture, de recherche, de signets et de navigation ont été entièrement repensées.',
      'L’interface de la boussole de qibla a été mise à jour avec des éléments visuels modernes.',
      'Le parcours des invocations et de leurs catégories et le tasbih numérique ont de nouvelles interfaces.',
      'Les réglages, le premier lancement et les écrans À propos, Confidentialité et Autorisations ont été repensés, et le partage utilise la page NOOR officielle.',
      'L’ancien système de mise à jour interne basé sur GitHub a été supprimé et entièrement désactivé : l’application ne vérifie plus, ne télécharge plus et n’installe plus rien.',
    ],
    fullNotes: 'Notes de version complètes',
    infoTitle: 'Informations de l’application',
    bytesUnit: 'octets',
    specLabels: {
      appName: 'Nom de l’application',
      platform: 'Plateforme',
      version: 'Version',
      versionCode: 'Code de version',
      minAndroid: 'Version Android minimale',
      category: 'Catégorie',
      provider: 'Développeur officiel',
      packageName: 'Nom du paquet',
      fileFormat: 'Format du fichier',
      apkFileName: 'Nom du fichier APK',
      apkSize: 'Taille du fichier APK',
      publishedAt: 'Publiée le',
    },
    categoryValue: 'Coran et invocations',
    downloadTitle: 'Téléchargement',
    downloadLead:
      'La version actuelle ({version}) est disponible directement depuis la page des versions officielles sur GitHub, la source officielle recommandée. Le fichier est l’installateur officiel signé par TECH VISION DZ, et l’application ne contient aucun outil de mise à jour automatique.',
    downloadSpecLabels: { version: 'Version', versionCode: 'Code de version', size: 'Taille' },
    downloadPrimary: 'Téléchargement officiel — GitHub ({version})',
    downloadRelease: 'Voir la version sur GitHub',
    downloadApkPure: 'Téléchargement alternatif — APKPure',
    apkpureAria: 'Téléchargement alternatif via APKPure',
    downloadNote:
      'Les mises à jour de NOOR sont distribuées manuellement : téléchargez la nouvelle version depuis cette page ou la page des versions officielles et installez-la vous-même. Le système de mise à jour interne a été supprimé dans la version {version} : l’application ne vérifie plus, ne télécharge plus et n’installe plus rien automatiquement.',
    shaTitle: 'Empreinte du fichier APK (SHA-256)',
    shaText:
      'Comparez l’empreinte du fichier après le téléchargement pour confirmer que l’APK est original et n’a pas été modifié. C’est l’empreinte du fichier APK, pas celle du certificat de signature.',
    copyLabel: 'Copier l’empreinte',
    copyAria: 'Copier l’empreinte du fichier APK (SHA-256)',
    copied: 'Copié',
    copyNote: 'Copié dans le presse-papiers.',
    copyFailed: 'Copie impossible ; sélectionnez la valeur à la main.',
    certTitle: 'Certificat de signature de production (empreinte du certificat)',
    certText:
      'Voici l’empreinte du certificat de signature utilisé pour la version de production ; elle diffère de l’empreinte du fichier APK ci-dessus. Elle permet de vérifier que les prochaines versions sont signées avec le même certificat.',
    certCopyAria: 'Copier l’empreinte du certificat de signature',
    securityTitle: 'Sécurité et authenticité',
    securityLead:
      'Téléchargez NOOR depuis la page des versions officielles sur GitHub ou depuis cette page. Avant l’installation, vérifiez le nom de l’application, le nom du paquet et le code de version, et n’installez pas de copies piratées ou modifiées.',
    securityPoints: [
      'Une version officielle signée par TECH VISION DZ, avec le nom de paquet dz.techvision.noor inchangé.',
      'La version 1.5.0 avec le code de version 16, donc la version n’est jamais abaissée lors de l’installation sur une version plus récente.',
      'Un APK original non modifié, avec l’empreinte SHA-256 publiée ci-dessous pour comparaison après le téléchargement.',
      'La version n’a pas de mise à jour interne : NOOR ne vérifie pas les mises à jour, ne télécharge pas de fichiers APK et n’installe aucune mise à jour.',
      'L’application ne déclare pas la permission REQUEST_INSTALL_PACKAGES et n’installe aucune application ou paquet à votre place.',
      'N’installez pas une copie modifiée ou provenant d’une source non fiable, et vérifiez toujours l’empreinte du fichier.',
    ],
    securityNote:
      'Après le téléchargement, calculez le SHA-256 du fichier et comparez-le à la valeur ci-dessus pour confirmer son intégrité. N’installez pas de fichiers APK de sources non fiables.',
    installTitle: 'Comment installer',
    installSteps: [
      'Appuyez sur le bouton de téléchargement en haut de cette page pour obtenir l’APK officiel de la version {version} depuis la page des versions officielles.',
      'Une fois le téléchargement terminé, ouvrez le fichier depuis la notification ou votre gestionnaire de fichiers.',
      'Si Android le demande, autorisez l’installation depuis cette source (le navigateur ou le gestionnaire de fichiers) pour cette installation uniquement.',
      'Vérifiez éventuellement le nom de paquet dz.techvision.noor et l’empreinte SHA-256 affichée sur cette page.',
      'Terminez l’installation et ouvrez NOOR.',
    ],
    privacyTitle: 'Confidentialité',
    privacyNote:
      'NOOR fonctionne sans compte, sans publicité et sans analyse. Les réglages, signets, la progression de lecture, les compteurs d’invocations et de tasbih et les horaires de prière restent sur votre appareil, et l’application ne contacte que des services externes précis : Aladhan pour les horaires de prière, EveryAyah pour la récitation en continu et les services Google Play pour la position lorsque la localisation automatique est active. L’application n’a ni vérification de mise à jour ni signalement de compte.',
    privacyButton: 'Politique de confidentialité de NOOR',
    linksTitle: 'Liens utiles',
    links: [
      {
        label: 'Politique de confidentialité de NOOR',
        href: '/Noor/Privacy',
        note: 'Ce que l’application garde sur l’appareil, les autorisations de position et de notifications, les services externes et la suppression des données.',
        external: false,
      },
      {
        label: 'Page de version officielle sur GitHub',
        href: '{releaseUrl}',
        note: 'Notes de la version {releaseTag} et fichier APK officiel.',
        external: true,
      },
      {
        label: 'Dépôt NOOR sur GitHub',
        href: GITHUB_REPO_URL,
        note: 'Le dépôt officiel TechVisionDZ/Noor.',
        external: true,
      },
      {
        label: 'Page de l’application TECH VISION DZ',
        href: '/app',
        note: 'L’application Android TECH VISION DZ : actualités et articles technologiques.',
        external: false,
      },
    ],
    privacyLead: 'Pour savoir comment l’application traite vos données, lisez la',
    privacyLink: 'politique de confidentialité de NOOR',
  },
  ru: {
    metaTitle: 'NOOR — приложение Корана и азкаров',
    metaDescription:
      'Скачайте официальное приложение NOOR для Android: полный Коран без интернета, азкары, время намаза, кибла, тасбих и аудиочтение, с проверяемым отпечатком SHA-256.',
    languageLabel: 'Выберите язык',
    badge: 'Официальное приложение · версия {version}',
    title: 'NOOR — приложение Корана и азкаров',
    subtitle:
      'NOOR — приложение для Android: Коран, азкары, время намаза, кибла и тасбих, с элегантной исламской идентичностью и новым изумрудным стеклянным дизайном в версии {version}. Скачайте официальный релиз и проверьте отпечаток APK перед установкой.',
    downloadCta: 'Скачать NOOR {version} (APK)',
    releaseCta: 'Открыть релиз на GitHub',
    downloadsLabel: 'загрузок',
    facts: [
      'Платформа: Android',
      'Категория: Коран и азкары',
      'Разработчик: TECH VISION DZ',
      'Ручные обновления через официальные релизы',
    ],
    identityTitle: 'Новая идентичность NOOR',
    identityNote:
      'Версия {version} принесла полное визуальное обновление: новая система дизайна вместо Microsoft Fluent 2, элегантная исламская идентичность, прозрачные стеклянные поверхности и выверенные изумрудные градиенты. Официальный логотип NOOR не изменён, и каждый экран перестроен вокруг него.',
    identityPoints: [
      {
        title: 'Элегантная исламская идентичность',
        body: 'Дизайн, который передаёт исламский орнамент в современном духе и полностью сохраняет официальный логотип NOOR.',
      },
      {
        title: 'Прозрачные стеклянные поверхности',
        body: 'Карточки и панели с прозрачными слоями, тонкими светлыми границами и размытием фона, которое добавляет глубину.',
      },
      {
        title: 'Единая система дизайна',
        body: 'Новая система дизайна на Jetpack Compose заново собирает экраны, компоненты и значки в одном стиле.',
      },
      {
        title: 'Улучшенная типографика и отступы',
        body: 'Более ясная типографическая шкала и широкие отступы для удобного чтения Корана и азкаров в светлом и тёмном режиме.',
      },
    ],
    paletteLabel: 'Палитра, вдохновлённая идентичностью NOOR',
    paletteColors: ['Изумрудный', 'Светло-изумрудный', 'Мятный'],
    featuresTitle: 'Возможности приложения',
    features: [
      {
        title: 'Полный Коран без интернета',
        body: 'Текст Корана встроен в приложение: суры и аяты можно читать и листать без интернета.',
      },
      {
        title: 'Поиск по Корану',
        body: 'Ищите текст Корана по ключевым словам; в новом дизайне указатель сур и номера аятов стали понятнее.',
      },
      {
        title: 'Закладки и прогресс чтения',
        body: 'Ставьте закладки на аяты и сохраняйте место чтения, чтобы вернуться к нему позже.',
      },
      {
        title: 'Время намаза с новым расписанием',
        body: 'Аккуратное расписание на день с пятью намазами, отметкой текущего намаза и обновлённым обратным отсчётом.',
      },
      {
        title: 'Направление киблы и компас',
        body: 'Обновлённый компас вычисляет киблу по вашему местоположению и читает датчик поворота устройства.',
      },
      {
        title: 'Азкары и их категории',
        body: 'Азкары работают без интернета, сгруппированы по ситуации и времени, с новым интерфейсом чтения.',
      },
      {
        title: 'Цифровой тасбих',
        body: 'Счётчик тасбиха с обновлённым интерфейсом сохраняет сессию и счёт на вашем устройстве.',
      },
      {
        title: 'Аудиочтение',
        body: 'Слушайте чтение аят за аятом от восьми чтецов; поток передаётся по запросу через интернет.',
      },
      {
        title: 'Уведомления о намазе и азан',
        body: 'Напоминание о каждом намазе вовремя, азан можно включить для каждого намаза отдельно, управление — в уведомлении.',
      },
      {
        title: 'Четыре языка интерфейса',
        body: 'Арабский, английский, французский и русский с полной поддержкой направления справа налево.',
      },
      {
        title: 'Светлый и тёмный режим',
        body: 'Выберите светлое, тёмное или системное оформление с плавными переходами.',
      },
      {
        title: 'Автоматическое местоположение или ручные координаты',
        body: 'Используйте местоположение для времени и киблы или введите широту и долготу вручную, не передавая геоданные.',
      },
    ],
    screensTitle: 'Экраны приложения',
    screensNote: 'В версии {version} NOOR показывает следующие экраны, все в новом стеклянном дизайне:',
    screens: [
      'Главная',
      'Коран',
      'Чтение суры',
      'Поиск',
      'Закладки',
      'Время намаза',
      'Кибла',
      'Азкары',
      'Тасбих',
      'Настройки',
    ],
    whatsNewTitle: 'Что нового в версии {version}',
    highlights: [
      'Полный редизайн интерфейса на новой системе дизайна вместо Microsoft Fluent 2, с многослойными стеклянными поверхностями.',
      'Время намаза с новым видом на день: пять намазов, отметка текущего намаза и обновлённый обратный отсчёт.',
      'Библиотека Корана и чтение, поиск, закладки и навигация полностью переработаны.',
      'Интерфейс компаса киблы обновлён современными визуальными элементами.',
      'Просмотр азкаров и их категорий и цифровой тасбих получили новые интерфейсы.',
      'Настройки, первый запуск и экраны «О приложении», «Конфиденциальность» и «Разрешения» переработаны, а отправка приложения использует официальную страницу NOOR.',
      'Старая внутренняя система обновлений на GitHub удалена и полностью отключена: приложение больше не проверяет обновления, не скачивает и не устанавливает их.',
    ],
    fullNotes: 'Полные примечания к релизу',
    infoTitle: 'Сведения о приложении',
    bytesUnit: 'байт',
    specLabels: {
      appName: 'Название приложения',
      platform: 'Платформа',
      version: 'Версия',
      versionCode: 'Код версии',
      minAndroid: 'Минимальная версия Android',
      category: 'Категория',
      provider: 'Официальный разработчик',
      packageName: 'Имя пакета',
      fileFormat: 'Формат файла',
      apkFileName: 'Имя файла APK',
      apkSize: 'Размер файла APK',
      publishedAt: 'Дата публикации',
    },
    categoryValue: 'Коран и азкары',
    downloadTitle: 'Загрузка',
    downloadLead:
      'Текущая версия ({version}) доступна напрямую со страницы официальных релизов на GitHub — рекомендуемого официального источника. Файл — официальный установщик, подписанный TECH VISION DZ, и приложение не содержит автоматического обновления.',
    downloadSpecLabels: { version: 'Версия', versionCode: 'Код версии', size: 'Размер' },
    downloadPrimary: 'Официальная загрузка — GitHub ({version})',
    downloadRelease: 'Открыть релиз на GitHub',
    downloadApkPure: 'Альтернативная загрузка — APKPure',
    apkpureAria: 'Альтернативная загрузка через APKPure',
    downloadNote:
      'Обновления NOOR распространяются вручную: скачайте новую версию с этой страницы или со страницы официальных релизов и установите её сами. В версии {version} внутренняя система обновлений удалена, поэтому приложение больше не проверяет обновления, не скачивает файлы APK и ничего не устанавливает автоматически.',
    shaTitle: 'Отпечаток файла APK (SHA-256)',
    shaText:
      'Сравните отпечаток файла после загрузки, чтобы убедиться, что APK оригинален и не изменён. Это отпечаток файла APK, а не отпечаток сертификата подписи.',
    copyLabel: 'Копировать отпечаток',
    copyAria: 'Копировать отпечаток файла APK (SHA-256)',
    copied: 'Скопировано',
    copyNote: 'Скопировано в буфер обмена.',
    copyFailed: 'Не удалось скопировать; выделите значение вручную.',
    certTitle: 'Производственный сертификат подписи (отпечаток сертификата)',
    certText:
      'Это отпечаток сертификата, которым подписан производственный релиз; он отличается от отпечатка файла APK выше. Он нужен, чтобы проверить, что следующие версии подписаны тем же сертификатом.',
    certCopyAria: 'Копировать отпечаток сертификата подписи',
    securityTitle: 'Безопасность и подлинность',
    securityLead:
      'Скачайте NOOR со страницы официальных релизов на GitHub или с этой страницы. Перед установкой проверьте название приложения, имя пакета и код версии и не устанавливайте взломанные или изменённые копии.',
    securityPoints: [
      'Официальный релиз, подписанный TECH VISION DZ, имя пакета dz.techvision.noor не изменено.',
      'Версия 1.5.0 с кодом версии 16, поэтому версия не понижается при установке поверх более новой сборки.',
      'Оригинальный неизменённый APK, отпечаток SHA-256 опубликован ниже для сравнения после загрузки.',
      'В релизе нет внутренней системы обновлений: NOOR не проверяет обновления, не скачивает APK-файлы и не устанавливает обновления.',
      'Приложение не объявляет разрешение REQUEST_INSTALL_PACKAGES и не устанавливает приложения или пакеты за вас.',
      'Не устанавливайте изменённую копию или файл из ненадёжного источника и всегда проверяйте отпечаток файла.',
    ],
    securityNote:
      'После загрузки вычислите SHA-256 файла и сравните его со значением выше, чтобы убедиться в целостности. Не устанавливайте APK-файлы из ненадёжных источников.',
    installTitle: 'Как установить',
    installSteps: [
      'Нажмите кнопку загрузки вверху страницы, чтобы получить официальный APK версии {version} со страницы официальных релизов.',
      'Когда загрузка завершится, откройте файл из уведомления или из файлового менеджера.',
      'Если Android спросит, разрешите установку из этого источника (браузера или файлового менеджера) только для этой установки.',
      'При желании проверьте имя пакета dz.techvision.noor и отпечаток SHA-256, показанный на этой странице.',
      'Завершите установку и откройте NOOR.',
    ],
    privacyTitle: 'Конфиденциальность',
    privacyNote:
      'NOOR работает без аккаунта, рекламы и аналитики. Настройки, закладки, прогресс чтения, счётчики азкаров и тасбиха и время намаза остаются на вашем устройстве, а приложение обращается только к конкретным внешним сервисам: Aladhan для времени намаза, EveryAyah для аудиочтения и сервисы Google Play для определения местоположения, когда включено автоопределение. В приложении нет проверки обновлений и сообщений об аккаунте.',
    privacyButton: 'Политика конфиденциальности NOOR',
    linksTitle: 'Полезные ссылки',
    links: [
      {
        label: 'Политика конфиденциальности NOOR',
        href: '/Noor/Privacy',
        note: 'Что приложение хранит на устройстве, разрешения на местоположение и уведомления, внешние сервисы и удаление данных.',
        external: false,
      },
      {
        label: 'Страница официального релиза на GitHub',
        href: '{releaseUrl}',
        note: 'Примечания к релизу {releaseTag} и официальный APK-файл.',
        external: true,
      },
      {
        label: 'Репозиторий NOOR на GitHub',
        href: GITHUB_REPO_URL,
        note: 'Официальный репозиторий TechVisionDZ/Noor.',
        external: true,
      },
      {
        label: 'Страница приложения TECH VISION DZ',
        href: '/app',
        note: 'Приложение TECH VISION DZ для Android: новости и статьи о технологиях.',
        external: false,
      },
    ],
    privacyLead: 'Чтобы узнать, как приложение обрабатывает ваши данные, прочитайте',
    privacyLink: 'политику конфиденциальности NOOR',
  },
}
