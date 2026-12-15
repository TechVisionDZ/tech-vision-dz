import { useEffect, useRef, useState } from 'react'
import { Container } from '../components/Container'
import { noorRelease } from '../lib/noor-release'
import { NOOR_HOME_PATH, NOOR_PRIVACY_PATH, NOOR_TERMS_PATH } from '../lib/noor-routes'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import { PolicySectionList } from '../components/PolicySectionList'
import { noorPrivacyFr, noorPrivacyRu } from '../lib/app-privacy-translations'

type Language = 'ar' | 'en' | 'fr' | 'ru'

const LANGUAGE_LABEL: Record<Language, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  ru: 'Русский',
}

const HEADING: Record<Language, string> = {
  ar: 'سياسة خصوصية NOOR',
  en: 'NOOR Privacy Policy',
  fr: 'Politique de confidentialité de NOOR',
  ru: 'Политика конфиденциальности NOOR',
}

const META_TITLE: Record<Language, string> = {
  ar: 'سياسة خصوصية NOOR',
  en: 'NOOR Privacy Policy',
  fr: 'Confidentialité de NOOR',
  ru: 'Конфиденциальность NOOR',
}

const EFFECTIVE_DATE_FR = '7 décembre 2026'
const EFFECTIVE_DATE_RU = '7 декабря 2026'

const CONTACT_EMAIL = 'noor@techvisiondz.com'
const EFFECTIVE_DATE_AR = '7 ديسمبر 2026'
const EFFECTIVE_DATE_EN = 'December 7, 2026'

const SECTIONS = [
  { id: 'scope', ar: 'المقدمة والنطاق', en: 'Introduction and scope' },
  {
    id: 'not-requested',
    ar: 'ما لا يطلبه التطبيق',
    en: 'Information the app does not request',
  },
  { id: 'local-data', ar: 'البيانات المحفوظة محليًا', en: 'Data stored locally' },
  { id: 'location', ar: 'الموقع الجغرافي', en: 'Location permissions and usage' },
  {
    id: 'prayer-times',
    ar: 'مواقيت الصلاة والخدمات الخارجية',
    en: 'Prayer times and external services',
  },
  { id: 'audio', ar: 'بثّ التلاوة', en: 'Quran audio streaming' },
  { id: 'qibla', ar: 'القبلة ومستشعرات الجهاز', en: 'Qibla and device sensors' },
  { id: 'notifications', ar: 'الإشعارات والمنبهات', en: 'Notifications and alarms' },
  { id: 'network', ar: 'الاتصالات بالشبكة', en: 'Internet communications' },
  {
    id: 'third-parties',
    ar: 'مزوّدو الخدمات الخارجية',
    en: 'Third-party service providers',
  },
  { id: 'retention', ar: 'الاحتفاظ والحذف', en: 'Data retention and deletion' },
  { id: 'backup', ar: 'النسخ الاحتياطي في Android', en: 'Android backup' },
  { id: 'choices', ar: 'خياراتك', en: 'Your privacy controls' },
  { id: 'security', ar: 'ممارسات الأمان', en: 'Security practices' },
  { id: 'children', ar: 'خصوصية الأطفال', en: "Children's privacy" },
  { id: 'changes', ar: 'تحديثات السياسة', en: 'Policy updates' },
  { id: 'contact', ar: 'التواصل', en: 'Contact' },
]

