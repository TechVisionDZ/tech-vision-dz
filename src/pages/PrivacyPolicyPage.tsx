import { Link, useSearchParams } from 'react-router-dom'
import { StaticPage } from '../components/StaticPage'
import { usePageMeta } from '../lib/usePageMeta'

// Privacy policy page. Arabic is the primary language and is rendered when no
// `?lang=` parameter is present, matching the query-parameter convention used
// by the home and search pages. English is served on `?lang=en`.
//
// Every factual statement below is limited to what the website source code and
// database schema actually implement. Legal/operational details that were not
// verified (controller identity, address, retention periods, a defined
// deletion/rights process, consent requirements, and any compliance claim) are
// deliberately omitted. This website policy intentionally does not describe the
// separate Android app.
function PolicyContentAr() {
  return (
    <>
      <section>
        <h2>مقدمة</h2>
        <p>
          موقع TECH VISION DZ منصة إخبارية متخصصة في التكنولوجيا والذكاء
          الاصطناعي. توضّح هذه السياسة كيفية تعامل الموقع مع المعلومات عند
          استخدامك له.
        </p>
      </section>

      <section>
        <h2>نطاق هذه السياسة</h2>
        <p>
          تنطبق هذه السياسة على موقع TECH VISION DZ على الويب فقط.
        </p>
      </section>

      <section>
        <h2>التطبيق على أندرويد</h2>
        <p>
          تطبيق TECH VISION DZ لأندرويد منتج مستقل يُوزَّع عبر قناة الإصدارات
          الخاصة به. لا تصف هذه السياسة الخاصة بالموقع كيفية تعامل التطبيق مع
          البيانات، ولا تغطّي ممارسات التطبيق.
        </p>
      </section>

      <section>
        <h2>المعلومات التي نجمعها</h2>
        <p>المعلومات التي تقدّمها لنا:</p>
        <ul>
          <li>بريدك الإلكتروني عند الاشتراك في النشرة البريدية.</li>
          <li>
            الاسم والبريد الإلكتروني والموضوع ونص الرسالة عند استخدام نموذج
            الاتصال.
          </li>
          <li>
            بريدك الإلكتروني وكلمة المرور عند إنشاء حساب (تتولّى Supabase Auth
            إدارة كلمة المرور)، مع اسم ظاهر اختياري وصورة ملف شخصي اختيارية.
          </li>
          <li>
            المقالات التي تحفظها، والتعليقات التي تنشرها، والرسائل التي ترسلها
            في الدردشة عند تسجيل الدخول.
          </li>
        </ul>
        <p>
          لا يجمع الموقع أي معرّف تحليلي تلقائيًا: لا معرّف زائر عشوائي، ولا
          رمز دولة، ولا احتساب لمشاهدات المقالات. أُزيلت أدوات القياس من
          الواجهة بالكامل، ولم يبقَ في المتصفح أي معرّف تتبّع. تبقى في قاعدة
          البيانات إحصاءات تاريخية مجمّعة أُنشئت قبل الإزالة؛ ولا يصل إلى
          المتصفح منها إلا الأرقام المجمّعة داخل لوحة الإدارة، دون أي صف خام
          ودون أي معرّف زائر.
        </p>
      </section>

      <section>
        <h2>كيف نستخدم المعلومات</h2>
        <ul>
          <li>إنشاء حسابك وإدارته وتسجيل دخولك.</li>
          <li>نشر تعليقاتك ورسائل الدردشة التي ترسلها.</li>
          <li>إرسال النشرة البريدية التي طلبتها.</li>
          <li>الردّ على رسائلك الواردة عبر نموذج الاتصال.</li>
        </ul>
      </section>

      <section>
        <h2>التخزين في متصفحك</h2>
        <p>
          يستخدم الموقع التخزين المحلي (localStorage) وتخزين الجلسة
          (sessionStorage) في متصفحك لأغراض محدّدة:
        </p>
        <ul>
          <li>تفضيل السمة (الوضع الفاتح أو الداكن).</li>
          <li>
            طوابع زمنية لمنع تكرار الإرسال في الاشتراك بالنشرة البريدية ونموذج
            الاتصال.
          </li>
          <li>ذاكرة مؤقتة لمواقيت الصلاة.</li>
          <li>
            بيانات جلسة الدخول التي يحفظها Supabase Auth بعد تسجيل الدخول، حتى
            تبقى مسجّلاً عند التنقل بين الصفحات.
          </li>
        </ul>
      </section>

      <section>
        <h2>خدمات وموفّرو الطرف الثالث</h2>
        <p>يتعامل الموقع مع خدمات خارجية تشمل:</p>
        <ul>
          <li>
            Supabase: قاعدة البيانات والمصادقة والتخزين والاتصال المباشر
            (الدردشة).
          </li>
          <li>Cloudflare: الاستضافة وتقديم صفحات الموقع.</li>
          <li>Resend: إرسال رسائل النشرة البريدية.</li>
          <li>Aladhan: مواقيت الصلاة.</li>
          <li>
            خدمات الفيديو والتواصل الاجتماعي المضمّنة (يوتيوب، فيسبوك، إكس،
            إنستغرام، تيك توك) عند تضمينها في مقال.
          </li>
        </ul>
        <p>
          لا يُحمَّل أي سكربت إعلاني أو تحليلي من طرف ثالث مع صفحات الموقع: لا
          إعلانات مدفوعة، ولا إشعارات دفع إعلانية، ولا أدوات تتبّع سلوكي. ولا
          تُحمَّل الخدمات المذكورة أعلاه إلا عند استخدام الميزة التي تحتاجها،
          وفق تطبيقاتها وسياساتها الخاصة.
        </p>
        <p>
          الخطوط والأنماط تُقدَّم من خادم الموقع نفسه، فلا يتصل متصفحك بأي مزوّد
          خطوط خارجي.
        </p>
        <p>
          المحتوى المضمّن من يوتيوب وفيسبوك وإكس وإنستغرام وتيك توك لا يُحمَّل
          تلقائيًا: يظهر مكانه بديل محلي، ولا يتصل متصفحك بخوادم المنصة إلا بعد
          ضغطك زر «تحميل المحتوى المضمّن». عندها فقط تتلقى المنصة طلب التحميل،
          وقد تطّلع على عنوان IP الخاص بك وبيانات المتصفح المعتادة. وتوفّر
          النسخة النصية رابطًا مباشرًا لمشاهدة المنشور الأصلي دون تحميل أي
          إطار.
        </p>
        <p>
          مواقيت الصلاة تُجلَب من خدمة Aladhan. يستخدم الطلب إحداثيات ثابتة
          مضبوطة في الموقع نفسه (مدينة البليدة)، ولا يقرأ موقعك الجغرافي من
          جهازك ولا يطلب منك إذن الوصول إلى الموقع. يُرسَل الطلب من متصفحك
          مباشرة إلى خادم Aladhan، الذي قد يطّلع على عنوان IP الخاص بك وعلى
          بيانات الطلب المعتادة مثل وقت الطلب ونوع المتصفح. الغرض من الطلب
          واحد فقط: جلب مواقيت الصلاة لليوم المعروض. تُحفظ المواقيت المستلمة
          في متصفحك لليوم نفسه، فلا يتكرر الطلب عادةً أكثر من مرة واحدة في
          اليوم. ولا يوفّر الموقع خيارًا لتعطيل هذا الطلب.
        </p>
      </section>

      <section>
        <h2>مشاركة المعلومات</h2>
        <p>
          لتشغيل الموقع ووظائفه، قد تُعالَج بعض المعلومات بواسطة مزوّدي الخدمات
          المذكورين أعلاه، وفق تطبيقاتهم وسياساتهم الخاصة.
        </p>
      </section>

      <section>
        <h2>أمان المعلومات</h2>
        <p>
          يُقدَّم الموقع عبر HTTPS، ويطبّق سياسة أمان للمحتوى (CSP)، وسياسة
          أذونات تمنع الوصول إلى الكاميرا والميكروفون والموقع الجغرافي والدفع
          ومنفذ USB. تُدار كلمات المرور عبر Supabase Auth ولا تُحفظ في شيفرة
          واجهة الموقع.
        </p>
      </section>

      <section>
        <h2>خياراتك</h2>
        <ul>
          <li>إلغاء الاشتراك في النشرة البريدية عبر رابط الإلغاء.</li>
          <li>تعديل الاسم الظاهر والصورة الشخصية من صفحة الحساب.</li>
          <li>حفظ المقالات أو إزالتها.</li>
          <li>
            تعديل رسائلك في الدردشة، أو حذفها من الدردشة (الرسالة المحذوفة
            تُخفى، ويبقى سجلّها في قاعدة البيانات موسومًا بالحذف).
          </li>
          <li>تسجيل الخروج من حسابك.</li>
        </ul>
        <p>
          لا يوفّر الموقع حاليًا حذفًا ذاتيًا كاملاً للحساب من داخل الواجهة.
        </p>
      </section>

      <section>
        <h2>التواصل معنا</h2>
        <p>
          <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
        </p>
      </section>
    </>
  )
}

