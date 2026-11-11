# Authentication session security review (Phase 10)

Status: **review only.** Nothing in the authentication implementation changed in
Phase 10. This document records what the current design does, which risks are
real, and what a future session-hardening phase would have to change.

Scope: the browser client in `src/lib/supabase/client.ts`, the React provider in
`src/lib/AuthProvider.tsx`, the MFA/AAL helpers in `src/lib/auth-aal.ts`, the
admin gate in `src/admin/components/RequireAdmin.tsx`, the account/security
pages, and the password recovery flow in `src/lib/user-auth.ts` +
`src/pages/auth/RecoverPage.tsx`.

## What the current implementation does

| Aspect | Current behaviour |
| --- | --- |
| Client | `createClient(url, publishableKey)` with only `auth.experimental.passkey: true` set. |
| Persistence | supabase-js defaults: `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`. No custom `storage` adapter, no `flowType` override, no `storageKey` override. |
| Token storage | `window.localStorage`, entry key `sb-<project-ref>-auth-token`: access token, refresh token and user object, readable by any script running in the origin. |
| Session bootstrap | `AuthProvider` calls `supabase.auth.getSession()` once, then subscribes to `onAuthStateChange`. |
| Authorization | `is_admin()` RPC, evaluated server-side against the JWT; the client only mirrors the answer. |
| MFA | `mfa.getAuthenticatorAssuranceLevel()`; `RequireAdmin` requires a verified factor (`nextAal === 'aal2'`) and a session at `aal === 'aal2'`. Failed AAL calls degrade to `aal1`, never to "allowed". |
| Password recovery | `resetPasswordForEmail` with `redirectTo: /account/recover`; the recovery link lands with the session in the URL, and `RecoverPage` requires that session before accepting a new password. |
| Attack surface in origin | Four runtime dependencies (`react`, `react-dom`, `react-router-dom`, `@supabase/supabase-js`) and no third-party script (Phase 9 removed Monetag/Clarity/Adsterra). CSP `script-src 'self'` + one hash. |
| HTML rendering boundaries | No `dangerouslySetInnerHTML` anywhere in `src/`; article bodies are parsed into typed blocks and rendered as React text; newsletter HTML renders only inside `<iframe sandbox="">`. |

## Realistic attack scenarios

**1. XSS in the application origin — plausible, currently unmitigated by storage design.**
Any injection that executes script in the origin can read
`localStorage['sb-…-auth-token']`, exfiltrate the refresh token and keep a
session alive after the tab is closed. The CSP and the absence of
`dangerouslySetInnerHTML` make this harder to reach, and no stored-XSS sink is
known today, but the storage design means a single future injection is
sufficient. This is the reason the risk cannot be described as eliminated.

**2. Dependency or supply-chain compromise — plausible.**
A malicious or hijacked npm package built into the bundle runs with full access
to the same storage. `script-src 'self'` does not help: the code is `'self'`.
Mitigations available today: a short dependency list and `npm ci` with a
lockfile; nothing structural.

**3. Malicious browser extension — confirmed by design, not fixable in the app.**
Extensions with host permissions read localStorage regardless of storage
strategy. HttpOnly cookies do not fully solve this either (extensions can read
cookies). Worth stating so the next phase does not over-promise.

**4. Recovery link exposure — theoretical, limited.**
With the default implicit flow the recovery session arrives in the URL fragment.
Fragments are not sent to servers and are stripped from `Referer`, but they do
land in browser history until `RecoverPage` replaces the entry. Token lifetime
is short and the flow requires the user's inbox. Low severity.

**5. Shared-device persistence — by design.**
`persistSession` keeps a session across browser restarts until explicit sign-out
or expiry; sign-out clears the stored session (`supabase.auth.signOut()`).

**6. Clickjacking / frame injection — not exploitable.**
`frame-ancestors 'self'` plus `X-Frame-Options: SAMEORIGIN` prevent the app being
framed by another site.

**7. Admin privilege escalation through the client — not plausible.**
Authorization is a database-side `is_admin()` check and RLS policy, and MFA state
comes from the provider's AAL, not a client flag. A tampered client can hide the
UI but cannot read or write admin data.

## Recommendation for a future session-security phase

Goal: make the refresh token unreadable by page scripts, without weakening MFA
or admin checks.

**Option A — HttpOnly cookie session brokered by a Worker (recommended direction).**
The SPA stops persisting tokens. A server endpoint (Cloudflare Worker route in
`src/worker.ts`) performs the Supabase auth exchange, stores the refresh token in
an `HttpOnly; Secure; SameSite=Lax` cookie, and hands the browser only a
short-lived access token held in memory.

- Migration complexity: high. Requires a refresh endpoint, CSRF protection on it,
  a same-origin trusted origin check, and revisions to `AuthProvider` (no
  `getSession()` on boot; a `refresh` call instead).
- Compatibility risks: `supabase-js` would be used with a custom `storage` adapter
  or bypassed for refresh; realtime (chat) needs the access token, so it must be
  refreshed on reconnect; SSR/prerendered OG pages must not depend on cookies;
  the Android app and any other client of the same Supabase project are
  unaffected but must be considered for CORS.
- Required validation: full sign-in / MFA step-up / recovery / sign-out cycle,
  cookie attribute inspection, CSRF replay attempts, two-account isolation,
  realtime reconnect, session expiry behaviour.

**Option B — in-memory access token + rotating refresh token in
`sessionStorage`, with an explicit "remember me".**
Cheaper: a custom storage adapter keeps the refresh token out of long-lived
storage unless the visitor opts in. Still JS-readable while the tab lives, so it
does not remove the XSS class of risk — it only shortens the exposure window and
drops persistence by default.

- Migration complexity: medium (custom `storage` adapter plus UI).
- Compatibility risks: losing the session on tab close is a visible behaviour
  change; multi-tab sync needs a `storage` event listener.
- Required validation: reload/duplicate-tab behaviour, MFA state after refresh,
  sign-out clearing both storages.

**Option C — do nothing further.**
Defensible only while the origin keeps zero third-party script, no HTML injection
sink, a short dependency list and a strict CSP. This is the current posture and
should be re-evaluated whenever a new runtime dependency, embed provider or
author-supplied HTML path is added.

## Explicit non-goals for this phase

No token moved to cookies, no custom `storage` adapter, no auth adapter, no change
to Supabase project configuration, no weakening of MFA or admin checks, no token
values logged or inspected.