function NoorPolicyAr() {
  return (
    <>
      <section id="scope">
        <h2>المقدمة والنطاق</h2>
        <p>
          تنطبق هذه السياسة على تطبيق NOOR لأندرويد فقط (اسم الحزمة{' '}
          <code dir="ltr">{noorRelease.packageName}</code>، الإصدار{' '}
          {noorRelease.version}، رقم النسخة {noorRelease.versionCode}، الحد
          الأدنى {noorRelease.minAndroid} / API {noorRelease.minSdk}). المطوّر
          الرسمي هو TECH VISION DZ، وقد أُعدّت هذه السياسة بالاعتماد على الشيفرة
          المصدرية وملف AndroidManifest لهذا الإصدار.
        </p>
        <p>
          تاريخ النفاذ: {EFFECTIVE_DATE_AR}. لا تنطبق هذه السياسة على موقع
          TECH VISION DZ الإلكتروني (الذي له سياسة خصوصية منفصلة)، ولا على تطبيق
          TECH VISION DZ لأندرويد، ولا على أي منتج آخر. قد تتغير الممارسات في
          إصدارات لاحقة، وسنحدّث هذه الصفحة عند الحاجة.
        </p>
      </section>

      <section id="not-requested">
        <h2>ما لا يطلبه التطبيق</h2>
        <p>
          لا يتضمن NOOR نظام حسابات أو تسجيل دخول، ولا يطلب منك اسمًا أو بريدًا
          إلكترونيًا أو رقم هاتف أو تاريخ ميلاد لاستخدامه. لا يتضمن الإصدار
          الحالي أي حزم تحليلات أو إعلانات أو إبلاغ عن الأعطال أو شبكات
          اجتماعية، ولا أي خدمة تتبّع داخل التطبيق.
        </p>
        <p>
          لا يطلب التطبيق إذن الكاميرا أو الميكروفون أو جهات الاتصال أو الرسائل
          أو التخزين الخارجي، ولا يصل إلى صورك أو ملفاتك. ولا يطلب تسجيل
          الدخول بحساب Google، ولا أي إذن OAuth، ولا يصل إلى Gmail، ولا ينشئ
          نسخًا احتياطية في Google Drive.
        </p>
        <p>
          هذه النقطة لا تعني أن مزوّدي الخدمات المذكورين أدناه لا يتلقون بيانات
          تقنية عن الطلبات التي تصلهم عند استخدام وظائف معيّنة، كما هو موضّح في
          موضعها.
        </p>
      </section>

      <section id="local-data">
        <h2>البيانات المحفوظة محليًا</h2>
        <p>يحفظ NOOR البيانات التالية على جهازك فقط، داخل مساحة التطبيق الخاصة:</p>
        <ul>
          <li>
            إعدادات التطبيق في DataStore باسم <code dir="ltr">noor_settings</code>:
            اللغة، والمظهر (فاتح أو داكن أو حسب النظام)، وحالة الإعداد الأولي،
            وطريقة حساب مواقيت الصلاة، ومذهب العصر، ونمط تحديد الموقع،
            والإحداثيات اليدوية إن أدخلتها، ومفتاح الإشعارات، ومفتاح تذكيرات
            الصلاة، ومفاتيح الأذان لكل صلاة.
          </li>
          <li>
            إعدادات التلاوة في DataStore باسم{' '}
            <code dir="ltr">noor_quran_audio</code>: القارئ المختار، وتكرار
            السورة الحالية، وموضع الاستئناف في التلاوة (السورة والآية والموضع
            الزمني).
          </li>
          <li>
            علامات القرآن وتقدّم القراءة في قاعدة بيانات{' '}
            <code dir="ltr">quran_user_state.db</code>.
          </li>
          <li>
            عدّادات الأذكار وجلسة التسبيح في قاعدة بيانات{' '}
            <code dir="ltr">noor_practice_state.db</code>.
          </li>
          <li>
            نص القرآن الكريم في قاعدة بيانات <code dir="ltr">quran_reader.db</code>{' '}
            التي تُنشأ من نسخة مضمّنة داخل التطبيق، وتعمل دون اتصال بالإنترنت.
          </li>
          <li>
            ذاكرة مؤقتة لمواقيت الصلاة في قاعدة بيانات{' '}
            <code dir="ltr">noor.db</code>؛ مفتاحها SHA-256 للتاريخ والموقع
            وطريقة الحساب والمذهب، ولا تُحفظ الإحداثيات الخام كنص صريح فيها،
            وتُقلَّم بعد 30 يومًا.
          </li>
        </ul>
        <p>
          لا يضيف التطبيق طبقة تشفير خاصة به على هذه البيانات؛ فهي محمية بعزل
          تطبيقات Android وتشفير الجهاز، ولا تُخزَّن أي بيانات اعتماد حساسة
          داخله.
        </p>
      </section>

      <section id="location">
        <h2>الموقع الجغرافي</h2>
        <p>
          الموقع التلقائي اختياري. لا يصل التطبيق إلى موقعك قبل منح إذن الموقع
          (تقريبي أو دقيق)، ولا يصل إليه في الخلفية. عند اختيار الموقع التلقائي
          يستخدم NOOR خدمة Play Services Fused Location Provider للحصول على
          موقع حالي واحد أو آخر موقع معروف، ويستخدمه لحظيًا لحساب مواقيت الصلاة
          واتجاه القبلة. لا يحفظ التطبيق إحداثيات الموقع التلقائي على جهازك.
        </p>
        <p>
          بدلًا من ذلك يمكنك إدخال خط العرض وخط الطول يدويًا. تُحفظ الإحداثيات
          اليدوية في DataStore داخل{' '}
          <code dir="ltr">file/datastore/</code>، ويمكنك استبدالها أو مسحها من
          إعدادات التطبيق. إذا رفضت إذن الموقع أو سحبته، يبقى بإمكانك إدخال
          الإحداثيات يدويًا واستخدام باقي التطبيق.
        </p>
      </section>

      <section id="prayer-times">
        <h2>مواقيت الصلاة والخدمات الخارجية</h2>
        <p>
          لحساب مواقيت الصلاة يرسل التطبيق طلبًا عبر HTTPS إلى{' '}
          <strong>api.aladhan.com</strong> يتضمن التاريخ والإحداثيات وطريقة
          الحساب ومذهب العصر. تصل الإحداثيات إلى هذه الخدمة لأنها لازمة لحساب
          المواقيت؛ وهذا هو الإرسال الخارجي الأساسي في التطبيق. تعالج Aladhan
          الطلب وفق سياساتها، وقد تسجّل بيانات تقنية مثل عنوان IP ووقت الطلب.
        </p>
        <p>
          تُحسب المواقيت وتُخزَّن مؤقتًا على جهازك، وتُقلَّم الذاكرة المؤقتة بعد
          30 يومًا. لا يرسل التطبيق إحداثياتك إلى خوادم TECH VISION DZ، ولا
          يوجد خادم حسابات لـ NOOR.
        </p>
      </section>

      <section id="audio">
        <h2>بثّ التلاوة</h2>
        <p>
          تُبثّ التلاوة الصوتية عند الطلب من <strong>everyayah.com</strong>{' '}
          بصيغة MP3 آيةً بآية، عبر HTTPS. يتضمن الطلب مسار القارئ ورقم السورة
          والآية، ويتلقى الخادم بيانات تقنية مثل عنوان IP ووقت الطلب. التلاوة
          ليست صوتًا محفوظًا دون اتصال، ولا يخزّن التطبيق ملفات الصوت للاستماع
          لاحقًا.
        </p>
        <p>
          أثناء التشغيل يعمل البثّ عبر خدمة وسائط في المقدمة مع إشعار تحكّم،
          ويتفضل التطبيق بموضع الاستئناف محليًا ليعود إلى آخر آية استمعت إليها.
        </p>
      </section>

      <section id="qibla">
        <h2>القبلة ومستشعرات الجهاز</h2>
        <p>
          يحسب NOOR اتجاه القبلة من موقعك (بوصلة دائرية نحو الكعبة) باستخدام
          مستشعر الدوران (Rotation Vector) في الجهاز، ويستخدم لذلك قراءة
          مستشعر الجهاز وبيانات الموقع اللازمة للحساب فقط. لا يحفظ التطبيق سجلًا
          لقراءات المستشعر ولا يرفعها إلى أي جهة.
        </p>
        <p>
          قد يستخدم نظام Android خدمة Geocoder لاشتقاق اسم المدينة من
          الإحداثيات؛ تعتمد هذه الخدمة على مزوّد نظام التشغيل وقد تحتاج إلى
          الشبكة، وتخضع لسياسات ذلك المزوّد.
        </p>
      </section>

      <section id="notifications">
        <h2>الإشعارات والمنبهات</h2>
        <p>يعلن التطبيق الأذونات التالية، ولا يُستخدم أي منها إلا للغرض المذكور معه:</p>
        <ul>
          <li>
            <code dir="ltr">INTERNET</code>: للاتصال بخدمة مواقيت الصلاة وبثّ
            التلاوة.
          </li>
          <li>
            <code dir="ltr">ACCESS_COARSE_LOCATION</code> و{' '}
            <code dir="ltr">ACCESS_FINE_LOCATION</code>: لحساب المواقيت واتجاه
            القبلة عند اختيار الموقع التلقائي.
          </li>
          <li>
            <code dir="ltr">POST_NOTIFICATIONS</code>: لإظهار تنبيه الصلاة
            وإشعار التحكم بتشغيل التلاوة والأذان.
          </li>
          <li>
            <code dir="ltr">SCHEDULE_EXACT_ALARM</code> و{' '}
            <code dir="ltr">USE_EXACT_ALARM</code>: لجدولة تنبيه كل صلاة في
            وقتها المحدد بدقة.
          </li>
          <li>
            <code dir="ltr">RECEIVE_BOOT_COMPLETED</code>: لإعادة جدولة تنبيهات
            الصلاة بعد إعادة تشغيل الجهاز أو تغيّر الوقت أو المنطقة الزمنية.
          </li>
          <li>
            <code dir="ltr">FOREGROUND_SERVICE</code> و{' '}
            <code dir="ltr">FOREGROUND_SERVICE_MEDIA_PLAYBACK</code>: لتشغيل
            الأذان والتلاوة مع إشعار تحكّم أثناء التشغيل.
          </li>
        </ul>
        <p>
          يستخدم التطبيق قناتَي إشعار Android: <code dir="ltr">noor_prayer_reminders</code>{' '}
          لتنبيهات الصلاة و<code dir="ltr">noor_media_playback</code> للتحكم
          بالتشغيل. تُحسب التنبيهات وتُجدول على جهازك، ولا تُرسل إلى خوادمنا. إذا
          أوقفت الإشعارات أو أذونات المنبهات والتذكيرات من إعدادات Android، فقد
          يتأخر تنبيه الصلاة أو يتوقف، ويبقى باقي التطبيق يعمل.
        </p>
        <p>
          وبسبب مكتبة التشغيل Media3، يتضمن البيان المدمج للتطبيق أذونات قياسية
          مثل <code dir="ltr">WAKE_LOCK</code> الخاصة بتشغيل الوسائط أثناء
          التشغيل فقط.
        </p>
      </section>

      <section id="network">
        <h2>الاتصالات بالشبكة</h2>
        <p>
          يعمل القرآن والأذكار والعلامات وتقدّم القراءة وعدّادات التسبيح
          وإعدادات التنبيهات دون اتصال بالإنترنت. تحتاج وظيفتان فقط إلى
          الشبكة: حساب مواقيت الصلاة (Aladhan) وبثّ التلاوة (EveryAyah)، إضافة
          إلى تحديد الموقع التلقائي عبر خدمات Google Play.
        </p>
        <p>
          لا يتضمن هذا الإصدار أي فحص تحديثات أو تنزيل أو تثبيت حزم. أُزيل
          نظام التحديث الداخلي السابق بالكامل، ولم يبقَ في التطبيق أي اتصال
          بخوادم GitHub أو أي واجهة تحديثات. تحصل على الإصدارات الجديدة من صفحة
          NOOR الرسمية أو من صفحة الإصدارات الرسمية، وتثبّتها بنفسك عبر مثبّت
          Android.
        </p>
        <p>
          عندما تنزّل ملف APK من موقعنا أو من GitHub، يتلقى الموقع أو GitHub
          بيانات تقنية عن الطلب وفق سياساته، ولا علاقة لذلك بالممارسات داخل
          التطبيق.
        </p>
      </section>

      <section id="third-parties">
        <h2>مزوّدو الخدمات الخارجية</h2>
        <p>
          تتعامل وظائف محدّدة في التطبيق مع المزوّدين التاليين فقط:
        </p>
        <ul>
          <li>
            <strong>Aladhan</strong> (<code dir="ltr">api.aladhan.com</code>):
            حساب مواقيت الصلاة من التاريخ والإحداثيات وطريقة الحساب والمذهب.
          </li>
          <li>
            <strong>EveryAyah</strong> (<code dir="ltr">everyayah.com</code>):
            بثّ ملفات التلاوة آيةً بآية حسب القارئ المختار.
          </li>
          <li>
            <strong>Google Play services</strong>: تحديد الموقع عبر Fused
            Location Provider عند استخدام الموقع التلقائي، وقد تُستخدم خدمة
            Geocoder التابعة لنظام التشغيل لاسم المدينة.
          </li>
        </ul>
        <p>
          لا نتحكم في سجلات هذه الجهات أو مدة احتفاظها، ولا تحدد هذه السياسة ما
          تجمعه بشكل مستقل. راجع سياسات كل مزوّد لمزيد من المعلومات. لا يوجد في
          التطبيق أي مزوّد إعلانات أو تحليلات أو إبلاغ أعطال.
        </p>
      </section>

      <section id="retention">
        <h2>الاحتفاظ والحذف</h2>
        <p>
          تبقى البيانات المحلية على جهازك حتى تمسح بيانات التطبيق أو تزيله.
          تُقلَّم ذاكرة مواقيت الصلاة بعد 30 يومًا. تُحذف الإحداثيات اليدوية
          عند مسحها من إعدادات التطبيق أو عند مسح بيانات التطبيق أو إزالته.
        </p>
        <p>
          لا يوجد لدى NOOR خادم حسابات يحتفظ ببيانات شخصية عنك، ولا نحتفظ نحن
          بأي نسخة من علاماتك أو تقدّم قراءتك أو عدّاداتك أو موقعك. لحذف كل
          البيانات المحلية، امسح بيانات التطبيق من إعدادات Android أو أزل
          التطبيق.
        </p>
      </section>

      <section id="backup">
        <h2>النسخ الاحتياطي في Android</h2>
        <p>
          يسمح التطبيق بنسخ احتياطي محدود النطاق وفق آلية Android. المسارات
          المسموح بها هي فقط: قاعدة بيانات{' '}
          <code dir="ltr">quran_user_state.db</code>، وقاعدة بيانات{' '}
          <code dir="ltr">noor_practice_state.db</code>، ومجلد{' '}
          <code dir="ltr">file/datastore/</code>. أي مسار آخر مستبعَد، ومنه
          ذاكرة المواقيت <code dir="ltr">noor.db</code> ونسخة قاعدة نص القرآن{' '}
          <code dir="ltr">quran_reader.db</code>.
        </p>
        <p>
          الإحداثيات اليدوية موجودة في DataStore، لذلك قد تنتقل مع النسخة
          الاحتياطية أو مع نقل الجهاز إذا كان ذلك مفعّلًا في إعداداتك. تُدار هذه
          النسخ بواسطة Android أو حساب Google الخاص بك، ولا نتحكم فيها ولا نصل
          إليها؛ ويمكنك تعطيل النسخ الاحتياطي أو حذف النسخة من حسابك.
        </p>
      </section>

      <section id="choices">
        <h2>خياراتك</h2>
        <ul>
          <li>
            منع أو سحب إذن الموقع من إعدادات Android؛ يبقى بإمكانك إدخال
            الإحداثيات يدويًا.
          </li>
          <li>استبدال الإحداثيات اليدوية أو مسحها من إعدادات التطبيق.</li>
          <li>
            سحب إذن الإشعارات من إعدادات Android؛ يُستخدم لإظهار تنبيهات الصلاة
            وإشعار التحكم بالتشغيل، ولا يؤدي سحبه إلى حذف بياناتك المحلية.
          </li>
          <li>
            إيقاف أو سحب إذن المنبهات والتذكيرات؛ قد يتأخر تنبيه الصلاة أو
            يتوقف، ويبقى باقي التطبيق يعمل.
          </li>
          <li>
            إيقاف تذكيرات الصلاة أو الأذان لكل صلاة من إعدادات التطبيق.
          </li>
          <li>
            مسح بيانات التطبيق أو إزالته لحذف كل البيانات المحلية. وإذا كان
            النسخ الاحتياطي مفعّلًا، فقد تحتاج أيضًا إلى حذف النسخة الاحتياطية
            من حساب Google.
          </li>
          <li>
            وظيفة «مشاركة التطبيق» لا تعمل إلا عندما تختارها، وتستخدم ورقة
            المشاركة في Android لإرسال رابط صفحة NOOR الرسمية إلى التطبيق الذي
            تختاره.
          </li>
          <li>لا توجد حسابات لدى NOOR لتعطيلها أو حذفها.</li>
        </ul>
      </section>

      <section id="security">
        <h2>ممارسات الأمان</h2>
        <p>
          يتصل التطبيق بالخدمات الخارجية عبر HTTPS فقط، ولا يرسل بيانات شخصية
          إلى خوادمنا لعدم وجود مثل هذه الخوادم. تُحفظ البيانات في مساحة التطبيق
          الخاصة المحمية بعزل Android وتشفير الجهاز.
        </p>
        <p>
          قد تتضمن سجلات الشبكة أثناء التطوير بيانات تقنية عن الطلب، وهي معطّلة
          افتراضيًا في الإصدارات العادية، وعند تفعيلها تُخفى قيم الإحداثيات
          ورؤوس بيانات الاعتماد. الإصدارات الرسمية موقّعة بشهادة إنتاجية ثابتة،
          وبصمة شهادة التوقيع وبصمة ملف APK منشورتان على صفحة NOOR للتحقق.
        </p>
        <p>
          لا يمكن لأي نظام ضمان أمان مطلق. لا تثبّت نسخًا معدّلة أو من مصادر غير
          موثوقة، وتحقّق من بصمة الملف بعد التنزيل.
        </p>
      </section>

      <section id="children">
        <h2>خصوصية الأطفال</h2>
        <p>
          NOOR تطبيق عام للقرآن والأذكار وليس موجّهًا إلى الأطفال، ولا يجمع أي
          معلومات شخصية عن المستخدمين على أي عمر. لا توجد حسابات أو ملفات
          تعريفية أو إعلانات أو عمليات شراء داخل التطبيق. وبما أن التطبيق لا
          يجمع بيانات شخصية، فإنه لا يجمع بيانات من الأطفال.
        </p>
      </section>

      <section id="changes">
        <h2>تحديثات السياسة</h2>
        <p>
          قد نحدّث هذه السياسة عند تغيّر التطبيق أو ممارساته. ننشر النسخة
          المحدّثة على هذه الصفحة مع تاريخ النفاذ. تنطبق هذه النسخة على الإصدار{' '}
          {noorRelease.version} من NOOR، وتاريخ نفاذها {EFFECTIVE_DATE_AR}.
        </p>
      </section>

      <section id="contact">
        <h2>التواصل</h2>
        <p>
          لأسئلة الخصوصية أو أي استفسار عن هذه السياسة:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. للتفاصيل
          الرسمية للإصدار الحالي، راجع <a href={NOOR_HOME_PATH}>صفحة NOOR</a>.
        </p>
      </section>
    </>
  )
}

