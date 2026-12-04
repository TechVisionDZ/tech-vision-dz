import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { noorRelease } from '../lib/noor-release'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const APP_ICON = '/images/noor-app-icon-512.png'

const RELEASE_DATE = noorRelease.publishedAt.slice(0, 10)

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
  'تصميم Fluent Design 2 محدّث بواجهة أكثر اتساقًا ووضوحًا.',
  'تحديث التطبيق من داخله مع التحقق من سلامة ملف APK قبل التثبيت.',
  'مشاركة التطبيق عبر تطبيقات جهازك.',
]

const RELEASE_HIGHLIGHTS = [
  'إعادة تصميم كاملة للواجهة وفق مبادئ Fluent Design 2 عبر جميع الشاشات.',
  'أيقونة تطبيق جديدة، وأيقونة تكيّفية، وأخرى أحادية اللون للسمات الملوّنة.',
  'شارات أرقام السور والآيات أعيد تصميمها لقراءة أوضح.',
  'إصلاح انهيار كان يحدث عند فتح إعدادات الإشعارات وأذونات النظام.',
  'تحديث التطبيق من داخل NOOR عبر إصدارات GitHub الرسمية، مع التحقق من البصمة واسم الحزمة ورقم النسخة وشهادة التوقيع.',
  'دعم التحديثات الإلزامية عندما يتطلب إصدار أحدث ذلك.',
  'زر «مشاركة التطبيق» لإرسال رابط التحميل الرسمي عبر تطبيقات الجهاز.',
]

const INSTALL_STEPS = [
  'اضغط زر تحميل NOOR لتنزيل ملف APK مباشرة من هذه الصفحة.',
  'بعد اكتمال التنزيل، افتح ملف APK من إشعار التنزيل أو من مدير الملفات.',
  'إذا طلب Android ذلك، اسمح بتثبيت التطبيقات من هذا المصدر لهذا التطبيق فقط.',
  'تحقّق اختياريًا من بصمة SHA-256 ومقارنتها بالقيمة المعروضة في هذه الصفحة.',
  'أكمل التثبيت ثم افتح NOOR.',
]

function securityPoints(): string[] {
  return [
    'هذا هو ملف APK الرسمي المنشور لتطبيق NOOR.',
    'ملف APK أصلي غير معدّل.',
    `ملف ${noorRelease.apkAssetName} المرفق بحجم ${noorRelease.apkSizeBytes.toLocaleString('en-US')} بايت.`,
    'طابقت بصمة SHA-256 المحسوبة من الملف البصمة المنشورة في بيانات التحديث.',
    `طابق اسم الحزمة ${noorRelease.packageName} ورقم النسخة ${noorRelease.versionCode} واسم الإصدار ${noorRelease.version} بيانات التطبيق.`,
    'لم يتغيّر اسم الحزمة أو هوية التوقيع، لذلك تُحدَّث النسخ المثبّتة في مكانها.',
    'يتلقى NOOR التحديثات من إصدارات GitHub الرسمية داخل التطبيق، ويتحقق من البصمة واسم الحزمة ورقم النسخة وشهادة التوقيع قبل تثبيتها.',
    'يُثبَّت التحديث عبر مثبّت أندرويد بعد تأكيدك، ولا يثبّت التطبيق أي تحديث بصمت.',
  ]
}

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

const APKPURE_URL = 'https://apkpure.com/p/dz.techvision.noor'

function DownloadNoorButton() {
  const [state, setState] = useState<'idle' | 'started' | 'stalled'>('idle')

  useEffect(() => {
    if (state !== 'started') {
      return
    }
    const timer = window.setTimeout(() => setState('stalled'), 4000)
    return () => window.clearTimeout(timer)
  }, [state])

  return (
    <div className="noor-download">
      <div className="noor-download__buttons">
        <ButtonLink
          variant="primary"
          size="lg"
          to={noorRelease.downloadUrl}
          download={`noor-${noorRelease.version}.apk`}
          onClick={() => setState('started')}
          aria-label={`تحميل تطبيق NOOR ${noorRelease.version} مباشرة`}
        >
          تحميل NOOR {noorRelease.version}
        </ButtonLink>
        <ButtonLink
          variant="secondary"
          size="lg"
          to={APKPURE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          التحميل عبر APKPure
        </ButtonLink>
      </div>
      <p className="noor-download__status" role="status" aria-live="polite">
        {state === 'stalled'
          ? 'إذا لم يبدأ التنزيل تلقائيًا، أعد المحاولة.'
          : state === 'started'
            ? 'بدأ تنزيل ملف APK...'
            : `ملف APK رسمي • ${noorRelease.apkSizeLabel}`}
      </p>
    </div>
  )
}

export function NoorPage() {
  usePageMeta({
    title: 'NOOR — تطبيق القرآن والأذكار',
    description: `حمّل تطبيق NOOR الرسمي لأندرويد (الإصدار ${noorRelease.version}) مباشرة بصيغة APK. قرآن وأذكار ومواقيت صلاة وقبلة وتسبيح، مع التحقق من بصمة SHA-256 وبيانات الإصدار.`,
    canonicalPath: '/Noor',
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    jsonLd: [
      softwareApplicationSchema({
        name: noorRelease.name,
        url: canonicalUrl('/Noor'),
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
            className="app-hero__icon"
            src={APP_ICON}
            width={512}
            height={512}
            alt="أيقونة تطبيق NOOR"
          />
          <span className="app-hero__badge">تطبيق NOOR الرسمي</span>
          <h1 className="app-hero__title">NOOR — تطبيق القرآن والأذكار</h1>
          <p className="app-hero__subtitle">
            NOOR تطبيق أندرويد للقرآن الكريم والأذكار ومواقيت الصلاة والقبلة
            والتسبيح، بواجهة عربية وإنجليزية وفرنسية وروسية. حمّل الإصدار
            الرسمي مباشرة وتحقّق من بصمة ملف APK قبل التثبيت.
          </p>
          <div className="app-hero__actions">
            <DownloadNoorButton />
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
            <div className="app-spec__row">
              <dt>تاريخ النشر</dt>
              <dd dir="ltr">{RELEASE_DATE}</dd>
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
            <a href={noorRelease.releaseUrl} rel="noopener noreferrer">
              ملاحظات الإصدار الكاملة
            </a>
          </p>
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
              {securityPoints().map((point) => (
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
            حسابات ولا يتصل بحساب Google. تتصل بعض الوظائف بخدمات خارجية مثل
            Aladhan وeveryayah وإصدارات GitHub الرسمية للتحديث، وقد تعالج تلك
            الخدمات بيانات تقنية عن الطلبات وفق سياساتها. راجع سياسة الخصوصية
            للتفاصيل الكاملة.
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
