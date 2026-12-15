import { useEffect, useRef, useState } from 'react'
import { Container } from '../components/Container'
import { appRelease } from '../lib/app-release'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import { PolicySectionList } from '../components/PolicySectionList'
import { appPrivacyFr, appPrivacyRu } from '../lib/app-privacy-translations'

type Language = 'ar' | 'en' | 'fr' | 'ru'

const LANGUAGE_LABEL: Record<Language, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  ru: 'Русский',
}

const HEADING: Record<Language, string> = {
  ar: 'سياسة خصوصية تطبيق TECH VISION DZ',
  en: 'TECH VISION DZ App Privacy Policy',
  fr: 'Politique de confidentialité de l’application TECH VISION DZ',
  ru: 'Политика конфиденциальности приложения TECH VISION DZ',
}

const META_TITLE: Record<Language, string> = {
  ar: 'سياسة خصوصية التطبيق',
  en: 'App Privacy Policy',
  fr: 'Confidentialité de l’application',
  ru: 'Конфиденциальность приложения',
}

const TOC_LABEL: Record<Language, string> = {
  ar: 'محتويات السياسة',
  en: 'Policy contents',
  fr: 'Sommaire de la politique',
  ru: 'Содержание политики',
}

const CONTENTS_LABEL: Record<Language, string> = {
  ar: 'المحتويات',
  en: 'Contents',
  fr: 'Sommaire',
  ru: 'Содержание',
}

const APP_PRIVACY_PATH = '/app/privacy'
const CONTACT_EMAIL = 'privacy@techvisiondz.com'
const LAST_UPDATED_AR = '6 ديسمبر 2026'
const LAST_UPDATED_EN = 'December 6, 2026'

const SECTIONS = [
  { id: 'scope', ar: 'نطاق السياسة', en: 'Scope' },
  { id: 'device', ar: 'البيانات على جهازك', en: 'Data on your device' },
  { id: 'our-services', ar: 'البيانات المرسلة إلينا', en: 'Data sent to us' },
  { id: 'third-parties', ar: 'الجهات الخارجية', en: 'Third parties' },
  { id: 'permissions', ar: 'الأذونات', en: 'Permissions' },
  { id: 'notifications', ar: 'الإشعارات', en: 'Notifications' },
  { id: 'security', ar: 'الأمان', en: 'Security' },
  { id: 'updates', ar: 'تحديثات التطبيق', en: 'App updates' },
  { id: 'retention', ar: 'الاحتفاظ والحذف', en: 'Retention and deletion' },
  { id: 'choices', ar: 'خياراتك', en: 'Your choices' },
  { id: 'contact', ar: 'التواصل', en: 'Contact' },
]

