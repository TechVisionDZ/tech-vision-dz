import { useState } from 'react'
import type {
  EditorAffiliateLinkOption,
  EditorAuthorOption,
  EditorCategoryOption,
  EditorDownloadLinkOption,
  EditorMediaOption,
  EditorTagOption,
} from '../../lib/adminQueries'
import type { EditorFormState, EditorTranslation, LanguageOption } from './types'
import { EmbedComposer } from './EmbedComposer'
import {
  ALLOWED_MEDIA_MIME_TYPES,
  getPublicMediaUrl,
} from '../../../lib/supabase/storage'
import { DEFAULT_LANGUAGE } from '../../../lib/locale'
import {
  hasImageMedia,
  hasVideoMedia,
  mediaPatchForType,
  type ArticleMediaType,
} from './mediaRules'

// Accept strings derived from the storage bucket allowlist (migrations
// 0022/0041) so the picker only offers files the upload layer will accept.
const IMAGE_ACCEPT = ALLOWED_MEDIA_MIME_TYPES.filter((t) =>
  t.startsWith('image/'),
).join(',')
const VIDEO_ACCEPT = ALLOWED_MEDIA_MIME_TYPES.filter((t) =>
  t.startsWith('video/'),
).join(',')
const FILE_ACCEPT = ALLOWED_MEDIA_MIME_TYPES.filter(
  (t) => !t.startsWith('image/') && !t.startsWith('video/'),
).join(',')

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
  affiliateLinks: EditorAffiliateLinkOption[]
  downloadLinks: EditorDownloadLinkOption[]
  updateField: (patch: Partial<EditorFormState>) => void
  updateTranslation: (langCode: string, patch: Partial<EditorTranslation>) => void
  onTitleChange: (langCode: string, title: string) => void
  onSlugManualChange: (langCode: string, slug: string) => void
  toggleTag: (tagId: string) => void
  onUploadMedia: (file: File) => Promise<EditorMediaOption | null>
  onCreateTag: (label: string) => Promise<string | null>
  mediaUploading: boolean
}

function translationComplete(t: EditorTranslation): boolean {
  return t.title.trim().length > 0 && t.slug.trim().length > 0
}

