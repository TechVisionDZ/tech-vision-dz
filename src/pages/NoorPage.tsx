import { useEffect, useState } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { noorRelease } from '../lib/noor-release'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import { getVisitorCountryCode } from '../lib/country'
import { getAppDownloadSeed, getAppDownloadTotal, recordAppDownload, NOOR_APP_KEY } from '../lib/supabase/queries/appDownloadStats'

const APP_ICON = '/images/noor-app-icon-512.png'

const GITHUB_REPO_URL = 'https://github.com/TechVisionDZ/Noor'

const APKPURE_URL = 'https://apkpure.com/p/dz.techvision.noor'

const RELEASE_DATE = noorRelease.publishedAt.slice(0, 10)

const FEATURES = [
  {
    title: 'القرآن الكريم كاملًا دون اتصال',
    body: 'نص القرآن مضمّن داخل التطبيق، مع عرض السور والآيات والتنقّل بينها دون الحاجة إلى إنترنت.',
  },
  {
    title: 'البحث في القرآن',
    body: 'ابحث في نص القرآن الكريم بالكلمات المفتاحية، مع فهرس سور وأرقام آيات أوضح في التصميم الجديد.',
  },
  {
    title: 'العلامات وتقدّم القراءة',
    body: 'احفظ علاماتك المرجعية في الآيات وتابع موضع القراءة للعودة إليه لاحقًا.',
  },
  {
    title: 'مواقيت الصلاة بالجدول اليومي الجديد',
    body: 'جدول يومي أنيق يعرض الصلوات الخمس، مع مؤشر للصلاة الحالية وتجربة عدّ تنازلي معاد تصميمها.',
  },
  {
    title: 'اتجاه القبلة والبوصلة',
    body: 'بوصلة محدّثة تحسب اتجاه القبلة من موقعك، مع قراءة مستشعر الدوران في الجهاز.',
  },
  {
    title: 'الأذكار وتصنيفاتها',
    body: 'أذكار مضمّنة تعمل دون اتصال، مصنّفة حسب الحالة والوقت، بواجهة تصفّح جديدة.',
  },
  {
    title: 'التسبيح الرقمي',
    body: 'عدّاد تسبيح بواجهة محدّثة، مع حفظ الجلسة والعدّاد على جهازك.',
  },
  {
    title: 'التلاوة الصوتية',
    body: 'استمع إلى التلاوة آيةً بآية لثمانية قرّاء، تُبثّ عند الطلب عبر الإنترنت.',
  },
  {
    title: 'تنبيهات الصلاة والأذان',
    body: 'تنبيه لكل صلاة في وقتها، مع إمكانية تفعيل الأذان لكل صلاة على حدة وإشعار تحكم أثناء التشغيل.',
  },
  {
    title: 'أربع واجهات لغوية',
    body: 'العربية والإنجليزية والفرنسية والروسية، مع دعم كامل للاتجاه من اليمين إلى اليسار.',
  },
  {
    title: 'الوضع الفاتح والداكن',
    body: 'اختر المظهر الفاتح أو الداكن أو حسب إعدادات النظام، مع انتقالات واجهة سلسة.',
  },
  {
    title: 'موقع تلقائي أو إحداثيات يدوية',
    body: 'استخدم موقعك لحساب المواقيت والقبلة، أو أدخل خط العرض وخط الطول يدويًا دون مشاركة الموقع.',
  },
]

const IDENTITY_POINTS = [
  {
    title: 'هوية إسلامية أنيقة',
    body: 'تصميم يحتفي بتراث الزخرفة الإسلامية بروح معاصرة، مع الحفاظ الكامل على شعار NOOR الرسمي دون أي تعديل.',
  },
  {
    title: 'أسطح زجاجية شفافة',
    body: 'بطاقات وأشرطة بطبقات شفافة وحدود ضوئية رقيقة، وضبابية خلفية تمنح المحتوى عمقًا.',
  },
  {
    title: 'نظام تصميم موحّد',
    body: 'نظام تصميم جديد مبني على Jetpack Compose يعيد بناء الشاشات والمكوّنات والأيقونات باتساق واحد.',
  },
  {
    title: 'طباعة وتباعد محسّنان',
    body: 'تسلسل طباعي أوضح وتباعد أرحب لقراءة مريحة للقرآن والأذكار، في الوضعين الفاتح والداكن.',
  },
]