function NoorPolicyEn() {
  return (
    <>
      <section id="scope">
        <h2>Introduction and Scope</h2>
        <p>
          This policy applies only to the NOOR Android app (package name{' '}
          <code dir="ltr">{noorRelease.packageName}</code>, version{' '}
          {noorRelease.version}, version code {noorRelease.versionCode}, minimum{' '}
          {noorRelease.minAndroid} / API {noorRelease.minSdk}). The official
          developer is TECH VISION DZ, and this policy is based on the source code
          and AndroidManifest of that release.
        </p>
        <p>
          Effective date: {EFFECTIVE_DATE_EN}. This policy does not apply to the
          TECH VISION DZ website (which has its own privacy policy), to the TECH
          VISION DZ Android app, or to any other product. Practices may change in
          later releases, and we will update this page when needed.
        </p>
      </section>

      <section id="not-requested">
        <h2>Information the App Does Not Request</h2>
        <p>
          NOOR has no account system and no sign-in, and it does not ask for your
          name, email address, phone number, or date of birth to be used. This
          release contains no analytics, advertising, crash-reporting, or social
          network SDKs, and no in-app tracking service.
        </p>
        <p>
          The app does not request camera, microphone, contacts, messages, or
          external storage permissions, and it does not access your photos or
          files. It does not use Google Sign-In, requests no Google OAuth
          permission, does not access Gmail, and does not create Google Drive
          backups.
        </p>
        <p>
          This does not mean that the providers listed below receive no technical
          data about the requests they handle when certain features are used, as
          described in the relevant sections.
        </p>
      </section>

      <section id="local-data">
        <h2>Data Stored Locally</h2>
        <p>
          NOOR stores the following data on your device only, inside the app's
          private storage:
        </p>
        <ul>
          <li>
            App settings in the DataStore file <code dir="ltr">noor_settings</code>:
            language, theme (light, dark, or system), onboarding state, prayer
            calculation method, Asr school, location mode, manual coordinates if
            you enter them, the notifications switch, the prayer-reminders
            switch, and the per-prayer Adhan switches.
          </li>
          <li>
            Recitation settings in the DataStore file{' '}
            <code dir="ltr">noor_quran_audio</code>: the selected reciter,
            repeat-current-surah preference, and the resume position in the
            recitation (surah, ayah, and time position).
          </li>
          <li>
            Quran bookmarks and reading progress in the{' '}
            <code dir="ltr">quran_user_state.db</code> database.
          </li>
          <li>
            Athkar counters and the Tasbih session in the{' '}
            <code dir="ltr">noor_practice_state.db</code> database.
          </li>
          <li>
            The Quran text in the <code dir="ltr">quran_reader.db</code>{' '}
            database, which is created from a copy bundled inside the app and
            works without an internet connection.
          </li>
          <li>
            A prayer-times cache in the <code dir="ltr">noor.db</code> database
            keyed by a SHA-256 hash of the date, location, calculation method and
            school; raw coordinates are not stored in it in cleartext, and
            entries are pruned after 30 days.
          </li>
        </ul>
        <p>
          The app adds no encryption layer of its own to this data; it is
          protected by the Android app sandbox and device encryption, and no
          sensitive credentials are stored in the app.
        </p>
      </section>

      <section id="location">
        <h2>Location Permissions and Usage</h2>
        <p>
          Automatic location is optional. The app does not access your location
          before you grant the location permission (approximate or precise), and
          it does not access location in the background. When you choose
          automatic location, NOOR uses the Play Services Fused Location Provider
          to obtain one current fix or the last known fix, and uses it
          transiently to calculate prayer times and the Qibla direction. The app
          does not store automatic-location coordinates on your device.
        </p>
        <p>
          Alternatively, you can enter latitude and longitude manually. Those
          manual coordinates are stored in DataStore inside{' '}
          <code dir="ltr">file/datastore/</code>, and you can replace or clear
          them from the app's settings. If you deny or revoke the location
          permission, you can still enter coordinates manually and use the rest
          of the app.
        </p>
      </section>

      <section id="prayer-times">
        <h2>Prayer Times and External Services</h2>
        <p>
          To calculate prayer times, the app sends an HTTPS request to{' '}
          <strong>api.aladhan.com</strong> containing the date, coordinates,
          calculation method, and Asr school. The coordinates reach that service
          because they are required to compute the times; this is the app's main
          external transmission. Aladhan processes the request under its own
          policies and may log technical data such as the IP address and request
          time.
        </p>
        <p>
          Prayer times are calculated and cached on your device, and the cache is
          pruned after 30 days. The app does not send your coordinates to TECH
          VISION DZ servers, and NOOR has no account server.
        </p>
      </section>

      <section id="audio">
        <h2>Quran Audio Streaming</h2>
        <p>
          Recitation audio is streamed on demand from{' '}
          <strong>everyayah.com</strong> as per-ayah MP3 files over HTTPS. The
          request includes the reciter path and the surah and ayah number, and
          the server receives technical data such as the IP address and request
          time. The audio is not offline audio, and the app does not store audio
          files for later listening.
        </p>
        <p>
          During playback, streaming runs in a media foreground service with a
          control notification, and the app remembers the resume position
          locally so you can return to the last ayah you heard.
        </p>
      </section>

      <section id="qibla">
        <h2>Qibla and Device Sensors</h2>
        <p>
          NOOR calculates the Qibla direction from your location (a bearing
          towards the Kaaba) using the device's rotation-vector sensor, so it uses
          sensor readings and the location needed for the calculation only. The
          app stores no history of sensor readings and uploads none to any party.
        </p>
        <p>
          Android may use a Geocoder service to derive a city name from the
          coordinates; that service depends on the operating-system provider, may
          rely on the network, and is subject to that provider's policies.
        </p>
      </section>

      <section id="notifications">
        <h2>Notifications and Alarms</h2>
        <p>The app declares the following permissions, each used only for the stated purpose:</p>
        <ul>
          <li>
            <code dir="ltr">INTERNET</code>: to reach the prayer-times service
            and the recitation stream.
          </li>
          <li>
            <code dir="ltr">ACCESS_COARSE_LOCATION</code> and{' '}
            <code dir="ltr">ACCESS_FINE_LOCATION</code>: to calculate prayer
            times and the Qibla direction when automatic location is used.
          </li>
          <li>
            <code dir="ltr">POST_NOTIFICATIONS</code>: to show the prayer alert
            and the playback-control notification for recitation and Adhan.
          </li>
          <li>
            <code dir="ltr">SCHEDULE_EXACT_ALARM</code> and{' '}
            <code dir="ltr">USE_EXACT_ALARM</code>: to schedule each prayer alert
            at its exact time.
          </li>
          <li>
            <code dir="ltr">RECEIVE_BOOT_COMPLETED</code>: to restore prayer
            alerts after a device restart or a time-zone change.
          </li>
          <li>
            <code dir="ltr">FOREGROUND_SERVICE</code> and{' '}
            <code dir="ltr">FOREGROUND_SERVICE_MEDIA_PLAYBACK</code>: to play
            Adhan and recitation with a control notification while they play.
          </li>
        </ul>
        <p>
          The app uses two Android notification channels:{' '}
          <code dir="ltr">noor_prayer_reminders</code> for prayer alerts and{' '}
          <code dir="ltr">noor_media_playback</code> for playback controls.
          Alerts are computed and scheduled on your device and are not sent to
          our servers. If you turn off notifications or the alarms-and-reminders
          permission in Android settings, a prayer alert may be delayed or stop,
          and the rest of the app keeps working.
        </p>
        <p>
          Because the app uses the Media3 playback library, the merged app
          manifest also contains standard playback permissions such as{' '}
          <code dir="ltr">WAKE_LOCK</code>, used only while media plays.
        </p>
      </section>

      <section id="network">
        <h2>Internet Communications</h2>
        <p>
          Quran reading, Athkar, bookmarks, reading progress, Tasbih counters,
          and alert settings work without an internet connection. Only two
          features need the network: prayer-time calculation (Aladhan) and
          recitation streaming (EveryAyah), plus automatic location through
          Google Play services.
        </p>
        <p>
          This release contains no update check, no package download, and no
          package installation. The previous in-app update system was removed
          entirely, and the app no longer contacts GitHub servers or exposes any
          update interface. You get new versions from the official NOOR page or
          the official releases page and install them yourself through the
          Android installer.
        </p>
        <p>
          When you download an APK from our site or from GitHub, the site or
          GitHub receives technical request data under its own policies; that is
          separate from what happens inside the app.
        </p>
      </section>

      <section id="third-parties">
        <h2>Third-Party Service Providers</h2>
        <p>The following providers are the only ones involved in app features:</p>
        <ul>
          <li>
            <strong>Aladhan</strong> (<code dir="ltr">api.aladhan.com</code>):
            prayer-time calculation from the date, coordinates, calculation
            method, and school.
          </li>
          <li>
            <strong>EveryAyah</strong> (<code dir="ltr">everyayah.com</code>):
            per-ayah recitation streaming for the selected reciter.
          </li>
          <li>
            <strong>Google Play services</strong>: location through the Fused
            Location Provider when automatic location is used, and the
            operating-system Geocoder for a city name.
          </li>
        </ul>
        <p>
          We do not control these providers' logs or retention periods, and this
          policy does not define what they independently collect. Review each
          provider's policy for more information. The app contains no advertising,
          analytics, or crash-reporting provider.
        </p>
      </section>

      <section id="retention">
        <h2>Data Retention and Deletion</h2>
        <p>
          Local data remains on your device until you clear the app's data or
          uninstall it. The prayer-times cache is pruned after 30 days. Manual
          coordinates are removed when you clear them in the app's settings, or
          when you clear the app's data or uninstall it.
        </p>
        <p>
          NOOR has no account server that holds personal data about you, and we
          keep no copy of your bookmarks, reading progress, counters, or location.
          To delete all local data, clear the app's data in Android settings or
          uninstall the app.
        </p>
      </section>

      <section id="backup">
        <h2>Android Backup</h2>
        <p>
          The app allows a limited Android backup. Only these paths are
          allowlisted: the <code dir="ltr">quran_user_state.db</code> database,
          the <code dir="ltr">noor_practice_state.db</code> database, and the{' '}
          <code dir="ltr">file/datastore/</code> directory. Everything else is
          excluded, including the prayer-times cache{' '}
          <code dir="ltr">noor.db</code> and the bundled Quran database copy{' '}
          <code dir="ltr">quran_reader.db</code>.
        </p>
        <p>
          Manual coordinates live in DataStore, so they may travel with a backup
          or a device transfer when that is enabled in your settings. Those
          backups are managed by Android or your own Google account; we neither
          control nor access them, and you can disable backup or delete the backup
          from your account.
        </p>
      </section>

      <section id="choices">
        <h2>Your Privacy Controls</h2>
        <ul>
          <li>
            Deny or revoke the location permission in Android settings; you can
            still enter coordinates manually.
          </li>
          <li>Replace or clear manual coordinates in the app's settings.</li>
          <li>
            Revoke the notification permission in Android settings; it is used to
            show prayer alerts and playback controls, and revoking it does not
            delete your local data.
          </li>
          <li>
            Turn off or revoke the alarms-and-reminders permission; a prayer alert
            may then be delayed or stop, and the rest of the app keeps working.
          </li>
          <li>Turn prayer reminders or the Adhan for any prayer off in the app.</li>
          <li>
            Clear the app's data or uninstall it to delete all local data. If
            backup is enabled, you may also need to delete the backup from your
            Google account.
          </li>
          <li>
            Share App only runs when you choose it and uses Android's share sheet
            to send the official NOOR page link to the app you pick.
          </li>
          <li>NOOR has no accounts to disable or delete.</li>
        </ul>
      </section>

      <section id="security">
        <h2>Security Practices</h2>
        <p>
          The app reaches external services over HTTPS only and sends no personal
          data to our servers, because no such servers exist. Data is kept in the
          app's private storage, protected by the Android sandbox and device
          encryption.
        </p>
        <p>
          Network logging may include technical request data during development;
          it is off by default in normal builds and, when enabled, redacts
          coordinate values and credential headers. Official releases are signed
          with a stable production certificate, and the signing certificate
          fingerprint and APK file fingerprint are published on the NOOR page for
          verification.
        </p>
        <p>
          No system can guarantee absolute security. Do not install modified
          builds or builds from untrusted sources, and verify the file fingerprint
          after downloading.
        </p>
      </section>

      <section id="children">
        <h2>Children's Privacy</h2>
        <p>
          NOOR is a general-audience Quran and Athkar app, is not directed at
          children, and collects no personal information from users of any age.
          There are no accounts, profiles, advertising, or in-app purchases.
          Because the app collects no personal data, it collects no data from
          children.
        </p>
      </section>

      <section id="changes">
        <h2>Policy Updates</h2>
        <p>
          We may update this policy when the app or its practices change. We
          publish the updated version on this page with its effective date. This
          version applies to NOOR {noorRelease.version} and takes effect on{' '}
          {EFFECTIVE_DATE_EN}.
        </p>
      </section>

      <section id="contact">
        <h2>Contact</h2>
        <p>
          For privacy questions or any question about this policy:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. For the
          official details of the current release, see the{' '}
          <a href={NOOR_HOME_PATH}>NOOR page</a>.
        </p>
      </section>
    </>
  )
}

