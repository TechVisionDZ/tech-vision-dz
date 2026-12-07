import { supabase } from './supabase/client'
import { getSiteOrigin } from './origin'
import type { User } from '@supabase/supabase-js'

function originPath(path: string): string {
  const origin = getSiteOrigin()
  return origin ? `${origin}${path}` : path
}

export interface RegisterResult {
  ok: boolean
  requiresConfirmation: boolean
  userId: string | null
  sessionCreated: boolean
  error: string | null
}

export async function registerUser(input: {
  email: string
  password: string
  displayName: string | null
}): Promise<RegisterResult> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: originPath('/account'),
      data: { display_name: input.displayName ?? undefined },
    },
  })

  if (error) {
    return { ok: false, requiresConfirmation: false, userId: null, sessionCreated: false, error: error.message }
  }

  // If a display name was provided, write it to the user's own profile row. The
  // profile is auto-created by the auth trigger; this is allowed by the
  // profiles_update_own RLS policy + the column-limited UPDATE grant.
  if (input.displayName && data.user && data.session) {
    await updateOwnDisplayName(input.displayName).catch(() => {
      // Best-effort: a display-name write failure must not fail registration.
    })
  }

  const user = data.user
  const requiresConfirmation =
    user != null && !user.email_confirmed_at && data.session == null

  return {
    ok: true,
    requiresConfirmation,
    userId: user?.id ?? null,
    sessionCreated: data.session != null,
    error: null,
  }
}

export async function resendConfirmationEmail(email: string): Promise<{
  ok: boolean
  error: string | null
}> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: originPath('/account') },
  })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export type SocialProvider = 'google'

export interface SocialLoginResult {
  error: string | null
}

// Starts a Supabase OAuth (PKCE) flow for the given provider. The provider
// identifier ('google') matches the installed supabase-js SDK. Provider
// credentials are configured on the Supabase dashboard, never in this
// codebase. The browser is redirected to the provider and back; the existing
// session handling then takes over.
async function startOAuth(
  provider: SocialProvider,
): Promise<SocialLoginResult> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: originPath('/auth/login'),
    },
  })
  return { error: error ? error.message : null }
}

export async function signInWithGoogle(): Promise<SocialLoginResult> {
  return startOAuth('google')
}

export async function requestPasswordReset(
  email: string,
): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: originPath('/account/recover'),
  })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export async function updatePassword(newPassword: string): Promise<{
  ok: boolean
  error: string | null
}> {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export async function updateOwnDisplayName(displayName: string): Promise<void> {
  const user = supabase.auth.getUser()
  const session = (await user).data.user
  if (!session?.id) {
    return
  }
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName.trim() || null })
    .eq('id', session.id)
  if (error) {
    throw error
  }
}

export async function updateOwnAvatarUrl(avatarUrl: string | null): Promise<void> {
  const user = supabase.auth.getUser()
  const session = (await user).data.user
  if (!session?.id) {
    return
  }
  // avatar_url is already protected by profiles_update_own (0004) and is in the
  // column-limited UPDATE grant (0025); passing null clears it (default avatar).
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarUrl })
    .eq('id', session.id)
  if (error) {
    throw error
  }
}

export async function completeRegistrationProfile(input: {
  displayName: string
  gender: 'male' | 'female' | 'prefer_not_to_say'
  countryCode: string
  dateOfBirth: string
  avatarUrl: string
}): Promise<{ ok: boolean; error: string | null }> {
  const { error } = await supabase.rpc('complete_user_registration', {
    p_display_name: input.displayName,
    p_gender: input.gender,
    p_country_code: input.countryCode,
    p_date_of_birth: input.dateOfBirth,
    p_avatar_url: input.avatarUrl,
  })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export interface AccountDeletionStatus {
  accountStatus: 'active' | 'pending_deletion'
  deletionRequestedAt: string | null
  deletionScheduledFor: string | null
}

export async function getAccountDeletionStatus(): Promise<AccountDeletionStatus | null> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('account_status, deletion_requested_at, deletion_scheduled_for')
    .eq('id', userId)
    .maybeSingle()
  if (error || !data) return null
  const row = data as {
    account_status?: string | null
    deletion_requested_at?: string | null
    deletion_scheduled_for?: string | null
  }
  return {
    accountStatus: row.account_status === 'pending_deletion' ? 'pending_deletion' : 'active',
    deletionRequestedAt: row.deletion_requested_at ?? null,
    deletionScheduledFor: row.deletion_scheduled_for ?? null,
  }
}

