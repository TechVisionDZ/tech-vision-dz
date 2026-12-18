import { useState, useRef, useEffect } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import {
  techyPlayerCopy,
  type TechyPlayerLanguage,
  TECHY_PLAYER_LANGUAGES,
} from '../lib/techy-player-content'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH } from '../lib/techy-player-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const CONTACT_EMAIL = 'techyplayer@techvisiondz.com'

interface PrivacyCopy {
  langSwitchLabel: string
  metaTitle: string
  metaDescription: string
  title: string
  effectiveDate: string
  intro: string
  sections: { title: string; body: string }[]
  contactTitle: string
  contactBody: string
  backLabel: string
}

const PRIVACY_COPY: Record<TechyPlayerLanguage, PrivacyCopy> = {
  ar: {
    langSwitchLabel: 'اختيار لغة الصفحة',
    metaTitle: 'سياسة الخصوصية — Techy Player',
    metaDescription: 'سياسة الخصوصية الرسمية لـ Techy Player. كيفية تعامل التطبيق مع بياناتك وأذوناتك.',
    title: 'سياسة الخصوصية — Techy Player',
    effectiveDate: 'تاريخ السريان: 7 نوفمبر 2026',
    intro: 'Techy Player هو مشغل وسائط محلي. تظل موسيقاك وفيديوهاتك على جهازك. تشرح هذه السياسة ما يصل إليه التطبيق ومتى.',
    sections: [
      {
        title: 'بيانات الوسائط ومكتبتك',
        body: 'يقرأ Techy Player بيانات تعريف الصوت والفيديو عبر MediaStore في Android لعرض مكتبتك. يتم تخزين قوائم التشغيل والمفضّلة والمسارات الأخيرة وإعدادات التشغيل واختيار السمة واللغة فقط على هذا الجهاز. لا يتم رفعها إلى أي مكان وتُزال عند مسح بيانات التطبيق أو إلغاء تثبيته.',
      },
      {
        title: 'الأذونات التي يطلبها التطبيق',
        body: 'يُستخدم إذن الصوت للعثور على الموسيقى وتشغيلها. يُستخدم إذن الفيديو فقط لعرض وتشغيل الفيديوهات. على Android 13 والأحدث، يُستخدم إذن الإشعارات لعرض عناصر التحكم في التشغيل. يُستخدم إذن الإنترنت فقط للبحث الاختياري عن كلمات الأغاني عبر الإنترنت. تُطلب الأذونات فقط عند استخدام الميزة ذات الصلة، ويمكنك إلغاؤها في أي وقت في إعدادات النظام.',
      },
      {
        title: 'استخدام الإنترنت',
        body: 'لا يتضمن Techy Player إعلانات أو تحليلات أو تتبعًا. يتصل التطبيق بالإنترنت فقط عندما تطلب منه البحث عن كلمات الأغاني عبر الإنترنت. لا يتم إرسال بيانات المكتبة أو سجل الاستماع أو أي معلومات شخصية.',
      },
      {
        title: 'الكلمات',
        body: 'يبحث التطبيق أولًا عن كلمات مضمنة في ملفات الصوت الخاصة بك. إذا لم يجد أيًا، يمكنك اختيار البحث عبر الإنترنت. عند بدء بحث عبر الإنترنت، يُرسل عنوان الأغنية والفنان الذي أدخلته إلى LRCLIB (lrclib.net) لاسترجاع الكلمات المطابقة. لا تُشارك أي بيانات أخرى، ويتم إجراء عمليات البحث فقط عند طلبك.',
      },
      {
        title: 'إشعارات التشغيل',
        body: 'أثناء تشغيل الوسائط، تُظهر إشعار الأغنية الحالية وعناصر التحكم في التشغيل. يستخدم هذا دعم جلسة الوسائط في Android ويعرض فقط معلومات حول المسار الذي يتم تشغيله. يمكنك إخفاء أو تعطيل هذه الإشعارات في إعدادات النظام.',
      },
      {
        title: 'أدوات الشاشة الرئيسية',
        body: 'أداة الموسيقى الاختيارية تعرض المسار الحالي وتوفر عناصر تحكم التشغيل والإيقاف والتشغيل والتالي والسابق. تقرأ حالة التشغيل الحالية من التطبيق على جهازك ولا ترسل أي معلومات إلى أي مكان آخر.',
      },
      {
        title: 'خدمات الطرف الثالث',
        body: 'خدمة الطرف الثالث الوحيدة المستخدمة هي LRCLIB (lrclib.net)، وفقط للكلمات التي تبحث عنها صراحة. لا يستخدم Techy Player شبكات إعلانات أو مزودي تحليلات أو خدمات إبلاغ عن الأعطال التي تجمع بيانات شخصية.',
      },
      {
        title: 'خياراتك',
        body: 'يمكنك إلغاء إذن التخزين أو الإشعارات أو الوصول إلى الإنترنت في إعدادات Android. يمكنك مسح قوائم التشغيل والمفضّلة والبيانات المحلية الأخرى بمسح تخزين التطبيق أو إلغاء تثبيته. البحث عن كلمات الأغاني عبر الإنترنت اختياري دائمًا.',
      },
      {
        title: 'تغييرات هذه السياسة',
        body: 'إذا تغيرت ممارسات البيانات الخاصة بالتطبيق، سيتم تحديث هذه السياسة ومراجعة تاريخ السريان. الإصدار الحالي متاح دائمًا في الإعدادات.',
      },
      {
        title: 'التواصل',
        body: `تم تطوير Techy Player بواسطة TECH VISION DZ. لأسئلة الخصوصية، تواصل مع المطور عبر البريد الإلكتروني: ${CONTACT_EMAIL}`,
      },
    ],
    contactTitle: 'التواصل',
    contactBody: `لأي استفسارات، تواصل معنا عبر البريد الإلكتروني: ${CONTACT_EMAIL}`,
    backLabel: 'العودة إلى Techy Player',
  },
  en: {
    langSwitchLabel: 'Choose page language',
    metaTitle: 'Privacy Policy — Techy Player',
    metaDescription: 'Official privacy policy for Techy Player. How the app handles your data and permissions.',
    title: 'Privacy Policy — Techy Player',
    effectiveDate: 'Effective date: November 7, 2026',
    intro: 'Techy Player is a local media player. Your music and videos stay on your device. This policy explains what the app accesses and when.',
    sections: [
      {
        title: 'Your media and library data',
        body: 'Techy Player reads audio and video metadata through Android\'s MediaStore so it can show your library. Playlists, favorites, recent tracks, playback settings, theme and language choices are stored only on this device. They are not uploaded anywhere and are removed when you clear the app\'s data or uninstall it.',
      },
      {
        title: 'Permissions the app requests',
        body: 'Audio access is used to find and play music. Video access is used only to list and play videos. On Android 13 and newer, notification permission is used to show playback controls. Internet access is used only for the optional online lyrics search. Permissions are requested only when the related feature is used, and you can revoke them at any time in system settings.',
      },
      {
        title: 'Internet use',
        body: 'Techy Player does not include ads, analytics, or tracking. The app connects to the internet only when you ask it to search for lyrics online. No library data, listening history, or personal information is sent.',
      },
      {
        title: 'Lyrics',
        body: 'The app first looks for lyrics embedded in your audio files. If none are found, you can choose to search online. When you start an online search, the song title and artist you entered are sent to LRCLIB (lrclib.net) to retrieve matching lyrics. No other data is shared, and searches are only made when you request them.',
      },
      {
        title: 'Playback notifications',
        body: 'While media is playing, a notification shows the current song and playback controls. This uses Android\'s media session support and displays only information about the track being played. You can hide or disable these notifications in system settings.',
      },
      {
        title: 'Home-screen widgets',
        body: 'The optional music widget shows the current track and provides play, pause, previous and next controls. It reads the current playback state from the app on your device and does not send any information elsewhere.',
      },
      {
        title: 'Third-party services',
        body: 'The only third-party service used is LRCLIB (lrclib.net), and only for lyrics you explicitly search for. Techy Player does not use advertising networks, analytics providers, or crash-reporting services that collect personal data.',
      },
      {
        title: 'Your choices',
        body: 'You can revoke storage, notification, or internet access in Android settings. You can clear playlists, favorites and other local data by clearing the app\'s storage or uninstalling the app. Online lyrics search is always optional.',
      },
      {
        title: 'Changes to this policy',
        body: 'If the app\'s data practices change, this policy will be updated and the effective date revised. The current version is always available in Settings.',
      },
      {
        title: 'Contact',
        body: `Techy Player is developed by TECH VISION DZ. For privacy questions, contact the developer via email: ${CONTACT_EMAIL}`,
      },
    ],
    contactTitle: 'Contact',
    contactBody: `For any inquiries, contact us via email: ${CONTACT_EMAIL}`,
    backLabel: 'Back to Techy Player',
  },
  fr: {
    langSwitchLabel: 'Choisir la langue de la page',
    metaTitle: 'Politique de confidentialité — Techy Player',
    metaDescription: 'Politique de confidentialité officielle de Techy Player. Comment l\'application gère vos données et autorisations.',
    title: 'Politique de confidentialité — Techy Player',
    effectiveDate: 'Date d\'effet : 7 novembre 2026',
    intro: 'Techy Player est un lecteur multimédia local. Votre musique et vos vidéos restent sur votre appareil. Cette politique explique ce à quoi l\'application accède et quand.',
    sections: [
      {
        title: 'Vos médias et données de bibliothèque',
        body: 'Techy Player lit les métadonnées audio et vidéo via MediaStore d\'Android pour afficher votre bibliothèque. Les playlists, favoris, pistes récentes, paramètres de lecture, choix de thème et de langue sont stockés uniquement sur cet appareil. Ils ne sont pas téléchargés ailleurs et sont supprimés lorsque vous effacez les données de l\'application ou la désinstallez.',
      },
      {
        title: 'Autorisations demandées par l\'application',
        body: 'L\'accès audio est utilisé pour trouver et lire la musique. L\'accès vidéo est utilisé uniquement pour lister et lire les vidéos. Sur Android 13 et plus récent, l\'autorisation de notification est utilisée pour afficher les contrôles de lecture. L\'accès Internet est utilisé uniquement pour la recherche en ligne de paroles optionnelle. Les autorisations sont demandées uniquement lorsque la fonctionnalité associée est utilisée, et vous pouvez les révoquer à tout moment dans les paramètres système.',
      },
      {
        title: 'Utilisation d\'Internet',
        body: 'Techy Player n\'inclut pas de publicités, d\'analyses ou de suivi. L\'application se connecte à Internet uniquement lorsque vous lui demandez de rechercher des paroles en ligne. Aucune donnée de bibliothèque, d\'historique d\'écoute ou d\'information personnelle n\'est envoyée.',
      },
      {
        title: 'Paroles',
        body: 'L\'application cherche d\'abord les paroles intégrées dans vos fichiers audio. Si aucune n\'est trouvée, vous pouvez choisir de rechercher en ligne. Lorsque vous lancez une recherche en ligne, le titre de la chanson et l\'artiste que vous avez saisis sont envoyés à LRCLIB (lrclib.net) pour récupérer les paroles correspondantes. Aucune autre donnée n\'est partagée, et les recherches ne sont effectuées que sur votre demande.',
      },
      {
        title: 'Notifications de lecture',
        body: 'Pendant la lecture des médias, une notification affiche la chanson actuelle et les contrôles de lecture. Cela utilise le support de session média d\'Android et n\'affiche que des informations sur la piste en cours de lecture. Vous pouvez masquer ou désactiver ces notifications dans les paramètres système.',
      },
      {
        title: 'Widgets d\'écran d\'accueil',
        body: 'Le widget musical optionnel affiche la piste actuelle et fournit des contrôles de lecture, pause, précédent et suivant. Il lit l\'état de lecture actuel de l\'application sur votre appareil et n\'envoie aucune information ailleurs.',
      },
      {
        title: 'Services tiers',
        body: 'Le seul service tiers utilisé est LRCLIB (lrclib.net), et uniquement pour les paroles que vous recherchez explicitement. Techy Player n\'utilise pas de réseaux publicitaires, de fournisseurs d\'analyses ou de services de rapport de crash qui collectent des données personnelles.',
      },
      {
        title: 'Vos choix',
        body: 'Vous pouvez révoquer l\'accès au stockage, aux notifications ou à Internet dans les paramètres Android. Vous pouvez effacer les playlists, favoris et autres données locales en effaçant le stockage de l\'application ou en la désinstallant. La recherche de paroles en ligne est toujours optionnelle.',
      },
      {
        title: 'Modifications de cette politique',
        body: 'Si les pratiques de données de l\'application changent, cette politique sera mise à jour et la date d\'effet révisée. La version actuelle est toujours disponible dans les paramètres.',
      },
      {
        title: 'Contact',
        body: `Techy Player est développé par TECH VISION DZ. Pour les questions de confidentialité, contactez le développeur par email : ${CONTACT_EMAIL}`,
      },
    ],
    contactTitle: 'Contact',
    contactBody: `Pour toute question, contactez-nous par email : ${CONTACT_EMAIL}`,
    backLabel: 'Retour à Techy Player',
  },
  ru: {
    langSwitchLabel: 'Выбрать язык страницы',
    metaTitle: 'Политика конфиденциальности — Techy Player',
    metaDescription: 'Официальная политика конфиденциальности Techy Player. Как приложение обрабатывает ваши данные и разрешения.',
    title: 'Политика конфиденциальности — Techy Player',
    effectiveDate: 'Дата вступления в силу: 7 ноября 2026',
    intro: 'Techy Player — это локальный медиаплеер. Ваша музыка и видео остаются на вашем устройстве. Эта политика объясняет, к чему обращается приложение и когда.',
    sections: [
      {
        title: 'Ваши медиа и данные библиотеки',
        body: 'Techy Player считывает метаданные аудио и видео через MediaStore Android для отображения вашей библиотеки. Плейлисты, избранное, последние треки, настройки воспроизведения, выбор темы и языка хранятся только на этом устройстве. Они не загружаются никуда и удаляются при очистке данных приложения или его удалении.',
      },
      {
        title: 'Разрешения, запрашиваемые приложением',
        body: 'Доступ к аудио используется для поиска и воспроизведения музыки. Доступ к видео используется только для отображения и воспроизведения видео. На Android 13 и новее разрешение уведомлений используется для отображения элементов управления воспроизведением. Доступ к Интернету используется только для необязательного онлайн-поиска текстов песен. Разрешения запрашиваются только при использовании соответствующей функции, и вы можете отозвать их в любое время в системных настройках.',
      },
      {
        title: 'Использование сети',
        body: 'Techy Player не содержит рекламы, аналитики или отслеживания. Приложение подключается к Интернету только тогда, когда вы просите выполнить онлайн-поиск текстов песен. Данные библиотеки, история прослушивания или личная информация не отправляются.',
      },
      {
        title: 'Тексты песен',
        body: 'Сначала приложение ищет встроенные тексты в ваших аудиофайлах. Если тексты не найдены, вы можете выбрать онлайн-поиск. При запуске онлайн-поиска название песни и исполнитель, который вы ввели, отправляются в LRCLIB (lrclib.net) для получения соответствующих текстов. Никакие другие данные не передаются, и поиск выполняется только по вашему запросу.',
      },
      {
        title: 'Уведомления о воспроизведении',
        body: 'Во время воспроизведения медиа уведомление показывает текущую песню и элементы управления воспроизведением. Это использует поддержку медиасессии Android и отображает только информацию о воспроизводимом треке. Вы можете скрыть или отключить эти уведомления в системных настройках.',
      },
      {
        title: 'Виджеты главного экрана',
        body: 'Опциональный музыкальный виджет показывает текущий трек и предоставляет элементы управления воспроизведением, паузой, предыдущим и следующим. Он считывает текущее состояние воспроизведения из приложения на вашем устройстве и не отправляет никакую информацию куда-либо ещё.',
      },
      {
        title: 'Сторонние сервисы',
        body: 'Единственный сторонний сервис, который используется — это LRCLIB (lrclib.net), и только для текстов, которые вы явно ищете. Techy Player не использует рекламные сети, поставщики аналитики или сервисы отчётов об ошибках, которые собирают личные данные.',
      },
      {
        title: 'Ваши возможности',
        body: 'Вы можете отозвать доступ к хранилищу, уведомлениям или Интернету в настройках Android. Вы можете очистить плейлисты, избранное и другие локальные данные, очистив хранилище приложения или удалив его. Онлайн-поиск текстов песен всегда необязателен.',
      },
      {
        title: 'Изменения в этой политике',
        body: 'Если практики данных приложения изменятся, эта политика будет обновлена, а дата вступления в силу пересмотрена. Текущая версия всегда доступна в настройках.',
      },
      {
        title: 'Контакт',
        body: `Techy Player разработан TECH VISION DZ. Для вопросов о конфиденциальности свяжитесь с разработчиком по электронной почте: ${CONTACT_EMAIL}`,
      },
    ],
    contactTitle: 'Контакт',
    contactBody: `Для любых вопросов свяжитесь с нами по электронной почте: ${CONTACT_EMAIL}`,
    backLabel: 'Назад к Techy Player',
  },
}

