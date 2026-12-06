import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { appRelease } from '../lib/app-release'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const GITHUB_REPO_URL =
  'https://github.com/TechVisionDZ/tech-vision-dz-android'

// العنوان المستخدم في النسخة السابقة من هذه الصفحة لتطبيق
// com.techvisiondz.app على APKPure.
const APKPURE_URL = 'https://apkpure.com/p/com.techvisiondz.app'

const FEATURES = [
  {
    title: 'أخبار ومقالات تقنية',
    body: 'تصفح آخر المقالات المنشورة في التقنية والذكاء الاصطناعي والهواتف والبرمجيات.',
  },
  {
    title: 'البحث في المحتوى',
    body: 'ابحث في المقالات بالكلمات المفتاحية واعثر على ما يهمك بسرعة.',
  },
  {
    title: 'الأقسام والمؤلفون والوسوم',
    body: 'تنقّل بين الأقسام، وتابع كتّابك المفضلين، واستكشف المقالات حسب الوسوم.',
  },
  {
    title: 'دليل المصادر التقنية',
    body: 'دليل مدمج للمصادر والمواقع التقنية الموثوقة، مع البحث والتصفية حسب المجال.',
  },
  {
    title: 'نسخ المقالات بلغات متعددة',
    body: 'بدّل بين النسخ المتاحة من المقال: الدارجة والعربية والفرنسية والإنجليزية والروسية.',
  },
  {
    title: 'حسابات اختيارية',
    body: 'أنشئ حسابًا أو سجّل الدخول لتفعيل حفظ المقالات، مع إمكانية استعادة كلمة المرور.',
  },
  {
    title: 'حفظ المقالات',
    body: 'احفظ المقالات لمتابعتها لاحقًا، وتُزامن قائمتك مع حسابك.',
  },
  {
    title: 'إشعارات تحت تحكمك',
    body: 'قنوات منفصلة للأخبار والإعلانات والتنبيهات العاجلة، مع مفتاح رئيسي لكل قناة.',
  },
  {
    title: 'المظهر واللغة',
    body: 'وضع فاتح أو داكن أو حسب النظام، وواجهة بالعربية أو الإنجليزية أو الفرنسية أو الروسية.',
  },
  {
    title: 'مشاركة وروابط مباشرة',
    body: 'شارك المقالات برابط موقع TECH VISION DZ، وتُفتح روابط المقالات مباشرة في التطبيق.',
  },
]

const AURORA_POINTS = [
  {
    title: 'أسطح زجاجية شفافة',
    body: 'بطاقات وأشرطة بطبقات شفافة مع حدود ضوئية رقيقة بدل الأسطح المسطحة.',
  },
  {
    title: 'ضبابية خلفية',
    body: 'تأثير blur على الخلفيات يمنح المحتوى عمقًا ويحافظ على وضوح النص.',
  },
  {
    title: 'تدرجات أزرق وبنفسجي وأكوا',
    body: 'هوية لونية زرقاء أساسية مع لمسات بنفسجية وأكوا وإضاءة محيطة.',
  },
  {
    title: 'مكوّنات دائرية وطباعة أنيقة',
    body: 'زوايا ناعمة، أيقونات متناسقة، وتسلسل طباعي أوضح في الوضعين الفاتح والداكن.',
  },
]

const AURORA_PALETTE = [
  { name: 'أزرق', value: '#4CB2FF' },
  { name: 'بنفسجي', value: '#8BA0FF' },
  { name: 'أكوا', value: '#35D6E8' },
]

const INSTALL_STEPS = [
  'نزّل ملف APK الرسمي من قسم التحميل أعلى الصفحة أو من صفحة الإصدارات الرسمية.',
  'افتح الملف المحمّل على هاتفك.',
  'إذا طلب الهاتف ذلك، اسمح بالتثبيت من هذا المصدر.',
  'أكمل عملية التثبيت.',
  'افتح تطبيق TECH VISION DZ وابدأ التصفح.',
]

const AUTH_POINTS = [
  'إصدار رسمي من TECH VISION DZ',
  'ملف APK أصلي غير معدّل',
  'تأكد من مطابقة اسم الحزمة والإصدار قبل التثبيت',
  'بصمة SHA-256 متاحة للتحقق',
  'لا يوجد أي ملف مخترق أو معدّل (cracked / modded)',
]

const RESOURCE_LINKS = [
  {
    label: 'سياسة خصوصية التطبيق',
    href: '/app/privacy',
    note: 'تفاصيل البيانات والأذونات والخدمات الخارجية في الإصدار الحالي.',
    external: false,
  },
  {
    label: 'موقع TECH VISION DZ',
    href: '/',
    note: 'الموقع الرسمي: الأخبار والمقالات والأقسام.',
    external: false,
  },
  {
    label: 'مستودع التطبيق على GitHub',
    href: GITHUB_REPO_URL,
    note: 'مستودع TechVisionDZ/tech-vision-dz-android.',
    external: true,
  },
  {
    label: 'صفحة الإصدار الرسمية',
    href: appRelease.releaseUrl,
    note: `ملاحظات الإصدار ${appRelease.releaseTag} وملفات التحميل.`,
    external: true,
  },
]

function CheckMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function AppPage() {
  usePageMeta({
    title: 'التطبيق',
    description:
      `حمّل تطبيق TECH VISION DZ الرسمي لنظام أندرويد، الإصدار ${appRelease.version} (رقم النسخة ${appRelease.versionCode}) بتصميم Aurora Glass: أخبار ومقالات تقنية، بحث، أقسام، مصادر، حفظ المقالات وإشعارات. يتطلب ${appRelease.minAndroid} (API ${appRelease.minSdk}).`,
    canonicalPath: '/app',
    jsonLd: [
      softwareApplicationSchema({
        name: appRelease.name,
        url: canonicalUrl('/app'),
        softwareVersion: appRelease.version,
        operatingSystem: `${appRelease.minAndroid} (API ${appRelease.minSdk})`,
        fileSize: `${(appRelease.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: 'التطبيق', path: '/app' },
      ]),
    ],
  })

  return (
    <div className="page-section app-page">
      <Container>
        <section className="app-hero app-hero--aurora">
          <img
            className="app-hero__icon"
            src="/images/app-icon-tech-vision-dz.png"
            width={512}
            height={512}
            alt="أيقونة تطبيق TECH VISION DZ"
          />
          <span className="app-hero__badge">التطبيق الرسمي · Aurora Glass</span>
          <h1 className="app-hero__title">تطبيق TECH VISION DZ للأندرويد</h1>
          <p className="app-hero__subtitle">
            تجربة قراءة جديدة لأخبار التكنولوجيا والذكاء الاصطناعي، بواجهة
            Aurora Glass الزجاجية وهوية زرقاء مميزة، مباشرة من هاتفك.
          </p>
          <div className="app-hero__actions">
            <ButtonLink
              variant="primary"
              size="lg"
              to={appRelease.apkDownloadUrl}
              download
            >
              تحميل APK الرسمي ({appRelease.version})
            </ButtonLink>
            <ButtonLink
              variant="secondary"
              size="lg"
              to={appRelease.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              صفحة الإصدار الرسمية
            </ButtonLink>
          </div>
          <p className="app-hero__meta" dir="ltr">
            v{appRelease.version} ({appRelease.versionCode}) • APK •{' '}
            {appRelease.minAndroid} • {appRelease.apkSizeLabel}
          </p>
          <ul className="app-hero__facts">
            <li>المنصة: Android</li>
            <li>الفئة: التقنية والأخبار</li>
            <li>المطوّر: TECH VISION DZ</li>
            <li>تحديثات يدوية عبر الإصدارات الرسمية</li>
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-aurora-title">
          <h2 className="app-section__title" id="app-aurora-title">
            تصميم Aurora Glass
          </h2>
          <p className="app-section__note">
            بدأ الإصدار 1.2.19 تحولًا كاملًا في واجهة التطبيق إلى هوية Aurora
            Glass، ويحافظ الإصدار الحالي عليها: أسطح زجاجية شفافة، ضبابية خلفية،
            تدرجات زرقاء وبنفسجية وأكوا، وإضاءة محيطة، مع مكوّنات دائرية وطباعة
            أنيقة في الوضعين الفاتح والداكن.
          </p>
          <div className="app-aurora">
            <div className="app-aurora__grid">
              {AURORA_POINTS.map((point) => (
                <div key={point.title} className="app-aurora__point">
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              ))}
            </div>
            <div className="app-aurora__palette">
              <span className="app-aurora__palette-label">
                لوحة ألوان مستوحاة من الهوية
              </span>
              <ul className="app-aurora__chips">
                {AURORA_PALETTE.map((color) => (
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

        <section className="app-section app-section--wide" aria-labelledby="app-features-title">
          <h2 className="app-section__title" id="app-features-title">
            مميزات التطبيق
          </h2>
          <ul className="app-feature-grid">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="app-feature">
                <span className="app-feature__icon">
                  <CheckMark />
                </span>
                <div>
                  <h3 className="app-feature__title">{feature.title}</h3>
                  <p className="app-feature__body">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-info-title">
          <h2 className="app-section__title" id="app-info-title">
            معلومات التطبيق
          </h2>
          <dl className="app-spec">
            <div className="app-spec__row">
              <dt>اسم التطبيق</dt>
              <dd>TECH VISION DZ</dd>
            </div>
            <div className="app-spec__row">
              <dt>المنصة</dt>
              <dd>Android</dd>
            </div>
            <div className="app-spec__row">
              <dt>الإصدار</dt>
              <dd dir="ltr">{appRelease.version}</dd>
            </div>
            <div className="app-spec__row">
              <dt>رقم النسخة (Version Code)</dt>
              <dd dir="ltr">{appRelease.versionCode}</dd>
            </div>
            <div className="app-spec__row">
              <dt>الحد الأدنى لنظام أندرويد</dt>
              <dd dir="ltr">
                {appRelease.minAndroid} (API {appRelease.minSdk})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>الفئة</dt>
              <dd>التقنية والأخبار</dd>
            </div>
            <div className="app-spec__row">
              <dt>المطوّر الرسمي</dt>
              <dd>TECH VISION DZ</dd>
            </div>
            <div className="app-spec__row">
              <dt>اسم الحزمة</dt>
              <dd dir="ltr">
                <code>{appRelease.packageName}</code>
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>صيغة الملف</dt>
              <dd dir="ltr">APK</dd>
            </div>
            <div className="app-spec__row">
              <dt>حجم ملف APK</dt>
              <dd dir="ltr">
                {appRelease.apkSizeBytes.toLocaleString('en-US')} بايت (
                {appRelease.apkSizeLabel})
              </dd>
            </div>
          </dl>
        </section>

        <section className="app-section" aria-labelledby="app-download-title">
          <h2 className="app-section__title" id="app-download-title">
            التحميل
          </h2>
          <div className="app-download">
            <p className="app-download__lead">
              الإصدار الحالي متاح للتحميل مباشرة من صفحة الإصدارات الرسمية على
              GitHub. الملف هو حزمة التثبيت الرسمية الموقّعة من TECH VISION DZ
              ولا يتضمن التطبيق أي أداة تحديث تلقائي. يُعدّ GitHub المصدر
              الرسمي الموصى به، ويتوفر APKPure كخيار بديل للتحميل.
            </p>
            <dl className="app-download__spec">
              <div>
                <dt>الإصدار</dt>
                <dd dir="ltr">{appRelease.version}</dd>
              </div>
              <div>
                <dt>رقم النسخة</dt>
                <dd dir="ltr">{appRelease.versionCode}</dd>
              </div>
              <div>
                <dt>الحد الأدنى</dt>
                <dd>{appRelease.minAndroid}</dd>
              </div>
            </dl>
            <div className="app-download__actions">
              <ButtonLink
                variant="primary"
                size="lg"
                to={appRelease.apkDownloadUrl}
                download
              >
                التحميل الرسمي — GitHub ({appRelease.version})
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                size="lg"
                to={appRelease.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                عرض الإصدار على GitHub
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                size="lg"
                to={APKPURE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                التحميل البديل — APKPure
              </ButtonLink>
            </div>
            <p className="app-download__note">
              تُوزَّع تحديثات التطبيق يدويًا: تنزّل الإصدار الجديد من الصفحة
              الرسمية وتثبّته بنفسك. لا يفحص التطبيق وجود تحديثات، ولا ينزّل
              ملفات APK، ولا يثبّت أي تحديث تلقائيًا.
            </p>
          </div>

          <div className="app-sha">
            <h3 className="app-sha__title">التحقق من بصمة الملف (SHA-256)</h3>
            <p className="app-sha__text">
              قارن بصمة الملف بعد التحميل للتأكد من أن الملف أصلي ولم يتم
              التلاعب به:
            </p>
            <code className="app-sha__value" dir="ltr">
              {appRelease.sha256}
            </code>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-auth-title">
          <h2 className="app-section__title" id="app-auth-title">
            الأمان والأصالة
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">
              نزّل تطبيق TECH VISION DZ لأندرويد من صفحة الإصدارات الرسمية على
              GitHub، أو من APKPure كخيار بديل. قبل التثبيت، تحقق من اسم التطبيق واسم الحزمة والمُنشئ، ولا تثبّت
              نسخًا مخترقة أو معدّلة.
            </p>
            <ul className="app-check-list">
              {AUTH_POINTS.map((point) => (
                <li key={point}>
                  <span className="app-check-list__icon">
                    <CheckMark />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="app-card__note">
              بعد تحميل الملف، تحقق من بصمة SHA-256 وقارنها بالقيمة أعلاه
              للتأكد من سلامة الملف. لا تثبّت ملفات APK من مصادر غير موثوقة.
            </p>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-install-title">
          <h2 className="app-section__title" id="app-install-title">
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

        <section className="app-section" aria-labelledby="app-links-title">
          <h2 className="app-section__title" id="app-links-title">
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
          <a href="/app/privacy">سياسة خصوصية التطبيق</a>.
        </p>
      </Container>
    </div>
  )
}
