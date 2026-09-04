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
    return { ok: false, requiresConfirmation: false, error: error.message }
  }

  // If a display name was provided, write it to the user's own profile row. The
  // profile is auto-created by the auth trigger; this is allowed by the
  // profiles_update_own RLS policy + the column-limited UPDATE grant.
  if (input.displayName && data.user) {
    await updateOwnDisplayName(input.displayName).catch(() => {
      // Best-effort: a display-name write failure must not fail registration.
    })
  }

  const user = data.user
  const requiresConfirmation =
    user != null && !user.email_confirmed_at && data.session == null

  return { ok: true, requiresConfirmation, error: null }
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

export type SocialProvider = 'google' | 'azure'

export interface SocialLoginResult {
  error: string | null
}

// Starts a Supabase OAuth (PKCE) flow for the given provider. The provider
// identifiers match the installed supabase-js SDK ('google' for Google,
// 'azure' for Microsoft Entra ID). Provider credentials are configured on the
// Supabase dashboard, never in this codebase. The browser is redirected to the
// provider and back; the existing session handling then takes over.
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

export async function signInWithMicrosoft(): Promise<SocialLoginResult> {
  return startOAuth('azure')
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
    return { qrCode: null, secret: null, factorId: null, error: error?.message ?? 'خطأ' }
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
    return { ok: false, error: 'لم يتم التعرف على المستخدم.' }
  }
  const { data: challenge, error: cError } =
    await supabase.auth.mfa.challenge({ factorId })
  if (cError || !challenge) {
    return { ok: false, error: cError?.message ?? 'تعذر بدء التحقق.' }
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
    return { ok: false, error: 'لم يتم التعرف على المستخدم.' }
  }

  // Pick a verified TOTP factor to challenge. We never surface the secret or
  // the raw factor id; only the code is sent to Supabase.
  const { data: factors, error: factorsError } =
    await supabase.auth.mfa.listFactors()
  if (factorsError || !factors) {
    return { ok: false, error: 'تعذر تحميل عوامل المصادقة.' }
  }
  const factor = (factors.all ?? []).find(
    (f) => f.factor_type === 'totp' && f.status === 'verified',
  )
  if (!factor) {
    return { ok: false, error: 'لا يوجد عامل مصادقة مُفعّل للتحقق.' }
  }

  // A challenge may expire; surface the error so the user can retry.
  const { data: challenge, error: challengeError } =
    await supabase.auth.mfa.challenge({ factorId: factor.id })
  if (challengeError || !challenge) {
    return { ok: false, error: challengeError?.message ?? 'تعذر بدء التحقق.' }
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
      return { ok: false, error: 'تعذر رفع مستوى الأمان. حاول مرة أخرى.' }
    }
  } catch {
    return { ok: false, error: 'تعذر تأكيد مستوى الأمان. حاول مرة أخرى.' }
  }
  return { ok: true, error: null }
}

export type { User }
