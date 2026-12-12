import { useSearchParams } from 'react-router-dom'
import { LegalPage, type LegalSection } from '../components/LegalPage'
import { usePageMeta } from '../lib/usePageMeta'
import {
  PRIVACY_LAST_UPDATED,
  withAccountDeletion,
} from '../lib/privacy-account-deletion'
import {
  legalAlternates,
  legalPath,
  resolveLegalLanguage,
  type LegalLanguage,
} from '../lib/legal'

interface ServiceItem {
  name: string
  role: string
  url: string
  logo: string
  logoClass: string
}

const SERVICES: Record<LegalLanguage, ServiceItem[]> = {
  ar: [
    {
      name: 'Supabase',
      role: 'قاعدة البيانات والمصادقة والتخزين والخدمات الخلفية.',
      url: 'https://supabase.com/',
      logo: '/images/services/supabase.svg',
      logoClass: 'service-card__logo--supabase',
    },
    {
      name: 'Cloudflare',
      role: 'DNS والأمان وخدمات الشبكة ونشر Cloudflare Workers.',
      url: 'https://www.cloudflare.com/',
      logo: '/images/services/cloudflare.svg',
      logoClass: 'service-card__logo--cloudflare',
    },
    {
      name: 'HOSTARTS — Algeria',
      role: 'تسجيل وإدارة أسماء النطاقات والخدمات المرتبطة بالنطاق. لا يستضيف الموقع.',
      url: 'https://hostarts.dz/',
      logo: '/images/services/hostarts.svg',
      logoClass: 'service-card__logo--hostarts',
    },
    {
      name: 'Trustpilot',
      role: 'منصة خارجية للتقييمات ومراجعات الموقع. ليست مزوّد استضافة.',
      url: 'https://www.trustpilot.com/',
      logo: '/images/services/trustpilot.svg',
      logoClass: 'service-card__logo--trustpilot',
    },
  ],
  en: [
    {
      name: 'Supabase',
      role: 'Database, Authentication, Storage and Backend Services.',
      url: 'https://supabase.com/',
      logo: '/images/services/supabase.svg',
      logoClass: 'service-card__logo--supabase',
    },
    {
      name: 'Cloudflare',
      role: 'DNS, Security, Network Services and Cloudflare Workers Deployment.',
      url: 'https://www.cloudflare.com/',
      logo: '/images/services/cloudflare.svg',
      logoClass: 'service-card__logo--cloudflare',
    },
    {
      name: 'HOSTARTS — Algeria',
      role: 'Domain registration and domain management, plus domain-related services. It does not host this website.',
      url: 'https://hostarts.dz/',
      logo: '/images/services/hostarts.svg',
      logoClass: 'service-card__logo--hostarts',
    },
    {
      name: 'Trustpilot',
      role: 'External platform for website reviews and ratings. It is not a hosting provider.',
      url: 'https://www.trustpilot.com/',
      logo: '/images/services/trustpilot.svg',
      logoClass: 'service-card__logo--trustpilot',
    },
  ],
  fr: [
    {
      name: 'Supabase',
      role: 'Base de données, authentification, stockage et services backend.',
      url: 'https://supabase.com/',
      logo: '/images/services/supabase.svg',
      logoClass: 'service-card__logo--supabase',
    },
    {
      name: 'Cloudflare',
      role: 'DNS, sécurité, services réseau et déploiement Cloudflare Workers.',
      url: 'https://www.cloudflare.com/',
      logo: '/images/services/cloudflare.svg',
      logoClass: 'service-card__logo--cloudflare',
    },
    {
      name: 'HOSTARTS — Algérie',
      role: 'Enregistrement et gestion de noms de domaine et services liés aux domaines. Ne pas héberger ce site.',
      url: 'https://hostarts.dz/',
      logo: '/images/services/hostarts.svg',
      logoClass: 'service-card__logo--hostarts',
    },
    {
      name: 'Trustpilot',
      role: 'Plateforme externe d’avis et de notes sur le site. Ce n’est pas un hébergeur.',
      url: 'https://www.trustpilot.com/',
      logo: '/images/services/trustpilot.svg',
      logoClass: 'service-card__logo--trustpilot',
    },
  ],
  ru: [
    {
      name: 'Supabase',
      role: 'База данных, аутентификация, хранилище и серверные сервисы.',
      url: 'https://supabase.com/',
      logo: '/images/services/supabase.svg',
      logoClass: 'service-card__logo--supabase',
    },
    {
      name: 'Cloudflare',
      role: 'DNS, безопасность, сетевые сервисы и развёртывание Cloudflare Workers.',
      url: 'https://www.cloudflare.com/',
      logo: '/images/services/cloudflare.svg',
      logoClass: 'service-card__logo--cloudflare',
    },
    {
      name: 'HOSTARTS — Алжир',
      role: 'Регистрация и управление доменными именами и связанные с доменами услуги. Не размещает этот сайт.',
      url: 'https://hostarts.dz/',
      logo: '/images/services/hostarts.svg',
      logoClass: 'service-card__logo--hostarts',
    },
    {
      name: 'Trustpilot',
      role: 'Внешняя платформа отзывов и оценок сайта. Не является хостинг-провайдером.',
      url: 'https://www.trustpilot.com/',
      logo: '/images/services/trustpilot.svg',
      logoClass: 'service-card__logo--trustpilot',
    },
  ],
}