function labelsFor(
  tag: EditorTagOption,
  selectedLanguage: string,
): string[] {
  const seen = new Set<string>()
  const labels: string[] = []
  for (const code of [selectedLanguage, DEFAULT_LANGUAGE]) {
    const label = tag.names[code]
    if (label && !seen.has(label)) {
      seen.add(label)
      labels.push(label)
    }
  }
  return labels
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
  affiliateLinks,
  downloadLinks,
  updateField,
  updateTranslation,
  onTitleChange,
  onSlugManualChange,
  toggleTag,
  onUploadMedia,
  onCreateTag,
  mediaUploading,
}: ArticleEditorFormProps) {
  const current = state.translations.find(
    (t) => t.language_code === selectedLanguage,
  )
  const selectedCover = media.find((m) => m.id === state.coverMediaId)
  const selectedCoverUrl = selectedCover
    ? getPublicMediaUrl(selectedCover.bucket, selectedCover.storage_path)
    : null

  const imageMedia = media.filter((m) => m.type === 'image')
  const videoMedia = media.filter((m) => m.type === 'video')
  const fileMedia = media.filter((m) => m.type === 'file')

  const [tagQuery, setTagQuery] = useState('')
  const [pendingMediaType, setPendingMediaType] = useState<ArticleMediaType | null>(null)

  function applyMediaType(mediaType: ArticleMediaType) {
    updateField(mediaPatchForType(state, mediaType))
    setPendingMediaType(null)
  }

  function requestMediaType(mediaType: ArticleMediaType) {
    if (mediaType === state.mediaType) return
    const conflicts =
      mediaType === 'video' ? hasImageMedia(state) : hasVideoMedia(state)
    if (conflicts) {
      setPendingMediaType(mediaType)
      return
    }
    applyMediaType(mediaType)
  }

  const normalizedQuery = tagQuery.trim().toLowerCase()
  const filteredTags =
    normalizedQuery.length === 0
      ? tags
      : tags.filter((tag) =>
          labelsFor(tag, selectedLanguage).some((label) =>
            label.toLowerCase().includes(normalizedQuery),
          ),
        )

  const handleUpload = async (
    file: File,
    kind: 'image' | 'video' | 'file',
  ) => {
    const option = await onUploadMedia(file)
    if (!option) {
      return
    }
    if (kind === 'image') {
      updateField({ coverMediaId: option.id })
    } else if (kind === 'video') {
      updateField({ videoMediaId: option.id })
    } else {
      updateField({ downloadMediaId: option.id })
      updateField({ downloadLinkId: '' })
    }
  }

  const handleCreateTagSubmit = async (label: string) => {
    const id = await onCreateTag(label)
    if (id) {
      setTagQuery('')
    }
  }

  const sortedGalleryMedia = state.galleryMediaIds
    .map((id) => imageMedia.find((m) => m.id === id))
    .filter((m): m is EditorMediaOption => m !== undefined)

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return
    }
    const next = [...state.galleryMediaIds]
    for (const file of Array.from(files)) {
      const option = await onUploadMedia(file)
      if (option) {
        next.push(option.id)
      }
    }
    updateField({ galleryMediaIds: next })
  }

  const removeGalleryImage = (mediaId: string) => {
    updateField({
      galleryMediaIds: state.galleryMediaIds.filter((id) => id !== mediaId),
    })
  }

  const moveGalleryImage = (index: number, delta: number) => {
    const next = [...state.galleryMediaIds]
    const target = index + delta
    if (target < 0 || target >= next.length) {
      return
    }
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateField({ galleryMediaIds: next })
  }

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
                  {author.names[DEFAULT_LANGUAGE] || author.names[selectedLanguage] || ''}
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
                  {category.names[DEFAULT_LANGUAGE] || category.names[selectedLanguage] || ''}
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
        <h2 className="admin-card__title">نوع وسائط المقال (إلزامي)</h2>
        <span className="admin-field__hint">
          يجب أن يكون المقال إما صورياً أو مرئياً؛ لا يمكن الجمع بين الصور والفيديو.
        </span>
        <div className="admin-editor__media-type" role="radiogroup" aria-label="نوع وسائط المقال">
          {(['image', 'video'] as const).map((option) => (
            <label key={option} className="admin-checkbox">
              <input
                type="radio"
                name="article-media-type"
                value={option}
                checked={state.mediaType === option}
                onChange={() => requestMediaType(option)}
              />
              <span>{option === 'image' ? 'صور (غلاف ومعرض)' : 'فيديو (واحد فقط)'}</span>
            </label>
          ))}
        </div>
        {state.mediaType === null && (
          <span className="admin-field__hint">
            هذا مقال قديم؛ اختر نوع الوسائط قبل حفظه. لن تُحذف وسائطه الحالية قبل تأكيدك.
          </span>
        )}
        {pendingMediaType && (
          <div className="admin-confirm admin-editor__media-confirm">
            <p className="admin-confirm__text">
              سيؤدي التبديل إلى {pendingMediaType === 'video' ? 'الفيديو' : 'الصور'} إلى إزالة الوسائط من النوع الآخر من هذا المقال. هل تريد المتابعة؟
            </p>
            <div className="admin-confirm__actions">
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => applyMediaType(pendingMediaType)}
              >
                تأكيد التبديل وإزالة الوسائط المتعارضة
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                onClick={() => setPendingMediaType(null)}
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </section>

      {state.mediaType !== 'video' && (
        <>
      <section className="admin-card">
        <h2 className="admin-card__title">صورة الغلاف</h2>
        <div className="admin-field">
          <span className="admin-field__label">الصورة</span>
          <div className="admin-editor__media-row">
            <select
              className="admin-field__control"
              value={state.coverMediaId}
              onChange={(e) => updateField({ coverMediaId: e.target.value })}
            >
              <option value="">بدون غلاف</option>
              {imageMedia.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.original_name ?? item.id}
                </option>
              ))}
            </select>
            <label className="admin-btn admin-btn--secondary admin-btn--sm">
              {mediaUploading ? 'جاري الرفع...' : 'رفع صورة'}
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                hidden
                disabled={mediaUploading}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) {
                    void handleUpload(file, 'image')
                  }
                }}
              />
            </label>
          </div>
          <span className="admin-field__hint">
            يمكنك رفع صورة مباشرةً من هنا أو اختيار غلاف من الوسائط المرفوعة.
          </span>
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
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">معرض الصور</h2>
        <span className="admin-field__hint">
          صور إضافية تُعرض ضمن المقال. الغلاف مستقل عن المعرض ويبقى صورة المشاركة
          الأساسية.
        </span>
        {sortedGalleryMedia.length > 0 && (
          <div className="admin-editor-gallery">
            {sortedGalleryMedia.map((item, index) => {
              const url = getPublicMediaUrl(item.bucket, item.storage_path)
              return (
                <div key={item.id} className="admin-editor-gallery__item">
                  {url ? (
                    <img
                      className="admin-editor-gallery__thumb"
                      src={url}
                      alt={item.original_name ?? 'صورة المعرض'}
                    />
                  ) : (
                    <span className="admin-editor-gallery__thumb admin-editor-gallery__thumb--empty">
                      بدون معاينة
                    </span>
                  )}
                  <div className="admin-editor-gallery__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm admin-btn--secondary"
                      onClick={() => moveGalleryImage(index, -1)}
                      disabled={index === 0 || mediaUploading}
                      aria-label="تحريك الصورة إلى الأعلى"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm admin-btn--secondary"
                      onClick={() => moveGalleryImage(index, 1)}
                      disabled={
                        index === sortedGalleryMedia.length - 1 || mediaUploading
                      }
                      aria-label="تحريك الصورة إلى الأسفل"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm admin-btn--danger"
                      onClick={() => removeGalleryImage(item.id)}
                      disabled={mediaUploading}
                      aria-label="إزالة الصورة من المعرض"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <label className="admin-btn admin-btn--secondary admin-btn--sm admin-editor-gallery__add">
          {mediaUploading ? 'جاري الرفع...' : 'إضافة صورة'}
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            multiple
            hidden
            disabled={mediaUploading}
            onChange={(e) => {
              void handleGalleryUpload(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
      </section>
        </>
      )}

      <section className="admin-card">
        <h2 className="admin-card__title">الوسائط (فيديو / برنامج)</h2>

        {state.mediaType !== 'image' && (
        <div className="admin-editor__grid">
          <div className="admin-field">
            <span className="admin-field__label">رابط الفيديو الخارجي (اختياري)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={state.videoUrl}
              onChange={(e) => updateField({ videoUrl: e.target.value, videoMediaId: '' })}
            />
            <span className="admin-field__hint">
              رابط يوتيوب أو mp4 مباشر (يبدأ بـ https:// فقط). عند تعبئته يُعرض
              بدلاً من الفيديو المرفوع.
            </span>
          </div>
          <div className="admin-field">
            <span className="admin-field__label">فيديو مرفوع</span>
            <div className="admin-editor__media-row">
              <select
                className="admin-field__control"
                value={state.videoMediaId}
                onChange={(e) => updateField({ videoMediaId: e.target.value, videoUrl: '' })}
              >
                <option value="">بدون فيديو مرفوع</option>
                {videoMedia.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.original_name ?? item.id}
                  </option>
                ))}
              </select>
              <label className="admin-btn admin-btn--secondary admin-btn--sm">
                {mediaUploading ? 'جاري الرفع...' : 'رفع فيديو'}
                <input
                  type="file"
                  accept={VIDEO_ACCEPT}
                  hidden
                  disabled={mediaUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) {
                      void handleUpload(file, 'video')
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
        )}

        <div className="admin-editor__grid">
          <div className="admin-field">
            <span className="admin-field__label">اسم البرنامج / التطبيق</span>
            <input
              className="admin-field__control"
              dir="ltr"
              placeholder="Program Name"
              value={state.softwareName}
              onChange={(e) => updateField({ softwareName: e.target.value })}
            />
            <span className="admin-field__hint">
              عند ملء هذا الحقل تظهر بطاقة «تحميل البرنامج» في المقال.
            </span>
          </div>
          <div className="admin-field">
            <span className="admin-field__label">الإصدار (اختياري)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              placeholder="1.0.0"
              value={state.softwareVersion}
              onChange={(e) => updateField({ softwareVersion: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-editor__grid">
          <div className="admin-field">
            <span className="admin-field__label">رابط التحميل الخارجي (اختياري)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              type="url"
              placeholder="https://..."
              value={state.downloadUrl}
              onChange={(e) => {
                updateField({ downloadUrl: e.target.value })
                if (e.target.value.trim()) {
                  updateField({ downloadLinkId: '' })
                }
              }}
            />
            <span className="admin-field__hint">
              رابط التحميل الخارجي (يبدأ بـ https:// فقط).
            </span>
          </div>
          <div className="admin-field">
            <span className="admin-field__label">ملف التحميل</span>
            <div className="admin-editor__media-row">
              <select
                className="admin-field__control"
                aria-label="اختيار ملف التحميل"
                value={state.downloadMediaId}
                onChange={(e) => {
                  updateField({ downloadMediaId: e.target.value })
                  if (e.target.value) {
                    updateField({ downloadLinkId: '' })
                  }
                }}
              >
                <option value="">بدون ملف</option>
                {fileMedia.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.original_name ?? item.id}
                  </option>
                ))}
              </select>
              <label className="admin-btn admin-btn--secondary admin-btn--sm">
                {mediaUploading ? 'جاري الرفع...' : 'رفع ملف'}
                <input
                  type="file"
                  accept={FILE_ACCEPT}
                  hidden
                  disabled={mediaUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) {
                      void handleUpload(file, 'file')
                    }
                  }}
                />
              </label>
            </div>
            <span className="admin-field__hint">
              ملف التحميل المرفوع يُفضَّل على الرابط الخارجي عند وجودهما.
            </span>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">رابط التحميل (Download Redirect)</h2>
        <label className="admin-field">
          <span className="admin-field__label">رابط التحميل الداخلي (اختياري)</span>
          <select
            className="admin-field__control"
            value={state.downloadLinkId}
            onChange={(e) => {
              const value = e.target.value
              updateField({ downloadLinkId: value })
              if (value) {
                updateField({ downloadUrl: '' })
                updateField({ downloadMediaId: '' })
              }
            }}
          >
            <option value="">بدون رابط تحميل داخلي</option>
            {downloadLinks.map((link) => (
              <option key={link.id} value={link.id}>
                {link.name}
              </option>
            ))}
          </select>
          <span className="admin-field__hint">
            يوجّه زر «تحميل» إلى /go/d/&#123;slug&#125; ويخفي رابط الوجهة عن
            الزوار. عند اختياره تُمسح حقول الرابط الخارجي والملف المرفوع.
          </span>
        </label>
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
        <h2 className="admin-card__title">المحتوى المضمّن (Embed)</h2>
        {current ? (
          <EmbedComposer
            body={current.body}
            onBodyChange={(body) =>
              updateTranslation(current.language_code, { body })
            }
          />
        ) : (
          <p className="admin-editor__placeholder">اختر لغة لإدارة المحتوى المضمّن.</p>
        )}
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">الوسوم</h2>
        <div className="admin-field">
          <input
            className="admin-field__control"
            type="search"
            placeholder="ابحث عن وسم أو أنشئ واحداً جديداً..."
            value={tagQuery}
            onChange={(e) => setTagQuery(e.target.value)}
          />
        </div>
        {filteredTags.length === 0 ? (
          <p className="admin-editor__placeholder">لا توجد وسوم مطابقة.</p>
        ) : (
          <div className="admin-tag-list">
            {filteredTags.map((tag) => {
              const label = tag.names[DEFAULT_LANGUAGE] || tag.names[selectedLanguage] || ''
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
        {normalizedQuery.length > 0 &&
          !filteredTags.some((tag) =>
            labelsFor(tag, selectedLanguage).some(
              (label) => label.toLowerCase() === normalizedQuery,
            ),
          ) && (
            <button
              type="button"
              className="admin-btn admin-btn--secondary admin-btn--sm"
              onClick={() => void handleCreateTagSubmit(tagQuery.trim())}
            >
              إنشاء الوسم «{tagQuery.trim()}»
            </button>
          )}
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">رابط الإحالة (Affiliate)</h2>
        <label className="admin-field">
          <span className="admin-field__label">رابط إحالة (اختياري)</span>
          <select
            className="admin-field__control"
            value={state.affiliateLinkId}
            onChange={(e) =>
              updateField({ affiliateLinkId: e.target.value })
            }
          >
            <option value="">بدون رابط إحالة</option>
            {affiliateLinks.map((link) => (
              <option key={link.id} value={link.id}>
                {link.name}
                {link.program_name ? ` (${link.program_name})` : ''}
              </option>
            ))}
          </select>
          <span className="admin-field__hint">
            يُربط المقال برابط إحالة موجود عبر /go/&#123;slug&#125; — يظهر تنبيه
            الإفصاح تلقائياً في المقال. أضف الروابط من قسم «التسويق بالعمولة».
          </span>
        </label>
      </section>
    </div>
  )
}