import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { noorRelease } from '../lib/noor-release'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const NOOR_APKPURE_URL = 'https://apkpure.com/p/dz.techvision.noor'

const FEATURES = [
  'نص القرآن الكريم مضمّن داخل التطبيق ويعمل دون اتصال بالإنترنت.',
  'الأذكار مضمّنة وتعمل دون اتصال بالإنترنت.',
  'تلاوة صوتية تُبثّ عبر الإنترنت من everyayah.com.',
  'مواقيت الصلاة عبر api.aladhan.com مع ذاكرة مؤقتة لمدة 30 يومًا.',
  'اتجاه القبلة باستخدام الموقع الجغرافي ومستشعر الدوران.',
  'عدّاد التسبيح وحفظ عدّادات الأذكار.',
  'علامات القرآن وتتبّع تقدّم القراءة.',
  'واجهة بالعربية والإنجليزية والفرنسية والروسية.',
  'إدخال إحداثيات الموقع يدويًا عند عدم استخدام الموقع التلقائي.',
]

const INSTALL_STEPS = [
  'اضغط زر تنزيل تطبيق NOOR لتحميل ملف app-release.apk.',
  'بعد اكتمال التنزيل، افتح ملف APK من إشعار التنزيل أو من مدير الملفات.',
  'إذا طلب Android ذلك، اسمح بتثبيت التطبيقات من هذا المصدر لهذا التطبيق فقط.',
  'تحقّق اختياريًا من بصمة SHA-256 ومقارنتها بالقيمة المعروضة في هذه الصفحة.',
  'أكمل التثبيت ثم افتح NOOR.',
]

const SECURITY_POINTS = [
  'هذا هو ملف APK الرسمي المنشور لتطبيق NOOR.',
  'ملف APK أصلي غير معدّل.',
  `ملف app-release.apk المرفق بحجم ${noorRelease.apkSizeBytes.toLocaleString('en-US')} بايت.`,
  'طابقت بصمة SHA-256 المنشورة في بيانات التحديث بصمة الملف المحسوبة محليًا.',
  'طابق اسم الحزمة ورقم النسخة واسم الإصدار القيم المعلنة في بيانات الإصدار.',
  'يتلقى تطبيق NOOR التحديثات حصريًا عبر متاجر التطبيقات الرسمية.',
]

interface CopyFingerprintButtonProps {
  value: string
}

function CopyFingerprintButton({ value }: CopyFingerprintButtonProps) {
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
        aria-label="نسخ بصمة ملف APK (SHA-256)"
      >
        {status === 'copied' ? 'تم النسخ' : 'نسخ البصمة'}
      </button>
      <span className="noor-sha__status" role="status" aria-live="polite">
        {status === 'copied'
          ? 'تم نسخ البصمة إلى الحافظة.'
          : status === 'error'
            ? 'تعذّر النسخ تلقائيًا؛ حدّد البصمة يدويًا.'
            : ''}
      </span>
    </div>
  )
}

