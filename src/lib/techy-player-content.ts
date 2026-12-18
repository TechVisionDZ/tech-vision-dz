import type { LegalLanguage } from './legal'

export interface TechyPlayerFeature {
  title: string
  description: string
  icon: string
}

export interface TechyPlayerContent {
  metaTitle: string
  metaDescription: string
  eyebrow: string
  title: string
  subtitle: string
  downloadButton: string
  downloadAlt: string
  versionLabel: string
  sizeLabel: string
  minAndroidLabel: string
  packageNameLabel: string
  shaLabel: string
  shaCopy: string
  shaCopied: string
  shaError: string
  featuresTitle: string
  features: TechyPlayerFeature[]
  securityTitle: string
  securityDescription: string
  githubLinkText: string
  privacyLinkText: string
  termsLinkText: string
  langSwitchLabel: string
}

export const TECHY_PLAYER_LANDING: Record<LegalLanguage, TechyPlayerContent> = {
  ar: {
    metaTitle: 'تطبيق Techy Player لأندرويد | مشغل الوسائط المتقدم من Tech Vision DZ',
    metaDescription:
      'حمّل تطبيق Techy Player لأندرويد: مشغل وسائط وفيديو متقدم يدعم تشغيل مختلف الصيغ بوضوح عالٍ، مع واجهة عصرية وتسريع عتادي وتجربة خالية من التعقيد.',
    eyebrow: 'مشغل وسائط احترافي',
    title: 'Techy Player',
    subtitle: 'مشغل الوسائط والفيديو الأسرع والأكثر سلاسة لأجهزة أندرويد، مصمم بأداء عالٍ وتجربة مستخدم عصرية.',
    downloadButton: 'تحميل APK (نسخة رسمية)',
    downloadAlt: 'أيقونة تطبيق Techy Player',
    versionLabel: 'الإصدار {version} (رقم الإصدار {versionCode})',
    sizeLabel: 'الحجم: {size}',
    minAndroidLabel: 'المتطلبات: {minAndroid} (API {minSdk}) أو أحدث',
    packageNameLabel: 'حزمة التطبيق: {packageName}',
    shaLabel: 'بصمة التحقق SHA-256:',
    shaCopy: 'نسخ البصمة',
    shaCopied: 'تم النسخ',
    shaError: 'فشل النسخ',
    featuresTitle: 'مميزات تطبيق Techy Player',
    features: [
      {
        title: 'دعم شامل للصيغ والترميزات',
        description: 'تشغيل سلس لجميع ملفات الفيديو والصوت الشائعة والنادرة (MP4, MKV, AVI, FLV, MOV, MP3, AAC والمزيد) مع دعم ملفات الترجمة.',
        icon: 'play',
      },
      {
        title: 'تسريع عتادي متطور',
        description: 'أداء فائق الاستقرار واستهلاك منخفض للبطارية بفضل تسريع الأجهزة وتفكيك ترميز الفيديو المتقدم.',
        icon: 'cpu',
      },
      {
        title: 'تحكم بالإيماءات والشاشة',
        description: 'تحكم سهل وسريع في مستوى الصوت، السطوع، والتقديم/الترجيع بسحب الإيماءات على الشاشة.',
        icon: 'gesture',
      },
      {
        title: 'واجهة Material 3 عصرية',
        description: 'تصميم أنيق وواجهة مستخدم بدعم الوضع الداكن وتجربة بصرية متناسقة وسلسة.',
        icon: 'palette',
      },
      {
        title: 'تشغيل في الخلفية ومكتبة محلية',
        description: 'إدارة منظمة لملفات الوسائط على جهازك، مع دعم التشغيل في الخلفية وسرعات تشغيل قابلة للتخصيص.',
        icon: 'folder',
      },
      {
        title: 'خصوصية وأمان تام',
        description: 'تطبيق محلي لا يتطلب حسابات غير ضرورية ولا يتجسس على ملفاتك الشخصية، مع ضمانات أمان موثقة.',
        icon: 'shield',
      },
    ],
    securityTitle: 'الأمان والتوقيع الرقمي',
    securityDescription: 'تُبنى جميع إصدارات Techy Player عبر خط إنتاج موثق وموقع رقمياً لضمان سلامة الملف وخلوه من أي تعديل.',
    githubLinkText: 'مستودع المشروع على GitHub',
    privacyLinkText: 'سياسة الخصوصية',
    termsLinkText: 'شروط الاستخدام',
    langSwitchLabel: 'اختر لغة العرض',
  },
  en: {
    metaTitle: 'Techy Player for Android | Advanced Media Player by Tech Vision DZ',
    metaDescription:
      'Download Techy Player for Android: an advanced media and video player supporting high-definition playback across diverse formats with hardware acceleration.',
    eyebrow: 'Professional Media Player',
    title: 'Techy Player',
    subtitle: 'The fastest, smoothest media and video player for Android devices, built with high performance and modern UI.',
    downloadButton: 'Download APK (Official Release)',
    downloadAlt: 'Techy Player App Icon',
    versionLabel: 'Version {version} (vCode {versionCode})',
    sizeLabel: 'Size: {size}',
    minAndroidLabel: 'Requirements: {minAndroid} (API {minSdk}) or higher',
    packageNameLabel: 'Package: {packageName}',
    shaLabel: 'SHA-256 Checksum:',
    shaCopy: 'Copy Hash',
    shaCopied: 'Copied',
    shaError: 'Copy failed',
    featuresTitle: 'Techy Player Key Features',
    features: [
      {
        title: 'Comprehensive Format Support',
        description: 'Smooth playback of all popular and advanced video & audio formats (MP4, MKV, AVI, FLV, MOV, MP3, AAC, and more) with external subtitle support.',
        icon: 'play',
      },
      {
        title: 'Advanced Hardware Acceleration',
        description: 'Superior stability and low battery consumption powered by hardware-accelerated decoding.',
        icon: 'cpu',
      },
      {
        title: 'Intuitive Gesture Controls',
        description: 'Quick control over volume, brightness, and seeking with simple screen swipe gestures.',
        icon: 'gesture',
      },
      {
        title: 'Modern Material 3 Design',
        description: 'Clean interface featuring dark mode support and a smooth, cohesive visual experience.',
        icon: 'palette',
      },
      {
        title: 'Background Playback & Library',
        description: 'Organized local media library management with background playback and adjustable playback speeds.',
        icon: 'folder',
      },
      {
        title: 'Privacy & Security First',
        description: 'Local-first architecture that respects your privacy with no unnecessary telemetry or data collection.',
        icon: 'shield',
      },
    ],
    securityTitle: 'Security & Digital Signing',
    securityDescription: 'All Techy Player releases are built through automated pipelines and digitally signed to ensure authenticity and integrity.',
    githubLinkText: 'GitHub Repository',
    privacyLinkText: 'Privacy Policy',
    termsLinkText: 'Terms of Use',
    langSwitchLabel: 'Choose display language',
  },
  fr: {
    metaTitle: 'Techy Player pour Android | Lecteur multimédia avancé par Tech Vision DZ',
    metaDescription:
      'Téléchargez Techy Player pour Android : un lecteur multimédia et vidéo avancé prenant en charge divers formats haute définition avec accélération matérielle.',
    eyebrow: 'Lecteur Multimédia Professionnel',
    title: 'Techy Player',
    subtitle: 'Le lecteur multimédia et vidéo le plus rapide et fluide pour Android, conçu avec des performances élevées.',
    downloadButton: 'Télécharger APK (Version Officielle)',
    downloadAlt: "Icône de l'application Techy Player",
    versionLabel: 'Version {version} (vCode {versionCode})',
    sizeLabel: 'Taille : {size}',
    minAndroidLabel: 'Prérequis : {minAndroid} (API {minSdk}) ou supérieur',
    packageNameLabel: 'Paquet : {packageName}',
    shaLabel: 'Empreinte SHA-256 :',
    shaCopy: 'Copier le hash',
    shaCopied: 'Copié',
    shaError: 'Échec de la copie',
    featuresTitle: 'Fonctionnalités Clés de Techy Player',
    features: [
      {
        title: 'Prise en charge complète des formats',
        description: 'Lecture fluide de tous les formats vidéo et audio (MP4, MKV, AVI, FLV, MOV, MP3, AAC) avec support des sous-titres.',
        icon: 'play',
      },
      {
        title: 'Accélération matérielle avancée',
        description: 'Stabilité supérieure et faible consommation de batterie grâce au décodage matériel optimisé.',
        icon: 'cpu',
      },
      {
        title: 'Commandes gestuelles intuitives',
        description: 'Contrôle rapide du volume, de la luminosité et de la navigation par simples glissements.',
        icon: 'gesture',
      },
      {
        title: 'Design Material 3 moderne',
        description: 'Interface élégante avec prise en charge du mode sombre et expérience visuelle cohérente.',
        icon: 'palette',
      },
      {
        title: 'Lecture en arrière-plan',
        description: 'Gestion organisée de la bibliothèque multimédia locale et vitesses de lecture personnalisables.',
        icon: 'folder',
      },
      {
        title: 'Confidentialité et sécurité',
        description: 'Architecture locale respectueuse de la vie privée sans télémétrie superflue.',
        icon: 'shield',
      },
    ],
    securityTitle: 'Sécurité et Signature Numérique',
    securityDescription: "Toutes les versions de Techy Player sont compilées via des pipelines sécurisés et signées numériquement.",
    githubLinkText: 'Dépôt GitHub',
    privacyLinkText: 'Politique de confidentialité',
    termsLinkText: "Conditions d'utilisation",
    langSwitchLabel: "Choisir la langue d'affichage",
  },
  ru: {
    metaTitle: 'Techy Player для Android | Продвинутый медиаплеер от Tech Vision DZ',
    metaDescription:
      'Скачайте Techy Player для Android: продвинутый медиаплеер с поддержкой аппаратного ускорения, различных форматов и субтитров.',
    eyebrow: 'Профессиональный медиаплеер',
    title: 'Techy Player',
    subtitle: 'Самый быстрый и плавный медиаплеер для Android устройств с высокой производительностью и современным интерфейсом.',
    downloadButton: 'Скачать APK (Официальный релиз)',
    downloadAlt: 'Иконка приложения Techy Player',
    versionLabel: 'Версия {version} (vCode {versionCode})',
    sizeLabel: 'Размер: {size}',
    minAndroidLabel: 'Требования: {minAndroid} (API {minSdk}) или выше',
    packageNameLabel: 'Пакет: {packageName}',
    shaLabel: 'Контрольная сумма SHA-256:',
    shaCopy: 'Копировать хеш',
    shaCopied: 'Скопировано',
    shaError: 'Ошибка копирования',
    featuresTitle: 'Основные возможности Techy Player',
    features: [
      {
        title: 'Поддержка всех форматов',
        description: 'Плавное воспроизведение видео и аудио (MP4, MKV, AVI, FLV, MOV, MP3, AAC) с поддержкой внешних субтитров.',
        icon: 'play',
      },
      {
        title: 'Аппаратное ускорение',
        description: 'Максимальная стабильность и низкое энергопотребление благодаря оптимизированному декодированию.',
        icon: 'cpu',
      },
      {
        title: 'Управление жестами',
        description: 'Удобная регулировка громкости, яркости и перемотки простыми свайпами по экрану.',
        icon: 'gesture',
      },
      {
        title: 'Современный Material 3',
        description: 'Элегантный интерфейс с поддержкой темной темы и плавной анимацией.',
        icon: 'palette',
      },
      {
        title: 'Фоновое воспроизведение',
        description: 'Удобная локальная медиатека, фоновый режим и регулировка скорости воспроизведения.',
        icon: 'folder',
      },
      {
        title: 'Конфиденциальность',
        description: 'Приложение ориентировано на локальное использование без лишней телеметрии и сбора данных.',
        icon: 'shield',
      },
    ],
    securityTitle: 'Безопасность и цифровая подпись',
    securityDescription: 'Все релизы Techy Player собираются через доверенные конвейеры сборки и подписаны цифровой подписью.',
    githubLinkText: 'Репозиторий GitHub',
    privacyLinkText: 'Политика конфиденциальности',
    termsLinkText: 'Условия использования',
    langSwitchLabel: 'Выберите язык отображения',
  },
}
