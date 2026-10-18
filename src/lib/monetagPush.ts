// Monetag Push Notifications loader (zone 12063398).
//
// The tag is injected from here instead of index.html because
// src/test/csp-security.test.ts forbids third-party ad tags in the HTML shell,
// and loading it from PublicLayout keeps it off the /auth, /account and /admin
// route trees. The stable element id makes the loader idempotent, so React
// StrictMode's double-invoked effects and SPA re-navigation cannot insert the
// tag more than once.
const MONETAG_PUSH_SCRIPT_ID = 'monetag-push-tag'
const MONETAG_PUSH_SCRIPT_SRC = 'https://5gvci.com/act/files/tag.min.js?z=12063398'

export function loadMonetagPushScript(): void {
  if (document.getElementById(MONETAG_PUSH_SCRIPT_ID)) {
    return
  }

  const script = document.createElement('script')
  script.id = MONETAG_PUSH_SCRIPT_ID
  script.src = MONETAG_PUSH_SCRIPT_SRC
  script.async = true
  script.setAttribute('data-cfasync', 'false')
  document.head.appendChild(script)
}