export function NoorPage() {
  usePageMeta({
    title: 'NOOR — تطبيق القرآن والأذكار',
    description: `حمّل تطبيق NOOR الرسمي لأندرويد (الإصدار ${noorRelease.version}). قرآن وأذكار ومواقيت صلاة وقبلة وتسبيح، مع التحقق من بصمة SHA-256 وبيانات الإصدار.`,
    canonicalPath: '/Noor',
    ogImage: '/images/noor-icon-512.png',
    ogType: 'website',
    twitterCard: 'summary',
    jsonLd: [
      softwareApplicationSchema({
        name: noorRelease.name,
        url: canonicalUrl('/Noor'),
        downloadUrl: noorRelease.downloadUrl,
        softwareVersion: noorRelease.version,
        operatingSystem: `${noorRelease.minAndroid}+`,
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
            className="noor-hero__icon"
            src="/images/noor-icon-512.png"
            width="512"
            height="512"
            alt="أيقونة تطبيق NOOR"
          />
          <span className="app-hero__badge">تطبيق NOOR الرسمي</span>
          <h1 className="app-hero__title">NOOR — تطبيق القرآن والأذكار</h1>
          <p className="app-hero__subtitle">
            NOOR تطبيق أندرويد للقرآن الكريم والأذكار ومواقيت الصلاة والقبلة
            والتسبيح، بواجهة عربية وإنجليزية وفرنسية وروسية. حمّل الإصدار الرسمي
            وتحقّق من بصمة ملف APK قبل التثبيت.
          </p>
          <div className="app-hero__actions">
            <ButtonLink
              size="lg"
              to={noorRelease.downloadUrl}
              rel="noopener noreferrer"
            >
              تحميل تطبيق NOOR
            </ButtonLink>
            <ButtonLink
              variant="secondary"
              size="lg"
              to={NOOR_APKPURE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              تنزيل من APKPure
            </ButtonLink>
            {noorRelease.aabDownloadUrl && (
              <ButtonLink
                variant="secondary"
                size="lg"
                to={noorRelease.aabDownloadUrl}
                rel="noopener noreferrer"
              >
                تحميل حزمة AAB
              </ButtonLink>
            )}
          </div>
          <p className="app-hero__meta" dir="ltr">
            الإصدار {noorRelease.version} • {noorRelease.minAndroid}+ • حجم
            الملف {noorRelease.apkSizeLabel}
          </p>
        </section>

        <section className="app-section" aria-labelledby="noor-info-title">
          <h2 className="app-section__title" id="noor-info-title">
            معلومات الإصدار
          </h2>
          <dl className="app-spec">
            <div className="app-spec__row">
              <dt>اسم الإصدار</dt>
              <dd dir="ltr">{noorRelease.releaseName}</dd>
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
                {noorRelease.minAndroid} / API {noorRelease.minSdk}
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>اسم الحزمة</dt>
              <dd dir="ltr">
                <code>{noorRelease.packageName}</code>
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>حجم ملف APK</dt>
              <dd dir="ltr">
                {noorRelease.apkSizeBytes.toLocaleString('en-US')} بايت (
                {noorRelease.apkSizeLabel})
              </dd>
            </div>
            {noorRelease.aabDownloadUrl && (
              <div className="app-spec__row">
                <dt>حجم ملف AAB</dt>
                <dd dir="ltr">
                  {noorRelease.aabSizeBytes?.toLocaleString('en-US')} بايت (
                  {noorRelease.aabSizeLabel})
                </dd>
              </div>
            )}
            <div className="app-spec__row">
              <dt>تاريخ النشر</dt>
              <dd dir="ltr">{noorRelease.publishedAt}</dd>
            </div>
          </dl>

          <div className="app-sha">
            <h3 className="app-sha__title">بصمة ملف APK (SHA-256)</h3>
            <p className="app-sha__text">
              قارن بصمة الملف بعد التحميل للتأكد من أن ملف APK أصلي ولم يتم
              التلاعب به. هذه بصمة ملف APK وليست بصمة شهادة التوقيع.
            </p>
            <code className="app-sha__value" dir="ltr">
              {noorRelease.sha256}
            </code>
            <CopyFingerprintButton value={noorRelease.sha256} />
          </div>
          <p className="noor-note">
            البصمة المعروضة هي البصمة المحسوبة من ملف APK للإصدار{' '}
            {noorRelease.version}، وهي مطابقة للبصمة المنشورة في بيانات
            الإصدار. بعد التنزيل، احسب SHA-256 للملف وقارنه بهذه القيمة.
          </p>
        </section>

        {noorRelease.releaseNotes && (
          <section className="app-section" aria-labelledby="noor-notes-title">
            <h2 className="app-section__title" id="noor-notes-title">
              ملاحظات الإصدار
            </h2>
            <div className="app-card" style={{ whiteSpace: 'pre-line', lineHeight: '1.8' }}>
              {noorRelease.releaseNotes}
            </div>
          </section>
        )}

        <section className="app-section" aria-labelledby="noor-features-title">
          <h2 className="app-section__title" id="noor-features-title">
            المميزات
          </h2>
          <ul className="app-features">
            {FEATURES.map((feature) => (
              <li key={feature} className="app-features__item">
                <span className="app-features__icon" aria-hidden="true">
                  ✓
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-security-title">
          <h2 className="app-section__title" id="noor-security-title">
            الأمان والأصالة
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">
              هذا هو ملف APK الرسمي لتطبيق NOOR. لا تثبّت نسخة معدّلة أو من
              مصدر غير موثوق، وتحقّق من اسم الحزمة وبصمة الملف قبل التثبيت.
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
              بعد تحميل الملف، تحقق من بصمة SHA-256 وقارنها بالقيمة أعلاه
              للتأكد من سلامة ملف APK. لا تثبّت ملفات APK من مصادر غير موثوقة.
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
            يخزّن NOOR بيانات الاستخدام محليًا على جهازك، ولا يتضمن نظام
            حسابات. تتصل بعض الوظائف بخدمات خارجية مثل Aladhan وeveryayah
            وخدمة تحديث التطبيق، وقد تعالج تلك الخدمات بيانات تقنية عن الطلبات
            وفق سياساتها. راجع سياسة الخصوصية للتفاصيل الكاملة.
          </p>
          <p>
            <Link className="button button--secondary" to={NOOR_PRIVACY_PATH}>
              سياسة خصوصية NOOR
            </Link>
          </p>
        </section>
      </Container>
    </div>
  )
}
