// Pure, testable validation + parsing helpers for the public user account
// flows. These functions do NOT touch Supabase, so they can be unit tested
// without any network or client, and they keep error handling free of
// framework/network concerns.

export function isValidDisplayName(value: string): boolean {
  const name = value.trim()
  return name.length >= 1 && name.length <= 80
}

export function isValidPassword(value: string): boolean {
  return value.length >= 8
}

export function isValidEmail(value: string): boolean {
  const email = value.trim()
  // Minimal but practical client-side check; the authoritative validation is
  // done by Supabase Auth on the server.
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

export type SignUpValidation =
  | { ok: true; displayName: string | null; email: string; password: string }
  | { ok: false; error: string }

export function validateSignUp(input: {
  displayName: string
  email: string
  password: string
  confirm: string
}): SignUpValidation {
  const displayName = input.displayName.trim()
  const email = input.email.trim()
  const password = input.password

  if (displayName && !isValidDisplayName(displayName)) {
    return {
      ok: false,
      error: 'الاسم الظاهر يجب أن يتكوّن من 1 إلى 80 حرفاً.',
    }
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.' }
  }
  if (!isValidPassword(password)) {
    return { ok: false, error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' }
  }
  if (password.trim() === '') {
    return { ok: false, error: 'يرجى إدخال كلمة المرور.' }
  }
  if (password !== input.confirm) {
    return { ok: false, error: 'كلمتا المرور غير متطابقتين.' }
  }
  return { ok: true, displayName: displayName || null, email, password }
}

export function validateLogin(input: {
  email: string
  password: string
}): { ok: boolean; error?: string } {
  if (!input.email.trim() || !input.password) {
    return { ok: false, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' }
  }
  return { ok: true }
}

export function validateResetRequest(input: {
  email: string
}): { ok: boolean; error?: string } {
  if (!isValidEmail(input.email)) {
    return { ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.' }
  }
  return { ok: true }
}
