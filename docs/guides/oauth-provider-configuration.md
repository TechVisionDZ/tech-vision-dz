# OAuth Provider Configuration

**Scope:** the four OAuth providers added alongside Google on `/auth/login` and `/auth/register` — GitHub, X (Twitter), Facebook, and VK — plus the existing Google flow.

This guide separates **repository changes** (already implemented and testable locally) from **dashboard / provider-console configuration** (operator work that this repository cannot perform and cannot verify).

Nothing here contains a client id, client secret, or token. Never paste provider secrets into source files, `.env` files committed to Git, issues, or chat.

---

## 1. Repository side (implemented)

| File | Change |
|---|---|
| `src/lib/user-auth.ts` | `SocialProvider = 'google' \| 'github' \| 'twitter' \| 'custom:vk' \| 'facebook'`; `signInWithProvider(provider)` starts the Supabase OAuth flow (implicit, the supabase-js default) with `redirectTo: <site origin>/auth/login`; `signInWithGoogle()` is kept as a wrapper |
| `src/components/SocialAuthButtons.tsx` | one shared, equal-size button set (official marks) with a single pending/disabled state |
| `src/pages/auth/LoginPage.tsx` | renders the shared buttons and reports OAuth callback errors arriving through both query parameters and URL fragments |
| `src/pages/auth/RegisterPage.tsx` | renders the same buttons below the email form |
| `src/test/social-login.test.ts` | asserts every provider identifier and the redirect target |
| `src/test/login-page-social.test.tsx`, `src/test/register-page-social.test.tsx` | button rendering, pending state, error and cancellation handling |

The client sends only the provider identifier. Supabase holds the credentials and performs the token exchange. Sessions, logout, MFA/AAL, admin exemption, age validation, profile completion, account deletion/grace period and RLS are all provider-independent and unchanged.

**Redirect target.** Supabase redirects back to the site origin + `/auth/login` (production `https://techvisiondz.com/auth/login`). There is no `/auth/callback` route; supabase-js `detectSessionInUrl` (used by `AuthProvider`) establishes the session. The client keeps the supabase-js default **implicit** flow (no explicit `flowType`), so success tokens and provider errors can arrive in the URL fragment; the login page handles callback errors from both the query string and the fragment. A future switch to PKCE would also require coordinating the Supabase email templates, so it is intentionally out of scope here.

---

## 2. Dashboard side (operator)

### 2.1 Shared Supabase settings

1. **Authentication → URL Configuration**
   - Site URL: `https://techvisiondz.com`
   - Additional Redirect URLs: `https://techvisiondz.com/auth/login`, and the local dev origin (for example `http://localhost:5173/auth/login`).
2. **Authentication → Providers** — enable each provider and paste its client id/secret from the provider console.
3. **Authentication → Providers → (provider-specific) Callback URL** — every provider uses the Supabase callback:
   `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`
4. **Account linking:** keep *"Automatically link accounts with the same email"* **disabled**. Do not auto-merge identities on an unverified email. Do not enable "link identities automatically" in the provider settings unless a verified-email-only policy is confirmed.

### 2.2 GitHub — provider id `github`

1. GitHub → Settings → Developer settings → **OAuth Apps → New OAuth App**.
2. Homepage URL: `https://techvisiondz.com`.
3. Authorization callback URL: `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`.
4. Copy the client id and generate a client secret; paste both into Supabase → Providers → GitHub.
5. Default scope is `read:user user:email`; Supabase requests an email, which the flow requires.

### 2.3 X (Twitter) — provider id `twitter`

1. X developer portal → create a project/app with **OAuth 2.0** enabled.
2. Callback/redirect URI: `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`.
3. Copy the client id and client secret into Supabase → Providers → Twitter.
4. `twitter` is the long-standing Supabase provider id. A newer `x` identifier also exists in the SDK; if the dashboard exposes it, switching requires changing only the identifier in `src/lib/user-auth.ts` and `src/components/SocialAuthButtons.tsx` — confirm the selected provider id in the dashboard before changing code.

### 2.4 Facebook — provider id `facebook`

1. Meta for Developers → create an app of type **Consumer** (or add Facebook Login).
2. Add the **Facebook Login** product; set the Valid OAuth Redirect URI to
   `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`.
3. In App Settings → Basic, copy the App ID and App Secret into Supabase → Providers → Facebook.
4. Request `email` and `public_profile`. While the app is in Development mode only app testers can sign in; switch to Live after Meta review if public sign-in is required.

### 2.5 VK — custom OAuth2 provider `custom:vk`

VK is **not** a built-in Supabase provider. It is configured as a **custom OAuth2 provider**; the client calls `custom:vk`.

1. VK → create an application at `https://dev.vk.com/` (type "Website").
2. Base domain: `techvisiondz.com`; redirect URI: `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`.
3. Supabase → Authentication → Providers → **Add custom provider**:
   - Identifier: `vk` (this makes the client id `custom:vk`)
   - Authorization URL: `https://oauth.vk.com/authorize`
   - Token URL: `https://oauth.vk.com/access_token`
   - User info URL: `https://api.vk.com/method/users.get?v=5.199`
   - Scopes: `email`
4. VK returns the user profile in a non-standard envelope (`response[0]`) and may not return an email for every account. Verify in the Supabase custom-provider settings that email and subject (`user_id`) mapping resolve; if the email is missing the flow must fail cleanly rather than create a profile with a placeholder.
5. Free-plan projects permit up to three custom providers; confirm the project plan allows adding `vk` before configuration.

Until VK is configured, clicking its button returns a normal Supabase provider error, which the UI surfaces as the shared Arabic message — it does not crash the page.

---

## 3. Account behaviour that must stay unchanged

- Sessions are standard Supabase sessions; `AuthProvider` handles `INITIAL_SESSION`, `SIGNED_IN`, `SIGNED_OUT` and `USER_UPDATED`.
- Logout, MFA/AAL gates and the admin exemption are unchanged.
- OAuth users with incomplete profiles are routed through the existing `/account` completion form: display name, gender, country, date of birth and avatar, server-validated by `complete_registration`, with the existing 13+ age rule.
- Account deletion and its grace period, the deleted-email restriction, and every RLS policy are unchanged.
- No code path merges two identities. Linking is a dashboard setting and stays disabled.

---

## 4. Verification status

| Provider | Repository code | Dashboard configured | End-to-end verified |
|---|---|---|---|
| Google | yes (unchanged) | existing | not re-verified here |
| GitHub | yes | **no** | **no** |
| X (Twitter) | yes | **no** | **no** |
| Facebook | yes | **no** | **no** |
| VK (`custom:vk`) | yes | **no** | **no** |

Local tests prove the client sends the correct provider identifier to the correct redirect target, renders all five buttons with pending/disabled states, and reports errors/cancellations. They do **not** prove that any provider completes a real round-trip: that requires credentials this repository never holds.
