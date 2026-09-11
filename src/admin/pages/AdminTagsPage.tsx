import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { DEFAULT_LANGUAGE } from '../../lib/locale'
import {
  createAdminTag,
  deleteAdminTag,
  getAdminLanguages,
  getAdminTags,
  getTagForEdit,
  setTagActive,
  updateAdminTag,
  writeAdminAuditLog,
  type AdminLanguage,
  type AdminTag,
  type TagForEdit,
  type TagSaveInput,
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

interface TagFormState {
  slug: string
  sort_order: string
  translations: TranslationField[]
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; tag: TagForEdit }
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

function emptyForm(languages: AdminLanguage[]): TagFormState {
  return {
    slug: '',
    sort_order: '0',
    translations: languages.map((language) => emptyTranslation(language.code)),
  }
}

function formFromTag(tag: TagForEdit, languages: AdminLanguage[]): TagFormState {
  const byCode = new Map(tag.translations.map((t) => [t.language_code, t]))
  return {
    slug: tag.slug,
    sort_order: String(tag.sort_order),
    translations: languages.map((language) => {
      const existing = byCode.get(language.code)
      return existing
        ? {
            language_code: language.code,
            name: existing.label,
            slug: existing.slug,
            extra: '',
            seo_title: '',
            meta_description: '',
          }
        : emptyTranslation(language.code)
    }),
  }
}

function toTagSaveInput(form: TagFormState): TagSaveInput {
  return {
    slug: form.slug.trim(),
    sort_order: Number(form.sort_order) || 0,
    translations: form.translations.map((t) => ({
      language_code: t.language_code,
      label: t.name,
      slug: t.slug,
    })),
  }
}

function arComplete(form: TagFormState): boolean {
  const primary = form.translations.find(
    (t) => t.language_code === DEFAULT_LANGUAGE,
  )
  return Boolean(
    primary && primary.name.trim().length > 0 && primary.slug.trim().length > 0,
  )
}

function arCompleteInList(row: AdminTag): boolean {
  return Boolean(
    row.translations.find((t) => t.language_code === DEFAULT_LANGUAGE && t.complete),
  )
}

export function AdminTagsPage() {
  const { session } = useAuth()
  const list = useAsyncData(getAdminTags)
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [modal, setModal] = useState<ModalState>(null)
  const [form, setForm] = useState<TagFormState | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<string>(DEFAULT_LANGUAGE)
  const [slugTouched, setSlugTouched] = useState<Record<string, boolean>>({})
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

  const openCreate = () => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setSlugTouched({})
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
      const tag = await getTagForEdit(id)
      if (!tag) {
        setMessage({ type: 'error', text: 'الوسم غير موجود' })
        return
      }
      const touched: Record<string, boolean> = {}
      tag.translations.forEach((t) => {
        touched[t.language_code] = true
      })
      setSlugTouched(touched)
      setForm(formFromTag(tag, languages))
      setSelectedLanguage(
        languages.find((l) => l.is_primary)?.code ??
          languages[0]?.code ??
          DEFAULT_LANGUAGE,
      )
      setModal({ mode: 'edit', tag })
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const onNameChange = (langCode: string, name: string) => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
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

  const handleSave = async () => {
    if (!form || busy) {
      return
    }
    if (form.slug.trim().length === 0) {
      setMessage({ type: 'error', text: 'يجب إدخال الرابط (آلة) للوسم.' })
      return
    }
    if (!arComplete(form)) {
      setMessage({
        type: 'error',
        text: 'يجب إكمال الترجمة العربية (التسمية والرابط) قبل الحفظ.',
      })
      return
    }
    setBusy('save')
    setMessage(null)
    try {
      const input = toTagSaveInput(form)
      if (modal?.mode === 'edit') {
        await updateAdminTag(modal.tag.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_tag',
          table_name: 'tags',
          row_id: modal.tag.id,
          new_value: { slug: input.slug },
        })
        setMessage({ type: 'success', text: 'تم تحديث الوسم بنجاح' })
      } else {
        const id = await createAdminTag(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_tag',
          table_name: 'tags',
          row_id: id,
          new_value: { slug: input.slug },
        })
        setMessage({ type: 'success', text: 'تم إنشاء الوسم بنجاح' })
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

  const handleToggleActive = async (tag: AdminTag) => {
    if (busy) {
      return
    }
    const next = !tag.is_active
    if (next && !arCompleteInList(tag)) {
      setMessage({
        type: 'error',
        text: 'لا يمكن التفعيل: يجب إضافة تسمية عربية كاملة (التسمية والرابط) للوسم أولاً.',
      })
      return
    }
    if (confirmToggleId !== tag.id) {
      setConfirmToggleId(tag.id)
      return
    }
    setConfirmToggleId(null)
    setBusy(`toggle:${tag.id}`)
    setMessage(null)
    try {
      await setTagActive(tag.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: next ? 'activate_tag' : 'deactivate_tag',
        table_name: 'tags',
        row_id: tag.id,
        new_value: { is_active: next },
      })
      setMessage({
        type: 'success',
        text: next ? 'تم تفعيل الوسم' : 'تم تعطيل الوسم',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async (tag: AdminTag) => {
    if (busy) {
      return
    }
    setBusy(`delete:${tag.id}`)
    setMessage(null)
    try {
      await deleteAdminTag(tag.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_tag',
        table_name: 'tags',
        row_id: tag.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف الوسم' })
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
        <AdminPageHeader title="الوسوم" />
        <AdminLoading />
      </div>
    )
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="الوسوم">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={busy != null}
        >
          إضافة وسم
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
                <th>التسمية (عربي)</th>
                <th>الرابط (عربي)</th>
                <th>الرابط (آلة)</th>
                <th>الترجمة</th>
                <th>نشط</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((tag) => (
                <tr key={tag.id}>
                  <td>{tag.label ?? '—'}</td>
                  <td>{tag.local_slug ?? '—'}</td>
                  <td className="admin-table__mono">{tag.slug}</td>
                  <td>
                    <LanguageChips statuses={tag.translations} />
                  </td>
                  <td>{formatBoolean(tag.is_active)}</td>
                  <td>{formatDateTime(tag.created_at)}</td>
                  <td>
                    {confirmDeleteId === tag.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{tag.label ?? tag.slug}»؟ سينفصل الوسم عن كل المقالات المرتبطة به.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(tag)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${tag.id}`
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
                          onClick={() => void openEdit(tag.id)}
                          disabled={busy != null}
                        >
                          تعديل
                        </button>
                        {confirmToggleId === tag.id ? (
                          <div className="admin-confirm">
                            <p className="admin-confirm__text">
                              {tag.is_active
                                ? `هل أنت متأكد من تعطيل «${tag.label ?? tag.slug}»؟`
                                : `هل أنت متأكد من تفعيل «${tag.label ?? tag.slug}»؟`}
                            </p>
                            <div className="admin-confirm__actions">
                              <button
                                type="button"
                                className="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => void handleToggleActive(tag)}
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
                            onClick={() => void handleToggleActive(tag)}
                            disabled={busy != null}
                          >
                            {tag.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => setConfirmDeleteId(tag.id)}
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
          title={modal.mode === 'edit' ? 'تعديل الوسم' : 'وسم جديد'}
          onClose={closeModal}
        >
          {message?.type === 'error' && (
            <div className="admin-modal__error">{message.text}</div>
          )}

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">الرابط (آلة) — مطلوب</span>
              <input
                className="admin-field__control"
                dir="ltr"
                placeholder="tag-machine-slug"
                value={form.slug}
                onChange={(e) => setForm((prev) => (prev ? { ...prev, slug: e.target.value } : prev))}
              />
            </label>

            <label className="admin-field">
              <span className="admin-field__label">الترتيب</span>
              <input
                className="admin-field__control"
                type="number"
                min="0"
                dir="ltr"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
              />
            </label>
          </div>

          <TranslationFields
            languages={languages}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={(code) => setSelectedLanguage(code)}
            translations={form.translations}
            mode="tag"
            nameLabel="التسمية"
            extraLabel=""
            onNameChange={onNameChange}
            onSlugManualChange={onSlugManualChange}
            onExtraChange={() => undefined}
            onSeoTitleChange={() => undefined}
            onMetaDescriptionChange={() => undefined}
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