export async function requestAccountDeletion(): Promise<{
  ok: boolean
  error: string | null
  status: AccountDeletionStatus | null
}> {
  const { data, error } = await supabase.rpc('request_account_deletion')
  if (error) return { ok: false, error: error.message, status: null }
  const row = Array.isArray(data) ? data[0] : data
  return {
    ok: true,
    error: null,
    status: row
      ? {
          accountStatus: row.account_status === 'pending_deletion' ? 'pending_deletion' : 'active',
          deletionRequestedAt: row.deletion_requested_at ?? null,
          deletionScheduledFor: row.deletion_scheduled_for ?? null,
        }
      : null,
  }
}

export async function cancelAccountDeletion(): Promise<{
  ok: boolean
  error: string | null
}> {
  const { error } = await supabase.rpc('cancel_account_deletion')
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

export interface UserPasskey {
  id: string
  friendlyName: string | null
  createdAt: string
  lastUsedAt: string | null
}

function getPasskeyErrorDetails(error: unknown): {
  name: string
  message: string
  code: string
} {
  let name = ''
  let message = ''
  let code = ''

  if (error instanceof Error) {
    name = error.name
    message = error.message
    if ('code' in error && typeof error.code === 'string') {
      code = error.code
    }
  } else if (typeof error === 'object' && error !== null) {
    const details = error as {
      name?: unknown
      message?: unknown
      code?: unknown
    }
    if (typeof details.name === 'string') name = details.name
    if (typeof details.message === 'string') message = details.message
    if (typeof details.code === 'string') code = details.code
  }

  return { name, message, code }
}

function getPasskeyErrorMessage(error: unknown, fallback: string): string {
  const { name, message, code } = getPasskeyErrorDetails(error)
  const details = `${name} ${message} ${code}`.toLowerCase()
  if (
    name === 'NotAllowedError' ||
    name === 'AbortError' ||
    code === 'ERROR_CEREMONY_ABORTED'
  ) {
    return 'Ã˜ÂªÃ™â€¦ Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡ Ã˜Â¥Ã˜Â¹Ã˜Â¯Ã˜Â§Ã˜Â¯ Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã™Å Ã™â€¦Ã™Æ’Ã™â€ Ã™Æ’ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€žÃ˜Â© Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹.'
  }
  if (
    name === 'SecurityError' ||
    code === 'ERROR_INVALID_RP_ID' ||
    code === 'ERROR_INVALID_DOMAIN'
  ) {
    return 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã˜Â§Ã™â€¦ Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã™â€¦Ã™â€  Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€ Ã˜Â·Ã˜Â§Ã™â€š. Ã˜Â§Ã™ÂÃ˜ÂªÃ˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã™Ë†Ã™â€šÃ˜Â¹ Ã˜Â¹Ã™â€žÃ™â€° techvisiondz.com.'
  }
  if (
    name === 'InvalidStateError' ||
    code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED' ||
    /already (exists|registered)|duplicate|previously registered/.test(details)
  ) {
    return 'Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã™â€¦Ã˜Â³Ã˜Â¬Ã™â€ž Ã˜Â¨Ã˜Â§Ã™â€žÃ™ÂÃ˜Â¹Ã™â€ž Ã™ÂÃ™Å  Ã˜Â­Ã˜Â³Ã˜Â§Ã˜Â¨Ã™Æ’.'
  }
  if (/browser does not support webauthn|not supported|unsupported/.test(details)) {
    return 'Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€¦Ã˜ÂªÃ˜ÂµÃ™ÂÃ˜Â­ Ã˜Â£Ã™Ë† Ã˜Â§Ã™â€žÃ˜Â¬Ã™â€¡Ã˜Â§Ã˜Â² Ã™â€žÃ˜Â§ Ã™Å Ã˜Â¯Ã˜Â¹Ã™â€¦ Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.'
  }
  return fallback
}

function getPasskeySignInErrorMessage(error: unknown): string {
  const { name, message, code } = getPasskeyErrorDetails(error)
  const details = `${name} ${message} ${code}`.toLowerCase()
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return 'Ã™â€žÃ™â€¦ Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜Â¹Ã˜Â«Ã™Ë†Ã˜Â± Ã˜Â¹Ã™â€žÃ™â€° Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã™â€¦Ã˜Â·Ã˜Â§Ã˜Â¨Ã™â€š Ã˜Â£Ã™Ë† Ã˜ÂªÃ™â€¦ Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜Â·Ã™â€žÃ˜Â¨. Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹ Ã˜Â£Ã™Ë† Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã˜Â·Ã˜Â±Ã™Å Ã™â€šÃ˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.'
  }
  if (
    name === 'SecurityError' ||
    code === 'ERROR_INVALID_RP_ID' ||
    code === 'ERROR_INVALID_DOMAIN'
  ) {
    return 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã˜Â§Ã™â€¦ Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã™â€¦Ã™â€  Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€ Ã˜Â·Ã˜Â§Ã™â€š. Ã˜Â§Ã™ÂÃ˜ÂªÃ˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã™Ë†Ã™â€šÃ˜Â¹ Ã˜Â¹Ã™â€žÃ™â€° techvisiondz.com.'
  }
  if (/browser does not support webauthn|not supported|unsupported/.test(details)) {
    return 'Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€¦Ã˜ÂªÃ˜ÂµÃ™ÂÃ˜Â­ Ã˜Â£Ã™Ë† Ã˜Â§Ã™â€žÃ˜Â¬Ã™â€¡Ã˜Â§Ã˜Â² Ã™â€žÃ˜Â§ Ã™Å Ã˜Â¯Ã˜Â¹Ã™â€¦ Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.'
  }
  if (
    /passkey_not_found|no matching passkey|no passkey|no credentials|credential.*not found|passkey.*not found/.test(
      details,
    )
  ) {
    return 'Ã™â€žÃ˜Â§ Ã™Å Ã™Ë†Ã˜Â¬Ã˜Â¯ Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã™â€¦Ã˜Â·Ã˜Â§Ã˜Â¨Ã™â€š Ã™â€žÃ™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ˜Â­Ã˜Â³Ã˜Â§Ã˜Â¨. Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã˜Â·Ã˜Â±Ã™Å Ã™â€šÃ˜Â© Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â¯Ã˜Â®Ã™Ë†Ã™â€ž Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.'
  }
  return 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â®Ã™Ë†Ã™â€ž Ã˜Â¨Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹ Ã˜Â£Ã™Ë† Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã˜Â·Ã˜Â±Ã™Å Ã™â€šÃ˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.'
}

