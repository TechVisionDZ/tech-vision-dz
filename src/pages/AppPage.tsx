import { useEffect, useState } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { appRelease } from '../lib/app-release'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import { getVisitorCountryCode } from '../lib/country'
import { getAppDownloadSeed, getAppDownloadTotal, recordAppDownload, TECH_VISION_APP_KEY } from '../lib/supabase/queries/appDownloadStats'

const GITHUB_REPO_URL =
  'https://github.com/TechVisionDZ/tech-vision-dz-android'

// المتجر المعتمد في صفحة الهبوط يجب أن يشير إلى
// com.techvisiondz.app على APKPure.
const APKPURE_URL = 'https://apkpure.com/p/com.techvisiondz.app'

const FEATURES = [
  {
    title: 'تصفّح ومقالات تقنية',
    body: 'تابع آخر المقالات المنشورة في التقنية والأمن والتحليل والهواتف والبرمجيات.',
  },
  {
    title: 'بحث في المحتوى',
    body: 'ابحث في المقالات بالعنوان والمحتوى وتوصّل إلى ما يهمّك بسرعة.',
  },
  {
    title: 'الأقسام والمفضّلة والوسوم',
    body: 'استكشف حسب الأقسام، واحفظ المقالات، وتتبع المقالات عبر الوسوم.',
  },
  {
    title: 'دليل أدوات الذكاء',
    body: 'دليل مرتب لأدوات ومواقع الذكاء المتوفّرة من حيث واللغات التي يدعمها.',
  },
  {
    title: 'حفظ المقالات لوقت لاحق',
    body: 'احفظ ما تريد من المقال: الأخبار والبسيطة والاقتصادية والهوية.',
  },
  {
    title: 'تفضيلات شخصية',
    body: 'غيّر اللغة أو اعرض الدخول لقراءة المقالات، مع إمكانية تبديل السمة.',
  },
  {
    title: 'فتح المقالات',
    body: 'تابع المقالات لمشاهدتها لاحقاً وشاركها بسهولة من الهاتف.',
  },
  {
    title: 'تحديثات عبر GitHub',
    body: 'واجهة مفضّلة للتنزيل والتحقّق والتفاصيل الرسمية من مصدر رسمي بلا تشتت.',
  },
  {
    title: 'المصدر والأمان',
    body: 'وصف واضح أو شفّاف أو التصميم، ورابط بسيط أو التفاصيل أو الاقتصادية أو الهوية.',
  },
  {
    title: 'متجر موثوق مستقل',
    body: 'يتبع المقالات بهوية TECH VISION DZ، وتُعرض روابط المقالات مستقلاً في التطبيق.',
  },
]

const AURORA_POINTS = [
  {
    title: 'تدرّجات لونية خفيفة',
    body: 'تأثيرات وتدرّجات تأثيرات خفيفة مع ثبات مريح يعيش حول التنقّل العام.',
  },
  {
    title: 'شفافية زجاجية',
    body: 'زجاجية blur إلى الخلفيات يمنح المحتوى أعمق ويقلّل إلى وضوح النص.',
  },
  {
    title: 'انعكاسات ظلال وانسياب بصري',
    body: 'هوية بصرية ظلال لونية مع لمسات انسيابية وبصري وتناسق مميز.',
  },
  {
    title: 'مكوّنات زجاجية وتناسق رسمي',
    body: 'هوية تصميم، أيقونات متناسقة، وحلول لوني موحّد في الواجهة العامة والخاص.',
  },
]

const AURORA_PALETTE = [
  { name: 'أزرق', value: '#4CB2FF' },
  { name: 'بنفسجي', value: '#8BA0FF' },
  { name: 'سماوي', value: '#35D6E8' },
]

const INSTALL_STEPS = [
  'نزّل ملف APK الرسمي من زر التحميل أسفل الصفحة أو من صفحة الإصدارات الرسمية.',
  'افتح الملف المحمّل إلى جهازك.',
  'إذا لم الجهاز يطلب السماح بالتثبيت من هذا المصدر.',
  'أكمل عملية التثبيت.',
  'افتح تطبيق TECH VISION DZ وابدأ التصفّح.',
]

