import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getActiveLanguages } from '../../../lib/supabase/queries'
import { useAuth } from '../../lib/auth'
import { DEFAULT_LANGUAGE } from '../../../lib/locale'
import { AdminLoading } from '../AdminState'
import {
  createArticleDraft,
  updateArticleDraft,
  publishArticle,
  setArticleStatus,
  deleteArticle,
  getArticleForEdit,
  getEditorAuthors,
  getEditorCategories,
  getEditorMedia,
  getEditorTags,
  uploadAdminMedia,
  createEditorTag,
  writeAdminAuditLog,
  getEditorAffiliateLinks,
  getEditorDownloadLinks,
  type ArticleEditorDraftInput,
  type ArticleForEdit,
  type ArticleStatus,
  type EditorAffiliateLinkOption,
  type EditorAuthorOption,
  type EditorCategoryOption,
  type EditorDownloadLinkOption,
  type EditorMediaOption,
  type EditorTagOption,
} from '../../lib/adminQueries'
import { slugify } from './slug'
import { buildPreviewArticle } from './preview'
import { validateArticleForPublish, validateArticleMediaSelection } from './mediaRules'
import { ArticleEditorForm } from './ArticleEditorForm'
import { ArticleView } from '../../../components/ArticleView'
import { getPublicMediaUrl } from '../../../lib/supabase/storage'
import type {
  EditorFormState,
  EditorTranslation,
  LanguageOption,
} from './types'

interface ArticleEditorProps {
  articleId?: string
}

interface Message {
  type: 'success' | 'error'
  text: string
}

function emptyTranslation(languageCode: string): EditorTranslation {
  return {
    language_code: languageCode,
    title: '',
    slug: '',
    excerpt: '',
    body: '',
    seo_title: '',
    meta_description: '',
    keywords: '',
  }
}