const IDENTITY_PALETTE = [
  { name: 'زمردي', value: '#0F766E' },
  { name: 'أخضر زمردي فاتح', value: '#10B981' },
  { name: 'نعناعي', value: '#34D399' },
]

const RELEASE_HIGHLIGHTS = [
  'إعادة تصميم كاملة للواجهة بنظام تصميم جديد يستبدل Microsoft Fluent 2، بأسطح زجاجية متعددة الطبقات.',
  'مواقيت الصلاة بواجهة يومية جديدة تعرض الصلوات الخمس ومؤشر الصلاة الحالية وتجربة عدّ تنازلي معاد تصميمها.',
  'مكتبة القرآن وتجربة القراءة والبحث والعلامات والتنقّل أعيد تصميمها بالكامل.',
  'واجهة بوصلة القبلة محدّثة بعناصر بصرية حديثة.',
  'تصفّح الأذكار وتصنيفاتها وتجربة التسبيح الرقمي بواجهات جديدة.',
  'الإعدادات والتشغيل الأول وشاشات «حول» و«الخصوصية» و«الأذونات» أُعيد تصميمها، ومشاركة التطبيق تستخدم صفحة NOOR الرسمية.',
  'أُزيل نظام التحديث الداخلي السابق القائم على GitHub وبنيتُه بالكامل، فلم يبقَ في التطبيق أي فحص تحديثات أو تنزيل أو تثبيت تلقائي.',
]

const SCREENS = [
  'الرئيسية',
  'القرآن',
  'قراءة السورة',
  'البحث',
  'العلامات',
  'مواقيت الصلاة',
  'القبلة',
  'الأذكار',
  'التسبيح',
  'الإعدادات',
]

const INSTALL_STEPS = [
  'اضغط زر التحميل أعلى الصفحة لتنزيل ملف APK الرسمي للإصدار 1.5.0 من صفحة الإصدارات الرسمية.',
  'بعد اكتمال التنزيل، افتح الملف من إشعار التنزيل أو من مدير الملفات.',
  'إذا طلب Android ذلك، اسمح بالتثبيت من هذا المصدر (المتصفح أو مدير الملفات) لهذا التثبيت فقط.',
  'تحقّق اختياريًا من اسم الحزمة dz.techvision.noor ومن بصمة SHA-256 المعروضة في هذه الصفحة.',
  'أكمل التثبيت ثم افتح NOOR.',
]

const SECURITY_POINTS = [
  'إصدار رسمي موقّع من TECH VISION DZ، واسم الحزمة dz.techvision.noor دون تغيير.',
  'الإصدار 1.5.0 برقم النسخة 16، فلا تُخفَّض النسخة عند التثبيت فوق نسخة أحدث.',
  'ملف APK أصلي غير معدّل، وبصمة SHA-256 منشورة أدناه للمقارنة بعد التنزيل.',
  'لا يتضمن الإصدار نظام تحديث داخلي: لا يفحص NOOR التحديثات ولا ينزّل ملفات APK ولا يثبّت أي تحديث.',
  'لا يُعلن التطبيق إذن REQUEST_INSTALL_PACKAGES، ولا يثبّت أي تطبيق أو حزمة نيابةً عنك.',
  'لا تثبّت نسخة معدّلة أو من مصدر غير موثوق، وتحقّق دائمًا من بصمة الملف.',
]

