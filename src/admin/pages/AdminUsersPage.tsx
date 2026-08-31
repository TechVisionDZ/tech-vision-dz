import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  assignRole,
  getAdminAuthorLinkOptions,
  getAdminLanguages,
  getAdminRoles,
  getAdminUsers,
  linkAuthor,
  removeRole,
  unlinkAuthor,
  updateProfileFields,
  writeAdminAuditLog,
  type AdminAuthorLinkOption,
  type AdminLanguage,
  type AdminRole,
  type AdminUser,
  type UserAccountStatus,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import { toAdminErrorText } from '../lib/errors'
import { formatDateTime } from '../lib/format'

const STATUS_LABELS: Record<UserAccountStatus, string> = {
  confirmed: 'مؤكد',
  pending: 'قيد الانتظار',
  banned: 'محظور',
}

const STATUS_CLASSES: Record<UserAccountStatus, string> = {
  confirmed: 'admin-badge--confirmed',
  pending: 'admin-badge--pending',
  banned: 'admin-badge--banned',
}

interface EditForm {
  display_name: string
  avatar_url: string
  preferred_language: string
}

interface Message {
  type: 'success' | 'error'
  text: string
}

export function AdminUsersPage() {
  const { session } = useAuth()
  const list = useAsyncData<AdminUser[]>(getAdminUsers)

  const [roles, setRoles] = useState<AdminRole[]>([])
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [authorOptions, setAuthorOptions] = useState<AdminAuthorLinkOption[]>([])
  const [search, setSearch] = useState('')

  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [form, setForm] = useState<EditForm | null>(null)
  const [roleIds, setRoleIds] = useState<string[]>([])

  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      getAdminRoles(),
      getAdminLanguages(),
      getAdminAuthorLinkOptions(),
    ])
      .then(([roleRows, languageRows, authorRows]) => {
        if (active) {
          setRoles(roleRows)
          setLanguages(languageRows)
          setAuthorOptions(authorRows)
        }
      })
      .catch(() => {
        if (active) {
          setMessage({ type: 'error', text: 'تعذر تحميل بيانات المستخدمين.' })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const query = search.trim().toLowerCase()
  const filtered = (list.data ?? []).filter((user) => {
    if (query === '') {
      return true
    }
    return Boolean(
      user.email?.toLowerCase().includes(query) ||
        user.display_name?.toLowerCase().includes(query),
    )
  })

  const closeModal = () => {
    if (busy) {
      return
    }
    setEditing(null)
    setForm(null)
    setRoleIds([])
    setMessage(null)
  }

  const openEdit = (user: AdminUser) => {
    if (busy) {
      return
    }
    setMessage(null)
    setEditing(user)
    setForm({
      display_name: user.display_name ?? '',
      avatar_url: user.avatar_url ?? '',
      preferred_language: user.preferred_language ?? '',
    })
    setRoleIds(user.roles.map((role) => role.id))
  }

  const handleSaveFields = async () => {
    if (!editing || !form || busy) {
      return
    }
    const displayName = form.display_name.trim() === '' ? null : form.display_name.trim()
    const avatarUrl = form.avatar_url.trim() === '' ? null : form.avatar_url.trim()
    const preferredLanguage =
      form.preferred_language === '' ? null : form.preferred_language
    setBusy('save')
    setMessage(null)
    try {
      await updateProfileFields(editing.id, {
        display_name: displayName,
        avatar_url: avatarUrl,
        preferred_language: preferredLanguage,
      })
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'update_profile',
        table_name: 'profiles',
        row_id: editing.id,
        new_value: {
          display_name: displayName,
          preferred_language: preferredLanguage,
        },
      })
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              display_name: displayName,
              avatar_url: avatarUrl,
              preferred_language: preferredLanguage,
            }
          : prev,
      )
      setMessage({ type: 'success', text: 'تم حفظ بيانات المستخدم' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleToggleRole = async (role: AdminRole) => {
    if (!editing || busy) {
      return
    }
    const assigned = roleIds.includes(role.id)
    if (assigned && role.name === 'admin') {
      const adminCount = (list.data ?? []).filter((user) =>
        user.roles.some((userRole) => userRole.name === 'admin'),
      ).length
      if (adminCount <= 1) {
        setMessage({
          type: 'error',
          text: 'لا يمكن إزالة صلاحية «مدير» من آخر حساب يحملها.',
        })
        return
      }
    }

    const action = assigned ? 'revoke' : 'grant'
    setBusy(`${action}:${role.id}`)
    setMessage(null)
    try {
      if (assigned) {
        await removeRole(editing.id, role.id)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'remove_role',
          table_name: 'user_roles',
          row_id: editing.id,
          old_value: { role_name: role.name },
        })
      } else {
        await assignRole(editing.id, role.id, session?.user?.id ?? null)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'assign_role',
          table_name: 'user_roles',
          row_id: editing.id,
          new_value: { role_name: role.name },
        })
      }
      const nextIds = assigned
        ? roleIds.filter((id) => id !== role.id)
        : [...new Set([...roleIds, role.id])]
      setRoleIds(nextIds)
      const nextRoles = roles.filter((candidate) => nextIds.includes(candidate.id))
      setEditing((prev) => (prev ? { ...prev, roles: nextRoles } : prev))
      setMessage({
        type: 'success',
        text: assigned
          ? `تمت إزالة دور «${role.name}»`
          : `تمت إضافة دور «${role.name}»`,
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleAuthorLink = async (nextAuthorId: string) => {
    if (!editing || busy) {
      return
    }
    if (editing.author?.id === nextAuthorId) {
      return
    }
    const unlinking = nextAuthorId === ''
    const targetAuthorId = unlinking ? (editing.author?.id ?? null) : nextAuthorId
    if (!targetAuthorId) {
      return
    }
    setBusy(unlinking ? 'unlink' : 'link')
    setMessage(null)
    try {
      if (unlinking) {
        await unlinkAuthor(targetAuthorId)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'unlink_author',
          table_name: 'authors',
          row_id: targetAuthorId,
          new_value: { profile_id: null },
        })
      } else {
        await linkAuthor(targetAuthorId, editing.id)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'link_author',
          table_name: 'authors',
          row_id: targetAuthorId,
          new_value: { profile_id: editing.id },
        })
      }
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              author: unlinking
                ? null
                : {
                    id: targetAuthorId,
                    slug: '',
                    name: null,
                  },
            }
          : prev,
      )
      setMessage({
        type: 'success',
        text: unlinking ? 'تم فصل الكاتب عن الحساب' : 'تم ربط الكاتب بالحساب',
      })
      list.reload()
    } catch (error) {
      const shape = error as { code?: string }
      if (shape?.code === '23505') {
        setMessage({
          type: 'error',
          text: 'لا يمكن الربط: هذا الكاتب مرتبط بحساب آخر بالفعل.',
        })
      } else {
        setMessage({ type: 'error', text: toAdminErrorText(error) })
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="المستخدمون والأدوار" />
      <p className="admin-page__intro">
        إدارة حسابات المستخدمين وصلاحياتهم. البريد والبيانات الأمنية للعرض فقط
        ولا يمكن تعديلها من هنا.
      </p>

      <div className="admin-filters">
        <label className="admin-filters__field">
          <span className="admin-filters__label">بحث</span>
          <input
            className="admin-filters__control"
            type="search"
            placeholder="ابحث بالاسم أو البريد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : filtered.length === 0 ? (
        <AdminEmpty
          message={
            query !== ''
              ? 'لا توجد نتائج مطابقة للبحث'
              : 'لا يوجد مستخدمون بعد'
          }
        />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>البريد</th>
                <th>الحالة</th>
                <th>اللغة</th>
                <th>تاريخ الإنشاء</th>
                <th>آخر تسجيل دخول</th>
                <th>الأدوار</th>
                <th>الكاتب المرتبط</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td>{user.display_name ?? '—'}</td>
                  <td className="admin-table__mono">{user.email ?? '—'}</td>
                  <td>
                    <span
                      className={`admin-badge ${STATUS_CLASSES[user.status]}`}
                    >
                      {STATUS_LABELS[user.status]}
                    </span>
                  </td>
                  <td>{user.preferred_language ?? '—'}</td>
                  <td>{formatDateTime(user.created_at)}</td>
                  <td>{formatDateTime(user.last_sign_in_at)}</td>
                  <td>
                    <div className="admin-role-chips">
                      {user.roles.length === 0
                        ? '—'
                        : [...user.roles]
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((role) => (
                              <span
                                key={role.id}
                                className={`admin-role-chip${
                                  role.name === 'admin'
                                    ? ' admin-role-chip--admin'
                                    : ''
                                }`}
                              >
                                {role.name}
                              </span>
                            ))}
                    </div>
                  </td>
                  <td>
                    {user.author ? user.author.name ?? user.author.slug : '—'}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn--secondary admin-btn--sm"
                        onClick={() => openEdit(user)}
                        disabled={busy != null}
                      >
                        تعديل
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && form && (
        <AdminModal title="تعديل المستخدم والأدوار" onClose={closeModal} wide>
          {message && (
            <div
              className={`admin-editor__message admin-editor__message--${message.type}`}
              role={message.type === 'error' ? 'alert' : 'status'}
            >
              {message.text}
            </div>
          )}

          <label className="admin-field">
            <span className="admin-field__label">البريد (للعرض فقط)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              value={editing.email ?? '—'}
              readOnly
            />
            <span className="admin-field__hint">
              البريد يأتي من حساب المصادقة ولا يمكن تعديله من هنا.
            </span>
          </label>

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">الاسم المعروض</span>
              <input
                className="admin-field__control"
                value={form.display_name}
                onChange={(e) =>
                  setForm({ ...form, display_name: e.target.value })
                }
              />
            </label>

            <label className="admin-field">
              <span className="admin-field__label">اللغة المفضلة</span>
              <select
                className="admin-field__control"
                value={form.preferred_language}
                onChange={(e) =>
                  setForm({ ...form, preferred_language: e.target.value })
                }
              >
                <option value="">—</option>
                {form.preferred_language !== '' &&
                  !languages.some(
                    (language) => language.code === form.preferred_language,
                  ) && (
                    <option value={form.preferred_language}>
                      {form.preferred_language}
                    </option>
                  )}
                {languages.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.native_name} ({language.code})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="admin-field">
            <span className="admin-field__label">رابط الصورة الرمزية (avatar)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              value={form.avatar_url}
              onChange={(e) =>
                setForm({ ...form, avatar_url: e.target.value })
              }
            />
            <span className="admin-field__hint">
              رابط مباشر لصورة المستخدم لا يتأثر بمزامنة الحساب.
            </span>
          </label>

          <div className="admin-field">
            <span className="admin-field__label">الأدوار</span>
            {roles.length === 0 ? (
              <span className="admin-field__hint">الأدوار غير متاحة بعد.</span>
            ) : (
              <div className="admin-user-roles">
                {roles.map((role) => {
                  const checked = roleIds.includes(role.id)
                  return (
                    <label
                      key={role.id}
                      className={`admin-checkbox${
                        checked ? ' admin-checkbox--checked' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={busy != null}
                        onChange={() => void handleToggleRole(role)}
                      />
                      <span>{role.name}</span>
                    </label>
                  )
                })}
              </div>
            )}
            <span className="admin-field__hint">
              لا يمكن إزالة صلاحية «مدير» من آخر حساب يحملها.
            </span>
          </div>

          <div className="admin-field">
            <span className="admin-field__label">الكاتب المرتبط</span>
            <select
              className="admin-field__control"
              value={editing.author?.id ?? ''}
              disabled={busy != null}
              onChange={(e) => void handleAuthorLink(e.target.value)}
            >
              <option value="">— بدون كاتب مرتبط —</option>
              {authorOptions
                .filter(
                  (author) =>
                    author.profile_id == null || author.profile_id === editing.id,
                )
                .map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name ?? author.slug}
                    {author.profile_id === editing.id ? ' (مرتبط حالياً)' : ''}
                  </option>
                ))}
            </select>
            <span className="admin-field__hint">
              كل حساب يمكن ربطه بكاتب واحد فقط؛ الكاتب المرتبط بحساب آخر لا يمكن
              اختياره.
            </span>
          </div>

          <div className="admin-modal__actions">
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={closeModal}
              disabled={busy != null}
            >
              إغلاق
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => void handleSaveFields()}
              disabled={busy != null}
            >
              {busy === 'save' ? 'جاري الحفظ...' : 'حفظ بيانات المستخدم'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  )
}