import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { DEFAULT_LANGUAGE } from '../../lib/locale'
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  getAdminLanguages,
  getCategoryForEdit,
  setCategoryActive,
  updateAdminCategory,
  writeAdminAuditLog,
  type AdminCategory,
  type AdminLanguage,
  type CategoryForEdit,
  type CategorySaveInput,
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

interface CategoryFormState {
  slug: string
  parent_id: string
  sort_order: string
  translations: TranslationField[]
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; category: CategoryForEdit }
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

function emptyForm(languages: AdminLanguage[]): CategoryFormState {
  return {
    slug: '',
    parent_id: '',
    sort_order: '0',
    translations: languages.map((language) => emptyTranslation(language.code)),
  }
}

function formFromCategory(
  category: CategoryForEdit,
  languages: AdminLanguage[],
): CategoryFormState {
  const byCode = new Map(category.translations.map((t) => [t.language_code, t]))
  return {
    slug: category.slug ?? '',
    parent_id: category.parent_id ?? '',
    sort_order: String(category.sort_order),
    translations: languages.map((language) => {
      const existing = byCode.get(language.code)
      return existing
        ? {
            language_code: language.code,
            name: existing.name,
            slug: existing.slug,
            extra: existing.description,
            seo_title: existing.seo_title,
            meta_description: existing.meta_description,
          }
        : emptyTranslation(language.code)
    }),
  }
}

function toCategorySaveInput(form: CategoryFormState): CategorySaveInput {
  return {
    slug: form.slug.trim(),
    parent_id: form.parent_id === '' ? null : form.parent_id,
    sort_order: Number(form.sort_order) || 0,
    translations: form.translations.map((t) => ({
      language_code: t.language_code,
      name: t.name,
      slug: t.slug,
      description: t.extra,
      seo_title: t.seo_title,
      meta_description: t.meta_description,
    })),
  }
}

function arComplete(form: CategoryFormState): boolean {
  const primary = form.translations.find(
    (t) => t.language_code === DEFAULT_LANGUAGE,
  )
  return Boolean(
    primary && primary.name.trim().length > 0 && primary.slug.trim().length > 0,
  )
}

