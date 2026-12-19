import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LEGAL_CONSENT_DOCUMENTS,
  acceptLegalConsents,
  type LegalConsentStatus,
} from '../../lib/legal-consent'
import {
  cancelAccountDeletion,
  getAccountDeletionStatus,
  requestAccountDeletion,
  type AccountDeletionStatus,
} from '../../lib/user-auth'

interface LegalConsentScreenProps {
  onAccepted: (status: LegalConsentStatus) => void
  onRetry: () => void
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message
    if (typeof message === 'string' && message.length > 0) return message
  }
  return fallback
}

export function LegalConsentScreen({ onAccepted, onRetry }: LegalConsentScreenProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmingDeletion, setConfirmingDeletion] = useState(false)
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionStatus | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void getAccountDeletionStatus().then((status) => {
      if (active) setDeletionStatus(status)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleAccept() {
    setBusy(true)
    setError(null)
    try {
      const result = await acceptLegalConsents()
      if (!result.ok || !result.status) {
        setError(result.error ?? 'تعذر حفظ الموافقة. حاول مرة أخرى.')
        return
      }
      onAccepted(result.status)
    } catch (submitError) {
      setError(errorMessage(submitError, 'تعذر حفظ الموافقة. حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleReject() {
    setBusy(true)
    setError(null)
    try {
      const result = await requestAccountDeletion()
      if (!result.ok) {
        setError(result.error ?? 'تعذر إرسال طلب حذف الحساب. حاول مرة أخرى.')
        return
      }
      setDeletionStatus(result.status)
      setConfirmingDeletion(false)
      setNotice(
        'تم إرسال طلب حذف الحساب. سيُحذف الحساب نهائياً بعد 15 يوماً، ويمكن إلغاء الطلب بتسجيل الدخول مجدداً أو من الزر أدناه.',
      )
    } catch (submitError) {
      setError(errorMessage(submitError, 'تعذر إرسال طلب حذف الحساب. حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleCancelDeletion() {
    setBusy(true)
    setError(null)
    try {
      const result = await cancelAccountDeletion()
      if (!result.ok) {
        setError(result.error ?? 'تعذر إلغاء طلب الحذف. حاول مرة أخرى.')
        return
      }
      setDeletionStatus(null)
      setNotice('تم إلغاء طلب حذف الحساب. يمكنك مراجعة الشروط والموافقة عليها متى أردت.')
    } catch (submitError) {
      setError(errorMessage(submitError, 'تعذر إلغاء طلب الحذف. حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-section">
      <div className="container container--narrow">
        <div className="auth-card legal-consent" role="dialog" aria-modal="true" aria-labelledby="legal-consent-title">
          <h1 className="auth-card__title" id="legal-consent-title">
            تحديث شروط الخدمة وسياسة الخصوصية
          </h1>
          <p className="auth-card__subtitle">
            يلزم إبداء موافقتك صراحةً على النسخة الحالية من كل وثيقة قبل متابعة استخدام حسابك.
          </p>

          <ul className="legal-consent__documents">
            <li>
              <Link to={LEGAL_CONSENT_DOCUMENTS.terms.path} target="_blank" rel="noopener noreferrer">
                شروط الخدمة (Terms of Service)
              </Link>
            </li>
            <li>
              <Link to={LEGAL_CONSENT_DOCUMENTS.privacy.path} target="_blank" rel="noopener noreferrer">
                سياسة الخصوصية (Privacy Policy)
              </Link>
            </li>
          </ul>

          {notice && (
            <p className="auth-form__message auth-form__message--success" role="status">
              {notice}
            </p>
          )}
          {error && (
            <p className="auth-form__error" role="alert">
              {error}
            </p>
          )}

          {confirmingDeletion && (
            <div className="legal-consent__confirm" role="alertdialog" aria-label="تأكيد حذف الحساب">
              <p className="legal-consent__confirm-text">
                هل أنت متأكد من رفض الشروط وطلب حذف حسابك؟ سيُجدول الحذف بعد 15 يوماً، ويمكن إلغاؤه بتسجيل الدخول خلال تلك المدة.
              </p>
              <div className="legal-consent__confirm-actions">
                <button
                  type="button"
                  className="button button--danger"
                  onClick={() => void handleReject()}
                  disabled={busy}
                >
                  {busy ? 'جارٍ إرسال الطلب...' : 'تأكيد طلب الحذف'}
                </button>
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => setConfirmingDeletion(false)}
                  disabled={busy}
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          <div className="auth-card__actions legal-consent__actions">
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleAccept()}
              disabled={busy || confirmingDeletion}
            >
              <span>أوافق وأرغب في مواصلة استخدام حسابي.</span>
              <span className="legal-consent__english">I agree and want to continue using my account.</span>
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmingDeletion(true)}
              disabled={busy || confirmingDeletion || deletionStatus?.accountStatus === 'pending_deletion'}
            >
              <span>لا أوافق. أريد حذف حسابي.</span>
              <span className="legal-consent__english">I do not agree. I want to delete my account.</span>
            </button>
            <button type="button" className="button button--secondary" onClick={onRetry} disabled={busy}>
              إعادة التحقق من حالة الموافقة
            </button>
            {deletionStatus?.accountStatus === 'pending_deletion' && (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void handleCancelDeletion()}
                disabled={busy}
              >
                إلغاء طلب حذف الحساب
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
