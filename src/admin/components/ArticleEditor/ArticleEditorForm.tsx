import type {
  EditorAuthorOption,
  EditorCategoryOption,
  EditorMediaOption,
  EditorTagOption,
} from '../../lib/adminQueries'
import type { EditorFormState, EditorTranslation, LanguageOption } from './types'
import { getPublicMediaUrl } from '../../../lib/supabase/storage'

interface ArticleEditorFormProps {
  languages: LanguageOption[]
  selectedLanguage: string
  onSelectLanguage: (code: string) => void
  state: EditorFormState
  status: 'draft' | 'published' | 'archived'
  authors: EditorAuthorOption[]
  categories: EditorCategoryOption[]
  tags: EditorTagOption[]
  media: EditorMediaOption[]
  updateField: (patch: Partial<EditorFormState>) => void
  updateTranslation: (langCode: string, patch: Partial<EditorTranslation>) => void
  onTitleChange: (langCode: string, title: string) => void
  onSlugManualChange: (langCode: string, slug: string) => void
  toggleTag: (tagId: string) => void
}

function translationComplete(t: EditorTranslation): boolean {
  return t.title.trim().length > 0 && t.slug.trim().length > 0
}

export function ArticleEditorForm({
  languages,
  selectedLanguage,
  onSelectLanguage,
  state,
  status,
  authors,
  categories,
  tags,
  media,
  updateField,
  updateTranslation,
  onTitleChange,
  onSlugManualChange,
  toggleTag,
}: ArticleEditorFormProps) {
  const current = state.translations.find(
    (t) => t.language_code === selectedLanguage,
  )
  const selectedCover = media.find((m) => m.id === state.coverMediaId)
  const selectedCoverUrl = selectedCover
    ? getPublicMediaUrl(selectedCover.bucket, selectedCover.storage_path)
    : null

  return (
    <div className="admin-editor">
      <section className="admin-card">
        <h2 className="admin-card__title">إعدادات النشر</h2>

        <div className="admin-editor__status">
          <span className="admin-editor__status-label">حالة المقال:</span>
          <span className={`admin-badge admin-badge--${status}`}>{status}</span>
        </div>

        <div className="admin-editor__grid">
          <label className="admin-field">
            <span className="admin-field__label">الكاتب (مطلوب)</span>
            <select
              className="admin-field__control"
              value={state.authorId}
              onChange={(e) => updateField({ authorId: e.target.value })}
            >
              <option value="">— اختر الكاتب —</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.names['ar'] || author.names[selectedLanguage] || ''}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            <span className="admin-field__label">التصنيف</span>
            <select
              className="admin-field__control"
              value={state.categoryId}
              onChange={(e) => updateField({ categoryId: e.target.value })}
            >
              <option value="">بدون تصنيف</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.names['ar'] || category.names[selectedLanguage] || ''}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="admin-editor__grid">
          <label className="admin-field">
            <span className="admin-field__label">وقت القراءة (دقائق)</span>
            <input
              type="number"
              min="0"
              className="admin-field__control"
              value={state.readingTimeMinutes}
              onChange={(e) =>
                updateField({ readingTimeMinutes: e.target.value })
              }
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">النشر المجدول (اختياري)</span>
            <input
              type="datetime-local"
              className="admin-field__control"
              value={state.scheduledFor}
              onChange={(e) => updateField({ scheduledFor: e.target.value })}
              dir="ltr"
            />
            <span className="admin-field__hint">
              يجب أن يكون في المستقبل؛ يُنشر تلقائياً عند حلول الوقت.
            </span>
          </label>
        </div>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={state.featured}
            onChange={(e) => updateField({ featured: e.target.checked })}
          />
          <span>مقال مميز (يظهر في الواجهة الرئيسية)</span>
        </label>
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">صورة الغلاف</h2>
        {media.length === 0 ? (
          <p className="admin-editor__placeholder">
            لا توجد صور مرفوعة — ارفع الصور من صفحة الوسائط أولاً، ثم اختر غلافاً للمقال.
          </p>
        ) : (
          <div className="admin-editor-cover">
            <div className="admin-field admin-field--grow">
              <label className="admin-field__label">الصورة</label>
              <select
                className="admin-field__control"
                value={state.coverMediaId}
                onChange={(e) => updateField({ coverMediaId: e.target.value })}
              >
                <option value="">بدون غلاف</option>
                {media.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.original_name ?? item.id}
                  </option>
                ))}
              </select>
            </div>
            {selectedCoverUrl ? (
              <img
                className="admin-editor-cover__preview"
                src={selectedCoverUrl}
                alt={selectedCover?.original_name ?? 'صورة الغلاف'}
              />
            ) : (
              <span className="admin-editor-cover__preview admin-editor-cover__preview--empty">
                لا غلاف
              </span>
            )}
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-language-tabs" role="tablist" aria-label="اللغات">
          {languages.map((language) => {
            const translation = state.translations.find(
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
                  <em className="admin-language-tab__primary">اللغة الأساسية</em>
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
          <div className="admin-editor__translation">
            <div className="admin-field">
              <label className="admin-field__label">
                العنوان ({current.language_code})
              </label>
              <input
                className="admin-field__control"
                value={current.title}
                onChange={(e) => onTitleChange(current.language_code, e.target.value)}
                dir={
                  languages.find((l) => l.code === current.language_code)?.is_rtl
                    ? 'rtl'
                    : 'ltr'
                }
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
                يتولّد تلقائياً من العنوان؛ يمكنك تعديله يدوياً. يجب أن يكون فريداً لكل لغة.
              </span>
            </div>

            <div className="admin-field">
              <label className="admin-field__label">الملخص (excerpt)</label>
              <textarea
                className="admin-field__control admin-field__control--textarea"
                rows={3}
                value={current.excerpt}
                onChange={(e) =>
                  updateTranslation(current.language_code, { excerpt: e.target.value })
                }
                dir={
                  languages.find((l) => l.code === current.language_code)?.is_rtl
                    ? 'rtl'
                    : 'ltr'
                }
              />
            </div>

            <div className="admin-field">
              <label className="admin-field__label">المحتوى (body)</label>
              <textarea
                className="admin-field__control admin-field__control--textarea admin-field__control--body"
                rows={12}
                value={current.body}
                onChange={(e) =>
                  updateTranslation(current.language_code, { body: e.target.value })
                }
                dir={
                  languages.find((l) => l.code === current.language_code)?.is_rtl
                    ? 'rtl'
                    : 'ltr'
                }
                placeholder="اكتب المحتوى هنا... (فقرات مفصولة بأسطر فارغة)"
              />
            </div>
          </div>
        ) : (
          <p className="admin-editor__placeholder">اختر لغة لعرض حقول الترجمة.</p>
        )}

        <div className="admin-editor__seo">
          <h3 className="admin-card__subtitle">تحسين محركات البحث (SEO)</h3>
          <div className="admin-field">
            <label className="admin-field__label">عنوان SEO</label>
            <input
              className="admin-field__control"
              value={current?.seo_title ?? ''}
              onChange={(e) =>
                current &&
                updateTranslation(current.language_code, { seo_title: e.target.value })
              }
              dir={
                languages.find((l) => l.code === selectedLanguage)?.is_rtl
                  ? 'rtl'
                  : 'ltr'
              }
            />
          </div>
          <div className="admin-field">
            <label className="admin-field__label">وصف ميتا</label>
            <textarea
              className="admin-field__control admin-field__control--textarea"
              rows={2}
              value={current?.meta_description ?? ''}
              onChange={(e) =>
                current &&
                updateTranslation(current.language_code, {
                  meta_description: e.target.value,
                })
              }
              dir={
                languages.find((l) => l.code === selectedLanguage)?.is_rtl
                  ? 'rtl'
                  : 'ltr'
              }
            />
          </div>
          <div className="admin-field">
            <label className="admin-field__label">الكلمات المفتاحية</label>
            <input
              className="admin-field__control"
              value={current?.keywords ?? ''}
              onChange={(e) =>
                current &&
                updateTranslation(current.language_code, { keywords: e.target.value })
              }
              dir="ltr"
              placeholder="كلمة1، كلمة2"
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">الوسوم</h2>
        {tags.length === 0 ? (
          <p className="admin-editor__placeholder">لا توجد وسوم متاحة.</p>
        ) : (
          <div className="admin-tag-list">
            {tags.map((tag) => {
              const label = tag.names['ar'] || tag.names[selectedLanguage] || ''
              const checked = state.tagIds.includes(tag.id)
              return (
                <label
                  key={tag.id}
                  className={`admin-tag-item${checked ? ' admin-tag-item--checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTag(tag.id)}
                  />
                  <span>{label}</span>
                </label>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