const RESOURCE_LINKS = [
  {
    label: 'سياسة خصوصية NOOR',
    href: NOOR_PRIVACY_PATH,
    note: 'ما يحفظه التطبيق محليًا، وأذونات الموقع والإشعارات، والخدمات الخارجية، وحذف البيانات.',
    external: false,
  },
  {
    label: 'صفحة الإصدار الرسمية على GitHub',
    href: noorRelease.releaseUrl,
    note: `ملاحظات الإصدار ${noorRelease.releaseTag} وملف APK الرسمي.`,
    external: true,
  },
  {
    label: 'مستودع NOOR على GitHub',
    href: GITHUB_REPO_URL,
    note: 'المستودع الرسمي TechVisionDZ/Noor.',
    external: true,
  },
  {
    label: 'صفحة تطبيق TECH VISION DZ',
    href: '/app',
    note: 'تطبيق TECH VISION DZ لأندرويد: الأخبار والمقالات التقنية.',
    external: false,
  },
]

interface CopyValueButtonProps {
  value: string
  ariaLabel: string
  label: string
}

function CopyValueButton({ value, ariaLabel, label }: CopyValueButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="noor-sha__actions">
      <button
        type="button"
        className="button button--secondary button--sm"
        onClick={() => {
          void copy()
        }}
        aria-label={ariaLabel}
      >
        {status === 'copied' ? 'تم النسخ' : label}
      </button>
      <span className="noor-sha__status" role="status" aria-live="polite">
        {status === 'copied'
          ? 'تم النسخ إلى الحافظة.'
          : status === 'error'
            ? 'تعذّر النسخ تلقائيًا؛ حدّد القيمة يدويًا.'
            : ''}
      </span>
    </div>
  )
}