export async function signInWithPasskey(): Promise<{
  ok: boolean
  error: string | null
}> {
  try {
    const { data, error } = await supabase.auth.signInWithPasskey()
    if (error) {
      return { ok: false, error: getPasskeySignInErrorMessage(error) }
    }
    if (!data?.session) {
      return {
        ok: false,
        error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â®Ã™Ë†Ã™â€ž Ã˜Â¨Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹ Ã˜Â£Ã™Ë† Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã˜Â·Ã˜Â±Ã™Å Ã™â€šÃ˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.',
      }
    }
    return { ok: true, error: null }
  } catch (error) {
    return { ok: false, error: getPasskeySignInErrorMessage(error) }
  }
}

export async function getUserPasskeys(): Promise<{
  passkeys: UserPasskey[]
  error: string | null
}> {
  try {
    const { data, error } = await supabase.auth.passkey.list()
    if (error || !data) {
      return { passkeys: [], error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â­Ã™â€¦Ã™Å Ã™â€ž Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.' }
    }
    return {
      passkeys: data.map((passkey) => ({
        id: passkey.id,
        friendlyName: passkey.friendly_name ?? null,
        createdAt: passkey.created_at,
        lastUsedAt: passkey.last_used_at ?? null,
      })),
      error: null,
    }
  } catch {
    return { passkeys: [], error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â­Ã™â€¦Ã™Å Ã™â€ž Ã™â€¦Ã™ÂÃ˜Â§Ã˜ÂªÃ™Å Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.' }
  }
}

export async function registerUserPasskey(friendlyName: string): Promise<{
  ok: boolean
  message: string | null
  error: string | null
}> {
  let registration: Awaited<ReturnType<typeof supabase.auth.registerPasskey>>
  try {
    registration = await supabase.auth.registerPasskey()
  } catch (registrationError) {
    return {
      ok: false,
      message: null,
      error: getPasskeyErrorMessage(
        registrationError,
        'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¥Ã˜Â¶Ã˜Â§Ã™ÂÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜ÂªÃ˜Â­Ã™â€šÃ™â€š Ã™â€¦Ã™â€  Ã˜Â§Ã˜ÂªÃ˜ÂµÃ˜Â§Ã™â€žÃ™Æ’ Ã™Ë†Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹.',
      ),
    }
  }
  const { data, error } = registration
  if (error || !data) {
    return {
      ok: false,
      message: null,
      error: getPasskeyErrorMessage(
        error,
        'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¥Ã˜Â¶Ã˜Â§Ã™ÂÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜ÂªÃ˜Â­Ã™â€šÃ™â€š Ã™â€¦Ã™â€  Ã˜Â§Ã˜ÂªÃ˜ÂµÃ˜Â§Ã™â€žÃ™Æ’ Ã™Ë†Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â¬Ã˜Â¯Ã˜Â¯Ã˜Â§Ã™â€¹.',
      ),
    }
  }

  const name = friendlyName.trim()
  if (name) {
    try {
      const { error: updateError } = await supabase.auth.passkey.update({
        passkeyId: data.id,
        friendlyName: name,
      })
      if (updateError) {
        return {
          ok: true,
          message: 'Ã˜ÂªÃ™â€¦Ã˜Âª Ã˜Â¥Ã˜Â¶Ã˜Â§Ã™ÂÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±Ã˜Å’ Ã™â€žÃ™Æ’Ã™â€  Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â­Ã™ÂÃ˜Â¸ Ã˜Â§Ã˜Â³Ã™â€¦Ã™â€¡. Ã™Å Ã™â€¦Ã™Æ’Ã™â€ Ã™Æ’ Ã˜ÂªÃ˜Â¹Ã˜Â¯Ã™Å Ã™â€žÃ™â€¡ Ã™â€žÃ˜Â§Ã˜Â­Ã™â€šÃ˜Â§Ã™â€¹.',
          error: null,
        }
      }
    } catch {
      return {
        ok: true,
        message: 'Ã˜ÂªÃ™â€¦Ã˜Âª Ã˜Â¥Ã˜Â¶Ã˜Â§Ã™ÂÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±Ã˜Å’ Ã™â€žÃ™Æ’Ã™â€  Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â­Ã™ÂÃ˜Â¸ Ã˜Â§Ã˜Â³Ã™â€¦Ã™â€¡. Ã™Å Ã™â€¦Ã™Æ’Ã™â€ Ã™Æ’ Ã˜ÂªÃ˜Â¹Ã˜Â¯Ã™Å Ã™â€žÃ™â€¡ Ã™â€žÃ˜Â§Ã˜Â­Ã™â€šÃ˜Â§Ã™â€¹.',
        error: null,
      }
    }
  }

  return { ok: true, message: 'Ã˜ÂªÃ™â€¦Ã˜Âª Ã˜Â¥Ã˜Â¶Ã˜Â§Ã™ÂÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.', error: null }
}

export async function renameUserPasskey(
  passkeyId: string,
  friendlyName: string,
): Promise<{ ok: boolean; error: string | null }> {
  const name = friendlyName.trim()
  if (!name || name.length > 120) {
    return { ok: false, error: 'Ã˜Â£Ã˜Â¯Ã˜Â®Ã™â€ž Ã˜Â§Ã˜Â³Ã™â€¦Ã˜Â§Ã™â€¹ Ã™â€žÃ˜Â§ Ã™Å Ã˜ÂªÃ˜Â¬Ã˜Â§Ã™Ë†Ã˜Â² 120 Ã˜Â­Ã˜Â±Ã™ÂÃ˜Â§Ã™â€¹.' }
  }
  try {
    const { error } = await supabase.auth.passkey.update({
      passkeyId,
      friendlyName: name,
    })
    return error
      ? { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â­Ã˜Â¯Ã™Å Ã˜Â« Ã˜Â§Ã˜Â³Ã™â€¦ Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.' }
      : { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â­Ã˜Â¯Ã™Å Ã˜Â« Ã˜Â§Ã˜Â³Ã™â€¦ Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.' }
  }
}

export async function deleteUserPasskey(
  passkeyId: string,
): Promise<{ ok: boolean; error: string | null }> {
  try {
    const { error } = await supabase.auth.passkey.delete({ passkeyId })
    return error
      ? { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¥Ã˜Â²Ã˜Â§Ã™â€žÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â±Ã˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.' }
      : { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¥Ã˜Â²Ã˜Â§Ã™â€žÃ˜Â© Ã™â€¦Ã™ÂÃ˜ÂªÃ˜Â§Ã˜Â­ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±. Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â±Ã˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.' }
  }
}

// ---------------------------------------------------------------------------
// MFA (TOTP / authenticator apps)
// ---------------------------------------------------------------------------

export async function getUserMfaEnabled(): Promise<boolean> {
  const { data } = await supabase.rpc('user_mfa_enabled')
  return data === true
}

export async function getMfaFactors(): Promise<
  { id: string; factorType: string; status: string; createdAt: string }[]
> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return []
  }
  const { data, error } = await supabase.auth.mfa.listFactors()
  if (error) {
    return []
  }
  return (data.all ?? []).map((f) => ({
    id: f.id,
    factorType: f.factor_type,
    status: f.status,
    createdAt: f.created_at,
  }))
}

export async function enrollMfaTotp(): Promise<{
  qrCode: string | null
  secret: string | null
  factorId: string | null
  error: string | null
}> {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
  })
  if (error || !data) {
    return { qrCode: null, secret: null, factorId: null, error: error?.message ?? 'Ã˜Â®Ã˜Â·Ã˜Â£' }
  }
  return {
    qrCode: data.totp.qr_code ?? null,
    secret: data.totp.secret,
    factorId: data.id,
    error: null,
  }
}

export async function verifyMfaChallenge(
  factorId: string,
  code: string,
): Promise<{ ok: boolean; error: string | null }> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return { ok: false, error: 'Ã™â€žÃ™â€¦ Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â¹Ã˜Â±Ã™Â Ã˜Â¹Ã™â€žÃ™â€° Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦.' }
  }
  const { data: challenge, error: cError } =
    await supabase.auth.mfa.challenge({ factorId })
  if (cError || !challenge) {
    return { ok: false, error: cError?.message ?? 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¨Ã˜Â¯Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â­Ã™â€šÃ™â€š.' }
  }
  const { error: vError } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code,
  })
  if (vError) {
    return { ok: false, error: vError.message }
  }
  return { ok: true, error: null }
}

