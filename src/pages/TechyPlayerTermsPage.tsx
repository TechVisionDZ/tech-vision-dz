import { useState, useRef, useEffect } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import {
  techyPlayerCopy,
  type TechyPlayerLanguage,
  TECHY_PLAYER_LANGUAGES,
} from '../lib/techy-player-content'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const CONTACT_EMAIL = 'techyplayer@techvisiondz.com'

interface TermsCopy {
  langSwitchLabel: string
  metaTitle: string
  metaDescription: string
  title: string
  effectiveDate: string
  sections: { title: string; body: string }[]
  backLabel: string
}

const TERMS_COPY: Record<TechyPlayerLanguage, TermsCopy> = {
  ar: {
    langSwitchLabel: 'اختيار لغة الصفحة',
    metaTitle: 'شروط الخدمة — Techy Player',
    metaDescription: 'شروط الخدمة الرسمية لـ Techy Player. شروط الاستخدام وحقوق النشر.',
    title: 'شروط الخدمة — Techy Player',
    effectiveDate: 'تاريخ السريان: 7 نوفمبر 2026',
    sections: [
      {
        title: 'منح الترخيص',
        body: 'Techy Player هو برنامج مملوك ومغلق المصدر. بتنزيل واستخدام Techy Player، يتم منحك ترخيص محدود وغير حصري وغير قابل للنقل لاستخدام التطبيق على أجهزة أندرويد الشخصية.',
      },
      {
        title: 'حقوق النشر',
        body: 'Techy Player مملوك لـ TECH VISION DZ و Younes Meliani. جميع الحقوق محفوظة. الكود المصدري غير مرخص للاستخدام أو إعادة الاستخدام أو التعديل أو إعادة التوزيع أو إنشاء أعمال مشتقة.',
      },
      {
        title: 'القيود',
        body: 'لا يجوز لك: هندسة عكسية أو فك تشفير أو تجميع التطبيق، تعديل أو تكييف أو إنشاء أعمال مشتقة، إعادة التوزيع أو بيع نسخ من التطبيق، إزالة أو تغيير أي إشعارات حقوق النشر أو علامات الملكية.',
      },
      {
        title: 'تراخيص الطرف الثالث',
        body: 'يتضمن Techy Player برمجيات مفتوحة المصدر مرخصة بموجب شروطها الخاصة: AndroidX (Apache License 2.0)، Jetpack Compose (Apache License 2.0)، AndroidX Media3 / ExoPlayer (Apache License 2.0)، Kotlin (Apache License 2.0). راجع THIRD_PARTY_NOTICES.md في مستودع GitHub للحصول على الإسنادات الكاملة.',
      },
      {
        title: 'إخلاء المسؤولية',
        body: 'يُقدم Techy Player "كما هو" دون أي ضمان من أي نوع، صريح أو ضمني، بما في ذلك على سبيل المثال لا الحصر، ضمانات القابلية للتسويق والملاءمة لغرض معين وعدم الانتهاك.',
      },
      {
        title: 'تحديد المسؤولية',
        body: 'في أي حال من الأحوال، لن يكون TECH VISION DZ أو Younes Meliani مسؤولين عن أي أضرار مباشرة أو غير مباشرة أو عرضية أو خاصة أو تبعية ناتجة عن استخدام أو عدم القدرة على استخدام Techy Player.',
      },
      {
        title: 'الخصوصية',
        body: 'يخضع استخدامك لـ Techy Player أيضًا لسياسة الخصوصية، التي تصف ممارسات معالجة البيانات المحلية للتطبيق.',
      },
      {
        title: 'الإنهاء',
        body: 'هذا الترخيص ساري حتى يتم إنهاؤه. تنتهي حقوقك بموجب هذا الترخيص تلقائيًا إذا فشلت في الامتثال لأي شروط.',
      },
      {
        title: 'القانون الحاكم',
        body: 'تخضع هذه الشروط لقوانين الجزائر. يجب حل أي نزاعات في محاكم الجزائر.',
      },
      {
        title: 'التواصل',
        body: `للأسئلة حول هذه الشروط، تواصل مع TECH VISION DZ عبر الموقع الرسمي أو مستودع GitHub. للأسئلة العامة، تواصل عبر البريد الإلكتروني: ${CONTACT_EMAIL}`,
      },
    ],
    backLabel: 'العودة إلى Techy Player',
  },
  en: {
    langSwitchLabel: 'Choose page language',
    metaTitle: 'Terms of Service — Techy Player',
    metaDescription: 'Official terms of service for Techy Player. Terms of use and copyright information.',
    title: 'Terms of Service — Techy Player',
    effectiveDate: 'Effective date: November 7, 2026',
    sections: [
      {
        title: 'License Grant',
        body: 'Techy Player is proprietary, closed-source software. By downloading and using Techy Player, you are granted a limited, non-exclusive, non-transferable license to use the application on personal Android devices.',
      },
      {
        title: 'Copyright',
        body: 'Techy Player is owned by TECH VISION DZ and Younes Meliani. All rights are reserved. The source code is not licensed for public use, reuse, modification, redistribution, or the creation of derivative works.',
      },
      {
        title: 'Restrictions',
        body: 'You may not: reverse engineer, decompile, or disassemble the application; modify, adapt, or create derivative works; redistribute or sell copies of the application; remove or alter any copyright notices or proprietary markings.',
      },
      {
        title: 'Third-Party Licenses',
        body: 'Techy Player incorporates open-source software licensed under their respective terms: AndroidX (Apache License 2.0), Jetpack Compose (Apache License 2.0), AndroidX Media3 / ExoPlayer (Apache License 2.0), Kotlin (Apache License 2.0). See THIRD_PARTY_NOTICES.md in the GitHub repository for complete attributions.',
      },
      {
        title: 'Disclaimer of Warranty',
        body: 'Techy Player is provided "as is" without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, and non-infringement.',
      },
      {
        title: 'Limitation of Liability',
        body: 'In no event shall TECH VISION DZ or Younes Meliani be liable for any direct, indirect, incidental, special, or consequential damages arising from the use or inability to use Techy Player.',
      },
      {
        title: 'Privacy',
        body: 'Your use of Techy Player is also governed by the Privacy Policy, which describes the app\'s local-first data handling practices.',
      },
      {
        title: 'Termination',
        body: 'This license is effective until terminated. Your rights under this license will terminate automatically if you fail to comply with any terms.',
      },
      {
        title: 'Governing Law',
        body: 'These terms are governed by the laws of Algeria. Any disputes shall be resolved in the courts of Algeria.',
      },
      {
        title: 'Contact',
        body: `For questions about these terms, contact TECH VISION DZ through the official website or GitHub repository. For general inquiries, contact via email: ${CONTACT_EMAIL}`,
      },
    ],
    backLabel: 'Back to Techy Player',
  },
  fr: {
    langSwitchLabel: 'Choisir la langue de la page',
    metaTitle: 'Conditions d\'utilisation — Techy Player',
    metaDescription: 'Conditions d\'utilisation officielles de Techy Player. Conditions d\'utilisation et informations sur le droit d\'auteur.',
    title: 'Conditions d\'utilisation — Techy Player',
    effectiveDate: 'Date d\'effet : 7 novembre 2026',
    sections: [
      {
        title: 'Octroi de licence',
        body: 'Techy Player est un logiciel propriétaire fermé. En téléchargeant et en utilisant Techy Player, vous bénéficiez d\'une licence limitée, non exclusive et non transférable pour utiliser l\'application sur des appareils Android personnels.',
      },
      {
        title: 'Droit d\'auteur',
        body: 'Techy Player appartient à TECH VISION DZ et Younes Meliani. Tous droits réservés. Le code source n\'est pas concédé pour une utilisation publique, une réutilisation, une modification, une redistribution ou la création d\'œuvres dérivées.',
      },
      {
        title: 'Restrictions',
        body: 'Vous ne pouvez pas : ingénierie inverse, décompiler ou désassembler l\'application; modifier, adapter ou créer des œuvres dérivées; redistribuer ou vendre des copies de l\'application; supprimer ou modifier des avis de droit d\'auteur ou des marques exclusives.',
      },
      {
        title: 'Licences tiers',
        body: 'Techy Player intègre des logiciels open source sous leurs conditions respectives : AndroidX (Apache License 2.0), Jetpack Compose (Apache License 2.0), AndroidX Media3 / ExoPlayer (Apache License 2.0), Kotlin (Apache License 2.0). Voir THIRD_PARTY_NOTICES.md dans le dépôt GitHub pour les attributions complètes.',
      },
      {
        title: 'Exonération de garantie',
        body: 'Techy Player est fourni "tel quel" sans garantie d\'aucune sorte, expresse ou implicite, y compris, mais sans s\'y limiter, les garanties de qualité marchande, d\'adéquation à un usage particulier et de non-contrefaçon.',
      },
      {
        title: 'Limitation de responsabilité',
        body: 'En aucun cas TECH VISION DZ ou Younes Meliani ne pourront être tenus responsables des dommages directs, indirects, accessoires, spéciaux ou consécutifs résultant de l\'utilisation ou de l\'incapacité à utiliser Techy Player.',
      },
      {
        title: 'Confidentialité',
        body: 'Votre utilisation de Techy Player est également régie par la politique de confidentialité, qui décrit les pratiques de traitement des données locales de l\'application.',
      },
      {
        title: 'Résiliation',
        body: 'Cette licence est effective jusqu\'à sa résiliation. Vos droits en vertu de cette licence prendront fin automatiquement si vous ne respectez pas les conditions.',
      },
      {
        title: 'Droit applicable',
        body: 'Ces conditions sont régies par les lois de l\'Algérie. Tout litige doit être résolu dans les tribunaux d\'Algérie.',
      },
      {
        title: 'Contact',
        body: `Pour toute question sur ces conditions, contactez TECH VISION DZ via le site officiel ou le dépôt GitHub. Pour les demandes générales, contactez par email : ${CONTACT_EMAIL}`,
      },
    ],
    backLabel: 'Retour à Techy Player',
  },
  ru: {
    langSwitchLabel: 'Выбрать язык страницы',
    metaTitle: 'Условия использования — Techy Player',
    metaDescription: 'Официальные условия использования Techy Player. Условия использования и информация об авторских правах.',
    title: 'Условия использования — Techy Player',
    effectiveDate: 'Дата вступления в силу: 7 ноября 2026',
    sections: [
      {
        title: 'Предоставление лицензии',
        body: 'Techy Player является проприетарным программным обеспечением с закрытым исходным кодом. Загружая и используя Techy Player, вы получаете ограниченную, неисключительную, непередаваемую лицензию на использование приложения на личных устройствах Android.',
      },
      {
        title: 'Авторское право',
        body: 'Techy Player принадлежит TECH VISION DZ и Younes Meliani. Все права защищены. Исходный код не лицензирован для публичного использования, повторного использования, модификации, распространения или создания производных работ.',
      },
      {
        title: 'Ограничения',
        body: 'Вы не можете: выполнять обратную разработку, декомпиляцию или дизассемблирование приложения; изменять, адаптировать или создавать производные работы; распространять или продавать копии приложения; удалять или изменять любые уведомления об авторских правах или proprietary метки.',
      },
      {
        title: 'Лицензии сторонних разработчиков',
        body: 'Techy Player включает программное обеспечение с открытым исходным кодом, лицензированное в соответствии с их условиями: AndroidX (Apache License 2.0), Jetpack Compose (Apache License 2.0), AndroidX Media3 / ExoPlayer (Apache License 2.0), Kotlin (Apache License 2.0). См. THIRD_PARTY_NOTICES.md в репозитории GitHub для полных атрибуций.',
      },
      {
        title: 'Отказ от гарантий',
        body: 'Techy Player предоставляется "как есть" без каких-либо гарантий, явных или подразумеваемых, включая, но не ограничиваясь, гарантии товарной пригодности, пригодности для конкретной цели и ненарушения.',
      },
      {
        title: 'Ограничение ответственности',
        body: 'Ни при каких обстоятельствах TECH VISION DZ или Younes Meliani не несут ответственности за любые прямые, косвенные, случайные, специальные или косвенные убытки, возникшие в результате использования или невозможности использования Techy Player.',
      },
      {
        title: 'Конфиденциальность',
        body: 'Ваше использование Techy Player также регулируется политикой конфиденциальности, которая описывает практики обработки локальных данных приложения.',
      },
      {
        title: 'Прекращение',
        body: 'Эта лицензия действует до её прекращения. Ваши права по этой лицензии автоматически прекращаются, если вы не соблюдаете какие-либо условия.',
      },
      {
        title: 'Применимое право',
        body: 'Эти условия регулируются законами Алжира. Любые споры должны быть разрешены в судах Алжира.',
      },
      {
        title: 'Контакт',
        body: `Для вопросов по этим условиям свяжитесь с TECH VISION DZ через официальный сайт или репозиторий GitHub. Для общих запросов свяжитесь по электронной почте: ${CONTACT_EMAIL}`,
      },
    ],
    backLabel: 'Назад к Techy Player',
  },
}