export function AdminCategoriesPage() {
  const { session } = useAuth()
  const list = useAsyncData(getAdminCategories)
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [modal, setModal] = useState<ModalState>(null)
  const [form, setForm] = useState<CategoryFormState | null>(null)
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

  const excludedFor = useMemo(() => {
    const ids = new Set<string>()
    if (!modal || modal.mode !== 'edit' || !list.data) {
      return ids
    }
    ids.add(modal.category.id)
    let changed = true
    while (changed) {
      changed = false
      for (const row of list.data) {
        if (row.parent_id && ids.has(row.parent_id) && !ids.has(row.id)) {
          ids.add(row.id)
          changed = true
        }
      }
    }
    return ids
  }, [modal, list.data])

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
      const category = await getCategoryForEdit(id)
      if (!category) {
        setMessage({ type: 'error', text: 'التصنيف غير موجود' })
        return
      }
      const touched: Record<string, boolean> = {}
      category.translations.forEach((t) => {
        touched[t.language_code] = true
      })
      setSlugTouched(touched)
      setForm(formFromCategory(category, languages))
      setSelectedLanguage(
        languages.find((l) => l.is_primary)?.code ??
          languages[0]?.code ??
          DEFAULT_LANGUAGE,
      )
      setModal({ mode: 'edit', category })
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
      const input = toCategorySaveInput(form)
      if (modal?.mode === 'edit') {
        await updateAdminCategory(modal.category.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_category',
          table_name: 'categories',
          row_id: modal.category.id,
          new_value: { slug: input.slug, parent_id: input.parent_id },
        })
        setMessage({ type: 'success', text: 'تم تحديث التصنيف بنجاح' })
      } else {
        const id = await createAdminCategory(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_category',
          table_name: 'categories',
          row_id: id,
          new_value: { slug: input.slug, parent_id: input.parent_id },
        })
        setMessage({ type: 'success', text: 'تم إنشاء التصنيف بنجاح' })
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

  const handleToggleActive = async (category: AdminCategory) => {
    if (busy) {
      return
    }
    const next = !category.is_active
    if (confirmToggleId !== category.id) {
      setConfirmToggleId(category.id)
      return
    }
    setConfirmToggleId(null)
    setBusy(`toggle:${category.id}`)
    setMessage(null)
    try {
      await setCategoryActive(category.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: next ? 'activate_category' : 'deactivate_category',
        table_name: 'categories',
        row_id: category.id,
        new_value: { is_active: next },
      })
      setMessage({
        type: 'success',
        text: next ? 'تم تفعيل التصنيف' : 'تم تعطيل التصنيف',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async (category: AdminCategory) => {
    if (busy) {
      return
    }
    setBusy(`delete:${category.id}`)
    setMessage(null)
    try {
      await deleteAdminCategory(category.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_category',
        table_name: 'categories',
        row_id: category.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف التصنيف' })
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
        <AdminPageHeader title="التصنيفات" />
        <AdminLoading />
      </div>
    )
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="التصنيفات">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={busy != null}
        >
          إضافة تصنيف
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
                <th>الرابط (عربي)</th>
                <th>الرابط (آلة)</th>
                <th>التصنيف الأب</th>
                <th>الترجمة</th>
                <th>نشط</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((category) => (
                <tr key={category.id}>
                  <td>{category.name ?? '—'}</td>
                  <td>{category.local_slug ?? '—'}</td>
                  <td className="admin-table__mono">{category.slug ?? '—'}</td>
                  <td>{category.parentName ?? '—'}</td>
                  <td>
                    <LanguageChips statuses={category.translations} />
                  </td>
                  <td>{formatBoolean(category.is_active)}</td>
                  <td>{formatDateTime(category.created_at)}</td>
                  <td>
                    {confirmDeleteId === category.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{category.name ?? category.slug ?? 'هذا التصنيف'}»؟ ظهوره في الموقع سيتوقف نهائياً.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(category)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${category.id}`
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
                          onClick={() => void openEdit(category.id)}
                          disabled={busy != null}
                        >
                          تعديل
                        </button>
                        {confirmToggleId === category.id ? (
                          <div className="admin-confirm">
                            <p className="admin-confirm__text">
                              {category.is_active
                                ? `هل أنت متأكد من تعطيل «${category.name ?? category.slug ?? 'هذا التصنيف'}»؟`
                                : `هل أنت متأكد من تفعيل «${category.name ?? category.slug ?? 'هذا التصنيف'}»؟`}
                            </p>
                            <div className="admin-confirm__actions">
                              <button
                                type="button"
                                className="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => void handleToggleActive(category)}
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
                            onClick={() => void handleToggleActive(category)}
                            disabled={busy != null}
                          >
                            {category.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => setConfirmDeleteId(category.id)}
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
          title={modal.mode === 'edit' ? 'تعديل التصنيف' : 'تصنيف جديد'}
          onClose={closeModal}
          wide
        >
          {message?.type === 'error' && (
            <div className="admin-modal__error">{message.text}</div>
          )}
          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">الرابط (آلة) — اختياري</span>
              <input
                className="admin-field__control"
                dir="ltr"
                placeholder="machine-slug"
                value={form.slug}
                onChange={(e) => setForm((prev) => (prev ? { ...prev, slug: e.target.value } : prev))}
              />
              <span className="admin-field__hint">
                رابط تقني مستقل عن روابط الترجمات.
              </span>
            </label>

            <label className="admin-field">
              <span className="admin-field__label">التصنيف الأب</span>
              <select
                className="admin-field__control"
                value={form.parent_id}
                onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
              >
                <option value="">بدون تصنيف أب</option>
                {(list.data ?? [])
                  .filter((c) => !excludedFor.has(c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name ?? c.slug ?? c.id}
                    </option>
                  ))}
              </select>
            </label>
          </div>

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

          <TranslationFields
            languages={languages}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={(code) => setSelectedLanguage(code)}
            translations={form.translations}
            mode="category"
            nameLabel="اسم التصنيف"
            extraLabel="الوصف"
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