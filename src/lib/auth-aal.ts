import type { Aal } from './auth-context'

// Pure decision helpers for Authentication Assurance Level (AAL) gating.
// Kept side-effect free so the policy can be unit-tested independently of
// Supabase/React.

/**
 * Whether the current session still needs to complete an MFA challenge.
 *
 * A user is only considered "MFA needed" when they actually have a verified MFA
 * factor (nextAal === 'aal2') AND the current session has not yet reached AAL2.
 * A user without enrolled MFA is never MFA-needed, which is what makes the
 * admin staged rollout safe (no lockout for admins who have not enrolled).
 */
export function deriveMfaNeeded(aal: Aal, nextAal: Aal): boolean {
  return nextAal === 'aal2' && aal !== 'aal2'
}

/**
 * Default landing path immediately after a successful sign-in, before any MFA
 * step-up. Admins are sent to the CMS dashboard, everyone else to their
 * account. This is navigation-only: `/admin` stays protected by RequireAdmin +
 * Supabase authorization, so the value is never trusted for actual access.
 */
export function resolveLoginDestination(isAdmin: boolean): string {
  return isAdmin ? '/admin' : '/account'
}

// Sentinel origin used to ask the URL parser what a redirect target really
// resolves to. It is never navigated to; only the parsed origin is inspected.
const REDIRECT_PROBE_ORIGIN = 'https://internal.invalid'

/**
 * True only for a path that stays on this site once the URL parser has
 * normalised it.
 *
 * A `startsWith('/') && !startsWith('//')` check alone is not enough: browsers
 * treat a backslash as a path separator, so `/<backslash><backslash>evil.example`
 * (what an attacker writes as `/\\evil.example`) resolves to
 * `https://evil.example/`. Parsing against a sentinel origin catches that and
 * any future normalisation quirk, and control characters are rejected outright
 * because they have no legitimate use in an internal route.
 */
export function isSafeInternalRedirectPath(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }
  if (value.length === 0 || value.length > 2048) {
    return false
  }
  if (!value.startsWith('/')) {
    return false
  }
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(value)) {
    return false
  }
  try {
    return new URL(value, REDIRECT_PROBE_ORIGIN).origin === REDIRECT_PROBE_ORIGIN
  } catch {
    return false
  }
}

/**
 * Resolve a safe internal redirect destination. Only same-site relative paths
 * are accepted (never `//host`, a backslash-obfuscated host, or `http(s)...`),
 * so an external caller cannot use this as an open redirect. The returned path
 * is purely a UX convenience: the actual authorization decision always comes
 * from the session AAL.
 */
export function resolveRedirectDestination(
  fromState: unknown,
  query: URLSearchParams,
  fallback: string,
): string {
  const raw =
    typeof fromState === 'string'
      ? fromState
      : (typeof (fromState as { from?: unknown } | null)?.from === 'string'
          ? (fromState as { from: string }).from
          : query.get('redirect')) ?? fallback
  if (isSafeInternalRedirectPath(raw)) {
    return raw
  }
  return fallback
}