export function NoorPrivacyPage() {
  const [language, setLanguage] = useState<Language>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<Language>(language)
  const isArabic = language === 'ar'
  const isRtl = isArabic
  const languageSections =
    language === 'fr' ? noorPrivacyFr : language === 'ru' ? noorPrivacyRu : null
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
    description: `NOOR Android app privacy policy (version ${noorRelease.version}, version code ${noorRelease.versionCode}): local data, location, prayer times, audio streaming, Qibla, notifications, backup, and data deletion.`,
    canonicalPath: NOOR_PRIVACY_PATH,
    ogImage: '/images/noor-app-icon-512.png',
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isArabic ? 'الرئيسية' : 'Home', path: '/' },
        { name: 'NOOR', path: '/Noor' },
        { name: HEADING[language], path: NOOR_PRIVACY_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-policy-page noor-policy-page">
      <Container>
        <article
          className="static-page app-policy noor-policy"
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
            {language === 'ar'
              ? `تنطبق على تطبيق NOOR لأندرويد، الإصدار ${noorRelease.version} (${noorRelease.versionCode})، الحد الأدنى ${noorRelease.minAndroid} / API ${noorRelease.minSdk}. تاريخ النفاذ: ${EFFECTIVE_DATE_AR}.`
              : language === 'en'
                ? `Applies to the NOOR Android app, version ${noorRelease.version} (${noorRelease.versionCode}), minimum ${noorRelease.minAndroid} / API ${noorRelease.minSdk}. Effective date: ${EFFECTIVE_DATE_EN}.`
                : language === 'fr'
                  ? `S’applique à l’application Android NOOR, version ${noorRelease.version} (code ${noorRelease.versionCode}), minimum ${noorRelease.minAndroid} / API ${noorRelease.minSdk}. Date d’entrée en vigueur : ${EFFECTIVE_DATE_FR}.`
                  : `Относится к приложению NOOR для Android, версия ${noorRelease.version} (код ${noorRelease.versionCode}), минимум ${noorRelease.minAndroid} / API ${noorRelease.minSdk}. Дата вступления в силу: ${EFFECTIVE_DATE_RU}.`}
          </p>

          <nav
            className="app-policy__toc"
            aria-label={
              language === 'ar'
                ? 'محتويات السياسة'
                : language === 'en'
                  ? 'Policy contents'
                  : language === 'fr'
                    ? 'Sommaire de la politique'
                    : 'Содержание политики'
            }
          >
            <h2 className="app-policy__toc-title">
              {language === 'ar'
                ? 'المحتويات'
                : language === 'en'
                  ? 'Contents'
                  : language === 'fr'
                    ? 'Sommaire'
                    : 'Содержание'}
            </h2>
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
              <NoorPolicyAr />
            ) : language === 'en' ? (
              <NoorPolicyEn />
            ) : (
              <PolicySectionList sections={languageSections ?? noorPrivacyFr} />
            )}
          </div>

          <p className="app-policy__version">
            <a href={NOOR_TERMS_PATH}>
              {language === 'ar'
                ? 'شروط استخدام NOOR'
                : language === 'en'
                  ? 'NOOR Terms of Service'
                  : language === 'fr'
                    ? 'Conditions d’utilisation de NOOR'
                    : 'Условия использования NOOR'}
            </a>
          </p>
        </article>
      </Container>
    </div>
  )
}
