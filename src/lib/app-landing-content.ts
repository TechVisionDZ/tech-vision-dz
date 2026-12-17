// Copy for the /app landing page in every supported language. The page keeps
// its Arabic layout and strings as the default; the other languages are exact
// translations of the same facts, so nothing is promised that the app does not
// do. Release numbers and file details stay in src/lib/app-release.ts and are
// interpolated into the labels at render time.

import type { LegalLanguage } from './legal'

export interface LandingPoint {
  title: string
  body: string
}

export interface LandingLink {
  label: string
  href: string
  note: string
  external: boolean
}

export interface AppLandingCopy {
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
  auroraTitle: string
  auroraNote: string
  auroraPoints: LandingPoint[]
  paletteLabel: string
  paletteColors: string[]
  featuresTitle: string
  features: LandingPoint[]
  infoTitle: string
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
    apkSize: string
  }
  categoryValue: string
  downloadTitle: string
  downloadLead: string
  downloadSpecLabels: { version: string; versionCode: string; minAndroid: string }
  downloadPrimary: string
  downloadRelease: string
  downloadApkPure: string
  downloadNote: string
  apkpureNote: string
  shaTitle: string
  releaseChangesTitle: string
  releaseChanges: string[]
  aabNote: string
  shaText: string
  authTitle: string
  authLead: string
  authPoints: string[]
  authNote: string
  installTitle: string
  installSteps: string[]
  linksTitle: string
  links: LandingLink[]
  privacyLead: string
  privacyLink: string
}

const GITHUB_REPO_URL = 'https://github.com/TechVisionDZ/tech-vision-dz-android'

// Replaces `{name}` tokens with the matching value. Copy modules keep one
// sentence per language; dynamic release numbers stay in one place.
export function fillTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}