function PolicyContentEn() {
  return (
    <>
      <section>
        <h2>Introduction</h2>
        <p>
          TECH VISION DZ is a news platform focused on technology and
          artificial intelligence. This policy explains how this website
          handles information when you use it.
        </p>
      </section>

      <section>
        <h2>Scope of This Policy</h2>
        <p>This policy applies only to the TECH VISION DZ website.</p>
      </section>

      <section>
        <h2>The Android App</h2>
        <p>
          The TECH VISION DZ Android app is a separate product distributed
          through its own release channel. This website policy does not describe
          how the app handles data, and it does not cover the app's data
          practices.
        </p>
      </section>

      <section>
        <h2>Information We Collect</h2>
        <p>Information you provide:</p>
        <ul>
          <li>Your email address when you subscribe to the newsletter.</li>
          <li>
            Your name, email address, subject and message when you use the
            contact form.
          </li>
          <li>
            Your email address and password when you create an account
            (Supabase Auth manages the password), plus an optional display name
            and an optional profile picture.
          </li>
          <li>
            Articles you save, comments you post, and chat messages you send
            while signed in.
          </li>
        </ul>
        <p>
          The website collects no automatic analytics identifier: no random
          visitor identifier, no country code and no article-view counting. The
          measurement tools were removed from the front end entirely, and no
          tracking identifier is left in your browser. Aggregated historical
          statistics created before their removal remain in the database; only
          aggregate numbers inside the admin dashboard ever reach a browser,
          never a raw row and never a visitor identifier.
        </p>
      </section>

      <section>
        <h2>How We Use Information</h2>
        <ul>
          <li>To create and manage your account and sign you in.</li>
          <li>To publish the comments and chat messages you submit.</li>
          <li>To send the newsletter you requested.</li>
          <li>To reply to your messages sent through the contact form.</li>
        </ul>
      </section>

      <section>
        <h2>Storage in Your Browser</h2>
        <p>
          The website uses your browser's local storage (localStorage) and
          session storage (sessionStorage) for specific purposes:
        </p>
        <ul>
          <li>Your theme preference (light or dark mode).</li>
          <li>
            Timestamps that prevent repeated submissions in the newsletter
            subscription and the contact form.
          </li>
          <li>A cache of prayer times.</li>
          <li>
            Your sign-in session, which Supabase Auth stores after you log in so
            you stay signed in while navigating.
          </li>
        </ul>
      </section>

      <section>
        <h2>Third-Party Services</h2>
        <p>The website works with external services that include:</p>
        <ul>
          <li>
            Supabase: database, authentication, storage and realtime (chat).
          </li>
          <li>Cloudflare: hosting and serving the website's pages.</li>
          <li>Resend: sending newsletter emails.</li>
          <li>Aladhan: prayer times.</li>
          <li>
            Embedded video and social media providers (YouTube, Facebook, X,
            Instagram, TikTok) when an article embeds them.
          </li>
        </ul>
        <p>
          No third-party advertising or analytics script loads with the site's
          pages: there are no paid ads, no advertising push notifications and no
          behaviour-tracking tools. The services listed above load only when the
          feature that needs them is used, under their own implementations and
          policies.
        </p>
        <p>
          Fonts and styles are served by this website's own server, so your
          browser never contacts an external font provider.
        </p>
        <p>
          Embedded YouTube, Facebook, X, Instagram and TikTok content does not
          load automatically: a local placeholder stands in for it, and your
          browser only contacts the platform after you press “Load embedded
          content”. Only then does the platform receive the request, and it may
          see your IP address and the usual browser information. A plain link to
          the original post is always available, and following it loads no
          frame at all.
        </p>
        <p>
          Prayer times come from the Aladhan service. The request uses fixed
          coordinates configured in the website itself (the city of Blida); it
          never reads your device's location and never asks you for location
          permission. Your browser sends the request directly to Aladhan's
          server, which may see your IP address and the usual request
          information, such as the request time and browser type. The request
          serves one purpose only: fetching the prayer times for the displayed
          day. The returned times are cached in your browser for that same day,
          so the request normally happens no more than once a day. The website
          does not offer a way to disable this request.
        </p>
      </section>

      <section>
        <h2>Sharing of Information</h2>
        <p>
          To operate the website and its features, some information may be
          processed by the service providers listed above, according to their
          own implementations and policies.
        </p>
      </section>

      <section>
        <h2>Information Security</h2>
        <p>
          The website is served over HTTPS, applies a Content-Security-Policy,
          and applies a permissions policy that denies access to the camera,
          microphone, location, payment and USB. Passwords are managed by
          Supabase Auth and are not stored in the website's front-end code.
        </p>
      </section>

      <section>
        <h2>Your Choices</h2>
        <ul>
          <li>Unsubscribe from the newsletter through the unsubscribe link.</li>
          <li>
            Edit your display name and profile picture from your account page.
          </li>
          <li>Save or remove articles.</li>
          <li>
            Edit your chat messages, or delete them from the chat (a deleted
            message is hidden, while its record stays in the database marked as
            deleted).
          </li>
          <li>Sign out of your account.</li>
        </ul>
        <p>
          The website does not currently offer full self-service account
          deletion from within the interface.
        </p>
      </section>

      <section>
        <h2>Contact Us</h2>
        <p>
          <a href="mailto:privacy@techvisiondz.com">privacy@techvisiondz.com</a>
        </p>
      </section>
    </>
  )
}