export function NoorPage() {
  const [noorCount, setNoorCount] = useState<number>(getAppDownloadSeed(NOOR_APP_KEY))
  const [noorBusy, setNoorBusy] = useState(false)

  useEffect(() => {
    let active = true
    void (async () => {
      const total = await getAppDownloadTotal(NOOR_APP_KEY)
      if (active && typeof total === 'number') setNoorCount(total)
    })()
    return () => { active = false }
  }, [])

  async function handleNoorDownload() {
    if (noorBusy) return
    setNoorBusy(true)
    const country = await getVisitorCountryCode()
    const next = await recordAppDownload(NOOR_APP_KEY, { sourcePath: '/Noor', countryCode: country })
    if (typeof next === 'number') setNoorCount(next)
    else setNoorCount((c) => c + 1)
    window.location.assign(noorRelease.releaseAssetUrl)
  }

  usePageMeta({
    title: 'NOOR — تطبيق القرآن والأذكار',
    description: `حمّل تطبيق NOOR الرسمي لأندرويد، الإصدار ${noorRelease.version} (رقم النسخة ${noorRelease.versionCode}) بتصميم زجاجي زمردي جديد: القرآن والأذكار ومواقيت الصلاة والقبلة والتسبيح والتلاوة، مع التحقق من بصمة SHA-256. يتطلب ${noorRelease.minAndroid} (API ${noorRelease.minSdk}).`,
    canonicalPath: '/Noor',
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    jsonLd: [
      softwareApplicationSchema({
        name: noorRelease.name,
        url: canonicalUrl('/Noor'),
        softwareVersion: noorRelease.version,
        operatingSystem: `${noorRelease.minAndroid} (API ${noorRelease.minSdk})`,
        applicationCategory: 'LifestyleApplication',
        fileSize: `${(noorRelease.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: 'NOOR', path: '/Noor' },
      ]),
    ],
  })

  return (
    <div className="page-section app-page noor-page">
      <Container>
        <section className="app-hero noor-hero">
          <img
            className="app-hero__icon"
            src={APP_ICON}
            width={512}
            height={512}
            alt="أيقونة تطبيق NOOR"
          />
          <span className="app-hero__badge">
            التطبيق الرسمي · الإصدار {noorRelease.version}
          </span>
          <h1 className="app-hero__title">NOOR — تطبيق القرآن والأذكار</h1>
          <p className="app-hero__subtitle">
            NOOR تطبيق أندرويد للقرآن الكريم والأذكار ومواقيت الصلاة والقبلة
            والتسبيح، بهوية إسلامية أنيقة وتصميم زجاجي زمردي جديد في الإصدار{' '}
            {noorRelease.version}. حمّل الإصدار الرسمي وتحقّق من بصمة ملف APK
            قبل التثبيت.
          </p>
                    <div className="app-hero__actions">
            <button type="button" className="button button--primary button--lg" onClick={() => { void handleNoorDownload() }} disabled={noorBusy}>
              تحميل NOOR {noorRelease.version} (APK)
            </button>
            <ButtonLink variant="secondary" size="lg" to="/go/release/noor-android">
              عرض الإصدار على GitHub
            </ButtonLink>
          </div>
          <p className="app-hero__meta" dir="ltr">
            v{noorRelease.version} ({noorRelease.versionCode}) • APK •{' '}
            {noorRelease.minAndroid} • {noorRelease.apkSizeLabel}
          </p>
          <p className="app-hero__download-count" aria-live="polite"><strong>{noorCount.toLocaleString('en-US')}</strong> تحميل</p>
          <ul className="app-hero__facts">
            <li>المنصة: Android</li>
            <li>الفئة: القرآن والأذكار</li>
            <li>المطوّر: TECH VISION DZ</li>
            <li>تحديثات يدوية عبر الإصدارات الرسمية</li>
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-identity-title">
          <h2 className="app-section__title" id="noor-identity-title">
            هوية NOOR الجديدة
          </h2>
          <p className="app-section__note">
            شهد الإصدار {noorRelease.version} تحولًا كاملًا في الهوية البصرية:
            نظام تصميم جديد يستبدل Microsoft Fluent 2، بهوية إسلامية أنيقة،
            وأسطح زجاجية شفافة، وتدرجات خضراء زمردية مدروسة. بقي شعار NOOR
            الرسمي كما هو دون أي تعديل، وأُعيد بناء كل شاشة حوله.
          </p>
          <div className="app-aurora noor-identity">
            <div className="app-aurora__grid">
              {IDENTITY_POINTS.map((point) => (
                <div key={point.title} className="app-aurora__point">
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              ))}
            </div>
            <div className="app-aurora__palette">
              <span className="app-aurora__palette-label">
                لوحة إضاءة مستوحاة من هوية NOOR
              </span>
              <ul className="app-aurora__chips">
                {IDENTITY_PALETTE.map((color) => (
                  <li key={color.name} className="app-aurora__chip">
                    <span
                      className="app-aurora__swatch"
                      style={{ backgroundColor: color.value }}
                      aria-hidden="true"
                    />
                    {color.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          className="app-section app-section--wide"
          aria-labelledby="noor-features-title"
        >
          <h2 className="app-section__title" id="noor-features-title">
            مميزات التطبيق
          </h2>
          <ul className="app-feature-grid">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="app-feature">
                <span className="app-feature__icon" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <h3 className="app-feature__title">{feature.title}</h3>
                  <p className="app-feature__body">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-screens-title">
          <h2 className="app-section__title" id="noor-screens-title">
            شاشات التطبيق
          </h2>
          <p className="app-section__note">
            يعرض تطبيق NOOR في الإصدار {noorRelease.version} الشاشات التالية،
            جميعها بالتصميم الزجاجي الجديد:
          </p>
          <ul className="noor-screen-list">
            {SCREENS.map((screen) => (
              <li key={screen} className="noor-screen-list__item">
                {screen}
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-notes-title">
          <h2 className="app-section__title" id="noor-notes-title">
            ما الجديد في {noorRelease.version}
          </h2>
          <ul className="app-check-list">
            {RELEASE_HIGHLIGHTS.map((highlight) => (
              <li key={highlight}>
                <span className="app-check-list__icon" aria-hidden="true">
                  ✓
                </span>
                {highlight}
              </li>
            ))}
          </ul>
          <p className="app-section__note noor-notes__link">
            <a
              href={noorRelease.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              ملاحظات الإصدار الكاملة
            </a>
          </p>
        </section>

        <section className="app-section" aria-labelledby="noor-info-title">
          <h2 className="app-section__title" id="noor-info-title">
            معلومات التطبيق
          </h2>
          <dl className="app-spec">
            <div className="app-spec__row">
              <dt>اسم التطبيق</dt>
              <dd>NOOR</dd>
            </div>
            <div className="app-spec__row">
              <dt>المنصة</dt>
              <dd>Android</dd>
            </div>
            <div className="app-spec__row">
              <dt>الإصدار</dt>
              <dd dir="ltr">{noorRelease.version}</dd>
            </div>
            <div className="app-spec__row">
              <dt>رقم النسخة (Version Code)</dt>
              <dd dir="ltr">{noorRelease.versionCode}</dd>
            </div>
            <div className="app-spec__row">
              <dt>الحد الأدنى لنظام أندرويد</dt>
              <dd dir="ltr">
                {noorRelease.minAndroid} (API {noorRelease.minSdk})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>الفئة</dt>
              <dd>القرآن والأذكار</dd>
            </div>
            <div className="app-spec__row">
              <dt>المطوّر الرسمي</dt>
              <dd>TECH VISION DZ</dd>
            </div>
            <div className="app-spec__row">
              <dt>اسم الحزمة</dt>
              <dd dir="ltr">
                <code>{noorRelease.packageName}</code>
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>صيغة الملف</dt>
              <dd dir="ltr">APK</dd>
            </div>
            <div className="app-spec__row">
              <dt>اسم ملف APK</dt>
              <dd dir="ltr">{noorRelease.apkAssetName}</dd>
            </div>
            <div className="app-spec__row">
              <dt>حجم ملف APK</dt>
              <dd dir="ltr">
                {noorRelease.apkSizeBytes.toLocaleString('en-US')} بايت (
                {noorRelease.apkSizeLabel})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>تاريخ النشر</dt>
              <dd dir="ltr">{RELEASE_DATE}</dd>
            </div>
          </dl>
        </section>

        <section className="app-section" aria-labelledby="noor-download-title">
          <h2 className="app-section__title" id="noor-download-title">
            التحميل
          </h2>
          <div className="app-download">
            <p className="app-download__lead">
              الإصدار الحالي ({noorRelease.version}) متاح للتحميل مباشرة من
              صفحة الإصدارات الرسمية على GitHub، وهي المصدر الرسمي الموصى به.
              الملف هو حزمة التثبيت الرسمية الموقّعة من TECH VISION DZ، ولا
              يتضمن التطبيق أي أداة تحديث تلقائي.
            </p>
            <dl className="app-download__spec">
              <div>
                <dt>الإصدار</dt>
                <dd dir="ltr">{noorRelease.version}</dd>
              </div>
              <div>
                <dt>رقم النسخة</dt>
                <dd dir="ltr">{noorRelease.versionCode}</dd>
              </div>
              <div>
                <dt>الحجم</dt>
                <dd dir="ltr">{noorRelease.apkSizeLabel}</dd>
              </div>
            </dl>
                        <div className="app-download__actions">
              <button type="button" className="button button--primary button--lg" onClick={() => { void handleNoorDownload() }} disabled={noorBusy}>
                التحميل الرسمي — GitHub ({noorRelease.version})
              </button>
              <ButtonLink variant="secondary" size="lg" to="/go/release/noor-android">
                عرض الإصدار على GitHub
              </ButtonLink>
              <ButtonLink variant="secondary" size="lg" to={APKPURE_URL} target="_blank" rel="noopener noreferrer" aria-label="التحميل البديل عبر APKPure">
                التحميل البديل — APKPure
              </ButtonLink>
            </div>
            <p className="app-download__note">
              تُوزَّع تحديثات NOOR يدويًا: تنزّل الإصدار الجديد من هذه الصفحة أو
              من صفحة الإصدارات الرسمية وتثبّته بنفسك. أُزيل نظام التحديث
              الداخلي في الإصدار {noorRelease.version}، فلم يبقَ في التطبيق أي
              فحص تحديثات أو تنزيل أو تثبيت تلقائي.
            </p>
          </div>

          <div className="app-sha">
            <h3 className="app-sha__title">بصمة ملف APK (SHA-256)</h3>
            <p className="app-sha__text">
              قارن بصمة الملف بعد التنزيل للتأكد من أن ملف APK أصلي ولم يتم
              التلاعب به. هذه بصمة ملف APK وليست بصمة شهادة التوقيع.
            </p>
            <code className="app-sha__value" dir="ltr">
              {noorRelease.sha256}
            </code>
            <CopyValueButton
              value={noorRelease.sha256}
              ariaLabel="نسخ بصمة ملف APK (SHA-256)"
              label="نسخ البصمة"
            />
          </div>

          <div className="app-sha noor-signing">
            <h3 className="app-sha__title">
              شهادة التوقيع الإنتاجية (بصمة الشهادة)
            </h3>
            <p className="app-sha__text">
              هذه بصمة شهادة التوقيع التي وُقّع بها الإصدار الإنتاجي، وهي
              مختلفة عن بصمة ملف APK أعلاه. تُستخدم للتحقق من أن الإصدارات
              القادمة موقّعة بالشهادة نفسها.
            </p>
            <code className="app-sha__value" dir="ltr">
              {noorRelease.signingCertificateSha256}
            </code>
            <CopyValueButton
              value={noorRelease.signingCertificateSha256}
              ariaLabel="نسخ بصمة شهادة التوقيع"
              label="نسخ البصمة"
            />
          </div>
        </section>

        <section className="app-section" aria-labelledby="noor-security-title">
          <h2 className="app-section__title" id="noor-security-title">
            الأمان والأصالة
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">
              نزّل NOOR من صفحة الإصدارات الرسمية على GitHub أو من هذه الصفحة.
              قبل التثبيت، تحقّق من اسم التطبيق واسم الحزمة ورقم النسخة، ولا
              تثبّت نسخًا مخترقة أو معدّلة.
            </p>
            <ul className="app-check-list">
              {SECURITY_POINTS.map((point) => (
                <li key={point}>
                  <span className="app-check-list__icon" aria-hidden="true">
                    ✓
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="app-card__note">
              بعد التحميل، احسب SHA-256 للملف وقارنه بالقيمة أعلاه للتأكد من
              سلامته. لا تثبّت ملفات APK من مصادر غير موثوقة.
            </p>
          </div>
        </section>

        <section className="app-section" aria-labelledby="noor-install-title">
          <h2 className="app-section__title" id="noor-install-title">
            طريقة التثبيت
          </h2>
          <ol className="app-steps">
            {INSTALL_STEPS.map((step, index) => (
              <li key={index} className="app-steps__item">
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="app-section" aria-labelledby="noor-privacy-title">
          <h2 className="app-section__title" id="noor-privacy-title">
            الخصوصية
          </h2>
          <p className="app-section__note">
            يعمل NOOR دون حساب ولا إعلانات ولا تحليلات. تُحفظ إعدادات التطبيق
            والعلامات وتقدّم القراءة وعدّادات الأذكار والتسبيح ومواقيت الصلاة
            على جهازك، ويتصل التطبيق بخدمات خارجية محدّدة فقط: Aladhan لمواقيت
            الصلاة، وEveryAyah لبثّ التلاوة، وخدمات موقع Google Play لحساب
            الموقع عند تفعيل الموقع التلقائي. لا يتضمن التطبيق أي فحص تحديثات
            ولا إبلاغ عن الحساب.
          </p>
          <p>
            <a className="button button--secondary" href={NOOR_PRIVACY_PATH}>
              سياسة خصوصية NOOR
            </a>
          </p>
        </section>

        <section className="app-section" aria-labelledby="noor-links-title">
          <h2 className="app-section__title" id="noor-links-title">
            روابط مفيدة
          </h2>
          <ul className="app-links">
            {RESOURCE_LINKS.map((link) => (
              <li key={link.label} className="app-links__item">
                <a
                  className="app-links__link"
                  href={link.href}
                  {...(link.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {link.label}
                </a>
                <p className="app-links__note">{link.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="app-privacy-link">
          لمعرفة كيفية تعامل التطبيق مع بياناتك، اقرأ{' '}
          <a href={NOOR_PRIVACY_PATH}>سياسة خصوصية NOOR</a>.
        </p>
      </Container>
    </div>
  )
}