export function TechyPlayerPrivacyPage() {
  const [language, setLanguage] = useState<TechyPlayerLanguage>('en')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<TechyPlayerLanguage>(language)
  const copy = PRIVACY_COPY[language]
  const isRtl = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonicalPath: TECHY_PLAYER_PRIVACY_PATH,
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isRtl ? 'الرئيسية' : 'Home', path: '/' },
        { name: 'Techy Player', path: TECHY_PLAYER_HOME_PATH },
        { name: isRtl ? 'الخصوصية' : 'Privacy', path: TECHY_PLAYER_PRIVACY_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-page techy-player-page">
      <Container>
        <div className="techy-player-topbar">
          <span className="techy-player-topbar__brand">Techy Player</span>
          <div className="techy-player-lang-switcher">
            <span className="techy-player-lang-switcher__label">{copy.langSwitchLabel}</span>
            {TECHY_PLAYER_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`techy-player-lang-switcher__button${
                  language === lang.code ? ' techy-player-lang-switcher__button--active' : ''
                }`}
                onClick={() => setLanguage(lang.code)}
                aria-label={lang.label}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <article lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="techy-player-body techy-player-legal">
          <h1 className="techy-player-legal__title" id="techy-player-legal-title" ref={headingRef} tabIndex={-1}>
            {copy.title}
          </h1>
          <p className="techy-player-legal__meta">{copy.effectiveDate}</p>
          <p className="techy-player-legal__intro">{copy.intro}</p>

          {copy.sections.map((section) => (
            <section key={section.title} className="techy-player-legal__section">
              <h2 className="techy-player-legal__section-title">{section.title}</h2>
              <p className="techy-player-legal__section-body">{section.body}</p>
            </section>
          ))}

          <section className="techy-player-legal__section">
            <h2 className="techy-player-legal__section-title">{copy.contactTitle}</h2>
            <p className="techy-player-legal__section-body">{copy.contactBody}</p>
          </section>

          <p className="techy-player-legal__footer">
            <ButtonLink variant="secondary" to={TECHY_PLAYER_HOME_PATH}>
              {copy.backLabel}
            </ButtonLink>
          </p>
        </article>
      </Container>
    </div>
  )
}