export function PrivacyPolicyPage() {
  const [searchParams] = useSearchParams()
  const isEnglish = searchParams.get('lang') === 'en'

  usePageMeta({
    title: isEnglish ? 'Privacy Policy' : 'سياسة الخصوصية',
    description: isEnglish
      ? 'How the TECH VISION DZ website handles information.'
      : 'سياسة الخصوصية لموقع TECH VISION DZ وكيفية تعامله مع المعلومات.',
    canonicalPath: '/privacy-policy',
    languageCode: isEnglish ? 'en' : 'ar',
  })

  return (
    <StaticPage title={isEnglish ? 'Privacy Policy' : 'سياسة الخصوصية'}>
      <nav
        className="language-switcher"
        aria-label={isEnglish ? 'Choose language' : 'اختر اللغة'}
      >
        {isEnglish ? (
          <>
            <Link className="language-switcher__item" to="/privacy-policy" lang="ar">
              العربية
            </Link>
            <span
              className="language-switcher__item is-current"
              aria-current="page"
            >
              English
            </span>
          </>
        ) : (
          <>
            <span
              className="language-switcher__item is-current"
              aria-current="page"
            >
              العربية
            </span>
            <Link
              className="language-switcher__item"
              to="/privacy-policy?lang=en"
              lang="en"
            >
              English
            </Link>
          </>
        )}
      </nav>

      {isEnglish ? <PolicyContentEn /> : <PolicyContentAr />}
    </StaticPage>
  )
}
