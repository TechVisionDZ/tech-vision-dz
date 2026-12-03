import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { appRelease } from '../lib/app-release'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const FEATURES = [
  'تصفح أخبار ومقالات TECH VISION DZ',
  'تبديل لغة المقالات',
  'البحث في المحتوى',
  'الأقسام',
  'المؤلفون',
  'الوسوم',
  'حسابات المستخدمين',
  'حفظ المقالات',
  'التصفح العام بدون تسجيل دخول',
]

const AUTH_POINTS = [
  'إصدار رسمي من TECH VISION DZ',
  'ملف APK أصلي غير معدّل',
  'تأكد من مطابقة اسم الحزمة والإصدار قبل التثبيت',
  'بصمة SHA-256 متاحة للتحقق',
  'لا يوجد أي ملف مخترق أو معدّل (cracked / modded)',
]

const INSTALL_STEPS = [
  'نزّل ملف APK الرسمي من صفحة الإصدارات، أو حمّل التطبيق من APKPure.',
  'افتح الملف المحمّل على هاتفك.',
  'إذا طلب الهاتف ذلك، اسمح بالتثبيت من هذا المصدر.',
  'أكمل عملية التثبيت.',
  'افتح تطبيق TECH VISION DZ وابدأ التصفح.',
]

const APKPURE_URL = 'https://apkpure.com/p/com.techvisiondz.app'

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
      `حمّل تطبيق TECH VISION DZ الرسمي لنظام أندرويد (الإصدار ${appRelease.version}). تصفح الأخبار والمقالات وتابع أحدث الأخبار التقنية من هاتفك.`,
    canonicalPath: '/app',
    jsonLd: [
      softwareApplicationSchema({
        name: appRelease.name,
        url: canonicalUrl('/app'),
        softwareVersion: appRelease.version,
        operatingSystem: `${appRelease.minAndroid}+`,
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
        <section className="app-hero">
          <img
            className="app-hero__icon"
            src="/images/app-icon-tech-vision-dz.png"
            width={512}
            height={512}
            alt="أيقونة تطبيق TECH VISION DZ"
          />
          <span className="app-hero__badge">التطبيق الرسمي</span>
          <h1 className="app-hero__title">تطبيق TECH VISION DZ للأندرويد</h1>
          <p className="app-hero__subtitle">
            حمّل تطبيق TECH VISION DZ الرسمي واقرأ آخر أخبار التكنولوجيا
            والذكاء الاصطناعي مباشرة من هاتفك.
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
              to={APKPURE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              تنزيل من APKPure
            </ButtonLink>
          </div>
          <p className="app-hero__meta" dir="ltr">
            الإصدار {appRelease.version} • APK • {appRelease.minAndroid}+ •
            حجم الملف {appRelease.apkSizeLabel}
          </p>
        </section>

        <section className="app-section" aria-labelledby="app-info-title">
          <h2 className="app-section__title" id="app-info-title">
            معلومات التطبيق
          </h2>
          <dl className="app-spec">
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
              <dd dir="ltr">{appRelease.minAndroid} / API {appRelease.minSdk}</dd>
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

        <section className="app-section" aria-labelledby="app-features-title">
          <h2 className="app-section__title" id="app-features-title">
            أبرز المميزات
          </h2>
          <ul className="app-features">
            {FEATURES.map((feature) => (
              <li key={feature} className="app-features__item">
                <span className="app-features__icon">
                  <CheckMark />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-auth-title">
          <h2 className="app-section__title" id="app-auth-title">
            الأمان والأصالة
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">
              يمكنك تنزيل تطبيق TECH VISION DZ لأندرويد مباشرة من صفحة
              الإصدارات الرسمية أو عبر APKPure. قبل التثبيت، تحقق من اسم التطبيق
              واسم الحزمة والمُنشئ، ولا تثبّت نسخاً مخترقة أو معدّلة.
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

        <p className="app-privacy-link">
          لمعرفة كيفية تعامل التطبيق مع بياناتك، اقرأ{' '}
          <a href="/app/privacy">سياسة خصوصية التطبيق</a>.
        </p>
      </Container>
    </div>
  )
}