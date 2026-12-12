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
  shaTitle: string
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
      'احصل على تطبيق TECH VISION DZ الرسمي لأندرويد: تصفّح المقالات التقنية، ابحث في المحتوى، واحفظ ما يهمّك. تحقّق من الإصدار وحجم الملف وبصمة SHA-256 قبل التثبيت.',
    languageLabel: 'اختر اللغة',
    badge: 'التطبيق الرسمي — Aurora Glass',
    title: 'تطبيق TECH VISION DZ لأندرويد',
    subtitle:
      'تجربة عربية لمتابعة المحتوى والأخبار والتحليل، مع تصميم Aurora Glass الهادئ وهوية مميّزة على جهازك.',
    downloadCta: 'تحميل APK الرسمي ({version})',
    releaseCta: 'عرض الإصدار على GitHub',
    downloadsLabel: 'تحميل',
    facts: [
      'المنصة: Android',
      'الفئة: التقنية والتقنيات',
      'الموفّر: TECH VISION DZ',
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
        title: 'تصفّح المقالات التقنية',
        body: 'تابع آخر المقالات المنشورة في التقنية والأمن والتحليل والهواتف والبرمجيات.',
      },
      {
        title: 'بحث في المحتوى',
        body: 'ابحث في المقالات بالعنوان والمحتوى وتوصّل إلى ما يهمّك بسرعة.',
      },
      {
        title: 'الأقسام والمفضّلة والوسوم',
        body: 'استكشف حسب الأقسام، واحفظ المقالات، وتابع المقالات عبر الوسوم.',
      },
      {
        title: 'دليل أدوات الذكاء',
        body: 'دليل مرتّب لأدوات ومواقع الذكاء الاصطناعي المتوفّرة واللغات التي تدعمها.',
      },
      {
        title: 'حفظ المقالات لوقت لاحق',
        body: 'احفظ ما تريد قراءته لاحقاً من أخبار وتحليلات ومقالات تقنية.',
      },
      {
        title: 'تفضيلات شخصية',
        body: 'غيّر اللغة أو السمة، واستخدم حسابك لمتابعة ما حفظته.',
      },
      {
        title: 'مشاركة المقالات',
        body: 'افتح المقالات وشاركها بسهولة من هاتفك.',
      },
      {
        title: 'تحديثات عبر GitHub',
        body: 'واجهة واضحة للتنزيل والتحقّق من التفاصيل الرسمية من المصدر الرسمي.',
      },
      {
        title: 'المصدر والأمان',
        body: 'ملف أصلي موقّع من TECH VISION DZ، مع بصمة SHA-256 منشورة للتحقّق.',
      },
      {
        title: 'هوية TECH VISION DZ',
        body: 'واجهة عربية تحمل هوية TECH VISION DZ وتعرض روابط المصادر الرسمية.',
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
      'الإصدار الكامل متاح للتحميل مباشرة من صفحة الإصدارات الرسمية على GitHub. الملف هو حزمة التثبيت الرسمية الموثّقة من TECH VISION DZ، ولا يتضمن التطبيق أي مصدر خارجي. GitHub هو المصدر الرسمي الموصى به، ويوفّر APKPure خياراً بديلاً للتحميل.',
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
    shaTitle: 'التحقّق من بصمة الملف (SHA-256)',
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
        note: 'تفاصيل البيانات والصلاحيات والأذونات الرسمية في التطبيق الكامل.',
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
      'Get the official TECH VISION DZ Android app: read technology articles, search the content and save what matters. Check the version, file size and SHA-256 fingerprint before you install.',
    languageLabel: 'Choose language',
    badge: 'Official app — Aurora Glass',
    title: 'TECH VISION DZ for Android',
    subtitle:
      'An Arabic experience for following news, analysis and technology stories, with the calm Aurora Glass design and its own visual identity on your phone.',
    downloadCta: 'Download the official APK ({version})',
    releaseCta: 'View the release on GitHub',
    downloadsLabel: 'downloads',
    facts: [
      'Platform: Android',
      'Category: Technology',
      'Provider: TECH VISION DZ',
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
        title: 'Browse technology articles',
        body: 'Follow the latest articles on technology, security, analysis, phones and software.',
      },
      {
        title: 'Search the content',
        body: 'Search articles by title and body and reach what matters quickly.',
      },
      {
        title: 'Categories, saved items and tags',
        body: 'Explore by category, save articles and follow stories through their tags.',
      },
      {
        title: 'AI tools directory',
        body: 'An organised directory of AI tools and sites, with the languages each one supports.',
      },
      {
        title: 'Save articles for later',
        body: 'Keep the news, analysis and technology articles you want to read later.',
      },
      {
        title: 'Personal preferences',
        body: 'Change the language or theme and use your account to keep what you saved.',
      },
      {
        title: 'Share articles',
        body: 'Open articles and share them easily from your phone.',
      },
      {
        title: 'Updates through GitHub',
        body: 'A clear place to download and check the official release details at the official source.',
      },
      {
        title: 'Source and safety',
        body: 'An original file signed by TECH VISION DZ, with a published SHA-256 fingerprint you can check.',
      },
      {
        title: 'TECH VISION DZ identity',
        body: 'An Arabic interface that carries the TECH VISION DZ identity and links to the official sources.',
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
      'The full release is available directly from the official GitHub releases page. The file is the official installer published by TECH VISION DZ, and the app contains no third-party bundle. GitHub is the recommended official source, and APKPure offers an alternative download.',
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
    shaTitle: 'Check the file fingerprint (SHA-256)',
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
        note: 'Details of the data, permissions and official authorisations in the full app.',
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
      'Téléchargez l’application Android officielle TECH VISION DZ : lisez les articles technologiques, recherchez le contenu et enregistrez ce qui compte. Vérifiez la version, la taille du fichier et l’empreinte SHA-256 avant l’installation.',
    languageLabel: 'Choisir la langue',
    badge: 'Application officielle — Aurora Glass',
    title: 'TECH VISION DZ pour Android',
    subtitle:
      'Une expérience arabe pour suivre l’actualité, les analyses et la technologie, avec le design calme Aurora Glass et son identité visuelle sur votre téléphone.',
    downloadCta: 'Télécharger l’APK officiel ({version})',
    releaseCta: 'Voir la version sur GitHub',
    downloadsLabel: 'téléchargements',
    facts: [
      'Plateforme : Android',
      'Catégorie : Technologie',
      'Fournisseur : TECH VISION DZ',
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
        title: 'Parcourir les articles technologiques',
        body: 'Suivez les derniers articles sur la technologie, la sécurité, les analyses, les téléphones et les logiciels.',
      },
      {
        title: 'Rechercher dans le contenu',
        body: 'Recherchez les articles par titre et par contenu et trouvez vite ce qui compte.',
      },
      {
        title: 'Catégories, favoris et tags',
        body: 'Explorez par catégorie, enregistrez des articles et suivez les sujets par leurs tags.',
      },
      {
        title: 'Annuaire d’outils IA',
        body: 'Un annuaire organisé des outils et sites d’IA, avec les langues prises en charge par chacun.',
      },
      {
        title: 'Enregistrer des articles pour plus tard',
        body: 'Gardez les actualités, analyses et articles technologiques que vous voulez lire plus tard.',
      },
      {
        title: 'Préférences personnelles',
        body: 'Changez la langue ou le thème et utilisez votre compte pour conserver vos enregistrements.',
      },
      {
        title: 'Partager des articles',
        body: 'Ouvrez des articles et partagez-les facilement depuis votre téléphone.',
      },
      {
        title: 'Mises à jour via GitHub',
        body: 'Un endroit clair pour télécharger et vérifier les détails officiels à la source officielle.',
      },
      {
        title: 'Source et sécurité',
        body: 'Un fichier original signé par TECH VISION DZ, avec une empreinte SHA-256 publiée pour vérification.',
      },
      {
        title: 'Identité TECH VISION DZ',
        body: 'Une interface arabe qui porte l’identité TECH VISION DZ et renvoie aux sources officielles.',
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
      'La version complète est disponible directement depuis la page des versions officielles sur GitHub. Le fichier est l’installateur officiel publié par TECH VISION DZ, et l’application n’inclut aucun paquet tiers. GitHub est la source officielle recommandée, et APKPure propose un téléchargement alternatif.',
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
    shaTitle: 'Vérifier l’empreinte du fichier (SHA-256)',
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
        note: 'Détails des données, autorisations et permissions officielles de l’application complète.',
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
      'Скачайте официальное приложение TECH VISION DZ для Android: читайте статьи о технологиях, ищите по материалам и сохраняйте нужное. Перед установкой проверьте версию, размер файла и отпечаток SHA-256.',
    languageLabel: 'Выберите язык',
    badge: 'Официальное приложение — Aurora Glass',
    title: 'TECH VISION DZ для Android',
    subtitle:
      'Арабский опыт для чтения новостей, аналитики и материалов о технологиях, со спокойным дизайном Aurora Glass и собственной визуальной идентичностью на вашем телефоне.',
    downloadCta: 'Скачать официальный APK ({version})',
    releaseCta: 'Открыть релиз на GitHub',
    downloadsLabel: 'загрузок',
    facts: [
      'Платформа: Android',
      'Категория: Технологии',
      'Поставщик: TECH VISION DZ',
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
        title: 'Чтение статей о технологиях',
        body: 'Следите за последними статьями о технологиях, безопасности, аналитике, телефонах и программах.',
      },
      {
        title: 'Поиск по материалам',
        body: 'Ищите статьи по заголовку и тексту и быстро находите нужное.',
      },
      {
        title: 'Категории, избранное и теги',
        body: 'Смотрите материалы по категориям, сохраняйте статьи и следите за темами по тегам.',
      },
      {
        title: 'Каталог инструментов ИИ',
        body: 'Упорядоченный каталог инструментов и сайтов ИИ с указанием поддерживаемых языков.',
      },
      {
        title: 'Сохранение статей на потом',
        body: 'Сохраняйте новости, аналитику и статьи о технологиях, которые хотите прочитать позже.',
      },
      {
        title: 'Личные настройки',
        body: 'Меняйте язык или тему и используйте аккаунт, чтобы сохранять избранное.',
      },
      {
        title: 'Отправка статей',
        body: 'Открывайте статьи и делитесь ими с телефона.',
      },
      {
        title: 'Обновления через GitHub',
        body: 'Понятное место для загрузки и проверки официальных данных у официального источника.',
      },
      {
        title: 'Источник и безопасность',
        body: 'Оригинальный файл, подписанный TECH VISION DZ, с опубликованным отпечатком SHA-256.',
      },
      {
        title: 'Идентичность TECH VISION DZ',
        body: 'Арабский интерфейс с идентичностью TECH VISION DZ и ссылками на официальные источники.',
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
      'Полная версия доступна напрямую со страницы официальных релизов на GitHub. Файл — официальный установщик, опубликованный TECH VISION DZ, и приложение не содержит сторонних пакетов. GitHub — рекомендуемый официальный источник, а APKPure даёт альтернативную загрузку.',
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
    shaTitle: 'Проверка отпечатка файла (SHA-256)',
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
        note: 'Данные, разрешения и официальные права полного приложения.',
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