const SERVICES_INTRO: Record<LegalLanguage, string> = {
  ar: 'يستخدم الموقع الخدمات التالية لتشغيله. لكل خدمة سياساتها الخاصة، ولا نتشارك معها إلا ما يلزم لتقديم الوظيفة المطلوبة.',
  en: 'The website uses the following services to operate. Each service has its own policies, and we share only what is needed to provide the requested feature.',
  fr: 'Le site utilise les services suivants. Chacun applique ses propres politiques, et nous ne partageons que ce qui est nécessaire à la fonctionnalité demandée.',
  ru: 'Сайт использует следующие сервисы. У каждого свои политики, и мы передаём только то, что нужно для работы соответствующей функции.',
}

function ServicesSection({ language }: { language: LegalLanguage }) {
  return (
    <>
      <p>{SERVICES_INTRO[language]}</p>
      <ul className="service-grid">
        {SERVICES[language].map((service) => (
          <li key={service.name} className="service-card">
            <a
              className="service-card__link"
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className={`service-card__logo ${service.logoClass}`}>
                <img src={service.logo} alt={`${service.name} logo`} loading="lazy" />
              </span>
              <span className="service-card__body">
                <span className="service-card__name">{service.name}</span>
                <span className="service-card__role">{service.role}</span>
                <span className="service-card__url">{service.url.replace('https://', '')}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

const sectionsAr: LegalSection[] = [
  {
    id: 'scope',
    title: 'نطاق هذه السياسة',
    content: (
      <p>
        تنطبق هذه السياسة على موقع techvisiondz.com فقط. لتطبيق TECH VISION DZ
        على أندرويد سياسة خصوصية مستقلة، ولتطبيق NOOR سياسة مستقلة أخرى. للأسئلة
        المتعلقة بالموقع، راجع قسم التواصل أدناه.
      </p>
    ),
  },
  {
    id: 'introduction',
    title: 'مقدمة',
    content: (
      <p>
        موقع TECH VISION DZ منصة إخبارية متخصصة في التكنولوجيا والذكاء الاصطناعي.
        توضّح هذه السياسة كيفية تعامل الموقع مع المعلومات عند استخدامك له. تنطبق
        على موقع الويب فقط، لا على تطبيق أندرويد.
      </p>
    ),
  },
  {
    id: 'information',
    title: 'المعلومات التي نجمعها',
    content: (
      <>
        <ul>
          <li>بريدك الإلكتروني عند الاشتراك في النشرة البريدية.</li>
          <li>الاسم والبريد والموضوع ونص الرسالة عند استخدام نموذج الاتصال.</li>
          <li>البريد وكلمة المرور عند إنشاء حساب، وتدير Supabase Auth كلمة المرور.</li>
          <li>المقالات المحفوظة والتعليقات والرسائل عند تسجيل الدخول.</li>
        </ul>
        <p>
          لا يجمع الموقع معرّف تحليليًا تلقائيًا ولا رمز دولة ولا احتساب مشاهدات
          في الواجهة. تبقى إحصاءات تاريخية مجمّعة في قاعدة البيانات، ولا يصل منها
          إلى المتصفح إلا الأرقام المجمّعة داخل لوحة الإدارة.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'كيف نستخدم المعلومات',
    content: (
      <ul>
        <li>إنشاء حسابك وإدارته وتسجيل دخولك.</li>
        <li>نشر تعليقاتك ورسائل الدردشة.</li>
        <li>إرسال النشرة البريدية التي طلبتها.</li>
        <li>الرد على رسائل نموذج الاتصال.</li>
      </ul>
    ),
  },
  {
    id: 'storage',
    title: 'التخزين في متصفحك',
    content: (
      <>
        <p>يستخدم الموقع التخزين المحلي وتخزين الجلسة لأغراض محددة:</p>
        <ul>
          <li>تفضيل السمة الفاتحة أو الداكنة.</li>
          <li>طوابع زمنية تمنع تكرار إرسال النشرة ونموذج الاتصال.</li>
          <li>جلسة الدخول التي يحفظها Supabase Auth.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'third-party-services',
    title: 'البنية التحتية وخدمات الطرف الثالث',
    content: (
      <>
        <p>
          يستخدم الموقع Supabase لقاعدة البيانات والمصادقة والتخزين والخدمات
          الخلفية، وCloudflare للـ DNS والأمان والشبكة ونشر العامل، وHOSTARTS
          لخدمات النطاق، وTrustpilot كمنصة مراجعات خارجية. كذلك يستخدم Resend
          لإرسال النشرة البريدية، ويحمّل محتوى مضمّنًا من منصات الفيديو
          والتواصل الاجتماعي عند ضغطك زر التحميل.
        </p>
        <p>
          لا يُحمَّل أي سكربت إعلاني أو تحليلي من طرف ثالث. تُقدَّم الخطوط
          والأنماط من خادم الموقع نفسه، ولا يتصل المتصفح بمزوّد خطوط خارجي.
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'مشاركة المعلومات',
    content: (
      <p>
        قد تُعالَج بعض المعلومات بواسطة مزوّدي الخدمات المذكورين أعلاه وفق
        تطبيقاتهم وسياساتهم، بالقدر اللازم لتشغيل الموقع. لا نبيع بياناتك.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'أمان المعلومات',
    content: (
      <p>
        يُقدَّم الموقع عبر HTTPS، ويطبّق سياسة أمان للمحتوى (CSP) وسياسة أذونات
        تمنع الكاميرا والميكروفون والموقع والدفع ومنفذ USB. تُدار كلمات المرور
        عبر Supabase Auth ولا تُحفظ في شيفرة الواجهة.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'خياراتك',
    content: (
      <>
        <ul>
          <li>إلغاء الاشتراك في النشرة عبر رابط الإلغاء.</li>
          <li>تعديل الاسم الظاهر والصورة من صفحة الحساب.</li>
          <li>حفظ المقالات أو إزالتها.</li>
          <li>تعديل رسائل الدردشة أو حذفها.</li>
          <li>تسجيل الخروج.</li>
        </ul>
        <p>
          يمكنك طلب حذف حسابك من صفحة حسابك، ويُشرح ذلك في قسم «حذف الحساب»
          أدناه.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'التواصل معنا',
    content: (
      <p>
        <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
      </p>
    ),
  },
]

const sectionsEn: LegalSection[] = [
  {
    id: 'scope',
    title: 'Scope of This Policy',
    content: (
      <p>
        This policy applies only to the techvisiondz.com website. The TECH VISION
        DZ Android app has its own separate privacy policy, and the NOOR app has
        another. For questions about the website, use the contact section below.
      </p>
    ),
  },
  {
    id: 'introduction',
    title: 'Introduction',
    content: (
      <p>
        TECH VISION DZ is a news platform focused on technology and artificial
        intelligence. This policy explains how this website handles information.
        It applies to the website only, not to the Android app.
      </p>
    ),
  },
  {
    id: 'information',
    title: 'Information We Collect',
    content: (
      <>
        <ul>
          <li>Your email address when you subscribe to the newsletter.</li>
          <li>Your name, email, subject and message when you use the contact form.</li>
          <li>Your email and password when you create an account; Supabase Auth manages the password.</li>
          <li>Saved articles, comments and chat messages while you are signed in.</li>
        </ul>
        <p>
          The website collects no automatic analytics identifier, country code or
          article-view counter in the front end. Aggregated historical statistics
          remain in the database, and only aggregate numbers inside the admin
          dashboard ever reach a browser.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'How We Use Information',
    content: (
      <ul>
        <li>To create and manage your account and sign you in.</li>
        <li>To publish the comments and chat messages you submit.</li>
        <li>To send the newsletter you requested.</li>
        <li>To reply to messages sent through the contact form.</li>
      </ul>
    ),
  },
  {
    id: 'storage',
    title: 'Storage in Your Browser',
    content: (
      <>
        <p>The website uses local and session storage for specific purposes:</p>
        <ul>
          <li>Your theme preference (light or dark mode).</li>
          <li>Timestamps that prevent repeated submissions.</li>
          <li>Your sign-in session, stored by Supabase Auth.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'third-party-services',
    title: 'Infrastructure and Third-Party Services',
    content: (
      <>
        <p>
          The website uses Supabase for database, authentication, storage and
          backend services; Cloudflare for DNS, security, network services and
          Workers deployment; HOSTARTS for domain-related services; and
          Trustpilot as an external review platform. It also uses Resend to send
          the newsletter, and loads embedded video and social content only after
          you press the load button.
        </p>
        <p>
          No third-party advertising or analytics script loads with the site.
          Fonts and styles are served by this website's own server, so your
          browser never contacts an external font provider.
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Sharing of Information',
    content: (
      <p>
        Some information may be processed by the service providers listed above
        under their own implementations and policies, as needed to operate the
        website. We do not sell your data.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Information Security',
    content: (
      <p>
        The website is served over HTTPS and applies a Content-Security-Policy and
        a permissions policy that denies the camera, microphone, location, payment
        and USB. Passwords are managed by Supabase Auth and are not stored in the
        front-end code.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'Your Choices',
    content: (
      <>
        <ul>
          <li>Unsubscribe from the newsletter through the unsubscribe link.</li>
          <li>Edit your display name and profile picture from your account page.</li>
          <li>Save or remove articles.</li>
          <li>Edit or delete your chat messages.</li>
          <li>Sign out of your account.</li>
        </ul>
        <p>
          You can request account deletion from your account page; the “Account
          Deletion” section below explains how it works.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact Us',
    content: (
      <p>
        <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
      </p>
    ),
  },
]

const sectionsFr: LegalSection[] = [
  {
    id: 'scope',
    title: "Champ d'application",
    content: (
      <p>
        Cette politique s’applique uniquement au site techvisiondz.com.
        L’application Android TECH VISION DZ possède sa propre politique de
        confidentialité distincte, et l’application NOOR une autre. Pour toute
        question sur le site, utilisez la section de contact ci-dessous.
      </p>
    ),
  },
  {
    id: 'introduction',
    title: 'Introduction',
    content: (
      <p>
        TECH VISION DZ est une plateforme d’information sur la technologie et
        l’intelligence artificielle. Cette politique explique comment le site
        traite les informations. Elle s’applique au site uniquement, pas à
        l’application Android.
      </p>
    ),
  },
  {
    id: 'information',
    title: 'Informations collectées',
    content: (
      <>
        <ul>
          <li>Votre e-mail lors de l’abonnement à la newsletter.</li>
          <li>Nom, e-mail, sujet et message via le formulaire de contact.</li>
          <li>E-mail et mot de passe lors de la création d’un compte ; Supabase Auth gère le mot de passe.</li>
          <li>Articles enregistrés, commentaires et messages de chat lorsque vous êtes connecté.</li>
        </ul>
        <p>
          Le site ne collecte aucun identifiant d’analyse automatique, code pays
          ou compteur de vues dans l’interface. Des statistiques historiques
          agrégées restent en base ; seuls des chiffres agrégés dans le tableau de
          bord administrateur atteignent un navigateur.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'Utilisation des informations',
    content: (
      <ul>
        <li>Créer et gérer votre compte et vous connecter.</li>
        <li>Publier vos commentaires et messages de chat.</li>
        <li>Envoyer la newsletter demandée.</li>
        <li>Répondre aux messages du formulaire de contact.</li>
      </ul>
    ),
  },
  {
    id: 'storage',
    title: 'Stockage dans votre navigateur',
    content: (
      <>
        <p>Le site utilise le stockage local et de session pour :</p>
        <ul>
          <li>votre préférence de thème (clair ou sombre) ;</li>
          <li>des horodatages empêchant les envois répétés ;</li>
          <li>votre session de connexion enregistrée par Supabase Auth.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'third-party-services',
    title: 'Infrastructure et services tiers',
    content: (
      <>
        <p>
          Le site utilise Supabase pour la base de données, l’authentification, le
          stockage et le backend ; Cloudflare pour le DNS, la sécurité, le réseau
          et le déploiement Workers ; HOSTARTS pour les services de domaine ; et
          Trustpilot comme plateforme d’avis externe. Resend envoie la newsletter,
          et les contenus vidéo et sociaux intégrés ne se chargent qu’après votre
          clic sur le bouton de chargement.
        </p>
        <p>
          Aucun script publicitaire ou d’analyse tiers ne se charge avec le site.
          Les polices et styles sont servis par le serveur du site, sans
          fournisseur de polices externe.
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Partage des informations',
    content: (
      <p>
        Certaines informations peuvent être traitées par les prestataires
        ci-dessus selon leurs propres politiques, dans la mesure nécessaire au
        fonctionnement du site. Nous ne vendons pas vos données.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Sécurité des informations',
    content: (
      <p>
        Le site est servi en HTTPS et applique une Content-Security-Policy ainsi
        qu’une politique d’autorisations refusant la caméra, le microphone, la
        localisation, le paiement et l’USB. Les mots de passe sont gérés par
        Supabase Auth et ne sont pas stockés dans le code front-end.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'Vos choix',
    content: (
      <>
        <ul>
          <li>Se désabonner de la newsletter via le lien prévu.</li>
          <li>Modifier le nom affiché et la photo depuis la page de compte.</li>
          <li>Enregistrer ou retirer des articles.</li>
          <li>Modifier ou supprimer vos messages de chat.</li>
          <li>Vous déconnecter.</li>
        </ul>
        <p>
          Vous pouvez demander la suppression de votre compte depuis votre page
          de compte ; la section « Suppression du compte » ci-dessous explique
          son fonctionnement.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    content: (
      <p>
        <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
      </p>
    ),
  },
]

const sectionsRu: LegalSection[] = [
  {
    id: 'scope',
    title: 'Область действия',
    content: (
      <p>
        Эта политика относится только к сайту techvisiondz.com. У приложения
        TECH VISION DZ для Android своя отдельная политика конфиденциальности, у
        приложения NOOR — другая. По вопросам о сайте используйте раздел
        контактов ниже.
      </p>
    ),
  },
  {
    id: 'introduction',
    title: 'Введение',
    content: (
      <p>
        TECH VISION DZ — новостная платформа о технологиях и искусственном
        интеллекте. Эта политика объясняет, как сайт обрабатывает информацию.
        Она относится только к сайту, а не к приложению Android.
      </p>
    ),
  },
  {
    id: 'information',
    title: 'Какие данные мы собираем',
    content: (
      <>
        <ul>
          <li>Вашу почту при подписке на рассылку.</li>
          <li>Имя, почту, тему и текст сообщения в форме связи.</li>
          <li>Почту и пароль при создании аккаунта; паролем управляет Supabase Auth.</li>
          <li>Сохранённые статьи, комментарии и сообщения чата после входа.</li>
        </ul>
        <p>
          Сайт не собирает автоматический аналитический идентификатор, код
          страны или счётчик просмотров во внешнем интерфейсе. Агрегированная
          историческая статистика остаётся в базе; в браузер попадают только
          агрегированные числа в панели администратора.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'Как мы используем данные',
    content: (
      <ul>
        <li>Создание и управление аккаунтом и вход.</li>
        <li>Публикация ваших комментариев и сообщений чата.</li>
        <li>Отправка запрошенной рассылки.</li>
        <li>Ответы на сообщения из формы связи.</li>
      </ul>
    ),
  },
  {
    id: 'storage',
    title: 'Хранение в браузере',
    content: (
      <>
        <p>Сайт использует локальное и сессионное хранилище для:</p>
        <ul>
          <li>выбранной темы (светлая или тёмная);</li>
          <li>меток времени, предотвращающих повторную отправку;</li>
          <li>сессии входа, которую сохраняет Supabase Auth.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'third-party-services',
    title: 'Инфраструктура и сторонние сервисы',
    content: (
      <>
        <p>
          Сайт использует Supabase для базы данных, аутентификации, хранилища и
          серверных сервисов; Cloudflare для DNS, безопасности, сети и
          развёртывания Workers; HOSTARTS для доменных услуг; Trustpilot как
          внешнюю платформу отзывов. Resend отправляет рассылку, а встроенное
          видео и соцсети загружаются только после нажатия кнопки загрузки.
        </p>
        <p>
          Сторонние рекламные и аналитические скрипты не загружаются. Шрифты и
          стили предоставляет сервер сайта, внешний провайдер шрифтов не
          используется.
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Передача данных',
    content: (
      <p>
        Некоторые данные могут обрабатываться перечисленными провайдерами по их
        политикам в объёме, необходимом для работы сайта. Мы не продаём данные.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Безопасность',
    content: (
      <p>
        Сайт работает по HTTPS и применяет Content-Security-Policy и политику
        разрешений, запрещающую камеру, микрофон, геолокацию, оплату и USB.
        Пароли управляются Supabase Auth и не хранятся во фронтенд-коде.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'Ваши возможности',
    content: (
      <>
        <ul>
          <li>Отписаться от рассылки по ссылке.</li>
          <li>Изменить имя и фото на странице аккаунта.</li>
          <li>Сохранять или удалять статьи.</li>
          <li>Редактировать или удалять сообщения чата.</li>
          <li>Выйти из аккаунта.</li>
        </ul>
        <p>
          Вы можете запросить удаление аккаунта на странице аккаунта; раздел
          «Удаление аккаунта» ниже объясняет, как это работает.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Контакты',
    content: (
      <p>
        <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
      </p>
    ),
  },
]

export function PrivacyPolicyPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))

  const copy = {
    ar: {
      title: 'سياسة الخصوصية',
      description: 'سياسة الخصوصية لموقع TECH VISION DZ وكيفية تعامله مع المعلومات.',
      eyebrow: 'معلومات قانونية',
      intro: 'توضّح هذه السياسة كيفية تعامل موقع TECH VISION DZ مع المعلومات عند استخدامه، وتنطبق على موقع الويب فقط.',
      updated: 'آخر تحديث',
      toc: 'محتويات الصفحة',
      related: 'صفحات قانونية ذات صلة',
      links: [
        { path: '/terms', label: 'شروط الاستخدام' },
        { path: '/copyright-policy', label: 'سياسة حقوق النشر' },
      ],
    },
    en: {
      title: 'Privacy Policy',
      description: 'How the TECH VISION DZ website handles information.',
      eyebrow: 'Legal information',
      intro: 'This policy explains how the TECH VISION DZ website handles information. It applies to the website only.',
      updated: 'Last updated',
      toc: 'On this page',
      related: 'Related legal pages',
      links: [
        { path: '/terms', label: 'Terms and Conditions' },
        { path: '/copyright-policy', label: 'Copyright Policy' },
      ],
    },
    fr: {
      title: 'Politique de confidentialité',
      description: 'Comment le site TECH VISION DZ traite les informations.',
      eyebrow: 'Informations légales',
      intro: 'Cette politique explique comment le site TECH VISION DZ traite les informations. Elle s’applique au site uniquement.',
      updated: 'Dernière mise à jour',
      toc: 'Sur cette page',
      related: 'Pages légales associées',
      links: [
        { path: '/terms', label: 'Conditions d’utilisation' },
        { path: '/copyright-policy', label: 'Droits d’auteur' },
      ],
    },
    ru: {
      title: 'Политика конфиденциальности',
      description: 'Как сайт TECH VISION DZ обрабатывает информацию.',
      eyebrow: 'Правовая информация',
      intro: 'Эта политика объясняет, как сайт TECH VISION DZ обрабатывает информацию. Она относится только к сайту.',
      updated: 'Последнее обновление',
      toc: 'На этой странице',
      related: 'Связанные правовые страницы',
      links: [
        { path: '/terms', label: 'Условия использования' },
        { path: '/copyright-policy', label: 'Авторские права' },
      ],
    },
  } as const
  const labels = copy[language]

  usePageMeta({
    title: labels.title,
    description: labels.description,
    canonicalPath: legalPath('/privacy-policy', language),
    languageCode: language,
    alternates: legalAlternates('/privacy-policy'),
  })

  const base =
    language === 'fr'
      ? sectionsFr
      : language === 'ru'
        ? sectionsRu
        : language === 'en'
          ? sectionsEn
          : sectionsAr
  const sections = base.map((section) =>
    section.id === 'third-party-services'
      ? {
          ...section,
          content: (
            <>
              {section.content}
              <ServicesSection language={language} />
            </>
          ),
        }
      : section,
  )

  return (
    <LegalPage
      language={language}
      basePath="/privacy-policy"
      title={labels.title}
      eyebrow={labels.eyebrow}
      intro={<p>{labels.intro}</p>}
      lastUpdatedLabel={labels.updated}
      lastUpdatedIso={PRIVACY_LAST_UPDATED.iso}
      lastUpdatedText={PRIVACY_LAST_UPDATED[language]}
      tocLabel={labels.toc}
      relatedTitle={labels.related}
      relatedLinks={[...labels.links]}
      sections={withAccountDeletion(sections, language)}
    />
  )
}
