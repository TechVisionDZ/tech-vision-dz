import { useEffect, useMemo, useState } from 'react'
import { useAsyncData } from '../lib/useAsyncData'
import { useAuth } from '../lib/auth'
import { toAdminErrorText } from '../lib/errors'
import {
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import {
  deletePoll,
  getAdminPolls,
  getPollLanguages,
  savePoll,
  setPollStatus,
  type AdminLanguage,
  type AdminPoll,
  type PollSaveInput,
  type PollStatus,
} from '../lib/pollQueries'
import { writeAdminAuditLog } from '../lib/adminQueries'

function toInputValue(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function fromInputValue(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function emptyDraft(languages: AdminLanguage[]): PollSaveInput {
  return {
    status: 'draft',
    starts_at: null,
    ends_at: null,
    translations: languages.map((language) => ({
      language_code: language.code,
      question: '',
    })),
    options: [0, 1].map((sort_order) => ({
      sort_order,
      translations: languages.map((language) => ({
        language_code: language.code,
        label: '',
      })),
    })),
  }
}

function draftFromPoll(poll: AdminPoll, languages: AdminLanguage[]): PollSaveInput {
  return {
    id: poll.id,
    status: poll.status,
    starts_at: poll.starts_at,
    ends_at: poll.ends_at,
    translations: languages.map((language) => ({
      language_code: language.code,
      question: poll.questions[language.code] ?? '',
    })),
    options: poll.options.map((option, index) => ({
      id: option.id,
      sort_order: index,
      translations: languages.map((language) => ({
        language_code: language.code,
        label: option.labels[language.code] ?? '',
      })),
    })),
  }
}

const STATUS_LABEL: Record<PollStatus, string> = {
  draft: 'مسودة',
  published: 'منشور',
  archived: 'مؤرشف',
}

export function AdminPollsPage() {
  const { session } = useAuth()
  const polls = useAsyncData<AdminPoll[]>(() => getAdminPolls())
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [draft, setDraft] = useState<PollSaveInput | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  )

  useEffect(() => {
    getPollLanguages()
      .then(setLanguages)
      .catch(() => setLanguages([]))
  }, [])

  const totalVotes = useMemo(
    () =>
      new Map(
        (polls.data ?? []).map((poll) => [
          poll.id,
          poll.options.reduce((sum, option) => sum + option.votes, 0),
        ]),
      ),
    [polls.data],
  )

  const startNew = () => {
    if (languages.length === 0) {
      setMessage({ type: 'error', text: 'تعذر تحميل اللغات. أعد تحميل الصفحة.' })
      return
    }
    setMessage(null)
    setDraft(emptyDraft(languages))
  }

  const startEdit = (poll: AdminPoll) => {
    setMessage(null)
    setDraft(draftFromPoll(poll, languages))
  }

  const updateQuestion = (code: string, value: string) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            translations: current.translations.map((t) =>
              t.language_code === code ? { ...t, question: value } : t,
            ),
          }
        : current,
    )
  }

  const updateOptionLabel = (index: number, code: string, value: string) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            options: current.options.map((option, i) =>
              i === index
                ? {
                    ...option,
                    translations: option.translations.map((t) =>
                      t.language_code === code ? { ...t, label: value } : t,
                    ),
                  }
                : option,
            ),
          }
        : current,
    )
  }

  const addOption = () => {
    setDraft((current) =>
      current && current.options.length < 8
        ? {
            ...current,
            options: [
              ...current.options,
              {
                sort_order: current.options.length,
                translations: languages.map((language) => ({
                  language_code: language.code,
                  label: '',
                })),
              },
            ],
          }
        : current,
    )
  }

  const removeOption = (index: number) => {
    setDraft((current) =>
      current && current.options.length > 2
        ? {
            ...current,
            options: current.options
              .filter((_, i) => i !== index)
              .map((option, sort_order) => ({ ...option, sort_order })),
          }
        : current,
    )
  }

  const handleSave = async (nextStatus?: PollStatus) => {
    if (!draft || busy) return
    setBusy(true)
    setMessage(null)
    try {
      const payload: PollSaveInput = {
        ...draft,
        status: nextStatus ?? draft.status,
      }
      const id = await savePoll(payload)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: draft.id ? 'update_poll' : 'create_poll',
        table_name: 'polls',
        row_id: id,
        new_value: { status: payload.status },
      })
      setMessage({ type: 'success', text: 'تم حفظ الاستطلاع' })
      setDraft({ ...payload, id })
      polls.reload()
    } catch (error) {
      const text =
        error instanceof Error && error.message === 'at-least-two-options'
          ? 'أضف خيارين مكتملين على الأقل بكل اللغات.'
          : error instanceof Error && error.message === 'every-question-required'
            ? 'أدخل نص السؤال بكل اللغات.'
            : error instanceof Error && error.message === 'end-before-start'
              ? 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.'
              : toAdminErrorText(error)
      setMessage({ type: 'error', text })
    } finally {
      setBusy(false)
    }
  }

  const handleStatus = async (poll: AdminPoll, status: PollStatus) => {
    if (busy) return
    setBusy(true)
    try {
      await setPollStatus(poll.id, status)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: status === 'published' ? 'publish_poll' : 'unpublish_poll',
        table_name: 'polls',
        row_id: poll.id,
        old_value: { status: poll.status },
        new_value: { status },
      })
      setMessage({ type: 'success', text: 'تم تحديث حالة الاستطلاع' })
      polls.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (poll: AdminPoll) => {
    if (busy) return
    setBusy(true)
    try {
      await deletePoll(poll.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_poll',
        table_name: 'polls',
        row_id: poll.id,
        old_value: { questions: poll.questions },
      })
      setConfirmDelete(null)
      if (draft?.id === poll.id) setDraft(null)
      setMessage({ type: 'success', text: 'تم حذف الاستطلاع' })
      polls.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="إدارة الاستطلاعات">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={startNew}
        >
          + استطلاع جديد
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

      {draft && (
        <section className="admin-card admin-poll-editor" aria-label="محرر الاستطلاع">
          <h2 className="admin-card__title">
            {draft.id ? 'تعديل الاستطلاع' : 'استطلاع جديد'}
          </h2>

          <div className="admin-poll-editor__meta">
            <label className="admin-filters__field">
              <span className="admin-filters__label">الحالة</span>
              <select
                className="admin-filters__control"
                value={draft.status}
                onChange={(event) =>
                  setDraft({ ...draft, status: event.target.value as PollStatus })
                }
              >
                {(Object.keys(STATUS_LABEL) as PollStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-filters__field">
              <span className="admin-filters__label">يبدأ في (اختياري)</span>
              <input
                type="datetime-local"
                className="admin-filters__control"
                value={toInputValue(draft.starts_at)}
                onChange={(event) =>
                  setDraft({ ...draft, starts_at: fromInputValue(event.target.value) })
                }
              />
            </label>
            <label className="admin-filters__field">
              <span className="admin-filters__label">ينتهي في (اختياري)</span>
              <input
                type="datetime-local"
                className="admin-filters__control"
                value={toInputValue(draft.ends_at)}
                onChange={(event) =>
                  setDraft({ ...draft, ends_at: fromInputValue(event.target.value) })
                }
              />
            </label>
          </div>

          <h3 className="admin-poll-editor__heading">السؤال</h3>
          <div className="admin-poll-editor__translations">
            {languages.map((language) => (
              <label key={language.code} className="admin-poll-editor__field">
                <span>
                  {language.native_name}
                  {language.is_primary ? ' (أساسي)' : ''}
                </span>
                <textarea
                  rows={2}
                  dir={language.is_rtl ? 'rtl' : 'ltr'}
                  value={
                    draft.translations.find((t) => t.language_code === language.code)
                      ?.question ?? ''
                  }
                  onChange={(event) => updateQuestion(language.code, event.target.value)}
                />
              </label>
            ))}
          </div>

          <h3 className="admin-poll-editor__heading">الخيارات</h3>
          <div className="admin-poll-editor__options">
            {draft.options.map((option, index) => (
              <div key={option.id ?? `new-${index}`} className="admin-poll-editor__option">
                <div className="admin-poll-editor__option-head">
                  <span>الخيار {index + 1}</span>
                  {draft.options.length > 2 && (
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--sm"
                      onClick={() => removeOption(index)}
                      disabled={busy}
                    >
                      إزالة
                    </button>
                  )}
                </div>
                {languages.map((language) => (
                  <label key={language.code} className="admin-poll-editor__field">
                    <span>{language.native_name}</span>
                    <input
                      type="text"
                      dir={language.is_rtl ? 'rtl' : 'ltr'}
                      value={
                        option.translations.find(
                          (t) => t.language_code === language.code,
                        )?.label ?? ''
                      }
                      onChange={(event) =>
                        updateOptionLabel(index, language.code, event.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>

          <div className="admin-poll-editor__actions">
            <button
              type="button"
              className="admin-btn admin-btn--secondary admin-btn--sm"
              onClick={addOption}
              disabled={busy || draft.options.length >= 8}
            >
              + خيار
            </button>
            <div className="admin-poll-editor__actions-end">
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                onClick={() => setDraft(null)}
                disabled={busy}
              >
                إغلاق
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                onClick={() => void handleSave('draft')}
                disabled={busy}
              >
                حفظ كمسودة
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={() => void handleSave('published')}
                disabled={busy}
              >
                {busy ? 'جارٍ الحفظ…' : 'حفظ ونشر'}
              </button>
            </div>
          </div>
        </section>
      )}

      {polls.loading ? (
        <AdminLoading />
      ) : polls.error || !polls.data ? (
        <AdminError onRetry={polls.reload} />
      ) : polls.data.length === 0 ? (
        <AdminEmpty />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>السؤال</th>
                <th>الحالة</th>
                <th>النافذة</th>
                <th>الخيارات</th>
                <th>المشاركات</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {polls.data.map((poll) => {
                const primaryQuestion =
                  poll.questions.arq ?? poll.questions.ar ?? Object.values(poll.questions)[0]
                const votes = totalVotes.get(poll.id) ?? 0
                return (
                  <tr key={poll.id}>
                    <td>{primaryQuestion || '—'}</td>
                    <td>
                      <StatusBadge status={poll.status} />
                    </td>
                    <td>
                      {poll.starts_at
                        ? new Date(poll.starts_at).toLocaleDateString()
                        : 'الآن'}{' '}
                      —{' '}
                      {poll.ends_at
                        ? new Date(poll.ends_at).toLocaleDateString()
                        : 'مفتوح'}
                    </td>
                    <td>
                      <ul className="admin-poll-stats">
                        {poll.options.map((option) => (
                          <li key={option.id}>
                            <span>
                              {option.labels.arq ??
                                option.labels.ar ??
                                Object.values(option.labels)[0] ??
                                '—'}
                            </span>
                            <strong>{option.votes}</strong>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>{votes}</td>
                    <td>
                      {confirmDelete === poll.id ? (
                        <div className="admin-confirm">
                          <p className="admin-confirm__text">
                            حذف الاستطلاع «{primaryQuestion}» وكل أصواته نهائيًا؟
                          </p>
                          <div className="admin-confirm__actions">
                            <button
                              type="button"
                              className="admin-btn admin-btn--danger admin-btn--sm"
                              onClick={() => void handleDelete(poll)}
                              disabled={busy}
                            >
                              تأكيد الحذف
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                              onClick={() => setConfirmDelete(null)}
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
                            onClick={() => startEdit(poll)}
                          >
                            تعديل
                          </button>
                          {poll.status !== 'published' ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn--primary admin-btn--sm"
                              onClick={() => void handleStatus(poll, 'published')}
                              disabled={busy}
                            >
                              نشر
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                              onClick={() => void handleStatus(poll, 'draft')}
                              disabled={busy}
                            >
                              إلغاء النشر
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => setConfirmDelete(poll.id)}
                            disabled={busy}
                          >
                            حذف
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