export async function unenrollMfa(factorId: string): Promise<{
  ok: boolean
  error: string | null
}> {
  const { error } = await supabase.auth.mfa.unenroll({ factorId })
  return error ? { ok: false, error: error.message } : { ok: true, error: null }
}

/**
 * Verify a TOTP code for the active session using the Supabase MFA API. This is
 * the login-time (step-up) flow: it issues a challenge against an existing
 * verified TOTP factor and verifies the supplied code. On success the session
 * is promoted to AAL2 by Supabase Auth.
 *
 * Returns ok=false (and a human-readable error) for: invalid code, an expired
 * challenge, network errors, or when there is no verified factor to challenge.
 */
export async function verifyLoginMfaCode(code: string): Promise<{
  ok: boolean
  error: string | null
}> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return { ok: false, error: 'Ã™â€žÃ™â€¦ Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â¹Ã˜Â±Ã™Â Ã˜Â¹Ã™â€žÃ™â€° Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦.' }
  }

  // Pick a verified TOTP factor to challenge. We never surface the secret or
  // the raw factor id; only the code is sent to Supabase.
  const { data: factors, error: factorsError } =
    await supabase.auth.mfa.listFactors()
  if (factorsError || !factors) {
    return { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â­Ã™â€¦Ã™Å Ã™â€ž Ã˜Â¹Ã™Ë†Ã˜Â§Ã™â€¦Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã˜ÂµÃ˜Â§Ã˜Â¯Ã™â€šÃ˜Â©.' }
  }
  const factor = (factors.all ?? []).find(
    (f) => f.factor_type === 'totp' && f.status === 'verified',
  )
  if (!factor) {
    return { ok: false, error: 'Ã™â€žÃ˜Â§ Ã™Å Ã™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â¹Ã˜Â§Ã™â€¦Ã™â€ž Ã™â€¦Ã˜ÂµÃ˜Â§Ã˜Â¯Ã™â€šÃ˜Â© Ã™â€¦Ã™ÂÃ™ÂÃ˜Â¹Ã™â€˜Ã™â€ž Ã™â€žÃ™â€žÃ˜ÂªÃ˜Â­Ã™â€šÃ™â€š.' }
  }

  // A challenge may expire; surface the error so the user can retry.
  const { data: challenge, error: challengeError } =
    await supabase.auth.mfa.challenge({ factorId: factor.id })
  if (challengeError || !challenge) {
    return { ok: false, error: challengeError?.message ?? 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â¨Ã˜Â¯Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â­Ã™â€šÃ™â€š.' }
  }

  const { error: verifyError } = await supabase.auth.mfa.verify({
    factorId: factor.id,
    challengeId: challenge.id,
    code,
  })
  if (verifyError) {
    return { ok: false, error: verifyError.message }
  }

  // Confirm that the session actually reached AAL2 before reporting success.
  // This is the authoritative check that the code satisfied MFA. A failed AAL
  // read (e.g. transient network error) is treated as "not yet confirmed" so
  // the caller never reports success it could not verify.
  try {
    const { data: aal } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal?.currentLevel !== 'aal2') {
      return { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜Â±Ã™ÂÃ˜Â¹ Ã™â€¦Ã˜Â³Ã˜ÂªÃ™Ë†Ã™â€° Ã˜Â§Ã™â€žÃ˜Â£Ã™â€¦Ã˜Â§Ã™â€ . Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â±Ã˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.' }
    }
  } catch {
    return { ok: false, error: 'Ã˜ÂªÃ˜Â¹Ã˜Â°Ã˜Â± Ã˜ÂªÃ˜Â£Ã™Æ’Ã™Å Ã˜Â¯ Ã™â€¦Ã˜Â³Ã˜ÂªÃ™Ë†Ã™â€° Ã˜Â§Ã™â€žÃ˜Â£Ã™â€¦Ã˜Â§Ã™â€ . Ã˜Â­Ã˜Â§Ã™Ë†Ã™â€ž Ã™â€¦Ã˜Â±Ã˜Â© Ã˜Â£Ã˜Â®Ã˜Â±Ã™â€°.' }
  }
  return { ok: true, error: null }
}

export type { User }
