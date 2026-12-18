import type { LegalLanguage } from './legal'

export interface TechyPlayerPolicySection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
  after?: string[]
}

export interface TechyPlayerPrivacyCopy {
  metaTitle: string
  metaDescription: string
  title: string
  eyebrow: string
  tocTitle: string
  versionTemplate: string
  backLabel: string
  sections: TechyPlayerPolicySection[]
}

export const techyPlayerPrivacyCopy: Record<LegalLanguage, TechyPlayerPrivacyCopy> = {
  ar: {
    metaTitle: 'سياسة خصوصية تطبيق Techy Player',
    metaDescription: 'سياسة الخصوصية لتطبيق Techy Player لأندرويد: كيفية التعامل مع ملفات الوسائط، الأذونات المطلوبة، غياب التتبع السحابي، وحماية خصوصيتك.',
    title: 'سياسة خصوصية تطبيق Techy Player',
    eyebrow: 'الخصوصية والأمان',
    tocTitle: 'فهرس سياسة الخصوصية',
    versionTemplate: 'تطبق سياسة الخصوصية هذه على تطبيق {app} لأندرويد (اسم الحزمة: `{package}`, الإصدار {version}, الحد الأدنى {minAndroid}). تاريخ السريان: {date}.',
    backLabel: 'العودة إلى صفحة Techy Player',
    sections: [
      {
        id: 'introduction',
        title: '1. مقدمة والتزامنا بالخصوصية',
        paragraphs: [
          'يولي فريق TECH VISION DZ أهمية قصوى لخصوصية مستخدمي تطبيق Techy Player. توضح هذه السياسة كيف نتعامل مع بياناتك عند تثبيت التطبيق أو استخدامه على جهاز أندرويد الخاص بك.',
          'تطبيق Techy Player مصمم للعمل محلياً على جهازك كمشغل وسائط متقدم. نحن نؤمن بأن بياناتك وملفاتك الشخصية هي ملكك وحدك ولا ينبغي لأحد الاطلاع عليها.',
        ],
      },
      {
        id: 'data-collection',
        title: '2. البيانات التي نجمعها (أو لا نجمعها)',
        paragraphs: [
          'Techy Player لا يجمع أي بيانات شخصية، ولا يتطلب إنشاء حساب أو تسجيل دخول، ولا يرسل ملفات الوسائط أو سجلات التشغيل الخاصة بك إلى أي خادم خارجي.',
          'جميع ملفات الفيديو والصوت وقوائم التشغيل ومجلداتك تظل محلياً على جهازك وتتم معالجتها داخل مساحة التطبيق دون أي تحميل سحابي.',
        ],
      },
      {
        id: 'permissions',
        title: '3. أذونات جهاز أندرويد',
        paragraphs: [
          'قد يطلب التطبيق بعض الأذونات الضرورية فقط لأداء وظائفه الأساسية كمشغل وسائط:',
        ],
        bullets: [
          'الوصول إلى التخزين والملفات: لقراءة ملفات الفيديو والصوت وملفات الترجمة التي تختار تشغيلها من جهازك.',
          'التحكم بحالة التشغيل ومنع السكون: لمنع إيقاف الشاشة أو انقطاع التشغيل أثناء مشاهدة الوسائط.',
        ],
        after: [
          'يمكنك إدارة أو إلغاء هذه الأذونات في أي وقت من إعدادات نظام أندرويد لجهازك.',
        ],
      },
      {
        id: 'third-party',
        title: '4. الخدمات الخارجية والجهات الخارجية',
        paragraphs: [
          'لا يحتوي Techy Player على أي شبكات إعلانية أو أدوات تحليل تتبع سلوك المستخدم.',
          'عند تنزيل ملف APK من مستودع GitHub الرسمي، تخضع عملية التحميل لسياسات وخصوصية منصة GitHub.',
        ],
      },
      {
        id: 'children',
        title: '5. خصوصية الأطفال',
        paragraphs: [
          'لا يجمع Techy Player عمداً أي معلومات من الأطفال دون سن 13 عاماً. التطبيق آمن ومناسب لجميع الفئات العمرية نظراً لعدم وجود تفاعل عبر الإنترنت أو إعلانات موجهة.',
        ],
      },
      {
        id: 'changes',
        title: '6. التغييرات على سياسة الخصوصية',
        paragraphs: [
          'قد نحدث سياسة الخصوصية من وقت لآخر لمواكبة التحديثات التقنية. سيتم نشر أي تعديل على هذه الصفحة مع تحديث تاريخ السريان.',
        ],
      },
      {
        id: 'contact',
        title: '7. تواصل معنا',
        paragraphs: [
          'إذا كان لديك أي استفسار أو ملاحظة حول سياسة الخصوصية أو تطبيق Techy Player، يرجى التواصل معنا عبر البريد الإلكتروني: `privacy@techvisiondz.com`.',
        ],
      },
    ],
  },
  en: {
    metaTitle: 'Techy Player Privacy Policy',
    metaDescription: 'Privacy Policy for Techy Player Android application: data handling, permissions, absence of cloud tracking, and user privacy protection.',
    title: 'Techy Player Privacy Policy',
    eyebrow: 'Privacy & Security',
    tocTitle: 'Table of Contents',
    versionTemplate: 'This privacy policy applies to the {app} Android application (Package: `{package}`, Version {version}, Min {minAndroid}). Effective date: {date}.',
    backLabel: 'Back to Techy Player',
    sections: [
      {
        id: 'introduction',
        title: '1. Introduction & Our Privacy Commitment',
        paragraphs: [
          'TECH VISION DZ places paramount importance on the privacy of Techy Player users. This policy outlines how we handle data when you install or use the app on your Android device.',
          'Techy Player is engineered to operate locally on your device as an advanced media player. We believe your media files and personal data belong exclusively to you.',
        ],
      },
      {
        id: 'data-collection',
        title: '2. Data We Collect (Or Do Not Collect)',
        paragraphs: [
          'Techy Player does not collect any personal data, does not require user accounts or login, and never uploads your media files or playback history to any external server.',
          'All your videos, audio files, and playlists remain strictly local on your device.',
        ],
      },
      {
        id: 'permissions',
        title: '3. Android Device Permissions',
        paragraphs: [
          'The application may request permissions strictly necessary for its core media playback functionality:',
        ],
        bullets: [
          'Storage & Files Access: To read video, audio, and subtitle files you choose to play from your device storage.',
          'Wake Lock & Foreground Services: To prevent screen sleep and ensure uninterrupted media playback.',
        ],
        after: [
          'You can manage or revoke these permissions at any time through your Android device system settings.',
        ],
      },
      {
        id: 'third-party',
        title: '4. Third-Party Services',
        paragraphs: [
          'Techy Player contains no ad networks, behavioral trackers, or analytics sdks.',
          'When downloading the APK release from GitHub, the download traffic is handled according to GitHub platform privacy policies.',
        ],
      },
      {
        id: 'children',
        title: '5. Children’s Privacy',
        paragraphs: [
          'Techy Player does not knowingly collect information from children under 13. The application contains no online social features or targeted advertising.',
        ],
      },
      {
        id: 'changes',
        title: '6. Changes to This Privacy Policy',
        paragraphs: [
          'We may update this privacy policy periodically. Any revisions will be published on this page with an updated effective date.',
        ],
      },
      {
        id: 'contact',
        title: '7. Contact Us',
        paragraphs: [
          'If you have any questions or concerns regarding this privacy policy or Techy Player, please contact us at: `privacy@techvisiondz.com`.',
        ],
      },
    ],
  },
  fr: {
    metaTitle: 'Politique de confidentialité de Techy Player',
    metaDescription: 'Politique de confidentialité de Techy Player pour Android : gestion des données, autorisations et protection de la vie privée.',
    title: 'Politique de confidentialité de Techy Player',
    eyebrow: 'Confidentialité et Sécurité',
    tocTitle: 'Table des matières',
    versionTemplate: "Cette politique de confidentialité s'applique à l'application Android {app} (Paquet : `{package}`, Version {version}, Min {minAndroid}). Date d'effet : {date}.",
    backLabel: 'Retour à Techy Player',
    sections: [
      {
        id: 'introduction',
        title: '1. Introduction et engagement de confidentialité',
        paragraphs: [
          "TECH VISION DZ accorde une importance capitale à la confidentialité des utilisateurs de Techy Player. Cette politique décrit la gestion des données lors de l'utilisation de l'application.",
          "Techy Player est conçu pour fonctionner localement sur votre appareil. Vos fichiers multimédias et vos données personnelles vous appartiennent exclusivement.",
        ],
      },
      {
        id: 'data-collection',
        title: '2. Données collectées (ou non collectées)',
        paragraphs: [
          "Techy Player ne collecte aucune donnée personnelle, ne requiert aucun compte utilisateur et n'envoie aucun historique de lecture sur un serveur externe.",
          "Tous vos fichiers vidéo, audio et listes de lecture restent strictement locaux sur votre appareil.",
        ],
      },
      {
        id: 'permissions',
        title: "3. Autorisations de l'appareil Android",
        paragraphs: [
          "L'application peut demander des autorisations strictement nécessaires à ses fonctionnalités de lecture :",
        ],
        bullets: [
          "Accès au stockage : pour lire les fichiers vidéo, audio et sous-titres sélectionnés sur votre appareil.",
          "Gestion de l'alimentation : pour éviter la mise en veille de l'écran pendant la lecture.",
        ],
        after: [
          "Vous pouvez révoquer ces autorisations à tout moment dans les paramètres de votre appareil Android.",
        ],
      },
      {
        id: 'third-party',
        title: '4. Services tiers',
        paragraphs: [
          "Techy Player ne contient aucun réseau publicitaire ni outil de suivi comportemental.",
          "Le téléchargement de l'APK depuis GitHub est régi par la politique de confidentialité de GitHub.",
        ],
      },
      {
        id: 'children',
        title: '5. Confidentialité des enfants',
        paragraphs: [
          "Techy Player ne collecte sciemment aucune information auprès d'enfants de moins de 13 ans.",
        ],
      },
      {
        id: 'changes',
        title: '6. Modifications de la politique de confidentialité',
        paragraphs: [
          "Nous pouvons mettre à jour cette politique périodiquement. Les modifications seront publiées sur cette page.",
        ],
      },
      {
        id: 'contact',
        title: '7. Nous contacter',
        paragraphs: [
          "Pour toute question concernant cette politique de confidentialité, contactez-nous à : `privacy@techvisiondz.com`.",
        ],
      },
    ],
  },
  ru: {
    metaTitle: 'Политика конфиденциальности Techy Player',
    metaDescription: 'Политика конфиденциальности приложения Techy Player для Android: обработка данных, разрешения и защита конфиденциальности.',
    title: 'Политика конфиденциальности Techy Player',
    eyebrow: 'Конфиденциальность и безопасность',
    tocTitle: 'Содержание',
    versionTemplate: 'Настоящая политика конфиденциальности применяется к Android-приложению {app} (Пакет: `{package}`, Версия {version}, Мин. {minAndroid}). Дата вступления в силу: {date}.',
    backLabel: 'Назад к Techy Player',
    sections: [
      {
        id: 'introduction',
        title: '1. Введение и наши обязательства',
        paragraphs: [
          'Команда TECH VISION DZ уделяет первостепенное внимание конфиденциальности пользователей Techy Player. Эта политика описывает обработку данных при использовании приложения.',
          'Techy Player разработан для работы локально на вашем устройстве. Ваши медиафайлы и личные данные остаются исключительно у вас.',
        ],
      },
      {
        id: 'data-collection',
        title: '2. Данные, которые мы собираем (или не собираем)',
        paragraphs: [
          'Techy Player не собирает никаких личных данных, не требует создания учетных записей и не передает историю воспроизведения на внешние серверы.',
          'Все ваши видео, аудио и списки воспроизведения хранятся исключительно локально на вашем устройстве.',
        ],
      },
      {
        id: 'permissions',
        title: '3. Разрешения Android',
        paragraphs: [
          'Приложение может запрашивать разрешения, строго необходимые для воспроизведения медиафайлов:',
        ],
        bullets: [
          'Доступ к хранилищу: для чтения видео, аудио и субтитров с вашего устройства.',
          'Управление питанием: для предотвращения гашения экрана во время воспроизведения.',
        ],
        after: [
          'Вы можете в любой момент изменить или отозвать эти разрешения в настройках вашего устройства.',
        ],
      },
      {
        id: 'third-party',
        title: '4. Сторонние сервисы',
        paragraphs: [
          'Techy Player не содержит рекламных сетей, трекеров или аналитических систем.',
          'Загрузка APK с GitHub регулируется политикой конфиденциальности платформы GitHub.',
        ],
      },
      {
        id: 'children',
        title: '5. Конфиденциальность детей',
        paragraphs: [
          'Techy Player не собирает намеренно информацию о детях младше 13 лет.',
        ],
      },
      {
        id: 'changes',
        title: '6. Изменения в политике конфиденциальности',
        paragraphs: [
          'Мы можем периодически обновлять эту политику. Изменения публикуются на этой странице.',
        ],
      },
      {
        id: 'contact',
        title: '7. Связаться с нами',
        paragraphs: [
          'Если у вас есть вопросы относительно политики конфиденциальности, свяжитесь с нами по адресу: `privacy@techvisiondz.com`.',
        ],
      },
    ],
  },
}