export const APP_LANDING: Record<LegalLanguage, AppLandingCopy> = {
  ar: {
    metaTitle: 'التطبيق',
    metaDescription:
      'تطبيق TECH VISION DZ الرسمي لأندرويد للقراءة فقط: تصفّح أخبار التقنية والمقالات المنشورة، وابحث في المحتوى، واقرأ بالعربية أو الإنجليزية أو الفرنسية أو الروسية. لا يحتاج التطبيق إلى حساب أو تسجيل دخول. تحقّق من الإصدار وحجم الملف وبصمة SHA-256 قبل التثبيت.',
    languageLabel: 'اختر اللغة',
    badge: 'التطبيق الرسمي — Aurora Glass',
    title: 'تطبيق TECH VISION DZ لأندرويد',
    subtitle:
      'تطبيق للقراءة فقط لمتابعة أخبار التقنية والمقالات المنشورة، مع تصميم Aurora Glass الهادئ وهوية TECH VISION DZ على جهازك، دون حساب أو تسجيل دخول.',
    downloadCta: 'تحميل APK الرسمي ({version})',
    releaseCta: 'عرض الإصدار على GitHub',
    downloadsLabel: 'تحميل',
    facts: [
      'المنصة: Android',
      'الفئة: التقنية والتقنيات',
      'الموفّر: TECH VISION DZ',
      'للقراءة فقط: لا حساب ولا تسجيل دخول',
      'تحديثات يدوية عبر الإصدارات الرسمية',
    ],
    auroraTitle: 'تصميم Aurora Glass',
    auroraNote:
      'جاء الإصدار 1.2.19 بهوية بصرية جديدة في واجهة التطبيق باسم Aurora Glass: تدرّجات لونية خفيفة، وشفافية زجاجية، وانعكاسات وظلال، ومكوّنات زجاجية متناسقة في الواجهة العامة والخاصة.',
    auroraPoints: [
      {
        title: 'تدرّجات لونية خفيفة',
        body: 'تدرّجات هادئة تمنح التنقّل في التطبيق مظهراً حيوياً دون أن تشتّت عن المحتوى.',
      },
      {
        title: 'شفافية زجاجية',
        body: 'ضبابية خلفية خفيفة تمنح المحتوى عمقاً وتحافظ على وضوح النص.',
      },
      {
        title: 'انعكاسات وظلال',
        body: 'ظلال ناعمة وانعكاسات بصرية تصنع إحساساً بالطبقات وتناسقاً واضحاً.',
      },
      {
        title: 'مكوّنات متناسقة',
        body: 'مكوّنات زجاجية وأيقونات متناسقة وألوان موحّدة في الواجهة العامة والخاصة.',
      },
    ],
    paletteLabel: 'ألوان الهوية المستخدمة في التطبيق',
    paletteColors: ['أزرق', 'بنفسجي', 'سماوي'],
    featuresTitle: 'مميزات التطبيق',
    features: [
      {
        title: 'قراءة الأخبار والمقالات المنشورة',
        body: 'تصفّح المقالات المنشورة في التقنية والأمن والتحليل والهواتف والبرمجيات.',
      },
      {
        title: 'الأقسام',
        body: 'استكشف المحتوى حسب الأقسام التقنية.',
      },
      {
        title: 'المؤلفون',
        body: 'تعرّف على كتّاب المقالات وتابع ما ينشرونه.',
      },
      {
        title: 'الوسوم',
        body: 'تابع الموضوعات التي تهمّك عبر الوسوم.',
      },
      {
        title: 'البحث',
        body: 'ابحث في المقالات بالعنوان والمحتوى وتوصّل إلى ما تريد بسرعة.',
      },
      {
        title: 'تفاصيل المقال والنسخ اللغوية',
        body: 'اقرأ المقال كاملاً وبدّل بين النسخ اللغوية المتاحة له.',
      },
      {
        title: 'الصور والوسائط المدعومة',
        body: 'اعرض صور المقالات والوسائط المدعومة داخل التطبيق.',
      },
      {
        title: 'الروابط الخارجية والمشاركة',
        body: 'افتح الروابط الخارجية وشارك المقالات من هاتفك.',
      },
      {
        title: 'الإشعارات الفورية',
        body: 'استقبل إشعارات الأخبار والتنبيهات العاجلة عبر Firebase Cloud Messaging.',
      },
      {
        title: 'أربع لغات',
        body: 'واجهة بالعربية والإنجليزية والفرنسية والروسية.',
      },
      {
        title: 'السمة الفاتحة والداكنة',
        body: 'اختر المظهر الفاتح أو الداكن أو ما يحدّده النظام.',
      },
    ],
    infoTitle: 'معلومات التطبيق',
    specLabels: {
      appName: 'اسم التطبيق',
      platform: 'المنصة',
      version: 'الإصدار',
      versionCode: 'رقم البناء (Version Code)',
      minAndroid: 'أقل إصدار لأندرويد',
      category: 'الفئة',
      provider: 'الموفّر الرسمي',
      packageName: 'اسم الحزمة',
      fileFormat: 'صيغة الملف',
      apkSize: 'حجم ملف APK',
    },
    categoryValue: 'التقنية والتقنيات',
    downloadTitle: 'التحميل',
    downloadLead:
      'أحدث إصدار رسمي متاح للتحميل مباشرة من صفحة الإصدارات الرسمية على GitHub. الملف هو حزمة التثبيت الرسمية الموثّقة من TECH VISION DZ، ولا يتضمن التطبيق أي حزمة خارجية. GitHub هو المصدر الرسمي الموصى به، ويوفّر APKPure خياراً بديلاً للتحميل.',
    downloadSpecLabels: {
      version: 'الإصدار',
      versionCode: 'رقم البناء',
      minAndroid: 'أقل إصدار',
    },
    downloadPrimary: 'التحميل الرسمي — GitHub ({version})',
    downloadRelease: 'عرض الإصدار على GitHub',
    downloadApkPure: 'التحميل البديل — APKPure',
    downloadNote:
      'ملاحظة: تحديثات التطبيق يدوية. نزّل الإصدار الجديد من الصفحة الرسمية وثبّته بنفسك. لا يفرض التطبيق تحديثات، ولا ينزّل ملفات APK، ولا يستبدل أي مصدر خارجي.',
    apkpureNote:
      'قد يعرض APKPure إصدارًا أقدم من التطبيق. التحميل الرسمي من GitHub هو المصدر المضمون للإصدار {version}.',
    shaTitle: 'التحقّق من بصمة الملف (SHA-256)',
    releaseChangesTitle: 'ما الجديد في الإصدار {version}',
    releaseChanges: [
      'أُزيل إذن تثبيت APK القديم الذي لم يعد التطبيق يحتاج إليه.',
      'أُزيلت مكوّنات تحديث غير مستخدمة كانت تخفي إصدارات الحزم.',
      'تحسينات في التحقّق من سلامة الإصدار والتوقيع الرقمي.',
      'إضافة إنشاء حزمة AAB موقّعة إلى جانب ملف APK.',
      'تحقّق مستقل من توافق حزمة AAB مع متطلبات النشر.',
      'توافق أفضل مع متطلبات التوزيع عبر Google Play في المستقبل.',
    ],
    aabNote:
      'ملف AAB هو حزمة Android App Bundle المعدّة للتوزيع المستقبلي عبر Google Play، وليس ملف تثبيت عاديًا على الهاتف. التطبيق غير منشور على Google Play حاليًا؛ حمّل ملف APK من هذه الصفحة أو من صفحة الإصدارات الرسمية على GitHub.',
    shaText:
      'قارن بصمة الملف بعد التحميل للتأكد من أن الملف سليم ولم يتم التلاعب به:',
    authTitle: 'الأصالة والأمان',
    authLead:
      'نزّل تطبيق TECH VISION DZ لأندرويد من صفحة الإصدارات الرسمية على GitHub، أو من APKPure كخيار بديل. أثناء التثبيت، تحقّق من بصمة التطبيق واسم الحزمة والمصدر، ولا تثق بملفات معدّلة.',
    authPoints: [
      'تنزيل أصلي من TECH VISION DZ',
      'ملف APK كامل لا يحتوي أي برنامج مضمّن',
      'يُوقَّع من المصدر الرسمي وتُعلن البصمة للتثبيت',
      'بصمة SHA-256 معلنة للتحقّق',
      'لا يوفّر أي ملف معدّل أو مخترق (cracked / modded)',
    ],
    authNote:
      'بعد تنزيل الملف، تحقّق من بصمة SHA-256 أعلاه قبل التثبيت. لا تثق بملفات APK من مصادر غير موثوقة.',
    installTitle: 'طريقة التثبيت',
    installSteps: [
      'نزّل ملف APK الرسمي من زر التحميل أسفل الصفحة أو من صفحة الإصدارات الرسمية.',
      'افتح الملف المحمّل على جهازك.',
      'إذا طلب الجهاز ذلك، اسمح بالتثبيت من هذا المصدر لهذا التثبيت فقط.',
      'أكمل عملية التثبيت.',
      'افتح تطبيق TECH VISION DZ وابدأ التصفّح.',
    ],
    linksTitle: 'روابط مفيدة',
    links: [
      {
        label: 'سياسة خصوصية التطبيق',
        href: '/app/privacy',
        note: 'تفاصيل البيانات والصلاحيات والأذونات الرسمية في التطبيق.',
        external: false,
      },
      {
        label: 'موقع TECH VISION DZ',
        href: '/',
        note: 'الموقع الرسمي: التقنيات والمقالات والأقسام.',
        external: false,
      },
      {
        label: 'مستودع التطبيق على GitHub',
        href: GITHUB_REPO_URL,
        note: 'مستودع TechVisionDZ/tech-vision-dz-android.',
        external: true,
      },
      {
        label: 'صفحة الإصدارات الرسمية',
        href: '/go/release/tech-vision-dz-android',
        note: 'معلومات الإصدار {version} وملفات التحميل.',
        external: false,
      },
    ],
    privacyLead: 'لمتابعة كيفية تعامل التطبيق مع بياناتك، راجع',
    privacyLink: 'سياسة خصوصية التطبيق',
  },
  en: {
    metaTitle: 'The App',
    metaDescription:
      'The official TECH VISION DZ Android app is a read-only reader: browse published technology news and articles, search the content and read in Arabic, English, French or Russian. It needs no account and no sign-in. Check the version, file size and SHA-256 fingerprint before you install.',
    languageLabel: 'Choose language',
    badge: 'Official app — Aurora Glass',
    title: 'TECH VISION DZ for Android',
    subtitle:
      'A read-only app for published technology news and articles, with the calm Aurora Glass design and the TECH VISION DZ identity on your phone, with no account and no sign-in.',
    downloadCta: 'Download the official APK ({version})',
    releaseCta: 'View the release on GitHub',
    downloadsLabel: 'downloads',
    facts: [
      'Platform: Android',
      'Category: Technology',
      'Provider: TECH VISION DZ',
      'Read-only: no account and no sign-in',
      'Manual updates through the official releases',
    ],
    auroraTitle: 'Aurora Glass design',
    auroraNote:
      'Version 1.2.19 introduced a new visual identity called Aurora Glass: soft colour gradients, glass transparency, reflections and shadows, and consistent glass components across the public and private screens.',
    auroraPoints: [
      {
        title: 'Soft colour gradients',
        body: 'Calm gradients give the app a lively feel without pulling attention away from the content.',
      },
      {
        title: 'Glass transparency',
        body: 'A light background blur adds depth to the content and keeps the text sharp.',
      },
      {
        title: 'Reflections and shadows',
        body: 'Soft shadows and visual reflections create a clear sense of layers and balance.',
      },
      {
        title: 'Consistent components',
        body: 'Glass components, matching icons and one colour system across the public and private screens.',
      },
    ],
    paletteLabel: 'Identity colours used in the app',
    paletteColors: ['Blue', 'Violet', 'Cyan'],
    featuresTitle: 'App features',
    features: [
      {
        title: 'Read published news and articles',
        body: 'Browse published articles on technology, security, analysis, phones and software.',
      },
      {
        title: 'Categories',
        body: 'Explore the content by technology category.',
      },
      {
        title: 'Authors',
        body: 'See the article authors and follow what they publish.',
      },
      {
        title: 'Tags',
        body: 'Follow the topics you care about through their tags.',
      },
      {
        title: 'Search',
        body: 'Search articles by title and body and reach what you want quickly.',
      },
      {
        title: 'Article details and language versions',
        body: 'Read the full article and switch between its available language versions.',
      },
      {
        title: 'Images and supported media',
        body: 'View article images and supported media inside the app.',
      },
      {
        title: 'External links and sharing',
        body: 'Open external links and share articles from your phone.',
      },
      {
        title: 'Push notifications',
        body: 'Receive news notifications and breaking alerts through Firebase Cloud Messaging.',
      },
      {
        title: 'Four languages',
        body: 'An interface in Arabic, English, French and Russian.',
      },
      {
        title: 'Light and dark themes',
        body: 'Choose the light theme, the dark theme, or follow the system setting.',
      },
    ],
    infoTitle: 'App information',
    specLabels: {
      appName: 'App name',
      platform: 'Platform',
      version: 'Version',
      versionCode: 'Version code',
      minAndroid: 'Minimum Android version',
      category: 'Category',
      provider: 'Official provider',
      packageName: 'Package name',
      fileFormat: 'File format',
      apkSize: 'APK file size',
    },
    categoryValue: 'Technology',
    downloadTitle: 'Download',
    downloadLead:
      'The latest official release is available directly from the official GitHub releases page. The file is the official installer published by TECH VISION DZ, and the app contains no third-party bundle. GitHub is the recommended official source, and APKPure offers an alternative download.',
    downloadSpecLabels: {
      version: 'Version',
      versionCode: 'Version code',
      minAndroid: 'Minimum version',
    },
    downloadPrimary: 'Official download — GitHub ({version})',
    downloadRelease: 'View the release on GitHub',
    downloadApkPure: 'Alternative download — APKPure',
    downloadNote:
      'Note: app updates are manual. Download the new release from the official page and install it yourself. The app does not force updates, does not download APK files and does not replace any external source.',
    apkpureNote:
      'APKPure may list an older app version. The official GitHub download is the guaranteed source for version {version}.',
    shaTitle: 'Check the file fingerprint (SHA-256)',
    releaseChangesTitle: 'What is new in version {version}',
    releaseChanges: [
      'Removed the obsolete APK installation permission the app no longer needs.',
      'Removed unused updater components that queried installer packages.',
      'Improved release integrity and signature verification.',
      'Added signed AAB generation alongside the APK.',
      'Added independent AAB manifest compliance verification.',
      'Improved compatibility with future Google Play distribution requirements.',
    ],
    aabNote:
      'The AAB file is the Android App Bundle prepared for future Google Play distribution. It is not a normal phone installation file. The app is not published on Google Play yet; download the APK from this page or from the official GitHub releases page.',
    shaText:
      'Compare the file fingerprint after the download to confirm the file is intact and was not modified:',
    authTitle: 'Authenticity and safety',
    authLead:
      'Download the TECH VISION DZ Android app from the official GitHub releases page, or from APKPure as an alternative. During installation, check the fingerprint, the package name and the source, and do not trust modified files.',
    authPoints: [
      'An original download from TECH VISION DZ',
      'A complete APK with no bundled software',
      'Signed at the official source, with the fingerprint published for installation',
      'A published SHA-256 fingerprint you can verify',
      'No cracked or modded file is offered',
    ],
    authNote:
      'After the download, check the SHA-256 fingerprint above before you install. Do not trust APK files from unknown sources.',
    installTitle: 'How to install',
    installSteps: [
      'Download the official APK from the download button on this page or from the official releases page.',
      'Open the downloaded file on your device.',
      'If your device asks, allow installation from this source for this installation only.',
      'Complete the installation.',
      'Open the TECH VISION DZ app and start browsing.',
    ],
    linksTitle: 'Useful links',
    links: [
      {
        label: 'App privacy policy',
        href: '/app/privacy',
        note: 'Details of the data, permissions and official authorisations in the app.',
        external: false,
      },
      {
        label: 'TECH VISION DZ website',
        href: '/',
        note: 'The official site: technology, articles and categories.',
        external: false,
      },
      {
        label: 'App repository on GitHub',
        href: GITHUB_REPO_URL,
        note: 'The TechVisionDZ/tech-vision-dz-android repository.',
        external: true,
      },
      {
        label: 'Official releases page',
        href: '/go/release/tech-vision-dz-android',
        note: 'Release {version} details and download files.',
        external: false,
      },
    ],
    privacyLead: 'To see how the app handles your data, read the',
    privacyLink: 'app privacy policy',
  },
  fr: {
    metaTitle: 'L’application',
    metaDescription:
      'L’application Android officielle TECH VISION DZ est un lecteur en lecture seule : parcourez les actualités et articles technologiques publiés, recherchez le contenu et lisez en arabe, anglais, français ou russe. Elle ne demande ni compte ni connexion. Vérifiez la version, la taille du fichier et l’empreinte SHA-256 avant l’installation.',
    languageLabel: 'Choisir la langue',
    badge: 'Application officielle — Aurora Glass',
    title: 'TECH VISION DZ pour Android',
    subtitle:
      'Une application en lecture seule pour les actualités et articles technologiques publiés, avec le design calme Aurora Glass et l’identité TECH VISION DZ sur votre téléphone, sans compte ni connexion.',
    downloadCta: 'Télécharger l’APK officiel ({version})',
    releaseCta: 'Voir la version sur GitHub',
    downloadsLabel: 'téléchargements',
    facts: [
      'Plateforme : Android',
      'Catégorie : Technologie',
      'Fournisseur : TECH VISION DZ',
      'Lecture seule : sans compte ni connexion',
      'Mises à jour manuelles via les versions officielles',
    ],
    auroraTitle: 'Design Aurora Glass',
    auroraNote:
      'La version 1.2.19 a introduit une nouvelle identité visuelle nommée Aurora Glass : dégradés doux, transparence vitrée, reflets et ombres, et composants vitrés cohérents sur les écrans publics et privés.',
    auroraPoints: [
      {
        title: 'Dégradés de couleurs doux',
        body: 'Des dégradés calmes donnent à l’application une allure vivante sans détourner l’attention du contenu.',
      },
      {
        title: 'Transparence vitrée',
        body: 'Un léger flou d’arrière-plan donne de la profondeur au contenu et garde le texte net.',
      },
      {
        title: 'Reflets et ombres',
        body: 'Des ombres douces et des reflets visuels créent une sensation claire de couches et d’équilibre.',
      },
      {
        title: 'Composants cohérents',
        body: 'Des composants vitrés, des icônes assorties et un seul système de couleurs sur les écrans publics et privés.',
      },
    ],
    paletteLabel: 'Couleurs de l’identité utilisées dans l’application',
    paletteColors: ['Bleu', 'Violet', 'Cyan'],
    featuresTitle: 'Fonctionnalités',
    features: [
      {
        title: 'Lire les actualités et articles publiés',
        body: 'Parcourez les articles publiés sur la technologie, la sécurité, les analyses, les téléphones et les logiciels.',
      },
      {
        title: 'Catégories',
        body: 'Explorez le contenu par catégorie technologique.',
      },
      {
        title: 'Auteurs',
        body: 'Découvrez les auteurs des articles et suivez leurs publications.',
      },
      {
        title: 'Tags',
        body: 'Suivez les sujets qui vous intéressent par leurs tags.',
      },
      {
        title: 'Recherche',
        body: 'Recherchez les articles par titre et par contenu et trouvez vite ce que vous voulez.',
      },
      {
        title: 'Détails de l’article et versions linguistiques',
        body: 'Lisez l’article complet et passez d’une version linguistique disponible à l’autre.',
      },
      {
        title: 'Images et médias pris en charge',
        body: 'Affichez les images des articles et les médias pris en charge dans l’application.',
      },
      {
        title: 'Liens externes et partage',
        body: 'Ouvrez les liens externes et partagez les articles depuis votre téléphone.',
      },
      {
        title: 'Notifications push',
        body: 'Recevez les notifications d’actualité et les alertes urgentes via Firebase Cloud Messaging.',
      },
      {
        title: 'Quatre langues',
        body: 'Une interface en arabe, anglais, français et russe.',
      },
      {
        title: 'Thèmes clair et sombre',
        body: 'Choisissez le thème clair, le thème sombre, ou suivez le réglage du système.',
      },
    ],
    infoTitle: 'Informations de l’application',
    specLabels: {
      appName: 'Nom de l’application',
      platform: 'Plateforme',
      version: 'Version',
      versionCode: 'Code de version',
      minAndroid: 'Version Android minimale',
      category: 'Catégorie',
      provider: 'Fournisseur officiel',
      packageName: 'Nom du paquet',
      fileFormat: 'Format du fichier',
      apkSize: 'Taille du fichier APK',
    },
    categoryValue: 'Technologie',
    downloadTitle: 'Téléchargement',
    downloadLead:
      'La dernière version officielle est disponible directement depuis la page des versions officielles sur GitHub. Le fichier est l’installateur officiel publié par TECH VISION DZ, et l’application n’inclut aucun paquet tiers. GitHub est la source officielle recommandée, et APKPure propose un téléchargement alternatif.',
    downloadSpecLabels: {
      version: 'Version',
      versionCode: 'Code de version',
      minAndroid: 'Version minimale',
    },
    downloadPrimary: 'Téléchargement officiel — GitHub ({version})',
    downloadRelease: 'Voir la version sur GitHub',
    downloadApkPure: 'Téléchargement alternatif — APKPure',
    downloadNote:
      'Remarque : les mises à jour sont manuelles. Téléchargez la nouvelle version depuis la page officielle et installez-la vous-même. L’application n’impose pas de mises à jour, ne télécharge pas de fichiers APK et ne remplace aucune source externe.',
    apkpureNote:
      'APKPure peut afficher une version plus ancienne de l’application. Le téléchargement officiel depuis GitHub est la source garantie pour la version {version}.',
    shaTitle: 'Vérifier l’empreinte du fichier (SHA-256)',
    releaseChangesTitle: 'Nouveautés de la version {version}',
    releaseChanges: [
      'Suppression de l’ancienne autorisation d’installation d’APK, devenue inutile.',
      'Suppression des composants de mise à jour inutilisés qui interrogeaient les installateurs.',
      'Amélioration de l’intégrité de la version et de la vérification de la signature.',
      'Ajout de la génération d’un AAB signé en plus de l’APK.',
      'Ajout d’une vérification indépendante de la conformité du manifeste AAB.',
      'Meilleure compatibilité avec les futures exigences de distribution Google Play.',
    ],
    aabNote:
      'Le fichier AAB est le bundle Android App Bundle préparé pour une future distribution sur Google Play. Ce n’est pas un fichier d’installation normal pour téléphone. L’application n’est pas encore publiée sur Google Play ; téléchargez l’APK depuis cette page ou depuis la page officielle des versions sur GitHub.',
    shaText:
      'Comparez l’empreinte du fichier après le téléchargement pour confirmer qu’il est intact et n’a pas été modifié :',
    authTitle: 'Authenticité et sécurité',
    authLead:
      'Téléchargez l’application Android TECH VISION DZ depuis la page des versions officielles sur GitHub, ou depuis APKPure comme solution alternative. Pendant l’installation, vérifiez l’empreinte, le nom du paquet et la source, et ne faites pas confiance aux fichiers modifiés.',
    authPoints: [
      'Un téléchargement original de TECH VISION DZ',
      'Un APK complet sans logiciel intégré',
      'Signé à la source officielle, avec l’empreinte publiée pour l’installation',
      'Une empreinte SHA-256 publiée que vous pouvez vérifier',
      'Aucun fichier piraté ou modifié n’est proposé',
    ],
    authNote:
      'Après le téléchargement, vérifiez l’empreinte SHA-256 ci-dessus avant d’installer. Ne faites pas confiance aux fichiers APK de sources inconnues.',
    installTitle: 'Comment installer',
    installSteps: [
      'Téléchargez l’APK officiel avec le bouton de téléchargement de cette page ou depuis la page des versions officielles.',
      'Ouvrez le fichier téléchargé sur votre appareil.',
      'Si l’appareil le demande, autorisez l’installation depuis cette source pour cette installation uniquement.',
      'Terminez l’installation.',
      'Ouvrez l’application TECH VISION DZ et commencez à naviguer.',
    ],
    linksTitle: 'Liens utiles',
    links: [
      {
        label: 'Politique de confidentialité de l’application',
        href: '/app/privacy',
        note: 'Détails des données, autorisations et permissions officielles de l’application.',
        external: false,
      },
      {
        label: 'Site TECH VISION DZ',
        href: '/',
        note: 'Le site officiel : technologie, articles et catégories.',
        external: false,
      },
      {
        label: 'Dépôt de l’application sur GitHub',
        href: GITHUB_REPO_URL,
        note: 'Le dépôt TechVisionDZ/tech-vision-dz-android.',
        external: true,
      },
      {
        label: 'Page des versions officielles',
        href: '/go/release/tech-vision-dz-android',
        note: 'Informations de la version {version} et fichiers de téléchargement.',
        external: false,
      },
    ],
    privacyLead: 'Pour savoir comment l’application traite vos données, consultez la',
    privacyLink: 'politique de confidentialité de l’application',
  },
  ru: {
    metaTitle: 'Приложение',
    metaDescription:
      'Официальное приложение TECH VISION DZ для Android работает только на чтение: просматривайте опубликованные новости и статьи о технологиях, ищите по материалам и читайте на арабском, английском, французском или русском. Аккаунт и вход не нужны. Перед установкой проверьте версию, размер файла и отпечаток SHA-256.',
    languageLabel: 'Выберите язык',
    badge: 'Официальное приложение — Aurora Glass',
    title: 'TECH VISION DZ для Android',
    subtitle:
      'Приложение только для чтения опубликованных новостей и статей о технологиях, со спокойным дизайном Aurora Glass и идентичностью TECH VISION DZ на вашем телефоне, без аккаунта и входа.',
    downloadCta: 'Скачать официальный APK ({version})',
    releaseCta: 'Открыть релиз на GitHub',
    downloadsLabel: 'загрузок',
    facts: [
      'Платформа: Android',
      'Категория: Технологии',
      'Поставщик: TECH VISION DZ',
      'Только чтение: без аккаунта и входа',
      'Ручные обновления через официальные релизы',
    ],
    auroraTitle: 'Дизайн Aurora Glass',
    auroraNote:
      'Версия 1.2.19 принесла новую визуальную идентичность Aurora Glass: мягкие цветовые градиенты, стеклянную прозрачность, отражения и тени, а также единые стеклянные компоненты на публичных и приватных экранах.',
    auroraPoints: [
      {
        title: 'Мягкие цветовые градиенты',
        body: 'Спокойные градиенты оживляют приложение и не отвлекают от содержимого.',
      },
      {
        title: 'Стеклянная прозрачность',
        body: 'Лёгкое размытие фона добавляет глубину и сохраняет чёткость текста.',
      },
      {
        title: 'Отражения и тени',
        body: 'Мягкие тени и визуальные отражения создают ясное ощущение слоёв и равновесия.',
      },
      {
        title: 'Согласованные компоненты',
        body: 'Стеклянные компоненты, совпадающие значки и единая цветовая система на публичных и приватных экранах.',
      },
    ],
    paletteLabel: 'Цвета идентичности в приложении',
    paletteColors: ['Синий', 'Фиолетовый', 'Голубой'],
    featuresTitle: 'Возможности приложения',
    features: [
      {
        title: 'Чтение опубликованных новостей и статей',
        body: 'Просматривайте опубликованные статьи о технологиях, безопасности, аналитике, телефонах и программах.',
      },
      {
        title: 'Категории',
        body: 'Смотрите материалы по технологическим категориям.',
      },
      {
        title: 'Авторы',
        body: 'Знакомьтесь с авторами статей и следите за их публикациями.',
      },
      {
        title: 'Теги',
        body: 'Следите за интересными темами по их тегам.',
      },
      {
        title: 'Поиск',
        body: 'Ищите статьи по заголовку и тексту и быстро находите нужное.',
      },
      {
        title: 'Детали статьи и языковые версии',
        body: 'Читайте статью полностью и переключайтесь между доступными языковыми версиями.',
      },
      {
        title: 'Изображения и поддерживаемые медиа',
        body: 'Смотрите изображения статей и поддерживаемые медиа в приложении.',
      },
      {
        title: 'Внешние ссылки и отправка',
        body: 'Открывайте внешние ссылки и делитесь статьями с телефона.',
      },
      {
        title: 'Push-уведомления',
        body: 'Получайте уведомления о новостях и срочные оповещения через Firebase Cloud Messaging.',
      },
      {
        title: 'Четыре языка',
        body: 'Интерфейс на арабском, английском, французском и русском.',
      },
      {
        title: 'Светлая и тёмная темы',
        body: 'Выберите светлую тему, тёмную тему или следование системной настройке.',
      },
    ],
    infoTitle: 'Сведения о приложении',
    specLabels: {
      appName: 'Название приложения',
      platform: 'Платформа',
      version: 'Версия',
      versionCode: 'Код версии',
      minAndroid: 'Минимальная версия Android',
      category: 'Категория',
      provider: 'Официальный поставщик',
      packageName: 'Имя пакета',
      fileFormat: 'Формат файла',
      apkSize: 'Размер файла APK',
    },
    categoryValue: 'Технологии',
    downloadTitle: 'Загрузка',
    downloadLead:
      'Последняя официальная версия доступна напрямую со страницы официальных релизов на GitHub. Файл — официальный установщик, опубликованный TECH VISION DZ, и приложение не содержит сторонних пакетов. GitHub — рекомендуемый официальный источник, а APKPure даёт альтернативную загрузку.',
    downloadSpecLabels: {
      version: 'Версия',
      versionCode: 'Код версии',
      minAndroid: 'Минимальная версия',
    },
    downloadPrimary: 'Официальная загрузка — GitHub ({version})',
    downloadRelease: 'Открыть релиз на GitHub',
    downloadApkPure: 'Альтернативная загрузка — APKPure',
    downloadNote:
      'Примечание: обновления устанавливаются вручную. Скачайте новый релиз с официальной страницы и установите его сами. Приложение не навязывает обновления, не скачивает APK-файлы и не заменяет внешний источник.',
    apkpureNote:
      'В APKPure может быть указана более старая версия приложения. Официальная загрузка с GitHub гарантирует версию {version}.',
    shaTitle: 'Проверка отпечатка файла (SHA-256)',
    releaseChangesTitle: 'Что нового в версии {version}',
    releaseChanges: [
      'Удалено устаревшее разрешение на установку APK, которое больше не нужно.',
      'Удалены неиспользуемые компоненты обновления, запрашивавшие пакеты установщика.',
      'Улучшена проверка целостности релиза и подписи.',
      'Добавлена генерация подписанного AAB наряду с APK.',
      'Добавлена независимая проверка соответствия манифеста AAB требованиям.',
      'Улучшена совместимость с будущими требованиями распространения через Google Play.',
    ],
    aabNote:
      'Файл AAB — это Android App Bundle, подготовленный для будущего распространения через Google Play. Это не обычный файл для установки на телефон. Приложение пока не опубликовано в Google Play; скачайте APK с этой страницы или с официальной страницы релизов на GitHub.',
    shaText:
      'Сравните отпечаток файла после загрузки, чтобы убедиться, что файл цел и не изменён:',
    authTitle: 'Подлинность и безопасность',
    authLead:
      'Скачайте приложение TECH VISION DZ для Android со страницы официальных релизов на GitHub или с APKPure как альтернативы. Во время установки проверьте отпечаток, имя пакета и источник и не доверяйте изменённым файлам.',
    authPoints: [
      'Оригинальная загрузка от TECH VISION DZ',
      'Полный APK без встроенных программ',
      'Подписан у официального источника, отпечаток опубликован для установки',
      'Опубликованный отпечаток SHA-256 для проверки',
      'Изменённые или взломанные файлы не предлагаются',
    ],
    authNote:
      'После загрузки проверьте отпечаток SHA-256 выше перед установкой. Не доверяйте APK-файлам из неизвестных источников.',
    installTitle: 'Как установить',
    installSteps: [
      'Скачайте официальный APK кнопкой загрузки на этой странице или со страницы официальных релизов.',
      'Откройте скачанный файл на устройстве.',
      'Если устройство спросит, разрешите установку из этого источника только для этой установки.',
      'Завершите установку.',
      'Откройте приложение TECH VISION DZ и начинайте читать.',
    ],
    linksTitle: 'Полезные ссылки',
    links: [
      {
        label: 'Политика конфиденциальности приложения',
        href: '/app/privacy',
        note: 'Данные, разрешения и официальные права приложения.',
        external: false,
      },
      {
        label: 'Сайт TECH VISION DZ',
        href: '/',
        note: 'Официальный сайт: технологии, статьи и категории.',
        external: false,
      },
      {
        label: 'Репозиторий приложения на GitHub',
        href: GITHUB_REPO_URL,
        note: 'Репозиторий TechVisionDZ/tech-vision-dz-android.',
        external: true,
      },
      {
        label: 'Страница официальных релизов',
        href: '/go/release/tech-vision-dz-android',
        note: 'Сведения о релизе {version} и файлы для загрузки.',
        external: false,
      },
    ],
    privacyLead: 'Чтобы узнать, как приложение обрабатывает ваши данные, прочитайте',
    privacyLink: 'политику конфиденциальности приложения',
  },
}
