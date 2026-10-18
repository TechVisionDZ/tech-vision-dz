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
        <p>معلومات تُجمع تلقائيًا:</p>
        <ul>
          <li>
            معرّف عشوائي يُخزَّن في متصفحك، ويُستخدم لاحتساب الزيارات ومشاهدات
            المقالات.
          </li>
          <li>رمز الدولة (على مستوى الدولة فقط) عند احتساب الزيارة.</li>
        </ul>
        <p>
          تقتصر جداول الإحصاءات الخاصة بنا على المعرّف العشوائي ورمز الدولة
          وتاريخ الزيارة (ومعرّف المقال ووقت المشاهدة في إحصاءات مشاهدات
          المقالات)؛ ولا تتضمّن عنوان IP ولا معرّف المتصفح (user agent) ولا
          المُحيل (referrer) ولا معرّف الحساب. يصف هذا الكلام جداول الإحصاءات
          الخاصة بنا فقط، ولا يصف ما قد تجمعه الخدمات الخارجية المذكورة أدناه
          أو تسجّله بشكل مستقل.
        </p>
      </section>

      <section>
        <h2>كيف نستخدم المعلومات</h2>
        <ul>
          <li>إنشاء حسابك وإدارته وتسجيل دخولك.</li>
          <li>نشر تعليقاتك ورسائل الدردشة التي ترسلها.</li>
          <li>إرسال النشرة البريدية التي طلبتها.</li>
          <li>الردّ على رسائلك الواردة عبر نموذج الاتصال.</li>
          <li>قياس إجمالي الزيارات ومدى رواج المقالات.</li>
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
          <li>المعرّف العشوائي المستخدم في إحصاءات الزيارات.</li>
          <li>
            طوابع زمنية لمنع تكرار الإرسال في الاشتراك بالنشرة البريدية ونموذج
            الاتصال.
          </li>
          <li>ذاكرة مؤقتة لمواقيت الصلاة.</li>
          <li>علامة يومية في تخزين الجلسة تحتوي على التاريخ فقط.</li>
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
          <li>Microsoft Clarity: أدوات تحليل السلوك.</li>
          <li>Adsterra: إعلانات على صفحات المقالات.</li>
          <li>Monetag: إشعارات دفع إعلانية (Push Notifications) عبر المتصفح.</li>
          <li>Google Fonts: الخطوط.</li>
          <li>Cloudflare: الاستضافة وتحديد رمز الدولة.</li>
          <li>Resend: إرسال رسائل النشرة البريدية.</li>
          <li>Aladhan: مواقيت الصلاة.</li>
          <li>
            خدمات الفيديو والتواصل الاجتماعي المضمّنة (يوتيوب، فيسبوك، إكس،
            إنستغرام، تيك توك) عند تضمينها في مقال.
          </li>
        </ul>
        <p>
          قد تعالج هذه الخدمات معلومات عند استخدامها أو تحميلها، وذلك وفق
          تطبيقاتها وسياساتها الخاصة. ويُحمَّل بعضها مباشرةً مع الصفحة، مثل سكربت
          تحليل السلوك Microsoft Clarity الذي يُحمَّل عند فتح الصفحات، وإعلانات
          Adsterra في صفحات المقالات. لا نحدّد بدقة كل ما تجمعه هذه الخدمات أو
          تسجّله.
        </p>
        <p>
          تُحمَّل خدمة Monetag مع صفحات الموقع لإرسال إشعارات دفع إعلانية عبر
          المتصفح. يمنع المتصفح إرسال أي إشعار قبل طلب إذنه، ولا تُرسَل هذه
          الإشعارات إلا إذا سمح المستخدم بإشعارات المتصفح؛ ويمكنه السماح أو
          الرفض ثم تغيير قراره لاحقًا من إعدادات المتصفح. تعالج Monetag
          المعلومات وفق ممارساتها وسياساتها الخاصة الموصوفة في
          <a href="https://monetag.com/privacy/">سياسة خصوصية Monetag</a>.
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
          لأي استفسار بخصوص هذه السياسة، يمكنك مراسلتنا على البريد الإلكتروني:
        </p>
        <p>
          <a href="mailto:contact@techvision.dz">contact@techvision.dz</a>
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
        <p>Information collected automatically:</p>
        <ul>
          <li>
            A random identifier stored in your browser, used to count visits and
            article views.
          </li>
          <li>A country code (country level only) when a visit is counted.</li>
        </ul>
        <p>
          Our own statistics tables record only the random identifier, the
          country code, and the visit date (and, for article-view statistics,
          the article identifier and view time). They do not include IP
          addresses, browser identifiers (user agent), referrers, or account
          identifiers. This statement covers our own statistics tables only; it
          does not describe what the external services listed below may collect
          or log independently.
        </p>
      </section>

      <section>
        <h2>How We Use Information</h2>
        <ul>
          <li>To create and manage your account and sign you in.</li>
          <li>To publish the comments and chat messages you submit.</li>
          <li>To send the newsletter you requested.</li>
          <li>To reply to your messages sent through the contact form.</li>
          <li>To measure overall visits and how popular articles are.</li>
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
          <li>The random identifier used for visit statistics.</li>
          <li>
            Timestamps that prevent repeated submissions in the newsletter
            subscription and the contact form.
          </li>
          <li>A cache of prayer times.</li>
          <li>A daily flag in session storage that contains only the date.</li>
        </ul>
      </section>

      <section>
        <h2>Third-Party Services</h2>
        <p>The website works with external services that include:</p>
        <ul>
          <li>
            Supabase: database, authentication, storage and realtime (chat).
          </li>
          <li>Microsoft Clarity: behaviour analytics tools.</li>
          <li>Adsterra: advertising on article pages.</li>
          <li>Monetag: advertising push notifications through the browser.</li>
          <li>Google Fonts: typography.</li>
          <li>Cloudflare: hosting and country-code detection.</li>
          <li>Resend: sending newsletter emails.</li>
          <li>Aladhan: prayer times.</li>
          <li>
            Embedded video and social media providers (YouTube, Facebook, X,
            Instagram, TikTok) when an article embeds them.
          </li>
        </ul>
        <p>
          These services may process information when they are used or loaded,
          according to their own implementations and policies. Some of them load
          directly with the page, such as the Microsoft Clarity
          behaviour-analytics script that loads when pages are opened, and
          Adsterra on article pages. We do not determine exactly what these
          services collect or log.
        </p>
        <p>
          The Monetag service loads with the website's pages to send
          advertising push notifications through the browser. The browser
          requires permission before any notification is sent, and
          notifications are delivered only if you allow browser notifications;
          you can allow or refuse them, and change that decision later in your
          browser settings. Monetag processes information under its own
          practices and policies, described in the
          <a href="https://monetag.com/privacy/">Monetag privacy policy</a>.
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
          For any question about this policy, you can email us at:
        </p>
        <p>
          <a href="mailto:contact@techvision.dz">contact@techvision.dz</a>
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
