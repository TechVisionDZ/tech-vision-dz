import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'

// Header-level user actions: shows login/register for guests and an account
// dropdown for signed-in users. The account dropdown also keeps the admin
// dashboard reachable for admins (in addition to the nav link).
export function UserActions() {
  const { loading, session, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading) {
    return <div className="user-actions user-actions--loading" aria-hidden="true" />
  }

  if (!session) {
    return (
      <div className="user-actions">
        <Link to="/auth/login" className="button button--ghost button--sm">
          تسجيل الدخول
        </Link>
        <Link to="/auth/register" className="button button--primary button--sm">
          حساب جديد
        </Link>
      </div>
    )
  }

  const displayName =
    (session.user.user_metadata?.display_name as string | undefined)?.trim() ||
    'حسابي'

  return (
    <div className="user-actions" ref={menuRef}>
      <button
        type="button"
        className="user-actions__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="user-actions__avatar" aria-hidden="true">
          {displayName.charAt(0)}
        </span>
        <span className="user-actions__name">{displayName}</span>
      </button>
      {open && (
        <div className="user-actions__menu" role="menu">
          <Link to="/account" role="menuitem" onClick={() => setOpen(false)}>
            حسابي
          </Link>
          <Link to="/account/saved" role="menuitem" onClick={() => setOpen(false)}>
            المقالات المحفوظة
          </Link>
          <Link to="/account/security" role="menuitem" onClick={() => setOpen(false)}>
            الأمان
          </Link>
          {isAdmin && (
            <Link to="/admin" role="menuitem" onClick={() => setOpen(false)}>
              لوحة التحكم
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void signOut()
              navigate('/')
            }}
          >
            تسجيل الخروج
          </button>
        </div>
      )}
    </div>
  )
}
