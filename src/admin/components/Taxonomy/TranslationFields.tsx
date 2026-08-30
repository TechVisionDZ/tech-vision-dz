import type { AdminLanguage } from '../../lib/adminQueries'

export interface TranslationField {
  language_code: string
  name: string
  slug: string
  extra: string
  seo_title: string
  meta_description: string
}

export type TranslationMode = 'author' | 'category' | 'tag'

interface TranslationFieldsProps {
  languages: AdminLanguage[]
  selectedLanguage: string
  onSelectLanguage: (code: string) => void
  translations: TranslationField[]
  mode: TranslationMode
  nameLabel: string
  extraLabel: string
  onNameChange: (langCode: string, name: string) => void
  onSlugManualChange: (langCode: string, slug: string) => void
  onExtraChange: (langCode: string, value: string) => void
  onSeoTitleChange: (langCode: string, value: string) => void
  onMetaDescriptionChange: (langCode: string, value: string) => void
}

function translationComplete(t: TranslationField): boolean {
  return t.name.trim().length > 0 && t.slug.trim().length > 0
}

export function TranslationFields({
  languages,
  selectedLanguage,
  onSelectLanguage,
  translations,
  mode,
  nameLabel,
  extraLabel,
  onNameChange,
  onSlugManualChange,
  onExtraChange,
  onSeoTitleChange,
  onMetaDescriptionChange,
}: TranslationFieldsProps) {
  const current = translations.find((t) => t.language_code === selectedLanguage)
  const currentDir = languages.find((l) => l.code === selectedLanguage)?.is_rtl
    ? 'rtl'
    : 'ltr'

  return (
    <div>
      <div className="admin-language-tabs" role="tablist" aria-label="اللغات">
        {languages.map((language) => {
          const translation = translations.find(
            (t) => t.language_code === language.code,
          )
          const done = translation ? translationComplete(translation) : false
          return (
            <button
              key={language.code}
              type="button"
              role="tab"
              aria-selected={selectedLanguage === language.code}
              className={`admin-language-tab${
                selectedLanguage === language.code
                  ? ' admin-language-tab--active'
                  : ''
              }`}
              onClick={() => onSelectLanguage(language.code)}
            >
              <span>{language.native_name}</span>
              {language.is_primary && (
                <em className="admin-language-tab__primary">عربي</em>
              )}
              <span
                className={`admin-language-tab__state${
                  done ? ' admin-language-tab__state--done' : ''
                }`}
              >
                {done ? '✓' : '—'}
              </span>
            </button>
          )
        })}
      </div>

      {current ? (
        <div>
          <div className="admin-field">
            <label className="admin-field__label">
              {nameLabel} ({current.language_code})
            </label>
            <input
              className="admin-field__control"
              value={current.name}
              onChange={(e) => onNameChange(current.language_code, e.target.value)}
              dir={currentDir}
            />
          </div>

          <div className="admin-field">
            <label className="admin-field__label">
              الرابط (slug) ({current.language_code})
            </label>
            <input
              className="admin-field__control"
              value={current.slug}
              onChange={(e) =>
                onSlugManualChange(current.language_code, e.target.value)
              }
              dir="ltr"
              placeholder="url-slug"
            />
            <span className="admin-field__hint">
              يتولّد تلقائياً من الاسم؛ يمكنك تعديله يدوياً. يجب أن يكون فريداً لكل لغة.
            </span>
          </div>

          {mode !== 'tag' && (
            <div className="admin-field">
              <label className="admin-field__label">
                {extraLabel} ({current.language_code})
              </label>
              <textarea
                className="admin-field__control admin-field__control--textarea"
                rows={3}
                value={current.extra}
                onChange={(e) =>
                  onExtraChange(current.language_code, e.target.value)
                }
                dir={currentDir}
              />
            </div>
          )}

          {mode !== 'tag' && (
            <div className="admin-editor__seo">
              <h3 className="admin-card__subtitle">تحسين محركات البحث (SEO)</h3>
              <div className="admin-field">
                <label className="admin-field__label">عنوان SEO</label>
                <input
                  className="admin-field__control"
                  value={current.seo_title}
                  onChange={(e) =>
                    onSeoTitleChange(current.language_code, e.target.value)
                  }
                  dir={currentDir}
                />
              </div>
              <div className="admin-field">
                <label className="admin-field__label">وصف ميتا</label>
                <textarea
                  className="admin-field__control admin-field__control--textarea"
                  rows={2}
                  value={current.meta_description}
                  onChange={(e) =>
                    onMetaDescriptionChange(
                      current.language_code,
                      e.target.value,
                    )
                  }
                  dir={currentDir}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="admin-editor__placeholder">اختر لغة لعرض حقول الترجمة.</p>
      )}
    </div>
  )
}