function AppPolicyAr() {
  return (
    <>
      <section id="scope">
        <h2>نطاق هذه السياسة</h2>
        <p>
          تنطبق هذه السياسة على تطبيق TECH VISION DZ لأندرويد فقط (اسم الحزمة{' '}
          <code dir="ltr">{appRelease.packageName}</code>، الإصدار{' '}
          {appRelease.version}، رقم النسخة {appRelease.versionCode}، الحد الأدنى{' '}
          {appRelease.minAndroid} / API {appRelease.minSdk}). المطوّر الرسمي هو
          TECH VISION DZ، وقد أُعدّت هذه السياسة بالاعتماد على الشيفرة المصدرية
          لهذا الإصدار.
        </p>
        <p>
          لا تنطبق هذه السياسة على موقع TECH VISION DZ الإلكتروني، الذي له سياسة
          خصوصية منفصلة، ولا على أي منتج أو تطبيق آخر. قد تتغير الممارسات في
          إصدارات لاحقة، وسنحدّث هذه الصفحة عند الحاجة.
        </p>
      </section>

      <section id="device">
        <h2>البيانات المحفوظة على جهازك</h2>
        <p>
          يعمل جزء من التطبيق محليًا على جهازك دون إرسال بيانات إضافية. يحفظ
          التطبيق ما يلي داخل تخزين خاص به:
        </p>
        <ul>
          <li>
            إعدادات المظهر واللغة في SharedPreferences باسم{' '}
            <code dir="ltr">techvision_settings_prefs</code>: الوضع (فاتح أو داكن
            أو حسب النظام) ولغة الواجهة (العربية أو الإنجليزية أو الفرنسية أو
            الروسية).
          </li>
          <li>
            تفضيلات الإشعارات: المفتاح الرئيسي، ومفاتيح قنوات الأخبار والإعلانات
            والتنبيهات العاجلة، وما إذا كان التطبيق قد طلب إذن الإشعارات من قبل.
          </li>
          <li>
            رمز تسجيل Firebase Cloud Messaging (FCM) الخاص بالجهاز، ويُعرض داخل
            شاشة الإشعارات في الإعدادات.
          </li>
          <li>
            جلسة Supabase، التي يحفظها SDK الخاص بـ Supabase في SharedPreferences
            على الجهاز لتبقى مسجّل الدخول بين عمليات تشغيل التطبيق.
          </li>
        </ul>
        <p>
          لا يحفظ التطبيق نسخة دائمة من المقالات في قاعدة بيانات محلية، ولا يحتفظ
          بسجل للصفحات أو المقالات التي فتحتها. كما أن النسخ الاحتياطي ونقل
          البيانات إلى جهاز جديد معطّلان في التطبيق، فلا تُنقل بيانات التطبيق أو
          جلسة الدخول عبر النسخ الاحتياطي السحابي أو نقل الجهاز.
        </p>
      </section>

      <section id="our-services">
        <h2>البيانات المرسلة إلى خدمات TECH VISION DZ</h2>
        <p>
          يمكنك تصفح المقالات والبحث والأقسام والمؤلفين والوسوم ودليل المصادر دون
          إنشاء حساب. عند التصفح تُرسل طلبات المحتوى إلى مشروع Supabase الخاص بـ
          TECH VISION DZ، وتشمل الطلب نفسه ومعايير البحث أو التصنيف التي اخترتها.
          وتتلقى الخوادم بطبيعة الحال بيانات تقنية عن الطلب، مثل عنوان IP ووقت
          الطلب، وذلك لتقديم الاستجابة.
        </p>
        <p>
          الحساب اختياري، ويُنشأ بالبريد الإلكتروني وكلمة المرور عبر خدمة المصادقة
          في Supabase. عند إنشاء حساب أو تسجيل الدخول، يعالج Supabase معرّف
          الحساب والبريد الإلكتروني وبيانات الجلسة اللازمة للمصادقة. وإذا توفّر
          ملف شخصي، قد يعرض التطبيق الاسم المعروض والصورة الرمزية وتاريخ إنشاء
          الحساب. تُدار كلمة المرور بواسطة Supabase Auth، ولا يحتفظ التطبيق بها،
          ويمكنك طلب إعادة تعيينها عبر البريد الإلكتروني.
        </p>
        <p>
          عند حفظ مقال، يُخزَّن معرّف المستخدم ومعرّف المقال في جدول{' '}
          <code dir="ltr">saved_articles</code> في قاعدة بياناتنا لمزامنة المقالات
          المحفوظة مع حسابك. لا تُحفظ المقالات نفسها في حسابك؛ بل تُحفظ الإشارة
          إلى المقال.
        </p>
        <p>
          لا نبيع بياناتك الشخصية، ولا نستخدمها للإعلانات، ولا نستخدمها لبناء
          ملفات تعريف إعلانية.
        </p>
      </section>

      <section id="third-parties">
        <h2>الجهات الخارجية</h2>
        <p>
          يستخدم التطبيق خدمة واحدة من طرف ثالث لتوصيل الإشعارات: Firebase Cloud
          Messaging من Google. وعند السماح بالإشعارات، تنشئ مكتبة Firebase معرّف
          تسجيل للجهاز لدى Google لتوصيل الإشعار، ويُحفظ هذا المعرّف محليًا على
          جهازك. لا نحتفظ بهذا المعرّف في قاعدة بياناتنا ولا نربطه بحسابك،
          وتُعالج Google بيانات توصيل الإشعار وفق سياساتها الخاصة.
        </p>
        <p>
          تُحمَّل صور المقالات عبر مكتبة Coil من روابط HTTPS تابعة لتخزين المشروع،
          وتُفتح روابط الفيديو وتنزيل البرامج في المتصفح أو التطبيق المناسب خارج
          التطبيق. كما يفتح التطبيق صفحات المصادر التقنية وروابط المقالات المنشورة
          على <code dir="ltr">techvisiondz.com/article/</code>؛ وتُفتح روابط
          المقالات داخله دون الاحتفاظ بسجل لما فتحته.
        </p>
        <p>
          عند فتح رابط خارج التطبيق، يتلقى الموقع أو التطبيق المستقبل بيانات تقنية
          عن الطلب، مثل عنوان IP ووقت الطلب، وفق سياساته الخاصة. لا نتحكم في سجلات
          هذه الجهات أو مدة احتفاظها، ولا تحدد هذه السياسة ما تجمعه بشكل مستقل.
          وينطبق ذلك أيضًا على تنزيل ملف APK من صفحة الإصدارات الرسمية على GitHub.
        </p>
        <p>
          لا تتضمن الشيفرة المصدرية لهذا الإصدار حزم تحليلات أو إعلانات أو إبلاغ عن
          الأعطال أو شبكات اجتماعية، ولا نستخدم أي خدمة تتبّع داخل التطبيق.
        </p>
      </section>

      <section id="permissions">
        <h2>الأذونات</h2>
        <p>يعلن ملف manifest في التطبيق عن الأذونات التالية:</p>
        <ul>
          <li>
            <code dir="ltr">android.permission.INTERNET</code>: إذن عادي يمنحه
            النظام، ويُستخدم للاتصال بخادم TECH VISION DZ على Supabase وتحميل
            المقالات والصور.
          </li>
          <li>
            <code dir="ltr">android.permission.POST_NOTIFICATIONS</code>: إذن
            الإشعارات على Android 13 وما بعده. يطلبه التطبيق منك عند الحاجة، ولا
            يمكنه إظهار أي إشعار دون موافقتك، ويمكنك سحبه من إعدادات Android في
            أي وقت.
          </li>
          <li>
            <code dir="ltr">android.permission.REQUEST_INSTALL_PACKAGES</code>:
            يُعلن التطبيق هذا الإذن كجزء من عقد التحقق من سلامة الإصدار الموقّع
            الذي يفرضه بناء الإصدار الرسمي. لا يستخدمه التطبيق لتنزيل ملفات APK
            أو تثبيت تحديثات، ولا يتضمن أي أداة تحديث داخلية أو تثبيت صامت؛ فأنت
            من ينزّل التحديث ويثبّته من صفحة الإصدارات الرسمية.
          </li>
        </ul>
        <p>
          يعلن التطبيق أيضًا عن إمكانية رؤية معالج تثبيت الحزم في النظام{' '}
          (<code dir="ltr">&lt;queries&gt;</code>) ليتمكن من فتح حزمة APK محمّلة
          بواسطة المستخدم عبر المثبّت الرسمي، وذلك ليس إذنًا للوصول إلى بيانات.
        </p>
        <p>
          لا يعلن التطبيق عن أذونات الموقع الجغرافي أو الكاميرا أو الميكروفون أو
          جهات الاتصال أو الرسائل أو التخزين الخارجي، ولا يصل إلى ملفاتك أو صورك.
        </p>
      </section>

      <section id="notifications">
        <h2>الإشعارات</h2>
        <p>
          إذا سمحت بالإشعارات، ينشئ التطبيق ثلاث قنوات داخل نظام Android: الأخبار
          والمقالات، وإعلانات التطبيق والتحديثات، والتنبيهات التقنية العاجلة. ويمكنك
          تعطيل المفتاح الرئيسي أو أي قناة من شاشة الإشعارات داخل التطبيق أو من
          إعدادات Android، ويستمر التطبيق في العمل دونها.
        </p>
        <p>
          لا يتضمن الإشعار بيانات عن سلوكك داخل التطبيق، ويُعرض عنوان الإشعار
          ونصه فقط، ويفتح عند النقر عليه المقال أو الشاشة المرتبطة به.
        </p>
      </section>

      <section id="security">
        <h2>الأمان وخياراتك التقنية</h2>
        <p>
          تستخدم جميع اتصالات الشبكة HTTPS فقط، ويمنع التطبيق الاتصالات النصية غير
          المشفرة. ويتصل التطبيق مباشرة بمشروع Supabase الخاص بـ TECH VISION DZ
          (المصادقة وقاعدة البيانات والتخزين)، ولا يحمل إلا المفتاح العام القابل
          للنشر (anon / publishable)، ولا يُضمَّن مفتاح الخدمة السرّي في التطبيق.
          تُدار كلمات المرور بواسطة Supabase Auth ولا يحتفظ بها التطبيق، وتُحفظ
          جلسة الدخول في تخزين خاص بالتطبيق ومستبعد من النسخ الاحتياطي.
        </p>
        <p>
          نتخذ إجراءات معقولة لحماية البيانات، لكن لا يمكن لأي نظام أن يضمن أمانًا
          مطلقًا. احتفظ بكلمة مرور قوية ولا تشاركها، ولا تثبّت نسخًا معدّلة من
          التطبيق.
        </p>
      </section>

      <section id="updates">
        <h2>تحديثات التطبيق</h2>
        <p>
          أُزيلت أداة التحديث الداخلية (Update Center) ومركز الثيمات (Themes Center)
          نهائيًا من التطبيق، ولم يعد فيه أي نظام لتحديث التطبيق تلقائيًا أو لتنزيل
          الثيمات. تُنشر الإصدارات الرسمية يدويًا عبر صفحة الإصدارات الرسمية على
          GitHub، وتتولى أنت تنزيل ملف APK وتثبيته.
        </p>
        <p>
          لا يفحص هذا الإصدار وجود تحديثات، ولا ينزّل ملفات APK، ولا يثبّت أي تحديث
          تلقائيًا أو بصمت. قبل التثبيت، تحقق من اسم الحزمة وبصمة SHA-256 المنشورة
          على موقعنا في صفحة التطبيق.
        </p>
      </section>

      <section id="retention">
        <h2>الاحتفاظ والحذف</h2>
        <p>
          تبقى البيانات المحلية على جهازك حتى تمسح بيانات التطبيق أو تزيله. قد يحذف
          نظام Android الملفات المؤقتة أو ذاكرة التخزين المؤقت في أي وقت. وبما أن
          النسخ الاحتياطي معطّل، لا يحتفظ Android بنسخة احتياطية من بيانات التطبيق
          أو جلسة الدخول.
        </p>
        <p>
          تبقى بيانات حسابك، مثل البريد الإلكتروني والملف الشخصي والمقالات
          المحفوظة، في قاعدة بياناتنا إلى أن تطلب حذفها. لا تتضمن نسخة التطبيق
          الحالية زرًا لحذف الحساب داخل التطبيق. لحذف حسابك والبيانات المرتبطة به،
          أرسل طلبًا من عنوان البريد الإلكتروني المسجّل إلى{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>، وقد نطلب تأكيدًا
          للتحقق من ملكية الحساب. ويمكنك أيضًا تسجيل الخروج وإزالة المقالات
          المحفوظة من داخل التطبيق.
        </p>
      </section>

      <section id="choices">
        <h2>خياراتك</h2>
        <ul>
          <li>استخدم التطبيق دون حساب إذا كنت لا تحتاج إلى حفظ المقالات.</li>
          <li>سجّل الخروج من حسابك في أي وقت من شاشة الحساب.</li>
          <li>أزل المقالات المحفوظة التي لم تعد تريد الاحتفاظ بها.</li>
          <li>
            امسح بيانات التطبيق أو أزله لحذف البيانات المحلية وجلسة الدخول من
            جهازك.
          </li>
          <li>عطّل الإشعارات أو أي قناة منها من إعدادات التطبيق أو Android.</li>
          <li>
            تجنّب فتح الروابط الخارجية إذا لم ترغب في مشاركة بيانات الطلب معها.
          </li>
          <li>
            لحذف حسابك أو لأسئلة الخصوصية، تواصل معنا على{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </li>
        </ul>
      </section>

      <section id="changes">
        <h2>التغييرات على هذه السياسة</h2>
        <p>
          قد نحدّث هذه السياسة عند تغيّر التطبيق أو ممارساتنا. سننشر النسخة
          المحدّثة على هذه الصفحة مع تاريخ التحديث. آخر تحديث: {LAST_UPDATED_AR}.
        </p>
      </section>

      <section id="contact">
        <h2>تواصل معنا</h2>
        <p>
          لأسئلة الخصوصية أو طلبات حذف الحساب:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. للاطلاع على
          التفاصيل الرسمية للإصدار الحالي، راجع{' '}
          <a href="/app">صفحة التطبيق</a>.
        </p>
      </section>
    </>
  )
}

function AppPolicyEn() {
  return (
    <>
      <section id="scope">
        <h2>Scope of This Policy</h2>
        <p>
          This policy applies only to the TECH VISION DZ Android app (package
          name <code dir="ltr">{appRelease.packageName}</code>, version{' '}
          {appRelease.version}, version code {appRelease.versionCode}, minimum{' '}
          {appRelease.minAndroid} / API {appRelease.minSdk}). The official
          developer is TECH VISION DZ. It was prepared from the source code of
          this release.
        </p>
        <p>
          It does not apply to the TECH VISION DZ website, which has its own
          privacy policy, or to any other product or app. Practices may change
          in later releases, and we will update this page when needed.
        </p>
      </section>

      <section id="device">
        <h2>Data Stored on Your Device</h2>
        <p>
          Part of the app works locally on your device without transmitting extra
          data. The app stores the following in its private storage:
        </p>
        <ul>
          <li>
            Appearance and language settings in the SharedPreferences file{' '}
            <code dir="ltr">techvision_settings_prefs</code>: the theme (light,
            dark, or system) and the interface language (Arabic, English, French,
            or Russian).
          </li>
          <li>
            Notification preferences: the master switch, the toggles for the
            news, announcements, and breaking-alert channels, and whether the app
            has already asked for the notification permission.
          </li>
          <li>
            The device's Firebase Cloud Messaging (FCM) registration token, which
            is shown on the notifications settings screen.
          </li>
          <li>
            Your Supabase session, which the Supabase SDK stores in
            SharedPreferences on the device so you stay signed in between app
            launches.
          </li>
        </ul>
        <p>
          The app does not keep a permanent copy of articles in a local database
          and keeps no history of the pages or articles you opened. Android backup
          and device transfer are also disabled for the app, so app data and the
          sign-in session are not copied through cloud backup or device transfer.
        </p>
      </section>

      <section id="our-services">
        <h2>Data Sent to TECH VISION DZ Services</h2>
        <p>
          You can browse articles, search, and view categories, authors, tags, and
          the sources directory without an account. Browsing sends content
          requests to the TECH VISION DZ Supabase project, including the request
          itself and the search or filter criteria you chose. Servers necessarily
          receive technical request data, such as your IP address and request
          time, in order to return a response.
        </p>
        <p>
          An account is optional and is created with an email address and password
          through Supabase authentication. When you create an account or sign in,
          Supabase processes your account identifier, email address, and the
          session data needed for authentication. When a profile is available, the
          app may display the display name, avatar, and account creation date. Your
          password is managed by Supabase Auth and is not stored by the app, and
          you can request a password reset by email.
        </p>
        <p>
          When you save an article, your user identifier and the article
          identifier are stored in the <code dir="ltr">saved_articles</code>{' '}
          table in our database so your saved articles stay in sync with your
          account. The article itself is not stored in your account; only the
          reference to it is saved.
        </p>
        <p>
          We do not sell your personal data, use it for advertising, or use it to
          build advertising profiles.
        </p>
      </section>

      <section id="third-parties">
        <h2>Third Parties</h2>
        <p>
          The app uses one third-party service to deliver notifications: Firebase
          Cloud Messaging from Google. If you allow notifications, the Firebase
          SDK creates a device registration identifier with Google to deliver
          them, and that identifier is stored locally on your device. We do not
          keep it in our database or link it to your account, and Google processes
          notification delivery data under its own policies.
        </p>
        <p>
          Article images are loaded through the Coil library from HTTPS URLs on
          our project storage. Video links and software downloads open in your
          browser or a suitable app outside the app. The app also opens technology
          source websites and article links published on{' '}
          <code dir="ltr">techvisiondz.com/article/</code>; article links open
          inside the app, which keeps no history of the pages you opened.
        </p>
        <p>
          When you open an external link, the destination site or app receives
          technical request data, such as your IP address and request time, under
          its own policies. We do not control these providers' logs or retention
          periods, and this policy does not define what they independently
          collect. This also applies when you download the APK from the official
          releases page on GitHub.
        </p>
        <p>
          The source code of this release contains no analytics, advertising,
          crash-reporting, or social network SDKs, and we use no in-app tracking
          service.
        </p>
      </section>

      <section id="permissions">
        <h2>Permissions</h2>
        <p>The app manifest declares the following permissions:</p>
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
          <li>
            <code dir="ltr">android.permission.REQUEST_INSTALL_PACKAGES</code>:
            declared as part of the signed-release integrity contract enforced by
            the official release build. The app does not use it to download APK
            files or install updates, and it contains no in-app updater or silent
            installation; you download and install updates yourself from the
            official releases page.
          </li>
        </ul>
        <p>
          The app also declares package-visibility for the system package
          installer (<code dir="ltr">&lt;queries&gt;</code>) so it can hand a
          user-downloaded APK to the official installer; that is not a permission
          to access data.
        </p>
        <p>
          The app does not declare permissions for location, camera, microphone,
          contacts, messages, or external storage, and it does not access your
          files or photos.
        </p>
      </section>

      <section id="notifications">
        <h2>Notifications</h2>
        <p>
          If you allow notifications, the app creates three Android channels: news
          and articles, app announcements and updates, and breaking technology
          alerts. You can turn off the master switch or any channel from the
          in-app notifications screen or Android settings, and the app keeps
          working without them.
        </p>
        <p>
          Notifications contain no information about your behaviour inside the
          app; they show a title and body only, and tapping one opens the related
          article or screen.
        </p>
      </section>

      <section id="security">
        <h2>Security and Technical Safeguards</h2>
        <p>
          All network communications use HTTPS only, and the app blocks
          unencrypted cleartext connections. The app communicates directly with
          the TECH VISION DZ Supabase project (authentication, database, and
          storage), carries only the publishable (anon) key, and never includes
          the secret service-role key. Passwords are managed by Supabase Auth and
          are not stored by the app, and the sign-in session is kept in
          app-private storage that is excluded from backup.
        </p>
        <p>
          We take reasonable measures to protect data, but no system can guarantee
          absolute security. Use a strong password, do not share it, and do not
          install modified builds of the app.
        </p>
      </section>

      <section id="updates">
        <h2>App Updates</h2>
        <p>
          The internal Update Center and Themes Center were permanently removed
          from the app, and it no longer contains an automatic update system or a
          theme marketplace. Official releases are published manually through the
          official releases page on GitHub, and you download and install the APK
          yourself.
        </p>
        <p>
          This release does not check for updates, does not download APK files,
          and never installs an update automatically or silently. Before
          installing, check the package name and the SHA-256 fingerprint published
          on our app page.
        </p>
      </section>

      <section id="retention">
        <h2>Retention and Deletion</h2>
        <p>
          Local data remains on your device until you clear the app's data or
          uninstall it. Android may delete temporary files or the app cache at any
          time. Because backup is disabled, Android does not keep a backup of app
          data or the sign-in session.
        </p>
        <p>
          Your account data, such as your email address, profile, and saved
          articles, remains in our database until you request deletion. The
          current app release does not include an in-app account deletion control.
          To delete your account and its associated data, send a request from the
          registered email address to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, and we may ask
          for confirmation to verify account ownership. You can also sign out and
          remove saved articles from inside the app.
        </p>
      </section>

      <section id="choices">
        <h2>Your Choices</h2>
        <ul>
          <li>Use the app without an account if you do not need saved articles.</li>
          <li>Sign out of your account at any time from the account screen.</li>
          <li>Remove saved articles that you no longer want to keep.</li>
          <li>
            Clear the app's data or uninstall it to delete local data and the
            sign-in session from your device.
          </li>
          <li>
            Turn notifications or any channel off in the app or Android settings.
          </li>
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

      <section id="changes">
        <h2>Changes to This Policy</h2>
        <p>
          We may update this policy when the app or our practices change. We will
          publish the updated version on this page with its revision date. Last
          updated: {LAST_UPDATED_EN}.
        </p>
      </section>

      <section id="contact">
        <h2>Contact Us</h2>
        <p>
          For privacy questions or account deletion requests:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. For the official
          details of the current release, see the <a href="/app">app page</a>.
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
  const isRtl = isArabic
  const languageSections =
    language === 'fr' ? appPrivacyFr : language === 'ru' ? appPrivacyRu : null
  const tocSections = languageSections
    ? languageSections.map((section) => ({ id: section.id, label: section.title }))
    : SECTIONS.map((section) => ({
        id: section.id,
        label: isArabic ? section.ar : section.en,
      }))

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: META_TITLE[language],
    description: `TECH VISION DZ Android app privacy policy (${appRelease.version}, version code ${appRelease.versionCode}): local data, Supabase authentication, permissions, notifications, manual updates, and data deletion.`,
    canonicalPath: APP_PRIVACY_PATH,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isArabic ? 'الرئيسية' : 'Home', path: '/' },
        { name: isArabic ? 'التطبيق' : 'App', path: '/app' },
        { name: HEADING[language], path: APP_PRIVACY_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-policy-page">
      <Container>
        <article
          className="static-page app-policy"
          lang={language}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <nav
            className="app-policy__switch"
            aria-label={
              isArabic
                ? 'اختيار لغة سياسة الخصوصية'
                : 'Choose privacy policy language'
            }
          >
            {(Object.keys(LANGUAGE_LABEL) as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                className="app-policy__lang-button"
                lang={code}
                aria-pressed={language === code}
                onClick={() => setLanguage(code)}
              >
                {LANGUAGE_LABEL[code]}
              </button>
            ))}
          </nav>

          <h1 ref={headingRef} tabIndex={-1}>
            {HEADING[language]}
          </h1>
          <p className="app-policy__version">
            {isArabic
              ? `تنطبق على تطبيق TECH VISION DZ لأندرويد، الإصدار ${appRelease.version} (${appRelease.versionCode})، الحد الأدنى ${appRelease.minAndroid} / API ${appRelease.minSdk}.`
              : `Applies to the TECH VISION DZ Android app, version ${appRelease.version} (${appRelease.versionCode}), minimum ${appRelease.minAndroid} / API ${appRelease.minSdk}.`}
          </p>

          <nav className="app-policy__toc" aria-label={TOC_LABEL[language]}>
            <h2 className="app-policy__toc-title">{CONTENTS_LABEL[language]}</h2>
            <ol>
              {tocSections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.label}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="static-page__body app-policy__body">
            {language === 'ar' ? (
              <AppPolicyAr />
            ) : language === 'en' ? (
              <AppPolicyEn />
            ) : (
              <PolicySectionList sections={languageSections ?? appPrivacyFr} />
            )}
          </div>

          <p className="app-policy__version">
            <a href="/app/terms">
              {language === 'ar'
                ? 'شروط استخدام تطبيق TECH VISION DZ'
                : language === 'en'
                  ? 'TECH VISION DZ App Terms of Service'
                  : language === 'fr'
                    ? 'Conditions d’utilisation de l’application TECH VISION DZ'
                    : 'Условия использования приложения TECH VISION DZ'}
            </a>
          </p>
        </article>
      </Container>
    </div>
  )
}
