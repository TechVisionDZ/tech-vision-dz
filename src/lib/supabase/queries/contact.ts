import { supabase } from '../client'

export interface ContactMessageInput {
  name: string
  email: string
  subject: string
  message: string
}

export function isValidContactName(value: string): boolean {
  const name = value.trim()
  return name.length >= 1 && name.length <= 120
}

export function isValidSubject(value: string): boolean {
  const subject = value.trim()
  return subject.length >= 1 && subject.length <= 200
}

export function isValidMessage(value: string): boolean {
  const message = value.trim()
  return message.length >= 1 && message.length <= 4000
}

const CONTACT_COOLDOWN_MS = 5 * 60_000 // per-email cooldown (same browser)
const CONTACT_KEY_PREFIX = 'tvdz_contact_'

export function contactCooldownRemaining(email: string): number {
  try {
    const norm = email.trim().toLowerCase()
    const last = Number(window.localStorage.getItem(CONTACT_KEY_PREFIX + norm)) || 0
    const remaining = CONTACT_COOLDOWN_MS - (Date.now() - last)
    return remaining > 0 ? remaining : 0
  } catch {
    return 0
  }
}

export function markContactAttempt(email: string): boolean {
  try {
    const norm = email.trim().toLowerCase()
    window.localStorage.setItem(CONTACT_KEY_PREFIX + norm, String(Date.now()))
    return true
  } catch {
    return false
  }
}

export async function submitContactMessage(
  input: ContactMessageInput,
): Promise<void> {
  const { error } = await supabase.from('contact_messages').insert({
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    subject: input.subject.trim(),
    message: input.message.trim(),
  })
  if (error) {
    throw error
  }
}