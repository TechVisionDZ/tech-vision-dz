const PENDING_AVATAR_KEY = 'tv_pending_registration_avatar'
const PENDING_PROFILE_KEY = 'tv_pending_registration_profile'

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

export async function stashPendingRegistration(file: File, profile: PendingRegistrationProfile): Promise<void> {
  // Same-browser handoff only (email-confirmation flow). The account page also
  // provides a server-validated completion form when this data is unavailable.
  try {
    const dataUrl = await toDataUrl(file)
    sessionStorage.setItem(PENDING_AVATAR_KEY, JSON.stringify({ name: file.name, dataUrl }))
    sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Best-effort: cross-device/browser completion is handled in Account page.
  }
}

export async function takePendingRegistration(): Promise<{ file: File; profile: PendingRegistrationProfile } | null> {
  try {
    const rawAvatar = sessionStorage.getItem(PENDING_AVATAR_KEY)
    const rawProfile = sessionStorage.getItem(PENDING_PROFILE_KEY)
    if (!rawAvatar || !rawProfile) return null
    const avatar = JSON.parse(rawAvatar) as { name?: string; dataUrl?: string }
    const profile = JSON.parse(rawProfile) as PendingRegistrationProfile
    if (!avatar.dataUrl) return null
    sessionStorage.removeItem(PENDING_AVATAR_KEY)
    sessionStorage.removeItem(PENDING_PROFILE_KEY)
    const file = await dataUrlToFile(avatar.dataUrl, avatar.name || 'avatar.jpg')
    return { file, profile }
  } catch {
    sessionStorage.removeItem(PENDING_AVATAR_KEY)
    sessionStorage.removeItem(PENDING_PROFILE_KEY)
    return null
  }
}