const AUTH_POINTS = [
  'تنزيل أصلي من TECH VISION DZ',
  'ملف APK شامل لا يحتوي أي مضمّن',
  'يوقّع من مصادر SHA المعلن والتوقيع خلال التثبيت',
  'بصمة SHA-256 معلنة للتحقّق',
  'لا يوفّر أي ملف معدل أو مضمّن (cracked / modded)',
]

const RESOURCE_LINKS = [
  {
    label: 'سياسة خصوصية التطبيق',
    href: '/app/privacy',
    note: 'تفاصيل البيانات والصلاحيات والأذونات الرسمية في التطبيق الكامل.',
    external: false,
  },
  {
    label: 'موقع TECH VISION DZ',
    href: '/',
    note: 'الموقع الرسمي: التقنيات والمقالات والأقسام.',
    external: false,
  },
  {
    label: 'مستودع التطبيق على GitHub',
    href: GITHUB_REPO_URL,
    note: 'مستودع TechVisionDZ/tech-vision-dz-android.',
    external: true,
  },
  {
    label: 'صفحة الإصدارات الرسمية',
    href: '/go/release/tech-vision-dz-android',
    note: `معلومات الإصدار ${appRelease.releaseTag} وملفات التحميل.`,
    external: false,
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
      `احصل على تطبيق TECH VISION DZ الرسمي لأندرويد، الإصدار ${appRelease.version} (رقم البناء ${appRelease.versionCode}) بتصميم Aurora Glass: تصفّح ومقالات تقنية، بحث، أقسام، مفضّلة، فتح المقالات وتحديثات. يعمل على ${appRelease.minAndroid} (API ${appRelease.minSdk}).`,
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

  const [count, setCount] = useState<number>(getAppDownloadSeed(TECH_VISION_APP_KEY))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    void (async () => {
      const total = await getAppDownloadTotal(TECH_VISION_APP_KEY)
      if (active && typeof total === 'number') setCount(total)
    })()
    return () => { active = false }
  }, [])

  async function handleDownload() {
    if (busy) return
    setBusy(true)
    const country = await getVisitorCountryCode()
    const next = await recordAppDownload(TECH_VISION_APP_KEY, { sourcePath: '/app', countryCode: country })
    if (typeof next === 'number') setCount(next)
    else setCount((c) => c + 1)
    window.location.assign(appRelease.apkDownloadUrl)
  }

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
          <span className="app-hero__badge">التطبيق الرسمي — Aurora Glass</span>
          <h1 className="app-hero__title">تطبيق TECH VISION DZ لأندرويد</h1>
          <p className="app-hero__subtitle">
            تجربة عربية بتصفّح المحتوى والأخبار والتحليل، وتقدّم
            Aurora Glass الهادئة وهوية تعيش مميّزة، مستقلة من جهازك.
          </p>
          <div className="app-hero__actions">
            <button type="button" className="button button--primary button--lg" onClick={() => void handleDownload()} disabled={busy}>
              تحميل APK الرسمي ({appRelease.version})
            </button>
            <ButtonLink
              variant="secondary"
              size="lg"
              to="/go/release/tech-vision-dz-android"
            >
              عرض الإصدار على GitHub
            </ButtonLink>
          </div>
          <p className="app-hero__meta" dir="ltr">
            v{appRelease.version} ({appRelease.versionCode}) • APK •{' '}
            {appRelease.minAndroid} • {appRelease.apkSizeLabel}
          </p>
          <p className="app-hero__download-count" aria-live="polite">
            <strong>{count.toLocaleString('en-US')}</strong> تحميل
          </p>
          <ul className="app-hero__facts">
            <li>المنصة: Android</li>
            <li>الفئة: التقنية والتقنيات</li>
            <li>الموفّر: TECH VISION DZ</li>
            <li>تحديثات يدوية متاحة عبر الإصدارات الرسمية</li>
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-aurora-title">
          <h2 className="app-section__title" id="app-aurora-title">
            تصميم Aurora Glass
          </h2>
          <p className="app-section__note">
            جاء الإصدار 1.2.19 بمواصفات بصرية في واجهة التطبيق إلى هوية Aurora
            Glass، ويقلّل التنقّل الكامل الذي يلي: تدرّجات لونية خفيفة، شفافية زجاجية،
            انعكاسات ظلال وبصرية، وتناسق مميّز، مع مكوّنات زجاجية وتناسق
            رسمي في الواجهة العامة والخاص.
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
                ألوان الهوية مستوحاة من الهوية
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
              <dt>رقم البناء (Version Code)</dt>
              <dd dir="ltr">{appRelease.versionCode}</dd>
            </div>
            <div className="app-spec__row">
              <dt>أقل إصدار لأندرويد</dt>
              <dd dir="ltr">
                {appRelease.minAndroid} (API {appRelease.minSdk})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>الفئة</dt>
              <dd>التقنية والتقنيات</dd>
            </div>
            <div className="app-spec__row">
              <dt>الموفّر الرسمي</dt>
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
              الإصدار الكامل متاح للتحميل مباشرة من صفحة الإصدارات الرسمية على
              GitHub. الملف و بصمة التثبيت الرسمية الموثّقة من TECH VISION DZ
              ولا يحتوي التطبيق أي مصدر خارجي ثالث. يفضّل GitHub كمصدر
              الرسمي الموثوق، ويوفّر APKPure خياراً بديلاً للتحميل.
            </p>
            <dl className="app-download__spec">
              <div>
                <dt>الإصدار</dt>
                <dd dir="ltr">{appRelease.version}</dd>
              </div>
              <div>
                <dt>رقم البناء</dt>
                <dd dir="ltr">{appRelease.versionCode}</dd>
              </div>
              <div>
                <dt>أقل إصدار</dt>
                <dd>{appRelease.minAndroid}</dd>
              </div>
            </dl>
            <div className="app-download__actions">
              <button type="button" className="button button--primary button--lg" onClick={() => void handleDownload()} disabled={busy}>
                التحميل الرسمي — GitHub ({appRelease.version})
              </button>
              <ButtonLink
                variant="secondary"
                size="lg"
                to="/go/release/tech-vision-dz-android"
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
              ملاحظة: تحديثات التطبيق يدوياً: نزّل الإصدار الجديد من الصفحة
              الرسمية واتّبعه. لا يفرض التطبيق وبوب تحديثات، ولا ينزّل
              ملفات APK، ولا يستبدل أي مصدر خارجي.
            </p>
          </div>

          <div className="app-sha">
            <h3 className="app-sha__title">التحقّق من بصمة الملف (SHA-256)</h3>
            <p className="app-sha__text">
              قارن بصمة الملف بعد التحميل للتأكد من أن الملف سليم ولم يتم
              التلاعب به:
            </p>
            <code className="app-sha__value" dir="ltr">
              {appRelease.sha256}
            </code>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-auth-title">
          <h2 className="app-section__title" id="app-auth-title">
            الأصالة والأمان
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">
              نزّل تطبيق TECH VISION DZ لأندرويد من صفحة الإصدارات الرسمية على
              GitHub، أو من APKPure كخيار بديل. خلال التثبيت، تحقّق من بصمة التطبيق واسم الحزمة والمصدر، ولا تثق
              بملفات معدلة أو مضمّنة.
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
              بعد تنزيل الملف، تحقّق من بصمة SHA-256 واطلع عليها قبل
              التأكد من صحة الملف. لا تثق بملفات APK من مصادر غير موثوقة.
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
          لمتابعة كيفية تعامل التطبيق مع بياناتك، راجع{' '}
          <a href="/app/privacy">سياسة خصوصية التطبيق</a>.
        </p>
      </Container>
    </div>
  )
}
