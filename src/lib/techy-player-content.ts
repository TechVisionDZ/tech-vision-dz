// Localized copy for the Techy Player landing page. Content is authored per language
// and every value shown on the page lives here, so the page component stays
// free of untranslated display strings.

export type TechyPlayerLanguage = 'ar' | 'en' | 'fr' | 'ru'

export interface TechyPlayerLanguageOption {
  code: TechyPlayerLanguage
  label: string
}

export const TECHY_PLAYER_LANGUAGES: TechyPlayerLanguageOption[] = [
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

export interface TechyPlayerCopy {
  langSwitchLabel: string
  metaTitle: string
  metaDescription: string
  heroBadge: string
  heroTitle: string
  heroSubtitle: string
  downloadCta: string
  releaseCta: string
  facts: string[]
  identityTitle: string
  identityNote: string
  identityPoints: TitledBody[]
  paletteLabel: string
  paletteColors: string[]
  featuresTitle: string
  features: TitledBody[]
  infoTitle: string
  specLabels: Record<
    | 'appName'
    | 'platform'
    | 'version'
    | 'versionCode'
    | 'minAndroid'
    | 'category'
    | 'provider'
    | 'packageName'
    | 'fileFormat'
    | 'apkSize'
    | string
  >
  categoryValue: string
  downloadTitle: string
  downloadLead: string
  downloadSpecLabels: Record<'version' | 'versionCode' | 'minAndroid', string>
  downloadPrimary: string
  downloadRelease: string
  downloadNote: string
  shaTitle: string
  shaText: string
  securityTitle: string
  securityLead: string
  securityPoints: string[]
  securityNote: string
  installTitle: string
  installSteps: string[]
  linksTitle: string
  links: { label: string; note: string; href: string }[]
  privacyLead: string
  privacyLink: string
}

const PALETTE_COLORS = ['#0A6CFF', '#38BDF8', '#22D3EE', '#001A4D']

const ar: TechyPlayerCopy = {
  langSwitchLabel: 'اختيار لغة الصفحة',
  metaTitle: 'Techy Player — مشغل صوت وفيديو حديث لأندرويد',
  metaDescription:
    'حمّل Techy Player الرسمي لأندرويد: مشغل صوت وفيديو محلي مع مكتبة الموسيقى وقوائم التشغيل والكلمات الأغاني والمواضيع المتعددة. يعمل دون اتصال ولا يجمع بياناتك.',
  heroBadge: 'التطبيق الرسمي · الإصدار {version} · Android 6.0+',
  heroTitle: 'Techy Player',
  heroSubtitle:
    'مشغل أندرويد صوت وفيديو حديث لتصفح وتشغيل الوسائط المخزنة على جهازك. مبني باستخدام Material 3 و Jetpack Compose.',
  downloadCta: 'تحميل Techy Player {version} (APK)',
  releaseCta: 'عرض الإصدار على GitHub',
  facts: [
    'المنصة: Android',
    'الفئة: الموسيقى والصوت / مشغلات الفيديو',
    'المطوّر: TECH VISION DZ',
    'يعمل دون اتصال بالكامل',
  ],
  identityTitle: 'هوية Techy Blue البصرية',
  identityNote:
    'اللوحة مستمدة من شعار التطبيق: مربع ناعم أزرق كهربائي مع رمز تشغيل/موجة صوتية باللون الأبيض. الوضعان الفاتح والداكن يشاركان نفس اللون الأزرق.',
  identityPoints: [
    {
      title: 'هوية واحدة',
      body: 'السمات الفاتحة والداكنة تشارك نفس اللون الأزرق والخطوط وهندسة المكونات.',
    },
    {
      title: 'أساس Material 3',
      body: 'مبني على Jetpack Compose مع نظام تصميم Material 3.',
    },
    {
      title: 'أسطح دائرية',
      body: 'هندسة مكونات متماسكة مع نطاق نصف قطر 8-32dp.',
    },
  ],
  paletteLabel: 'لوحة الهوية الرسمية:',
  paletteColors: ['أزرق كهربائي', 'أزرق سماوي', 'سماوي', 'أزرق غامق'],
  featuresTitle: 'المميزات',
  features: [
    {
      title: 'مكتبة الموسيقى المحلية',
      body: 'تصفح حسب الأغاني والفنانين والألبومات أو المجلدات مع البحث والترتيب.',
    },
    {
      title: 'قوائم التشغيل والمفضّلة',
      body: 'أنشئ قوائم التشغيل، احفظ الأغاني المفضلة، وأدرج قائمة التشغيل.',
    },
    {
      title: 'التشغيل في الخلفية',
      body: 'تابع الاستماع مع عناصر التحكم عبر AndroidX Media3.',
    },
    {
      title: 'دعم الكلمات',
      body: 'كلمات مضمنة، LRC متزامنة، والبحث عبر الإنترنت عبر LRCLIB.',
    },
    {
      title: 'مكتبة الفيديو',
      body: 'عناصر تحكم ملء الشاشة، سرعة مخصصة، نسبة العرض، وإيماءات اللمس.',
    },
    {
      title: 'المواضيع المخصصة',
      body: 'النظام، الفاتح، الداكن، AMOLED، المحيط، الغروب، أو ورق الخلفية الديناميكي.',
    },
  ],
  infoTitle: 'معلومات التطبيق',
  specLabels: {
    appName: 'اسم التطبيق',
    platform: 'المنصة',
    version: 'الإصدار',
    versionCode: 'رقم النسخة (Version Code)',
    minAndroid: 'الحد الأدنى لنظام أندرويد',
    category: 'الفئة',
    provider: 'المزوّد',
    packageName: 'اسم الحزمة',
    fileFormat: 'صيغة الملف',
    apkSize: 'حجم ملف APK',
  },
  categoryValue: 'الموسيقى والصوت / مشغلات الفيديو',
  downloadTitle: 'التحميل',
  downloadLead:
    'حمّل أحدث إصدار من Techy Player APK مباشرة من GitHub Releases. التطبيق موقّع بالهوية الإنتاجية.',
  downloadSpecLabels: {
    version: 'الإصدار',
    versionCode: 'رقم النسخة',
    minAndroid: 'الحد الأدنى لأندرويد',
  },
  downloadPrimary: 'تحميل APK',
  downloadRelease: 'صفحة الإصدار على GitHub',
  downloadNote:
    'ملاحظة التحديث: الإصدار 1.2.0 هو أول إصدار موقّع بالهوية الإنتاجية الدائمة الجديدة. إذا كنت تقوم بالتحديث من إصدار سابق لـ 1.2.0، ألغِ تثبيت الإصدار القديم أولاً.',
  shaTitle: 'بصمة SHA-256',
  shaText: 'تحقق من سلامة الملف الذي حمّلته بمقارنة البصمة أعلاه.',
  securityTitle: 'الأمان والخصوصية',
  securityLead:
    'تم تصميم Techy Player حول تشغيل الوسائط المحلية الآمن.',
  securityPoints: [
    'الوصول المحلي: يتم الوصول إلى الوسائط على الجهاز باستخدام أذونات التخزين والوسائط القياسية في Android.',
    'لا اعتماد على السحابة: لا يوجد تسجيل دخول أو مكتبة سحابية أو ميزة رفع الوسائط.',
    'الاستمرارية المحلية: تظل قوائم التشغيل والمفضّلة والمسارات الأخيرة والإعدادات على جهازك.',
    'لا تتبع: لا توجد إعلانات أو تحليلات أو حزم تتبع.',
    'استخدام الإنترنت الصريح: يتم استخدام الإنترنت فقط للبحث عن كلمات الأغاني عبر الإنترنت عبر LRCLIB.',
  ],
  securityNote:
    'التطبيق لا يحتوي على تتبع سلوكي أو تحليلات أو إعلانات.',
  installTitle: 'طريقة التثبيت',
  installSteps: [
    'حمّل techy-player-1.2.1.apk إلى جهاز أندرويد الخاص بك.',
    'افتح الملف المحمّل عبر مدير الملفات أو المتصفح.',
    'عند المطالبة، اسمح بالتثبيت من مصادر غير معروفة في إعدادات أمان أندرويد.',
    'أكمل التثبيت ثم افتح Techy Player.',
  ],
  linksTitle: 'روابط مفيدة',
  links: [
    {
      label: 'سياسة الخصوصية',
      note: 'كيفية تعامل التطبيق مع بياناتك والأذونات.',
      href: '/TechyPlayer/Privacy',
    },
    {
      label: 'شروط الخدمة',
      note: 'شروط الاستخدام وحقوق النشر.',
      href: '/TechyPlayer/Terms',
    },
    {
      label: 'مستودع Techy Player على GitHub',
      note: 'المستودع الرسمي TechVisionDZ/techy-player.',
      href: 'https://github.com/TechVisionDZ/techy-player',
    },
    {
      label: 'موقع TECH VISION DZ',
      note: 'موقع الأخبار التقنية لـ TECH VISION DZ.',
      href: '/',
    },
  ],
  privacyLead: 'لمعرفة كيفية تعامل التطبيق مع بياناتك،',
  privacyLink: 'اقرأ سياسة خصوصية Techy Player',
}

const en: TechyPlayerCopy = {
  langSwitchLabel: 'Choose page language',
  metaTitle: 'Techy Player — a modern Android audio and video player',
  metaDescription:
    'Download the official Techy Player for Android: local music and video player with library, playlists, lyrics, and custom themes. No tracking, no cloud dependency.',
  heroBadge: 'Official app · Version {version} · Android 6.0+',
  heroTitle: 'Techy Player',
  heroSubtitle:
    'A modern Android audio and video player for browsing and playing media stored on your device. Built with Material 3 and Jetpack Compose.',
  downloadCta: 'Download Techy Player {version} (APK)',
  releaseCta: 'View the release on GitHub',
  facts: [
    'Platform: Android',
    'Category: Music & Audio / Video Players',
    'Developer: TECH VISION DZ',
    'Works fully offline',
  ],
  identityTitle: 'Techy Blue Visual Identity',
  identityNote:
    'The palette is derived from the application logo: a glossy electric-blue squircle with a white play/waveform glyph. Light and dark appearances share the same blue accent.',
  identityPoints: [
    {
      title: 'One Identity',
      body: 'Light and dark themes share the same blue accent, typography, and component geometry.',
    },
    {
      title: 'Material 3 Foundation',
      body: 'Built on Jetpack Compose with Material 3 design system.',
    },
    {
      title: 'Rounded Surfaces',
      body: 'Cohesive component geometry with 8-32dp corner radius ramp.',
    },
  ],
  paletteLabel: 'Brand Palette:',
  paletteColors: ['Brand Blue', 'Brand Sky', 'Brand Cyan', 'Brand Deep'],
  featuresTitle: 'Features',
  features: [
    {
      title: 'Local Music Library',
      body: 'Browse by songs, artists, albums, or folders with sorting and search.',
    },
    {
      title: 'Playlists & Favorites',
      body: 'Create playlists, save favorite tracks, and manage playback queue.',
    },
    {
      title: 'Background Playback',
      body: 'Continue listening with playback controls via AndroidX Media3.',
    },
    {
      title: 'Lyrics Support',
      body: 'Embedded lyrics, synchronized LRC, and online search via LRCLIB.',
    },
    {
      title: 'Video Library',
      body: 'Full-screen controls, custom speed, aspect ratio, and touch gestures.',
    },
    {
      title: 'Custom Themes',
      body: 'System, Light, Dark, AMOLED, Ocean, Sunset, or dynamic wallpaper.',
    },
  ],
  infoTitle: 'App Information',
  specLabels: {
    appName: 'App Name',
    platform: 'Platform',
    version: 'Version',
    versionCode: 'Version Code',
    minAndroid: 'Min Android',
    category: 'Category',
    provider: 'Provider',
    packageName: 'Package Name',
    fileFormat: 'File Format',
    apkSize: 'APK Size',
  },
  categoryValue: 'Music & Audio / Video Players',
  downloadTitle: 'Download',
  downloadLead:
    'Download the latest Techy Player APK directly from GitHub Releases. The app is signed with the production identity.',
  downloadSpecLabels: {
    version: 'Version',
    versionCode: 'Version Code',
    minAndroid: 'Min Android',
  },
  downloadPrimary: 'Download APK',
  downloadRelease: 'Release Notes',
  downloadNote:
    'Upgrade note: v1.2.0 was the first release signed with the new permanent production identity. If upgrading from pre-v1.2.0, uninstall the old version first.',
  shaTitle: 'SHA256 Checksum',
  shaText: 'Verify the integrity of the downloaded file by comparing the checksum above.',
  securityTitle: 'Security & Privacy',
  securityLead:
    'Techy Player is designed around secure local media playback.',
  securityPoints: [
    'Local Access: Media accessed on-device using standard Android storage and media permissions',
    'No Cloud Dependency: No account sign-in, cloud library, or media upload feature',
    'Local Persistence: Playlists, favorites, recent tracks, and settings remain on your device',
    'No Tracking: No advertising, analytics, or tracking SDKs',
    'Explicit Network Usage: Internet used only for online lyrics search via LRCLIB',
  ],
  securityNote: 'The app contains no behavioral tracking, analytics, or advertising.',
  installTitle: 'Installation',
  installSteps: [
    'Download techy-player-1.2.1.apk to your Android device',
    'Open the downloaded file via your file manager or browser',
    'When prompted, allow installation from unknown sources in Android security settings',
    'Complete the installation and launch Techy Player',
  ],
  linksTitle: 'Links',
  links: [
    {
      label: 'Privacy Policy',
      note: 'How the app handles your data and permissions.',
      href: '/TechyPlayer/Privacy',
    },
    {
      label: 'Terms of Service',
      note: 'Terms of use and copyright information.',
      href: '/TechyPlayer/Terms',
    },
    {
      label: 'Techy Player on GitHub',
      note: 'Official repository TechVisionDZ/techy-player.',
      href: 'https://github.com/TechVisionDZ/techy-player',
    },
    {
      label: 'TECH VISION DZ Website',
      note: 'TECH VISION DZ tech news website.',
      href: '/',
    },
  ],
  privacyLead: 'To learn how the app handles your data,',
  privacyLink: 'read the Techy Player Privacy Policy',
}

const fr: TechyPlayerCopy = {
  langSwitchLabel: 'Choisir la langue de la page',
  metaTitle: 'Techy Player — un lecteur audio et vidéo Android moderne',
  metaDescription:
    'Téléchargez le Techy Player officiel pour Android : lecteur audio et vidéo local avec bibliothèque, playlists, paroles et thèmes personnalisés. Pas de suivi, pas de dépendance cloud.',
  heroBadge: 'Application officielle · Version {version} · Android 6.0+',
  heroTitle: 'Techy Player',
  heroSubtitle:
    'Un lecteur audio et vidéo Android moderne pour parcourir et lire les médias stockés sur votre appareil. Construit avec Material 3 et Jetpack Compose.',
  downloadCta: 'Télécharger Techy Player {version} (APK)',
  releaseCta: 'Voir la version sur GitHub',
  facts: [
    'Plateforme : Android',
    'Catégorie : Musique et Audio / Lecteurs vidéo',
    'Développeur : TECH VISION DZ',
    'Fonctionne entièrement hors ligne',
  ],
  identityTitle: 'Identité visuelle Techy Blue',
  identityNote:
    'La palette est dérivée du logo de l\'application : un carré arrondi bleu électrique brillant avec un glyphe de lecture/forme d\'onde blanc. Les apparences clair et sombre partagent le même accent bleu.',
  identityPoints: [
    {
      title: 'Une seule identité',
      body: 'Les thèmes clair et sombre partagent le même accent bleu, la typographie et la géométrie des composants.',
    },
    {
      title: 'Fondation Material 3',
      body: 'Construit sur Jetpack Compose avec le système de design Material 3.',
    },
    {
      title: 'Surfaces arrondies',
      body: 'Géométrie de composants cohérente avec une rampe de rayon d\'angle de 8-32dp.',
    },
  ],
  paletteLabel: 'Palette de marque :',
  paletteColors: ['Bleu de marque', 'Bleu ciel', 'Cyan', 'Bleu profond'],
  featuresTitle: 'Fonctionnalités',
  features: [
    {
      title: 'Bibliothèque musicale locale',
      body: 'Parcourir par chansons, artistes, albums ou dossiers avec tri et recherche.',
    },
    {
      title: 'Playlists et favoris',
      body: 'Créer des playlists, enregistrer les pistes favorites et gérer la file de lecture.',
    },
    {
      title: 'Lecture en arrière-plan',
      body: 'Continuer à écouter avec les contrôles de lecture via AndroidX Media3.',
    },
    {
      title: 'Support des paroles',
      body: 'Paroles intégrées, LRC synchronisées et recherche en ligne via LRCLIB.',
    },
    {
      title: 'Bibliothèque vidéo',
      body: 'Contrôles plein écran, vitesse personnalisée, rapport d\'aspect et gestes tactiles.',
    },
    {
      title: 'Thèmes personnalisés',
      body: 'Système, Clair, Sombre, AMOLED, Océan, Coucher de soleil ou fond d\'écran dynamique.',
    },
  ],
  infoTitle: 'Informations sur l\'application',
  specLabels: {
    appName: 'Nom de l\'application',
    platform: 'Plateforme',
    version: 'Version',
    versionCode: 'Code de version',
    minAndroid: 'Android minimum',
    category: 'Catégorie',
    provider: 'Fournisseur',
    packageName: 'Nom du package',
    fileFormat: 'Format de fichier',
    apkSize: 'Taille APK',
  },
  categoryValue: 'Musique et Audio / Lecteurs vidéo',
  downloadTitle: 'Téléchargement',
  downloadLead:
    'Téléchargez le dernier APK Techy Player directement depuis GitHub Releases. L\'application est signée avec l\'identité de production.',
  downloadSpecLabels: {
    version: 'Version',
    versionCode: 'Code de version',
    minAndroid: 'Android minimum',
  },
  downloadPrimary: 'Télécharger APK',
  downloadRelease: 'Notes de version',
  downloadNote:
    'Note de mise à jour : v1.2.0 était la première version signée avec la nouvelle identité de production permanente. Si vous effectuez une mise à niveau à partir d\'une version antérieure à 1.2.0, désinstallez d\'abord l\'ancienne version.',
  shaTitle: 'Somme de contrôle SHA-256',
  shaText: 'Vérifiez l\'intégrité du fichier téléchargé en comparant la somme de contrôle ci-dessus.',
  securityTitle: 'Sécurité et confidentialité',
  securityLead:
    'Techy Player est conçu autour de la lecture sécurisée de médias locaux.',
  securityPoints: [
    'Accès local : Médias accessés sur l\'appareil en utilisant les autorisations de stockage et médias Android standard',
    'Pas de dépendance cloud : Pas de connexion de compte, de bibliothèque cloud ou de fonction de téléchargement de médias',
    'Persistance locale : Playlists, favoris, pistes récentes et paramètres restent sur votre appareil',
    'Pas de suivi : Pas de publicité, d\'analyse ou de SDK de suivi',
    'Utilisation réseau explicite : Internet utilisé uniquement pour la recherche de paroles en ligne via LRCLIB',
  ],
  securityNote: 'L\'application ne contient aucun suivi comportemental, d\'analyse ou de publicité.',
  installTitle: 'Installation',
  installSteps: [
    'Téléchargez techy-player-1.2.1.apk sur votre appareil Android',
    'Ouvrez le fichier téléchargé via votre gestionnaire de fichiers ou navigateur',
    'Lorsque vous y êtes invité, autorisez l\'installation à partir de sources inconnues dans les paramètres de sécurité Android',
    'Terminez l\'installation et lancez Techy Player',
  ],
  linksTitle: 'Liens',
  links: [
    {
      label: 'Politique de confidentialité',
      note: 'Comment l\'application gère vos données et autorisations.',
      href: '/TechyPlayer/Privacy',
    },
    {
      label: 'Conditions d\'utilisation',
      note: 'Conditions d\'utilisation et informations sur le droit d\'auteur.',
      href: '/TechyPlayer/Terms',
    },
    {
      label: 'Techy Player sur GitHub',
      note: 'Dépôt officiel TechVisionDZ/techy-player.',
      href: 'https://github.com/TechVisionDZ/techy-player',
    },
    {
      label: 'Site web TECH VISION DZ',
      note: 'Site web d\'actualités techniques TECH VISION DZ.',
      href: '/',
    },
  ],
  privacyLead: 'Pour savoir comment l\'application gère vos données,',
  privacyLink: 'lisez la politique de confidentialité Techy Player',
}

const ru: TechyPlayerCopy = {
  langSwitchLabel: 'Выбрать язык страницы',
  metaTitle: 'Techy Player — современный аудио и видеоплеер для Android',
  metaDescription:
    'Скачайте официальный Techy Player для Android: локальный аудио и видеоплеер с библиотекой, плейлистами, текстами песен и настраиваемыми темами. Без отслеживания, без облачной зависимости.',
  heroBadge: 'Официальное приложение · Версия {version} · Android 6.0+',
  heroTitle: 'Techy Player',
  heroSubtitle:
    'Современный аудио и видеоплеер для Android для просмотра и воспроизведения медиафайлов, хранящихся на вашем устройстве. Создан с использованием Material 3 и Jetpack Compose.',
  downloadCta: 'Скачать Techy Player {version} (APK)',
  releaseCta: 'Просмотреть выпуск на GitHub',
  facts: [
    'Платформа: Android',
    'Категория: Музыка и аудио / Видеоплееры',
    'Разработчик: TECH VISION DZ',
    'Полностью работает офлайн',
  ],
  identityTitle: 'Визуальная идентичность Techy Blue',
  identityNote:
    'Палитра основана на логотипе приложения: глянцевый электрически-синий скруглённый квадрат с белой иконкой воспроизведения/волны. Светлый и тёмный режимы используют один и тот же синий акцент.',
  identityPoints: [
    {
      title: 'Одна идентичность',
      body: 'Светлая и тёмная темы используют один и тот же синий акцент, типографику и геометрию компонентов.',
    },
    {
      title: 'Основа Material 3',
      body: 'Создан на Jetpack Compose с системой дизайна Material 3.',
    },
    {
      title: 'Закруглённые поверхности',
      body: 'Согласованная геометрия компонентов с радиусом угла 8-32dp.',
    },
  ],
  paletteLabel: 'Палитра бренда:',
  paletteColors: ['Брендовый синий', 'Небесно-голубой', 'Голубой', 'Тёмно-синий'],
  featuresTitle: 'Функции',
  features: [
    {
      title: 'Локальная музыкальная библиотека',
      body: 'Просмотр по песням, исполнителям, альбомам или папкам с сортировкой и поиском.',
    },
    {
      title: 'Плейлисты и избранное',
      body: 'Создавайте плейлисты, сохраняйте любимые треки и управляйте очередью воспроизведения.',
    },
    {
      title: 'Фоновое воспроизведение',
      body: 'Продолжайте слушать с элементами управления через AndroidX Media3.',
    },
    {
      title: 'Поддержка текстов',
      body: 'Встроенные тексты, синхронизированные LRC и онлайн-поиск через LRCLIB.',
    },
    {
      title: 'Видеобиблиотека',
      body: 'Полноэкранные элементы управления, настраиваемая скорость, соотношение сторон и жесты.',
    },
    {
      title: 'Настраиваемые темы',
      body: 'Системная, светлая, тёмная, AMOLED, океан, закат или динамические обои.',
    },
  ],
  infoTitle: 'Информация о приложении',
  specLabels: {
    appName: 'Название приложения',
    platform: 'Платформа',
    version: 'Версия',
    versionCode: 'Код версии',
    minAndroid: 'Минимальный Android',
    category: 'Категория',
    provider: 'Поставщик',
    packageName: 'Имя пакета',
    fileFormat: 'Формат файла',
    apkSize: 'Размер APK',
  },
  categoryValue: 'Музыка и аудио / Видеоплееры',
  downloadTitle: 'Загрузка',
  downloadLead:
    'Скачайте последний APK Techy Player напрямую из GitHub Releases. Приложение подписано производственной идентичностью.',
  downloadSpecLabels: {
    version: 'Версия',
    versionCode: 'Код версии',
    minAndroid: 'Минимальный Android',
  },
  downloadPrimary: 'Скачать APK',
  downloadRelease: 'Примечания к выпуску',
  downloadNote:
    'Примечание по обновлению: v1.2.0 был первым выпуском, подписанным новой постоянной производственной идентичностью. Если вы обновляетесь с версии до 1.2.0, сначала удалите старую версию.',
  shaTitle: 'Контрольная сумма SHA-256',
  shaText: 'Проверьте целостность загруженного файла, сравнив контрольную сумму выше.',
  securityTitle: 'Безопасность и конфиденциальность',
  securityLead:
    'Techy Player разработан для безопасного локального воспроизведения медиафайлов.',
  securityPoints: [
    'Локальный доступ: Медиа доступны на устройстве с использованием стандартных разрешений Android на хранилище и медиа',
    'Нет облачной зависимости: Нет входа в аккаунт, облачной библиотеки или функции загрузки медиа',
    'Локальное сохранение: Плейлисты, избранное, последние треки и настройки остаются на вашем устройстве',
    'Нет отслеживания: Нет рекламы, аналитики или SDK отслеживания',
    'Явное использование сети: Интернет используется только для онлайн-поиска текстов через LRCLIB',
  ],
  securityNote: 'Приложение не содержит поведенческого отслеживания, аналитики или рекламы.',
  installTitle: 'Установка',
  installSteps: [
    'Скачайте techy-player-1.2.1.apk на ваше устройство Android',
    'Откройте загруженный файл через файловый менеджер или браузер',
    'При запросе разрешите установку из неизвестных источников в настройках безопасности Android',
    'Завершите установку и запустите Techy Player',
  ],
  linksTitle: 'Ссылки',
  links: [
    {
      label: 'Политика конфиденциальности',
      note: 'Как приложение обрабатывает ваши данные и разрешения.',
      href: '/TechyPlayer/Privacy',
    },
    {
      label: 'Условия использования',
      note: 'Условия использования и информация об авторских правах.',
      href: '/TechyPlayer/Terms',
    },
    {
      label: 'Techy Player на GitHub',
      note: 'Официальный репозиторий TechVisionDZ/techy-player.',
      href: 'https://github.com/TechVisionDZ/techy-player',
    },
    {
      label: 'Веб-сайт TECH VISION DZ',
      note: 'Веб-сайт технических новостей TECH VISION DZ.',
      href: '/',
    },
  ],
  privacyLead: 'Чтобы узнать, как приложение обрабатывает ваши данные,',
  privacyLink: 'прочитайте политику конфиденциальности Techy Player',
}

export const techyPlayerCopy: Record<TechyPlayerLanguage, TechyPlayerCopy> = {
  ar,
  en,
  fr,
  ru,
}

export const TECHY_PLAYER_PALETTE = PALETTE_COLORS
