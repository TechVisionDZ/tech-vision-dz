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
const GOOGLE_PRIVACY_URL = 'https://policies.google.com/privacy'
const LAST_UPDATED_AR = '15 ديسمبر 2026'
const LAST_UPDATED_EN = 'December 15, 2026'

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
  { id: 'changes', ar: 'التغييرات على هذه السياسة', en: 'Changes to this policy' },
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
          التطبيق للقراءة فقط: لا يحتوي على حسابات ولا تسجيل دخول، ولا يطلب كلمة
          مرور ولا ينشئ جلسة مستخدم. لا تنطبق هذه السياسة على موقع TECH VISION DZ
          الإلكتروني، الذي يحتفظ بحسابات المستخدمين وله سياسة خصوصية منفصلة، ولا
          على أي منتج أو تطبيق آخر. قد تتغير الممارسات في إصدارات لاحقة، وسنحدّث
          هذه الصفحة عند الحاجة.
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
        </ul>
        <p>
          لا يحفظ التطبيق أي جلسة دخول أو بيانات حساب أو كلمة مرور. وتدير مكتبة
          Firebase Cloud Messaging رمز تسجيل التثبيت في تخزينها الخاص، ولا يعرضه
          التطبيق ولا يرسله إلى خوادمنا.
        </p>
        <p>
          لا يحفظ التطبيق نسخة دائمة من المقالات في قاعدة بيانات محلية، ولا
          يحتفظ بسجل للصفحات أو المقالات التي فتحتها. كما أن النسخ الاحتياطي
          ونقل البيانات إلى جهاز جديد معطّلان في التطبيق، فلا تُنقل بيانات
          التطبيق عبر النسخ الاحتياطي السحابي أو نقل الجهاز.
        </p>
      </section>

      <section id="our-services">
        <h2>البيانات المرسلة إلى خدمات TECH VISION DZ</h2>
        <p>
          يمكنك تصفح المقالات المنشورة والبحث والأقسام والمؤلفين والوسوم دون
          إنشاء حساب. تُرسل طلبات القراءة فقط إلى مشروع Supabase الخاص بـ TECH
          VISION DZ عبر PostgREST، وتشمل الطلب نفسه ومعايير البحث أو التصنيف التي
          اخترتها. وتتلقى الخوادم بطبيعة الحال بيانات تقنية عن الطلب، مثل عنوان
          IP ووقت الطلب، وذلك لتقديم الاستجابة.
        </p>
        <p>
          تُحمَّل صور المقالات والوسائط المدعومة من مساحة التخزين العامة للمشروع
          (Supabase Storage) عبر روابط HTTPS.
        </p>
        <p>
          يستخدم التطبيق المفتاح العام القابل للنشر (anon) فقط، ولا يضمّن مفتاح
          الخدمة السرّي، ولا ينشئ جلسة مصادقة، ولا ينفّذ أي عملية كتابة خاصة
          بالمستخدم في قاعدة البيانات. لا توجد في التطبيق حسابات ولا ملفات
          شخصية ولا صور رمزية ولا طلبات حذف حساب، ولا حفظ للمقالات أو إشارات
          مرجعية، ولا تعليقات أو إعجابات أو تصويت أو أي تفاعل اجتماعي آخر.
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
          Messaging من Google. عند السماح بالإشعارات، يحصل التطبيق على رمز تسجيل
          خاص بهذا التثبيت، ويشترك في موضوع FCM العام <code dir="ltr">news</code>{' '}
          لتصل رسالة واحدة إلى كل المشتركين. يُحفظ الرمز على جهازك ولا يُرسل إلى
          أي خادم تابع لـ TECH VISION DZ، وتتلقى Firebase وGoogle الرمز وبيانات
          التوصيل كجزء من خدمة المراسلة، وتعالجهما وفق سياساتهما الخاصة.
        </p>
        <p>
          تُحمَّل صور المقالات عبر مكتبة Coil من روابط HTTPS تابعة لتخزين المشروع،
          وتُفتح روابط الفيديو وتنزيل البرامج في المتصفح أو التطبيق المناسب خارج
          التطبيق. كما يفتح التطبيق الروابط الخارجية والمقالات المنشورة على{' '}
          <code dir="ltr">techvisiondz.com/article/</code>؛ وتُفتح روابط المقالات
          داخله دون الاحتفاظ بسجل لما فتحته.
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
            <code dir="ltr">android.permission.ACCESS_NETWORK_STATE</code>:
            يسمح للتطبيق بمعرفة حالة الاتصال بالشبكة عند الحاجة، مثل التحقق من
            توفر الاتصال قبل تحميل المحتوى أو استلام الإشعارات.
          </li>
          <li>
            <code dir="ltr">android.permission.WAKE_LOCK</code>: يسمح للتطبيق
            بالحفاظ على تشغيل الجهاز لفترة قصيرة أثناء العمليات الخلفية، مثل
            معالجة إشعار وارد أو إكمال تنزيل.
          </li>
        </ul>
        <p>
          تتطلب مكتبة Firebase Cloud Messaging هذين الإذنين الأخيرين لعمل
          الإشعارات. لا يجمع أيٌّ منهما معلومات شخصية ولا يرسلها بشكل مستقل.
        </p>
        <p>
          لا يعلن التطبيق عن إذن تثبيت الحزم، ولا يتضمن أداة تثبيت APK داخلية أو
          نظام تحديث تلقائي. تحصل على تحديثات APK الرسمية من المصادر الرسمية
          وتثبّتها بنفسك عبر Android.
        </p>
        <p>
          لا يعلن التطبيق عن أذونات الموقع الجغرافي أو الكاميرا أو الميكروفون أو
          جهات الاتصال أو الرسائل أو التخزين الخارجي، ولا يصل إلى ملفاتك أو صورك.
        </p>
      </section>

      <section id="notifications">
        <h2>الإشعارات</h2>
        <p>
          الإشعارات اختيارية. عند أول تشغيل تسجّل مكتبة Firebase التثبيت لدى Google
          وتحصل على رمز تسجيل خاص بالجهاز، ويشترك التطبيق في موضوع FCM العام{' '}
          <code dir="ltr">news</code>. لا يُرسل الرمز إلى أي خادم تابع لـ TECH
          VISION DZ، بل تتلقاه Firebase وGoogle لتوصيل الرسائل. تتم معالجة هذه
          البيانات لدى Google وفق سياسة الخصوصية الخاصة بها:{' '}
          <a href={GOOGLE_PRIVACY_URL} target="_blank" rel="noopener noreferrer">
            policies.google.com/privacy
          </a>
          .
        </p>
        <p>
          على Android 13 وما بعده يطلب التطبيق إذن الإشعارات مرة واحدة، ويعمل
          بكامل وظائفه إذا رفضته. ينشئ التطبيق ثلاث قنوات محلية في نظام Android:
          الأخبار والمقالات، وإعلانات التطبيق والتحديثات، والتنبيهات التقنية
          العاجلة. ويمكنك تعطيل المفتاح الرئيسي أو أي قناة من شاشة الإشعارات داخل
          التطبيق أو من إعدادات Android، ويستمر التطبيق في العمل دونها.
        </p>
        <p>
          لا يتضمن الإشعار بيانات عن سلوكك داخل التطبيق، ويُعرض عنوان الإشعار
          ونصه فقط، ويفتح عند النقر عليه المقال أو الشاشة المرتبطة به، ولا يحتفظ
          التطبيق بمحتوى الإشعارات.
        </p>
      </section>

      <section id="security">
        <h2>الأمان وخياراتك التقنية</h2>
        <p>
          تستخدم جميع اتصالات الشبكة HTTPS فقط، ويمنع التطبيق الاتصالات النصية غير
          المشفرة. ويتصل التطبيق مباشرة بمشروع Supabase الخاص بـ TECH VISION DZ
          لقراءة المحتوى العام، ولا يحمل إلا المفتاح العام القابل للنشر (anon /
          publishable)، ولا يُضمَّن مفتاح الخدمة السرّي في التطبيق. لا ينشئ
          التطبيق جلسة دخول ولا يكتب أي بيانات في قاعدة البيانات.
        </p>
        <p>
          نتخذ إجراءات معقولة لحماية البيانات، لكن لا يمكن لأي نظام أن يضمن أمانًا
          مطلقًا. لا تثبّت نسخًا معدّلة من التطبيق، وتحقق من بصمة SHA-256 المنشورة
          قبل التثبيت.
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
          النسخ الاحتياطي معطّل، لا يحتفظ Android بنسخة احتياطية من بيانات التطبيق.
        </p>
        <p>
          لا ينشئ التطبيق حسابًا ولا يخزّن بيانات شخصية على خوادمنا، لذلك لا توجد
          في التطبيق بيانات حساب يمكن حذفها. حساب موقع TECH VISION DZ منفصل عن
          التطبيق، ويمكن إدارته أو حذفه من الموقع وفق سياسة خصوصية الموقع. لمسح كل
          البيانات المحلية، امسح بيانات التطبيق أو أزله.
        </p>
      </section>

      <section id="choices">
        <h2>خياراتك</h2>
        <ul>
          <li>استخدم التطبيق مباشرة، فهو لا يحتاج إلى حساب ولا تسجيل دخول.</li>
          <li>عطّل الإشعارات أو أي قناة منها من إعدادات التطبيق أو Android.</li>
          <li>غيّر اللغة أو السمة من إعدادات التطبيق في أي وقت.</li>
          <li>امسح بيانات التطبيق أو أزله لحذف البيانات المحلية من جهازك.</li>
          <li>
            تجنّب فتح الروابط الخارجية إذا لم ترغب في مشاركة بيانات الطلب معها.
          </li>
          <li>
            راجع سياسة خصوصية Google لمعرفة كيف تعالج Firebase بيانات الإشعارات.
          </li>
          <li>
            لأسئلة الخصوصية، تواصل معنا على{' '}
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
          لأسئلة الخصوصية أو الاستفسارات حول هذه السياسة:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. للاطلاع على
          التفاصيل الرسمية للإصدار الحالي، راجع <a href="/app">صفحة التطبيق</a>.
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
          The app is read-only: it has no accounts and no sign-in, never asks for
          a password, and creates no user session. This policy does not apply to
          the TECH VISION DZ website, which keeps user accounts and has its own
          privacy policy, or to any other product or app. Practices may change in
          later releases, and we will update this page when needed.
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
        </ul>
        <p>
          The app stores no sign-in session, account data, or password. The
          Firebase Cloud Messaging library manages the installation registration
          token in its own storage; the app does not display it and does not send
          it to our servers.
        </p>
        <p>
          The app does not keep a permanent copy of articles in a local database
          and keeps no history of the pages or articles you opened. Android backup
          and device transfer are also disabled for the app, so app data is not
          copied through cloud backup or device transfer.
        </p>
      </section>

      <section id="our-services">
        <h2>Data Sent to TECH VISION DZ Services</h2>
        <p>
          You can browse published articles, search, and view categories, authors,
          and tags without an account. Read-only content requests go to the TECH
          VISION DZ Supabase project through PostgREST, including the request
          itself and the search or filter criteria you chose. Servers necessarily
          receive technical request data, such as your IP address and request
          time, in order to return a response.
        </p>
        <p>
          Article images and supported media are loaded from the project's public
          storage (Supabase Storage) over HTTPS URLs.
        </p>
        <p>
          The app uses only the public publishable (anon) key, never includes the
          secret service-role key, creates no authentication session, and performs
          no user-specific write operation in the database. The app has no
          accounts, profiles, avatars, or account deletion requests, no saved
          articles or bookmarks, and no comments, likes, polls, voting, or other
          social interaction.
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
          Cloud Messaging from Google. If you allow notifications, the app
          obtains a registration token for this installation and subscribes to
          the public FCM topic <code dir="ltr">news</code>, so that one message
          reaches every subscriber. The token stays on your device and is not sent
          to any TECH VISION DZ server. Firebase and Google receive the token and
          delivery data as part of the messaging service and process them under
          their own policies.
        </p>
        <p>
          Article images are loaded through the Coil library from HTTPS URLs on
          our project storage. Video links and software downloads open in your
          browser or a suitable app outside the app. The app also opens external
          links and articles published on{' '}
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
            <code dir="ltr">android.permission.ACCESS_NETWORK_STATE</code>:
            lets the app know the network connection state when needed, such as
            checking connectivity before loading content or receiving
            notifications.
          </li>
          <li>
            <code dir="ltr">android.permission.WAKE_LOCK</code>: lets the app
            keep the device awake briefly during background work, such as
            handling an incoming notification or finishing a download.
          </li>
        </ul>
        <p>
          The Firebase Cloud Messaging library requires these last two
          permissions for notifications to work. Neither permission collects or
          transmits personal information on its own.
        </p>
        <p>
          The app does not declare the package-install permission and contains no
          in-app APK installer or automatic APK update mechanism. You obtain the
          official APK updates from the official release sources and install them
          yourself through Android.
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
          Notifications are optional. On first run, the Firebase library registers
          this installation with Google and receives a device-specific
          registration token, and the app subscribes to the public FCM topic{' '}
          <code dir="ltr">news</code>. The token is not sent to any TECH VISION DZ
          server; Firebase and Google receive it to route messages. Google
          processes this data under its own privacy policy:{' '}
          <a href={GOOGLE_PRIVACY_URL} target="_blank" rel="noopener noreferrer">
            policies.google.com/privacy
          </a>
          .
        </p>
        <p>
          On Android 13 and later, the app asks once for the notification
          permission, and it works fully if you refuse it. The app creates three
          local Android channels: news and articles, app announcements and
          updates, and breaking technology alerts. You can turn off the master
          switch or any channel from the in-app notifications screen or Android
          settings, and the app keeps working without them.
        </p>
        <p>
          Notifications contain no information about your behaviour inside the
          app; they show a title and body only, and tapping one opens the related
          article or screen. The app does not store notification content.
        </p>
      </section>

      <section id="security">
        <h2>Security and Technical Safeguards</h2>
        <p>
          All network communications use HTTPS only, and the app blocks
          unencrypted cleartext connections. The app reads public content
          directly from the TECH VISION DZ Supabase project, carries only the
          publishable (anon) key, and never includes the secret service-role key.
          It creates no sign-in session and writes no data to the database.
        </p>
        <p>
          We take reasonable measures to protect data, but no system can guarantee
          absolute security. Do not install modified builds of the app, and check
          the published SHA-256 fingerprint before you install.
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
          data.
        </p>
        <p>
          The app creates no account and stores no personal data on our servers,
          so there is no app account data to delete. A TECH VISION DZ website
          account is separate from the app and can be managed or deleted on the
          website under the website privacy policy. To erase all local data, clear
          the app's data or uninstall the app.
        </p>
      </section>

      <section id="choices">
        <h2>Your Choices</h2>
        <ul>
          <li>Use the app directly; it needs no account and no sign-in.</li>
          <li>
            Turn notifications or any channel off in the app or Android settings.
          </li>
          <li>Change the language or theme in the app settings at any time.</li>
          <li>Clear the app's data or uninstall it to delete local data.</li>
          <li>
            Avoid opening external links if you do not want to share request data
            with those providers.
          </li>
          <li>
            Read Google's privacy policy to see how Firebase processes
            notification data.
          </li>
          <li>
            For privacy questions, contact us at{' '}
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
          For privacy questions or questions about this policy:{' '}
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
    description: `TECH VISION DZ Android app privacy policy (${appRelease.version}, version code ${appRelease.versionCode}): read-only browsing, public Supabase reads, local settings, permissions, Firebase notifications, and app updates.`,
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
