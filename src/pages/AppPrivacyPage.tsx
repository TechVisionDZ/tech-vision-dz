import { useEffect, useRef, useState } from 'react'
import { Container } from '../components/Container'
import { appRelease } from '../lib/app-release'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

type Language = 'ar' | 'en'

const APP_PRIVACY_PATH = '/app/privacy'
const CONTACT_EMAIL = 'privacy@techvisiondz.com'
const LAST_UPDATED_AR = '11 نوفمبر 2026'
const LAST_UPDATED_EN = 'November 11, 2026'

function AppPolicyAr() {
  return (
    <>
      <section>
        <h2>نطاق هذه السياسة</h2>
        <p>
          تنطبق هذه السياسة على تطبيق TECH VISION DZ لأندرويد فقط (اسم الحزمة{' '}
          <code dir="ltr">{appRelease.packageName}</code>، الإصدار{' '}
          {appRelease.version}، رقم النسخة {appRelease.versionCode}). وهي مبنية
          على الشيفرة المصدرية لهذا الإصدار. لا تنطبق على موقع TECH VISION DZ
          الإلكتروني، الذي له سياسة خصوصية منفصلة، ولا على أي منتج آخر. قد تتغير
          الممارسات في إصدارات لاحقة، وسنحدّث هذه الصفحة عند الحاجة.
        </p>
      </section>

      <section>
        <h2>التصفح والحسابات</h2>
        <p>
          يمكنك تصفح المقالات والبحث والأقسام والمؤلفين والوسوم دون إنشاء حساب.
          الحساب اختياري، ويُنشأ بالبريد الإلكتروني وكلمة المرور عبر خدمة
          المصادقة في Supabase. عند إنشاء حساب أو تسجيل الدخول، يعالج Supabase
          معرّف الحساب والبريد الإلكتروني وبيانات الجلسة اللازمة للمصادقة. وإذا
          توفّر ملف شخصي، قد يعرض التطبيق الاسم المعروض والصورة الرمزية وتاريخ
          إنشاء الحساب. تُدار كلمة المرور بواسطة Supabase Auth، ولا يحتفظ بها
          التطبيق. ويمكنك طلب إعادة تعيين كلمة المرور عبر البريد الإلكتروني.
        </p>
        <p>
          عند حفظ مقال، يُخزَّن معرّف المستخدم ومعرّف المقال في جدول{' '}
          <code dir="ltr">saved_articles</code> في قاعدة بياناتنا لمزامنة
          المقالات المحفوظة مع حسابك. لا تُحفظ المقالات نفسها في حسابك؛ بل
          تُحفظ الإشارة إلى المقال.
        </p>
      </section>

      <section>
        <h2>البيانات المحفوظة على جهازك</h2>
        <p>يحفظ التطبيق البيانات التالية محليًا على جهازك:</p>
        <ul>
          <li>
            إعدادات المظهر واللغة في SharedPreferences باسم{' '}
            <code dir="ltr">techvision_settings_prefs</code>.
          </li>
          <li>
            جلسة Supabase، التي يحفظها SDK الخاص بـ Supabase في
            SharedPreferences على الجهاز، لتبقى مسجّل الدخول بين عمليات تشغيل
            التطبيق.
          </li>
        </ul>
        <p>
          لا يحفظ التطبيق نسخة دائمة من المقالات في قاعدة بيانات محلية. كما أن
          النسخ الاحتياطي والنسخ إلى جهاز جديد معطّلان في التطبيق، فلا تُنقل
          بيانات التطبيق أو جلسة الدخول عبر النسخ الاحتياطي السحابي أو نقل
          الجهاز.
        </p>
      </section>

      <section>
        <h2>الأذونات</h2>
        <p>يعلن ملف manifest في التطبيق عن إذنين فقط:</p>
        <ul>
          <li>
            <code dir="ltr">android.permission.INTERNET</code>: إذن عادي يمنحه
            النظام، ويُستخدم للاتصال بخادم TECH VISION DZ على Supabase وتحميل
            المقالات والصور.
          </li>
          <li>
            <code dir="ltr">android.permission.POST_NOTIFICATIONS</code>: إذن
            الإشعارات على Android 13 وما بعده. يطلبه التطبيق منك عند الحاجة،
            ولا يمكنه إظهار أي إشعار دون موافقتك، ويمكنك سحبه من إعدادات
            Android في أي وقت.
          </li>
        </ul>
        <p>
          لا يعلن التطبيق عن أذونات الموقع الجغرافي أو الكاميرا أو الميكروفون
          أو جهات الاتصال أو الرسائل، ولا يطلب إذن تثبيت التطبيقات من مصادر
          خارجية.
        </p>
      </section>

      <section>
        <h2>الإشعارات</h2>
        <p>
          إذا سمحت بالإشعارات، يشترك التطبيق في موضوع أخبار TECH VISION DZ عبر
          Firebase Cloud Messaging من Google، ليصلك إشعار عند نشر مقال جديد. تنشئ
          مكتبة Firebase معرّف تسجيل للجهاز لدي Google لتوصيل الإشعار، ولا
          نحتفظ بهذا المعرّف في قاعدة بياناتنا ولا نربطه بحسابك. ولا يتضمن
          الإشعار بيانات عن سلوكك داخل التطبيق.
        </p>
        <p>
          يمكنك إيقاف الإشعارات من إعدادات Android أو من شاشة الإعدادات داخل
          التطبيق، ويستمر التطبيق في العمل دونها.
        </p>
      </section>

      <section>
        <h2>الشبكة والجهات الخارجية</h2>
        <p>
          تستخدم جميع اتصالات الشبكة HTTPS فقط، والتطبيق يمنع الاتصالات النصية
          غير المشفرة. يتصل التطبيق مباشرة بمشروع Supabase الخاص بـ TECH VISION
          DZ، ويشمل ذلك المصادقة وقاعدة البيانات والتخزين، ويعرض الصور عبر Coil
          من روابط HTTPS. كما تتصل الإشعارات بخدمة Firebase Cloud Messaging من
          Google.
        </p>
        <p>
          قد تحتوي المقالات على روابط خارجية، مثل روابط مشاهدة فيديو أو تنزيل
          برنامج. عند فتح أحد هذه الروابط، يفتح المتصفح أو التطبيق المناسب خارج
          التطبيق. تتلقى تلك الجهات بيانات تقنية عن الطلب، مثل عنوان IP ووقت
          الطلب، وفق سياساتها الخاصة. لا نتحكم في سجلات هذه الجهات أو مدة
          احتفاظها، ولا تحدد هذه السياسة ما تجمعه بشكل مستقل.
        </p>
        <p>
          يفتح التطبيق روابط المقالات المنشورة على{' '}
          <code dir="ltr">techvisiondz.com/article/</code> داخله عند النقر عليها،
          ولا يحتفظ بسجل للصفحات التي فتحتها.
        </p>
      </section>

      <section>
        <h2>تحديثات التطبيق</h2>
        <p>
          تُنشر إصدارات التطبيق الرسمية عبر منافذ التطبيقات وصفحة الإصدارات
          الرسمية، ويتولى المتجر أو أنت تنزيل التحديث وتثبيته. لا يفحص هذا
          الإصدار وجود تحديثات بنفسه، ولا ينزّل ملفات APK، ولا يثبّت أي تحديث
          تلقائيًا أو بصمت. قبل التثبيت، تحقق من اسم الحزمة وبصمة SHA-256
          المنشورة على موقعنا.
        </p>
      </section>

      <section>
        <h2>الاحتفاظ والحذف</h2>
        <p>
          تبقى البيانات المحلية على جهازك حتى تمسح بيانات التطبيق أو تزيله.
          قد يحذف نظام Android ملف APK المؤقت أو ذاكرة التخزين المؤقت في أي
          وقت. وبما أن النسخ الاحتياطي معطّل، لا يحتفظ Android بنسخة احتياطية
          من بيانات التطبيق أو جلسة الدخول.
        </p>
        <p>
          تبقى بيانات حسابك، مثل البريد الإلكتروني والملف الشخصي والمقالات
          المحفوظة، في قاعدة بياناتنا إلى أن تطلب حذفها. لا تتضمن نسخة التطبيق
          الحالية زرًا لحذف الحساب داخل التطبيق. لحذف حسابك والبيانات المرتبطة
          به، أرسل طلبًا من عنوان البريد الإلكتروني المسجّل إلى{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>، وقد نطلب
          تأكيدًا للتحقق من ملكية الحساب. ويمكنك أيضًا تسجيل الخروج وإزالة
          المقالات المحفوظة من داخل التطبيق.
        </p>
      </section>

      <section>
        <h2>الأمان وخياراتك</h2>
        <p>
          تُنقل البيانات عبر HTTPS، وتُدار كلمات المرور بواسطة Supabase Auth
          ولا يحتفظ بها التطبيق. تُحفظ جلسة الدخول في تخزين خاص بالتطبيق
          ومستبعد من النسخ الاحتياطي. لا تتضمن الشيفرة المصدرية التي راجعناها
          حزم تحليلات أو إعلانات أو إبلاغ عن الأعطال أو شبكات اجتماعية، وتتضمن
          Firebase Cloud Messaging للإشعارات فقط.
        </p>
        <ul>
          <li>استخدم التطبيق دون حساب إذا كنت لا تحتاج إلى حفظ المقالات.</li>
          <li>سجّل الخروج من حسابك في أي وقت من شاشة الحساب.</li>
          <li>أزل المقالات المحفوظة التي لم تعد تريد الاحتفاظ بها.</li>
          <li>
            امسح بيانات التطبيق أو أزله لحذف البيانات المحلية وجلسة الدخول من
            جهازك.
          </li>
          <li>يمكنك إيقاف الإشعارات من إعدادات Android في أي وقت.</li>
          <li>تجنّب فتح الروابط الخارجية إذا لم ترغب في مشاركة بيانات الطلب معها.</li>
          <li>
            لحذف حسابك أو لأسئلة الخصوصية، تواصل معنا على{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </li>
        </ul>
      </section>

      <section>
        <h2>التغييرات على هذه السياسة</h2>
        <p>
          قد نحدّث هذه السياسة عند تغيّر التطبيق أو ممارساتنا. سننشر النسخة
          المحدّثة على هذه الصفحة مع تاريخ التحديث. آخر تحديث: {LAST_UPDATED_AR}.
        </p>
      </section>

      <section>
        <h2>تواصل معنا</h2>
        <p>
          لأسئلة الخصوصية أو طلبات حذف الحساب:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </>
  )
}

function AppPolicyEn() {
  return (
    <>
      <section>
        <h2>Scope of This Policy</h2>
        <p>
          This policy applies only to the TECH VISION DZ Android app (package
          name <code dir="ltr">{appRelease.packageName}</code>, version{' '}
          {appRelease.version}, version code {appRelease.versionCode}). It is
          based on the source code of that release. It does not apply to the TECH
          VISION DZ website, which has its own privacy policy, or to any other
          product. Practices may change in later releases, and we will update
          this page when needed.
        </p>
      </section>

      <section>
        <h2>Browsing and Accounts</h2>
        <p>
          You can browse articles, search, and view categories, authors, and tags
          without an account. An account is optional and is created with an email
          address and password through Supabase authentication. When you create
          an account or sign in, Supabase processes your account identifier,
          email address, and the session data needed for authentication. When a
          profile is available, the app may display the display name, avatar, and
          account creation date. Your password is managed by Supabase Auth and is
          not stored by the app. You can request a password reset by email.
        </p>
        <p>
          When you save an article, your user identifier and the article
          identifier are stored in the <code dir="ltr">saved_articles</code>{' '}
          table in our database so your saved articles stay in sync with your
          account. The article itself is not stored in your account; only the
          reference to it is saved.
        </p>
      </section>

      <section>
        <h2>Data Stored on Your Device</h2>
        <p>The app stores the following data locally on your device:</p>
        <ul>
          <li>
            Appearance and language settings in the SharedPreferences file{' '}
            <code dir="ltr">techvision_settings_prefs</code>.
          </li>
          <li>
            Your Supabase session, which the Supabase SDK stores in
            SharedPreferences on the device so you stay signed in between app
            launches.
          </li>
        </ul>
        <p>
          The app does not keep a permanent copy of articles in a local database.
          Android backup and device transfer are also disabled for the app, so
          app data and the sign-in session are not copied through cloud backup
          or device transfer.
        </p>
      </section>

      <section>
        <h2>Permissions</h2>
        <p>The app manifest declares only two permissions:</p>
        <ul>
          <li>
            <code dir="ltr">android.permission.INTERNET</code>: a normal
            permission granted by the operating system, used to connect to the
            TECH VISION DZ Supabase backend and load articles and images.
          </li>
          <li>
            <code dir="ltr">android.permission.POST_NOTIFICATIONS</code>: the
            notification permission on Android 13 and later. The app asks for it
            when needed, cannot show any notification without your consent, and
            you can revoke it in Android settings at any time.
          </li>
        </ul>
        <p>
          The app does not declare permissions for location, camera, microphone,
          contacts, or messages, and it does not request permission to install
          apps from external sources.
        </p>
      </section>

      <section>
        <h2>Notifications</h2>
        <p>
          If you allow notifications, the app subscribes to the TECH VISION DZ
          news topic through Firebase Cloud Messaging from Google, so a
          notification arrives when a new article is published. The Firebase SDK
          creates a device registration identifier with Google to deliver those
          notifications; we do not store that identifier in our database and do
          not link it to your account. Notifications contain no information about
          your behaviour inside the app.
        </p>
        <p>
          You can turn notifications off in Android settings or from the in-app
          settings screen, and the app keeps working without them.
        </p>
      </section>

      <section>
        <h2>Network and External Providers</h2>
        <p>
          All network communications use HTTPS only, and the app blocks
          unencrypted cleartext connections. The app communicates directly with
          the TECH VISION DZ Supabase project, including authentication, database,
          and storage, and loads images through Coil from HTTPS URLs.
          Notifications also connect to Firebase Cloud Messaging from Google.
        </p>
        <p>
          Articles may contain external links, such as links to watch a video or
          download software. Opening one of these links hands it to your browser
          or a suitable app outside the app. Those providers receive technical
          request data, such as your IP address and request time, under their own
          policies. We do not control these providers' logs or retention periods,
          and this policy does not define what they independently collect.
        </p>
        <p>
          The app opens article links published on{' '}
          <code dir="ltr">techvisiondz.com/article/</code> inside the app when you
          tap them, and keeps no history of the pages you opened.
        </p>
      </section>

      <section>
        <h2>App Updates</h2>
        <p>
          Official releases are published through app stores and the official
          release page, and the store or you download and install the update. This
          release does not check for updates itself, does not download APK files,
          and never installs an update automatically or silently. Before
          installing, check the package name and the SHA-256 fingerprint published
          on our website.
        </p>
      </section>

      <section>
        <h2>Retention and Deletion</h2>
        <p>
          Local data remains on your device until you clear the app's data or
          uninstall it. Android may delete the temporary APK or the app cache at
          any time. Because backup is disabled, Android does not keep a backup of
          app data or the sign-in session.
        </p>
        <p>
          Your account data, such as your email address, profile, and saved
          articles, remains in our database until you request deletion. The
          current app release does not include an in-app account deletion
          control. To delete your account and its associated data, send a request
          from the registered email address to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, and we may ask
          for confirmation to verify account ownership. You can also sign out and
          remove saved articles from inside the app.
        </p>
      </section>

      <section>
        <h2>Security and Your Choices</h2>
        <p>
          Data is transmitted over HTTPS, passwords are managed by Supabase Auth
          and are not stored by the app, and the sign-in session is kept in
          app-private storage that is excluded from backup. The source code we
          reviewed contains no analytics, advertising, crash-reporting, or social
          network SDKs, only Firebase Cloud Messaging for notifications.
        </p>
        <ul>
          <li>Use the app without an account if you do not need saved articles.</li>
          <li>Sign out of your account at any time from the account screen.</li>
          <li>Remove saved articles that you no longer want to keep.</li>
          <li>
            Clear the app's data or uninstall it to delete local data and the
            sign-in session from your device.
          </li>
          <li>Turn notifications off in Android settings at any time.</li>
          <li>
            Avoid opening external links if you do not want to share request data
            with those providers.
          </li>
          <li>
            To delete your account or ask a privacy question, contact us at{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </li>
        </ul>
      </section>

      <section>
        <h2>Changes to This Policy</h2>
        <p>
          We may update this policy when the app or our practices change. We will
          publish the updated version on this page with its revision date. Last
          updated: {LAST_UPDATED_EN}.
        </p>
      </section>

      <section>
        <h2>Contact Us</h2>
        <p>
          For privacy questions or account deletion requests:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </>
  )
}

export function AppPrivacyPage() {
  const [language, setLanguage] = useState<Language>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<Language>(language)
  const isArabic = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: isArabic ? 'سياسة خصوصية التطبيق' : 'App Privacy Policy',
    description: isArabic
      ? 'سياسة خصوصية تطبيق TECH VISION DZ لأندرويد: الحسابات، والبيانات المحلية، والأذونات، والخدمات الخارجية، والتحديثات، وحذف البيانات.'
      : 'TECH VISION DZ Android app privacy policy: accounts, local data, permissions, external providers, updates, and data deletion.',
    canonicalPath: APP_PRIVACY_PATH,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isArabic ? 'الرئيسية' : 'Home', path: '/' },
        { name: isArabic ? 'التطبيق' : 'App', path: '/app' },
        {
          name: isArabic ? 'سياسة الخصوصية' : 'Privacy Policy',
          path: APP_PRIVACY_PATH,
        },
      ]),
    ],
  })

  return (
    <div className="page-section app-policy-page">
      <Container>
        <article
          className="static-page app-policy"
          lang={language}
          dir={isArabic ? 'rtl' : 'ltr'}
        >
          <nav
            className="app-policy__switch"
            aria-label={
              isArabic
                ? 'اختيار لغة سياسة الخصوصية'
                : 'Choose privacy policy language'
            }
          >
            <button
              type="button"
              className="app-policy__lang-button"
              lang="ar"
              aria-pressed={isArabic}
              onClick={() => setLanguage('ar')}
            >
              العربية
            </button>
            <button
              type="button"
              className="app-policy__lang-button"
              lang="en"
              aria-pressed={!isArabic}
              onClick={() => setLanguage('en')}
            >
              English
            </button>
          </nav>

          <h1 ref={headingRef} tabIndex={-1}>
            {isArabic
              ? 'سياسة خصوصية تطبيق TECH VISION DZ'
              : 'TECH VISION DZ App Privacy Policy'}
          </h1>
          <p className="app-policy__version">
            {isArabic
              ? `تنطبق على تطبيق TECH VISION DZ لأندرويد، الإصدار ${appRelease.version} (${appRelease.versionCode}).`
              : `Applies to the TECH VISION DZ Android app, version ${appRelease.version} (${appRelease.versionCode}).`}
          </p>

          <div className="static-page__body app-policy__body">
            {isArabic ? <AppPolicyAr /> : <AppPolicyEn />}
          </div>
        </article>
      </Container>
    </div>
  )
}
