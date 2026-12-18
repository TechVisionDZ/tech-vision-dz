const PENDING_AVATAR_KEY = 'tv_pending_registration_avatar'
const PENDING_PROFILE_KEY = 'tv_pending_registration_profile'
const PENDING_OAUTH_CONSENT_KEY = 'tv_pending_oauth_legal_consent'
const PENDING_OAUTH_CONSENT_TTL_MS = 10 * 60 * 1000

export interface PendingRegistrationProfile {
  displayName: string
  gender: 'male' | 'female' | 'prefer_not_to_say'
  countryCode: string
  dateOfBirth: string
}

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'))
    reader.readAsDataURL(file)
  })
}

async function dataUrlToFile(dataUrl: string, name: string): Promise<File> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  return new File([blob], name, { type: blob.type || 'image/jpeg' })
}

export function stashPendingOAuthConsent(): void {
  try {
    sessionStorage.setItem(PENDING_OAUTH_CONSENT_KEY, String(Date.now()))
  } catch {
    // Best-effort: the consent screen still gates access after OAuth.
  }
}

export function clearPendingOAuthConsent(): void {
  try {
    sessionStorage.removeItem(PENDING_OAUTH_CONSENT_KEY)
  } catch {
    // Best-effort cleanup.
  }
}

export function consumePendingOAuthConsent(): boolean {
  try {
    const raw = sessionStorage.getItem(PENDING_OAUTH_CONSENT_KEY)
    sessionStorage.removeItem(PENDING_OAUTH_CONSENT_KEY)
    if (!raw) return false
    const timestamp = Number(raw)
    if (!Number.isFinite(timestamp)) return false
    return Date.now() - timestamp >= 0 && Date.now() - timestamp <= PENDING_OAUTH_CONSENT_TTL_MS
  } catch {
    return false
  }
}

export function clearPendingRegistration(): void {
  try {
    sessionStorage.removeItem(PENDING_AVATAR_KEY)
    sessionStorage.removeItem(PENDING_PROFILE_KEY)
  } catch {
    // Best-effort cleanup.
  }
}

export async function stashPendingRegistration(file: File, profile: PendingRegistrationProfile): Promise<boolean> {
  // Same-browser handoff only (email-confirmation flow). The account page also
  // provides a server-validated completion form when this data is unavailable.
  try {
    const dataUrl = await toDataUrl(file)
    sessionStorage.setItem(PENDING_AVATAR_KEY, JSON.stringify({ name: file.name, dataUrl }))
    sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profile))
    return true
  } catch {
    clearPendingRegistration()
    return false
  }
}

export function peekPendingRegistrationProfile(): PendingRegistrationProfile | null {
  try {
    const rawProfile = sessionStorage.getItem(PENDING_PROFILE_KEY)
    if (!rawProfile) return null
    const profile = JSON.parse(rawProfile) as Partial<PendingRegistrationProfile>
    if (
      typeof profile.displayName !== 'string' ||
      (profile.gender !== 'male' && profile.gender !== 'female' && profile.gender !== 'prefer_not_to_say') ||
      typeof profile.countryCode !== 'string' ||
      typeof profile.dateOfBirth !== 'string'
    ) {
      return null
    }
    return {
      displayName: profile.displayName,
      gender: profile.gender,
      countryCode: profile.countryCode,
      dateOfBirth: profile.dateOfBirth,
    }
  } catch {
    return null
  }
}

export async function consumePendingRegistration(): Promise<{ file: File; profile: PendingRegistrationProfile } | null> {
  try {
    const rawAvatar = sessionStorage.getItem(PENDING_AVATAR_KEY)
    const rawProfile = sessionStorage.getItem(PENDING_PROFILE_KEY)
    if (!rawAvatar || !rawProfile) return null
    const avatar = JSON.parse(rawAvatar) as { name?: string; dataUrl?: string }
    const profile = JSON.parse(rawProfile) as PendingRegistrationProfile
    if (!avatar.dataUrl) return null
    const file = await dataUrlToFile(avatar.dataUrl, avatar.name || 'avatar.jpg')
    return { file, profile }
  } catch {
    return null
  }
}

export async function takePendingRegistration(): Promise<{ file: File; profile: PendingRegistrationProfile } | null> {
  const pending = await consumePendingRegistration()
  if (pending) clearPendingRegistration()
  return pending
}
