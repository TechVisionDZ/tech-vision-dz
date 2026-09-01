import { supabase } from '../client'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_COOLDOWN_MS = 5 * 60_000 // per-email cooldown (same browser)
const EMAIL_KEY_PREFIX = 'tvdz_nl_'

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase()
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email)
}

// Returns 0 when allowed, otherwise the remaining milliseconds to wait.
export function newsletterCooldownRemaining(email: string): number {
  try {
    const norm = email.trim().toLowerCase()
    const last = Number(window.localStorage.getItem(EMAIL_KEY_PREFIX + norm)) || 0
    const remaining = EMAIL_COOLDOWN_MS - (Date.now() - last)
    return remaining > 0 ? remaining : 0
  } catch {
    return 0
  }
}

export function markNewsletterAttempt(email: string): boolean {
  try {
    const norm = email.trim().toLowerCase()
    window.localStorage.setItem(EMAIL_KEY_PREFIX + norm, String(Date.now()))
    return true
  } catch {
    return false
  }
}

export type NewsletterSubscribeResult = 'subscribed' | 'already'

export async function subscribeNewsletter(
  rawEmail: string,
): Promise<NewsletterSubscribeResult> {
  const email = rawEmail.trim().toLowerCase()
  const { error } = await supabase.from('newsletter_subscribers').insert({
    email,
  })
  if (error) {
    if (error.code === '23505') {
      return 'already'
    }
    throw error
  }
  return 'subscribed'
}
