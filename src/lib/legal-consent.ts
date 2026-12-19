import { supabase } from './supabase/client'
import { LEGAL_LAST_UPDATED } from './legal'
import { PRIVACY_LAST_UPDATED } from './privacy-account-deletion'

export interface LegalConsentStatus {
  termsRequired: string
  privacyRequired: string
  termsAccepted: string | null
  privacyAccepted: string | null
  consentCurrent: boolean
  isAdmin: boolean
}

export interface LegalConsentResult {
  ok: boolean
  status: LegalConsentStatus | null
  error: string | null
}

export const LEGAL_CONSENT_DOCUMENTS = {
  terms: { path: '/terms', version: LEGAL_LAST_UPDATED.iso },
  privacy: { path: '/privacy-policy', version: PRIVACY_LAST_UPDATED.iso },
} as const

interface LegalConsentRpcRow {
  terms_required?: string | null
  privacy_required?: string | null
  terms_accepted?: string | null
  privacy_accepted?: string | null
  consent_current?: boolean | null
  is_admin?: boolean | null
}

function parseStatus(value: unknown): LegalConsentStatus | null {
  if (!value || typeof value !== 'object') return null
  const row = value as LegalConsentRpcRow
  if (typeof row.terms_required !== 'string' || typeof row.privacy_required !== 'string') {
    return null
  }
  return {
    termsRequired: row.terms_required,
    privacyRequired: row.privacy_required,
    termsAccepted: typeof row.terms_accepted === 'string' ? row.terms_accepted : null,
    privacyAccepted: typeof row.privacy_accepted === 'string' ? row.privacy_accepted : null,
    consentCurrent: row.consent_current === true,
    isAdmin: row.is_admin === true,
  }
}

function rpcError(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message
    if (typeof message === 'string' && message.length > 0) return message
  }
  return 'تعذر التحقق من الموافقة على الشروط وسياسة الخصوصية.'
}

// Any failure is returned as an error. Callers must never turn a failed status
// request into access to the protected account area.
export async function getLegalConsentStatus(): Promise<LegalConsentResult> {
  try {
    const { data, error } = await supabase.rpc('get_legal_consent_status')
    if (error) return { ok: false, status: null, error: rpcError(error) }
    const status = parseStatus(data)
    if (!status) {
      return { ok: false, status: null, error: 'تعذر قراءة حالة الموافقة. حاول مرة أخرى.' }
    }
    return { ok: true, status, error: null }
  } catch (error) {
    return { ok: false, status: null, error: rpcError(error) }
  }
}

export async function acceptLegalConsents(): Promise<LegalConsentResult> {
  try {
    const { data, error } = await supabase.rpc('accept_legal_consents')
    if (error) return { ok: false, status: null, error: rpcError(error) }
    const status = parseStatus(data)
    if (!status) {
      return { ok: false, status: null, error: 'تعذر تأكيد حفظ الموافقة. حاول مرة أخرى.' }
    }
    return { ok: true, status, error: null }
  } catch (error) {
    return { ok: false, status: null, error: rpcError(error) }
  }
}

export function isConsentCurrent(status: LegalConsentStatus): boolean {
  return (
    status.isAdmin ||
    (status.termsAccepted === status.termsRequired &&
      status.privacyAccepted === status.privacyRequired &&
      status.termsAccepted !== null &&
      status.privacyAccepted !== null)
  )
}