function emptyForm(languages: LanguageOption[]): EditorFormState {
  return {
    authorId: '',
    categoryId: '',
    featured: false,
    readingTimeMinutes: '',
    scheduledFor: '',
    translations: languages.map((language) => emptyTranslation(language.code)),
    tagIds: [],
    mediaType: 'image',
    coverMediaId: '',
    galleryMediaIds: [],
    videoUrl: '',
    videoMediaId: '',
    softwareName: '',
    softwareVersion: '',
    downloadUrl: '',
    downloadMediaId: '',
    affiliateLinkId: '',
    downloadLinkId: '',
  }
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) {
    return ''
  }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) {
    return ''
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`
}

function formFromArticle(
  article: ArticleForEdit,
  languages: LanguageOption[],
): EditorFormState {
  const byCode = new Map(
    article.translations.map((t) => [t.language_code, t]),
  )
  return {
    authorId: article.author_id ?? '',
    categoryId: article.category_id ?? '',
    featured: article.featured,
    readingTimeMinutes:
      article.reading_time_minutes != null
        ? String(article.reading_time_minutes)
        : '',
    scheduledFor: toDatetimeLocal(article.scheduled_for),
    translations: languages.map((language) =>
      byCode.has(language.code)
        ? { ...byCode.get(language.code)! }
        : emptyTranslation(language.code),
    ),
    tagIds: article.tag_ids,
    mediaType: article.media_type,
    coverMediaId: article.cover_media_id ?? '',
    galleryMediaIds: article.gallery_media_ids,
    videoUrl: article.video_url ?? '',
    videoMediaId: article.video_media_id ?? '',
    softwareName: article.software_name ?? '',
    softwareVersion: article.software_version ?? '',
    downloadUrl: article.download_url ?? '',
    downloadMediaId: article.download_media_id ?? '',
    affiliateLinkId: article.affiliate_link_id ?? '',
    downloadLinkId: article.download_link_id ?? '',
  }
}

function toInput(state: EditorFormState): ArticleEditorDraftInput {
  if (state.mediaType !== 'image' && state.mediaType !== 'video') {
    throw new Error('يجب اختيار نوع وسائط المقال قبل الحفظ')
  }
  const rt = state.readingTimeMinutes.trim()
  return {
    author_id: state.authorId || null,
    category_id: state.categoryId || null,
    featured: state.featured,
    reading_time_minutes: rt === '' ? null : Number(rt),
    scheduled_for: state.scheduledFor
      ? new Date(state.scheduledFor).toISOString()
      : null,
    translations: state.translations,
    tag_ids: state.tagIds,
    media_type: state.mediaType,
    cover_media_id: state.coverMediaId || null,
    gallery_media_ids: state.galleryMediaIds,
    video_url: state.videoUrl.trim() || null,
    video_media_id: state.videoMediaId || null,
    software_name: state.softwareName.trim() || null,
    software_version: state.softwareVersion.trim() || null,
    download_url: state.downloadUrl.trim() || null,
    download_media_id: state.downloadMediaId || null,
    affiliate_link_id: state.affiliateLinkId || null,
    download_link_id: state.downloadLinkId || null,
  }
}

function validatePublish(form: EditorFormState): string | null {
  if (!form.authorId) {
    return 'يجب اختيار الكاتب قبل النشر'
  }
  const mediaValidation = validateArticleForPublish(form)
  if (mediaValidation) {
    return mediaValidation
  }
  const primary = form.translations.find(
    (t) => t.language_code === DEFAULT_LANGUAGE,
  )
  if (!primary) {
    return 'يجب إضافة الترجمة العربية قبل النشر'
  }
  if (primary.title.trim().length === 0) {
    return 'يجب إدخال العنوان العربي قبل النشر'
  }
  if (primary.slug.trim().length === 0) {
    return 'يجب إدخال الرابط العربي (slug) قبل النشر'
  }
  if (form.scheduledFor) {
    const dt = new Date(form.scheduledFor)
    if (Number.isNaN(dt.getTime())) {
      return 'تاريخ النشر المجدول غير صالح'
    }
    if (dt.getTime() <= Date.now()) {
      return 'تاريخ النشر المجدول يجب أن يكون في المستقبل'
    }
  }
  return null
}

function toErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: string }).message
    return message
  }
  return 'حدث خطأ غير متوقع'
}

function getCoverUrl(
  media: EditorMediaOption[],
  mediaId: string,
): string | undefined {
  const option = media.find((m) => m.id === mediaId)
  if (!option) {
    return undefined
  }
  return getPublicMediaUrl(option.bucket, option.storage_path) ?? undefined
}

export function ArticleEditor({ articleId }: ArticleEditorProps) {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [busyLoading, setBusyLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [languages, setLanguages] = useState<LanguageOption[]>([])
  const [authors, setAuthors] = useState<EditorAuthorOption[]>([])
  const [categories, setCategories] = useState<EditorCategoryOption[]>([])
  const [tags, setTags] = useState<EditorTagOption[]>([])
  const [media, setMedia] = useState<EditorMediaOption[]>([])
  const [affiliateLinks, setAffiliateLinks] = useState<EditorAffiliateLinkOption[]>([])
  const [downloadLinks, setDownloadLinks] = useState<EditorDownloadLinkOption[]>([])
  const [formState, setFormState] = useState<EditorFormState | null>(null)
  const [status, setStatus] = useState<ArticleStatus>('draft')
  const [selectedLanguage, setSelectedLanguage] = useState<string>(DEFAULT_LANGUAGE)
  const [slugTouched, setSlugTouched] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(
    (location.state as { editorMessage?: Message } | null)?.editorMessage ?? null,
  )
  const [previewing, setPreviewing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [mediaUploading, setMediaUploading] = useState(false)

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const [langRows, authorOpts, catOpts, tagOpts, mediaOpts, affiliateOpts, downloadOpts] =
          await Promise.all([
            getActiveLanguages(),
            getEditorAuthors(),
            getEditorCategories(),
            getEditorTags(),
            getEditorMedia(),
            getEditorAffiliateLinks(),
            getEditorDownloadLinks(),
          ])
        if (!active) {
          return
        }
        const langs: LanguageOption[] = langRows.map((l) => ({
          code: l.code,
          native_name: l.native_name,
          is_primary: l.is_primary,
          is_rtl: l.is_rtl,
        }))
        setLanguages(langs)
        setAuthors(authorOpts)
        setCategories(catOpts)
        setTags(tagOpts)
        setMedia(mediaOpts)
        setAffiliateLinks(affiliateOpts)
        setDownloadLinks(downloadOpts)

        if (articleId) {
          const article = await getArticleForEdit(articleId)
          if (!active) {
            return
          }
          if (!article) {
            setLoadError('not-found')
            return
          }
          setStatus(article.status)
          setFormState(formFromArticle(article, langs))
          const touched: Record<string, boolean> = {}
          article.translations.forEach((t) => {
            touched[t.language_code] = true
          })
          setSlugTouched(touched)
          setSelectedLanguage(
            langs.find((l) => l.is_primary)?.code ??
              langs[0]?.code ??
              DEFAULT_LANGUAGE,
          )
        } else {
          setStatus('draft')
          setFormState(emptyForm(langs))
          setSelectedLanguage(
            langs.find((l) => l.is_primary)?.code ??
              langs[0]?.code ??
              DEFAULT_LANGUAGE,
          )
        }
      } catch {
        if (active) {
          setLoadError('load-failed')
        }
      } finally {
        if (active) {
          setBusyLoading(false)
        }
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [articleId])

  const updateField = (patch: Partial<EditorFormState>) => {
    setFormState((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  const updateTranslation = (
    langCode: string,
    patch: Partial<EditorTranslation>,
  ) => {
    setFormState((prev) =>
      prev
        ? {
            ...prev,
            translations: prev.translations.map((t) =>
              t.language_code === langCode ? { ...t, ...patch } : t,
            ),
          }
        : prev,
    )
  }

  const onTitleChange = (langCode: string, title: string) => {
    setFormState((prev) => {
      if (!prev) {
        return prev
      }
      const touched = slugTouched[langCode]
      return {
        ...prev,
        translations: prev.translations.map((t) =>
          t.language_code === langCode
            ? { ...t, title, slug: touched ? t.slug : slugify(title) }
            : t,
        ),
      }
    })
  }

  const onSlugManualChange = (langCode: string, slug: string) => {
    setFormState((prev) =>
      prev
        ? {
            ...prev,
            translations: prev.translations.map((t) =>
              t.language_code === langCode ? { ...t, slug } : t,
            ),
          }
        : prev,
    )
    setSlugTouched((prev) => ({ ...prev, [langCode]: true }))
  }

  const toggleTag = (tagId: string) => {
    setFormState((prev) =>
      prev
        ? {
            ...prev,
            tagIds: prev.tagIds.includes(tagId)
              ? prev.tagIds.filter((t) => t !== tagId)
              : [...prev.tagIds, tagId],
          }
        : prev,
    )
  }

  // Upload a file straight from the editor: bytes go to the public media bucket
  // (admin session), then a media row is registered and appended to the picker
  // list so the admin can immediately select it as cover / video / download.
  const handleUploadMedia = async (
    file: File,
  ): Promise<EditorMediaOption | null> => {
    if (!session?.user?.id || mediaUploading) {
      return null
    }
    setMediaUploading(true)
    setMessage(null)
    try {
      const created = await uploadAdminMedia(file, session.user.id)
      const option: EditorMediaOption = {
        id: created.id,
        type: created.type,
        original_name: created.original_name,
        bucket: created.bucket,
        storage_path: created.storage_path,
      }
      setMedia((prev) => [option, ...prev])
      return option
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
      return null
    } finally {
      setMediaUploading(false)
    }
  }

  // Quick-create a tag in the current editing language and attach it immediately.
  const handleCreateTag = async (label: string): Promise<string | null> => {
    if (busy) {
      return null
    }
    try {
      const id = await createEditorTag(label, selectedLanguage)
      const opts = await getEditorTags()
      setTags(opts)
      setFormState((prev) =>
        prev && !prev.tagIds.includes(id)
          ? { ...prev, tagIds: [...prev.tagIds, id] }
          : prev,
      )
      setMessage({ type: 'success', text: 'تم إنشاء الوسم وإضافته إلى المقال' })
      return id
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
      return null
    }
  }

  const audit = (action: string, rowId: string | null, extra?: Record<string, unknown>) => {
    void writeAdminAuditLog({
      actor_id: session?.user?.id ?? null,
      action,
      table_name: 'articles',
      row_id: rowId,
      new_value: extra ?? null,
    })
  }

  const handleSaveDraft = async () => {
    if (!formState || busy) {
      return
    }
    if (!formState.authorId) {
      setMessage({ type: 'error', text: 'يجب اختيار الكاتب قبل الحفظ' })
      return
    }
    const mediaValidation = validateArticleMediaSelection(formState)
    if (mediaValidation) {
      setMessage({ type: 'error', text: mediaValidation })
      return
    }
    setBusy('save')
    setMessage(null)
    try {
      const input = toInput(formState)
      if (articleId) {
        await updateArticleDraft(articleId, input)
        audit('update_article', articleId, { status: 'draft' })
        setMessage({ type: 'success', text: 'تم حفظ المسودة بنجاح' })
      } else {
        const id = await createArticleDraft(input)
        audit('create_article', id, { status: 'draft' })
        navigate(`/admin/articles/${id}`, {
          state: { editorMessage: { type: 'success', text: 'تم إنشاء المسودة وحفظها' } },
        })
      }
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
    } finally {
      setBusy(null)
    }
  }

  const handlePublish = async () => {
    if (!formState || busy) {
      return
    }
    const validation = validatePublish(formState)
    if (validation) {
      setMessage({ type: 'error', text: validation })
      return
    }
    setBusy('publish')
    setMessage(null)
    try {
      if (articleId) {
        await publishArticle(articleId)
        audit('publish_article', articleId, { status: 'published' })
        setStatus('published')
        setMessage({ type: 'success', text: 'تم نشر المقال بنجاح' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleStatusChange = async (next: ArticleStatus) => {
    if (!articleId || busy) {
      return
    }
    setBusy('status')
    setMessage(null)
    try {
      await setArticleStatus(articleId, next)
      audit(`set_status_${next}`, articleId, { status: next })
      setStatus(next)
      const label =
        next === 'archived'
          ? 'تم أرشفة المقال'
          : next === 'published'
            ? 'تم نشر المقال'
            : 'تم تحويل المقال إلى مسودة'
      setMessage({ type: 'success', text: label })
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async () => {
    if (!articleId || busy) {
      return
    }
    setBusy('delete')
    setMessage(null)
    try {
      await deleteArticle(articleId)
      audit('delete_article', articleId)
      navigate('/admin/articles')
    } catch (error) {
      setMessage({ type: 'error', text: toErrorMessage(error) })
      setConfirmDelete(false)
    } finally {
      setBusy(null)
    }
  }

  if (busyLoading) {
    return (
      <div className="admin-page">
        <AdminLoading label="جاري تحميل المحرر..." />
      </div>
    )
  }

  if (loadError || !formState) {
    return (
      <div className="admin-page">
        <div className="admin-state admin-state--error" role="alert">
          <p className="admin-state__title">
            {loadError === 'not-found'
              ? 'المقال غير موجود'
              : 'حدث خطأ أثناء تحميل بيانات المحرر'}
          </p>
        </div>
      </div>
    )
  }

  const videoMedia = media.find((m) => m.id === formState.videoMediaId)
  const previewVideo = formState.mediaType !== 'video'
    ? null
    : formState.videoUrl.trim()
    ? { kind: 'embed' as const, url: formState.videoUrl.trim() }
    : videoMedia?.bucket && videoMedia.storage_path
      ? {
          kind: 'upload' as const,
          storagePath: videoMedia.storage_path,
          bucket: videoMedia.bucket,
        }
      : null

  const downloadMedia = media.find((m) => m.id === formState.downloadMediaId)
  const previewSoftware =
    formState.softwareName.trim().length > 0
      ? {
          name: formState.softwareName.trim(),
          version: formState.softwareVersion.trim() || null,
          downloadUrl: formState.downloadUrl.trim() || null,
          downloadFile:
            downloadMedia?.bucket && downloadMedia.storage_path
              ? {
                  storagePath: downloadMedia.storage_path,
                  bucket: downloadMedia.bucket,
                }
              : null,
        }
      : null

  const selectedLanguageOption = languages.find(
    (language) => language.code === selectedLanguage,
  )

  const previewArticle = previewing
    ? buildPreviewArticle(formState, languages, selectedLanguage, {
        articleId: articleId ?? (formState.translations[0]?.slug ?? 'preview'),
        coverUrl: formState.mediaType === 'image' ? getCoverUrl(media, formState.coverMediaId) : undefined,
        video: previewVideo,
        software: previewSoftware,
        authorName:
          authors.find((a) => a.id === formState.authorId)?.names[
            selectedLanguage
          ] ??
          authors.find((a) => a.id === formState.authorId)?.names[
            DEFAULT_LANGUAGE
          ] ??
          '',
        authorSlug: '',
        categoryName:
          categories.find((c) => c.id === formState.categoryId)?.names[
            selectedLanguage
          ] ??
          categories.find((c) => c.id === formState.categoryId)?.names[
            DEFAULT_LANGUAGE
          ] ??
          '',
        tags: formState.tagIds.map((id) => {
          const tag = tags.find((t) => t.id === id)
          return tag?.names[DEFAULT_LANGUAGE] ?? tag?.names[selectedLanguage] ?? ''
        }),
        readingTimeMinutes:
          formState.readingTimeMinutes.trim() === ''
            ? 0
            : Number(formState.readingTimeMinutes),
        affiliateLinkId: formState.affiliateLinkId || null,
        downloadLink: formState.downloadLinkId
          ? (() => {
              const option = downloadLinks.find(
                (l) => l.id === formState.downloadLinkId,
              )
              return option
                ? { id: option.id, slug: option.slug }
                : null
            })()
          : null,
      })
    : null

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="admin-page__title">
          {articleId ? 'تعديل المقال' : 'مقال جديد'}
        </h1>
        <div className="admin-editor__actions">
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => setPreviewing((v) => !v)}
            disabled={busy != null}
          >
            {previewing ? 'العودة إلى التحرير' : 'معاينة'}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => void handleSaveDraft()}
            disabled={busy != null}
          >
            {busy === 'save' ? 'جاري الحفظ...' : 'حفظ كمسودة'}
          </button>
          {articleId && status === 'draft' && (
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => void handlePublish()}
              disabled={busy != null}
            >
              {busy === 'publish' ? 'جاري النشر...' : 'نشر المقال'}
            </button>
          )}
          {articleId && status === 'published' && (
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => void handleStatusChange('archived')}
              disabled={busy != null}
            >
              {busy === 'status' ? 'جاري الأرشفة...' : 'أرشفة'}
            </button>
          )}
          {articleId && status === 'archived' && (
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => void handleStatusChange('draft')}
              disabled={busy != null}
            >
              {busy === 'status' ? 'جاري الاستعادة...' : 'استعادة إلى مسودة'}
            </button>
          )}
          {articleId && status === 'draft' && (
            <>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => setConfirmDelete(true)}
                disabled={busy != null}
              >
                حذف المقال
              </button>
              {confirmDelete && (
                <div className="admin-confirm">
                  <p className="admin-confirm__text">
                    هل أنت متأكد من حذف هذه المسودة؟ لا يمكن التراجع عن هذا الإجراء.
                  </p>
                  <div className="admin-confirm__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger"
                      onClick={() => void handleDelete()}
                      disabled={busy === 'delete'}
                    >
                      {busy === 'delete' ? 'جاري الحذف...' : 'تأكيد الحذف'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--secondary"
                      onClick={() => setConfirmDelete(false)}
                      disabled={busy != null}
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {previewing && previewArticle ? (
        <div
          className="admin-editor__preview"
          dir={selectedLanguageOption?.is_rtl ? 'rtl' : 'ltr'}
        >
          <ArticleView article={previewArticle} />
        </div>
      ) : previewing ? (
        <div className="admin-state">
          <p>لا توجد ترجمة مكتملة للمعاينة بعد.</p>
        </div>
      ) : (
        <ArticleEditorForm
          languages={languages}
          selectedLanguage={selectedLanguage}
          onSelectLanguage={(code) => setSelectedLanguage(code)}
          state={formState}
          status={status}
          authors={authors}
          categories={categories}
          tags={tags}
          media={media}
          affiliateLinks={affiliateLinks}
          downloadLinks={downloadLinks}
          updateField={updateField}
          updateTranslation={updateTranslation}
          onTitleChange={onTitleChange}
          onSlugManualChange={onSlugManualChange}
          toggleTag={toggleTag}
          onUploadMedia={handleUploadMedia}
          onCreateTag={handleCreateTag}
          mediaUploading={mediaUploading}
        />
      )}
    </div>
  )
}
