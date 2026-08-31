import { supabase } from '../client'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase()
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email)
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