export function TechyPlayerTermsPage() {
  const [language, setLanguage] = useState<TechyPlayerLanguage>('en')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<TechyPlayerLanguage>(language)
  const copy = TERMS_COPY[language]
  const isRtl = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonicalPath: TECHY_PLAYER_TERMS_PATH,
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isRtl ? 'الرئيسية' : 'Home', path: '/' },
        { name: 'Techy Player', path: TECHY_PLAYER_HOME_PATH },
        { name: isRtl ? 'الشروط' : 'Terms', path: TECHY_PLAYER_TERMS_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-page techy-player-page">
      <Container>
        <div className="techy-player-topbar">
          <span className="techy-player-topbar__brand">Techy Player</span>
          <div className="techy-player-lang-switcher">
            <span className="techy-player-lang-switcher__label">{copy.langSwitchLabel}</span>
            {TECHY_PLAYER_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`techy-player-lang-switcher__button${
                  language === lang.code ? ' techy-player-lang-switcher__button--active' : ''
                }`}
                onClick={() => setLanguage(lang.code)}
                aria-label={lang.label}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <article lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="techy-player-body techy-player-legal">
          <h1 className="techy-player-legal__title" id="techy-player-legal-title" ref={headingRef} tabIndex={-1}>
            {copy.title}
          </h1>
          <p className="techy-player-legal__meta">{copy.effectiveDate}</p>

          {copy.sections.map((section) => (
            <section key={section.title} className="techy-player-legal__section">
              <h2 className="techy-player-legal__section-title">{section.title}</h2>
              <p className="techy-player-legal__section-body">{section.body}</p>
            </section>
          ))}

          <p className="techy-player-legal__footer">
            <ButtonLink variant="secondary" to={TECHY_PLAYER_HOME_PATH}>
              {copy.backLabel}
            </ButtonLink>
          </p>
        </article>
      </Container>
    </div>
  )
}
