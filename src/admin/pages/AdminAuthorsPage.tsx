import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { DEFAULT_LANGUAGE } from '../../lib/locale'
import {
  createAdminAuthor,
  deleteAdminAuthor,
  getAdminAuthors,
  getAdminLanguages,
  getAuthorForEdit,
  setAuthorActive,
  updateAdminAuthor,
  writeAdminAuditLog,
  type AdminAuthor,
  type AdminLanguage,
  type AuthorForEdit,
  type AuthorSaveInput,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
  LanguageChips,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import {
  TranslationFields,
  type TranslationField,
} from '../components/Taxonomy/TranslationFields'
import { toAdminErrorText } from '../lib/errors'
import { formatDateTime, formatBoolean } from '../lib/format'
import { slugify } from '../components/ArticleEditor/slug'

interface AuthorFormState {
  slug: string
  translations: TranslationField[]
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; author: AuthorForEdit }
  | null

interface Message {
  type: 'success' | 'error'
  text: string
}

function emptyTranslation(code: string): TranslationField {
  return {
    language_code: code,
    name: '',
    slug: '',
    extra: '',
    seo_title: '',
    meta_description: '',
  }
}

function emptyForm(languages: AdminLanguage[]): AuthorFormState {
  return {
    slug: '',
    translations: languages.map((language) => emptyTranslation(language.code)),
  }
}

function formFromAuthor(
  author: AuthorForEdit,
  languages: AdminLanguage[],
): AuthorFormState {
  const byCode = new Map(author.translations.map((t) => [t.language_code, t]))
  return {
    slug: author.slug,
    translations: languages.map((language) => {
      const existing = byCode.get(language.code)
      return existing
        ? {
            language_code: language.code,
            name: existing.display_name,
            slug: existing.slug,
            extra: existing.bio,
            seo_title: existing.seo_title,
            meta_description: existing.meta_description,
          }
        : emptyTranslation(language.code)
    }),
  }
}

function toAuthorSaveInput(form: AuthorFormState): AuthorSaveInput {
  return {
    slug: form.slug.trim(),
    translations: form.translations.map((t) => ({
      language_code: t.language_code,
      display_name: t.name,
      slug: t.slug,
      bio: t.extra,
      seo_title: t.seo_title,
      meta_description: t.meta_description,
    })),
  }
}

function arComplete(form: AuthorFormState): boolean {
  const primary = form.translations.find(
    (t) => t.language_code === DEFAULT_LANGUAGE,
  )
  return Boolean(
    primary && primary.name.trim().length > 0 && primary.slug.trim().length > 0,
  )
}

function arCompleteInList(row: AdminAuthor): boolean {
  return Boolean(
    row.translations.find(
      (t) => t.language_code === DEFAULT_LANGUAGE && t.complete,
    ),
  )
}

export function AdminAuthorsPage() {
  const { session } = useAuth()
  const list = useAsyncData(getAdminAuthors)
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [modal, setModal] = useState<ModalState>(null)
  const [form, setForm] = useState<AuthorFormState | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<string>(DEFAULT_LANGUAGE)
  const [slugTouched, setSlugTouched] = useState<Record<string, boolean>>({})
  const [topSlugTouched, setTopSlugTouched] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmToggleId, setConfirmToggleId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdminLanguages()
      .then((rows) => {
        if (active) {
          setLanguages(rows)
        }
      })
      .catch(() => {
        if (active) {
          setMessage({ type: 'error', text: 'تعذر تحميل اللغات.' })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const closeModal = () => {
    if (busy) {
      return
    }
    setModal(null)
    setForm(null)
  }

  const primaryLang =
    languages.find((l) => l.is_primary)?.code ??
    languages[0]?.code ??
    DEFAULT_LANGUAGE

  const openCreate = () => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setSlugTouched({})
    setTopSlugTouched(false)
    setForm(emptyForm(languages))
    setSelectedLanguage(
      languages.find((l) => l.is_primary)?.code ??
        languages[0]?.code ??
        DEFAULT_LANGUAGE,
    )
    setModal({ mode: 'create' })
  }

  const openEdit = async (id: string) => {
    if (busy) {
      return
    }
    setBusy('open')
    setMessage(null)
    setConfirmDeleteId(null)
    try {
      const author = await getAuthorForEdit(id)
      if (!author) {
        setMessage({ type: 'error', text: 'الكاتب غير موجود' })
        return
      }
      const touched: Record<string, boolean> = {}
      author.translations.forEach((t) => {
        touched[t.language_code] = true
      })
      setSlugTouched(touched)
      setTopSlugTouched(true)
      setForm(formFromAuthor(author, languages))
      setSelectedLanguage(
        languages.find((l) => l.is_primary)?.code ??
          languages[0]?.code ??
          DEFAULT_LANGUAGE,
      )
      setModal({ mode: 'edit', author })
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const onNameChange = (langCode: string, name: string) => {
    const isPrimary = langCode === primaryLang
    setForm((prev) =>
      prev
        ? {
            ...prev,
            slug:
              isPrimary && (!topSlugTouched || !prev.slug) ? slugify(name) : prev.slug,
            translations: prev.translations.map((t) =>
              t.language_code === langCode
                ? {
                    ...t,
                    name,
                    slug: slugTouched[langCode] ? t.slug : slugify(name),
                  }
                : t,
            ),
          }
        : prev,
    )
  }

  const onSlugManualChange = (langCode: string, slug: string) => {
    setForm((prev) =>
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

  const updateTranslationField = (
    langCode: string,
    patch: Partial<TranslationField>,
  ) => {
    setForm((prev) =>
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

  const handleSave = async () => {
    if (!form || busy) {
      return
    }
    if (form.slug.trim().length === 0) {
      setMessage({ type: 'error', text: 'يجب إدخال الرابط (آلة) للكاتب.' })
      return
    }
    if (!arComplete(form)) {
      setMessage({
        type: 'error',
        text: 'يجب إكمال الترجمة العربية (الاسم والرابط) قبل الحفظ.',
      })
      return
    }
    setBusy('save')
    setMessage(null)
    try {
      const input = toAuthorSaveInput(form)
      if (modal?.mode === 'edit') {
        await updateAdminAuthor(modal.author.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_author',
          table_name: 'authors',
          row_id: modal.author.id,
          new_value: { slug: input.slug },
        })
        setMessage({ type: 'success', text: 'تم تحديث الكاتب بنجاح' })
      } else {
        const id = await createAdminAuthor(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_author',
          table_name: 'authors',
          row_id: id,
          new_value: { slug: input.slug },
        })
        setMessage({ type: 'success', text: 'تم إنشاء الكاتب بنجاح — فعّله بعد اكتمال الترجمة العربية.' })
      }
      setModal(null)
      setForm(null)
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleToggleActive = async (author: AdminAuthor) => {
    if (busy) {
      return
    }
    const next = !author.is_active
    if (next && !arCompleteInList(author)) {
      setMessage({
        type: 'error',
        text: 'لا يمكن التفعيل: يجب إضافة ترجمة عربية كاملة (الاسم والرابط) للكاتب أولاً.',
      })
      return
    }
    if (confirmToggleId !== author.id) {
      setConfirmToggleId(author.id)
      return
    }
    setConfirmToggleId(null)
    setBusy(`toggle:${author.id}`)
    setMessage(null)
    try {
      await setAuthorActive(author.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: next ? 'activate_author' : 'deactivate_author',
        table_name: 'authors',
        row_id: author.id,
        new_value: { is_active: next },
      })
      setMessage({
        type: 'success',
        text: next ? 'تم تفعيل الكاتب' : 'تم تعطيل الكاتب',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async (author: AdminAuthor) => {
    if (busy) {
      return
    }
    setBusy(`delete:${author.id}`)
    setMessage(null)
    try {
      await deleteAdminAuthor(author.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_author',
        table_name: 'authors',
        row_id: author.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف الكاتب' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  if (languages.length === 0) {
    return (
      <div className="admin-page">
        <AdminPageHeader title="الكتّاب" />
        <AdminLoading />
      </div>
    )
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="الكتّاب">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={busy != null}
        >
          إضافة كاتب
        </button>
      </AdminPageHeader>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم (عربي)</th>
                <th>الرابط</th>
                <th>الحساب المرتبط</th>
                <th>الترجمة</th>
                <th>نشط</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((author) => (
                <tr key={author.id}>
                  <td>{author.name ?? '—'}</td>
                  <td className="admin-table__mono">{author.slug}</td>
                  <td>{author.profileEmail ?? '—'}</td>
                  <td>
                    <LanguageChips statuses={author.translations} />
                  </td>
                  <td>{formatBoolean(author.is_active)}</td>
                  <td>{formatDateTime(author.created_at)}</td>
                  <td>
                    {confirmDeleteId === author.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{author.name ?? author.slug}»؟ لا يمكن الحذف إذا كان الكاتب يستخدم في مقالات.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(author)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${author.id}`
                              ? 'جاري الحذف...'
                              : 'تأكيد الحذف'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={busy != null}
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          onClick={() => void openEdit(author.id)}
                          disabled={busy != null}
                        >
                          تعديل
                        </button>
                        {confirmToggleId === author.id ? (
                          <div className="admin-confirm">
                            <p className="admin-confirm__text">
                              {author.is_active
                                ? `هل أنت متأكد من تعطيل «${author.name ?? author.slug}»؟`
                                : `هل أنت متأكد من تفعيل «${author.name ?? author.slug}»؟`}
                            </p>
                            <div className="admin-confirm__actions">
                              <button
                                type="button"
                                className="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => void handleToggleActive(author)}
                                disabled={busy != null}
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => setConfirmToggleId(null)}
                                disabled={busy != null}
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => void handleToggleActive(author)}
                            disabled={busy != null}
                          >
                            {author.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => setConfirmDeleteId(author.id)}
                          disabled={busy != null}
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && form && (
        <AdminModal
          title={modal.mode === 'edit' ? 'تعديل الكاتب' : 'كاتب جديد'}
          onClose={closeModal}
          wide
        >
          {message?.type === 'error' && (
            <div className="admin-modal__error">{message.text}</div>
          )}

          <label className="admin-field">
            <span className="admin-field__label">الرابط (آلة) — مطلوب</span>
            <input
              className="admin-field__control"
              dir="ltr"
              placeholder="author-machine-slug"
              value={form.slug}
              onChange={(e) => {
                const value = e.target.value
                setTopSlugTouched(value.trim().length > 0)
                setForm((prev) => (prev ? { ...prev, slug: value } : prev))
              }}
            />
            <span className="admin-field__hint">
              رابط تقني فريد للكاتب يظهر في العنوان مباشرة (/author/...). يُملأ
              تلقائياً من الاسم العربي ويمكن تعديله يدوياً.
            </span>
          </label>

          <TranslationFields
            languages={languages}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={(code) => setSelectedLanguage(code)}
            translations={form.translations}
            mode="author"
            nameLabel="الاسم"
            extraLabel="نبذة (bio)"
            onNameChange={onNameChange}
            onSlugManualChange={onSlugManualChange}
            onExtraChange={(langCode, extra) =>
              updateTranslationField(langCode, { extra })
            }
            onSeoTitleChange={(langCode, seo_title) =>
              updateTranslationField(langCode, { seo_title })
            }
            onMetaDescriptionChange={(langCode, meta_description) =>
              updateTranslationField(langCode, { meta_description })
            }
          />

          <div className="admin-modal__actions">
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={closeModal}
              disabled={busy != null}
            >
              إلغاء
            </button>
            {modal.mode === 'edit' && modal.author.is_active && (
              <span className="admin-field__hint" style={{ alignSelf: 'center' }}>
                لا يمكن حذف الترجمة العربية لكاتب نشط — عطّل الكاتب أولاً.
              </span>
            )}
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => void handleSave()}
              disabled={busy != null}
            >
              {busy === 'save' ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  )
}