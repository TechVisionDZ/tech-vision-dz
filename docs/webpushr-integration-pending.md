# Webpushr Integration — Pending (Dormant)

> **STATUS: INACTIVE.** Webpushr is **not** activated on techvisiondz.com.
> Nothing in this repository executes Webpushr code. The files described here
> are staged for a future, explicitly approved activation only.

## What exists today (and why it is inert)

### `public/webpushr-sw.js` — REMOVED in the Phase 9 hardening pass

This file no longer exists. It previously contained:

```javascript
importScripts('https://cdn.webpushr.com/sw-server.min.js');
```

It was deleted together with the advertising/analytics integrations because a
root-scope third-party service worker lets a vendor script intercept every
request on the origin. `public/` now ships no JavaScript at all, and a test
(`src/test/removed-integrations.test.ts`) fails if a `.js` file reappears there.

**Do not restore it.** See the conflict section below.

### `docs/webpushr-integration-pending.md` (this file)

Documentation only. Markdown in `docs/` is never bundled, served, or executed.

## What must NOT be changed without a future approval

- Do **not** add the Webpushr snippet to `index.html`, React components, or any
  executed JavaScript.
- Do **not** call `navigator.serviceWorker.register('/webpushr-sw.js')`.
- Do **not** load `https://cdn.webpushr.com/app.min.js`.
- Do **not** call `webpushr('setup', ...)` at runtime.
- Do **not** modify `public/_headers` to add Webpushr CSP permissions.

## Official Webpushr snippet (for future activation — NOT installed)

The exact snippet supplied by the site owner, with the real site key replaced
by the placeholder `YOUR_WEBPUSHR_SITE_KEY`. When activating, request the real
key from the Webpushr dashboard — it must not be stored in this repository.

```html
<!-- start webpushr code -->
<script>
(function(w,d, s, id) {
  if(typeof(w.webpushr)!=='undefined') return;
  w.webpushr=w.webpushr||function(){
    (w.webpushr.q=w.webpushr.q||[]).push(arguments)
  };
  var js, fjs = d.getElementsByTagName(s)[0];
  js = d.createElement(s);
  js.id = id;
  js.async=1;
  js.src = "https://cdn.webpushr.com/app.min.js";
  fjs.parentNode.appendChild(js);
}(window,document, 'script', 'webpushr-jssdk'));

webpushr('setup', {
  'key': 'YOUR_WEBPUSHR_SITE_KEY'
});
</script>
<!-- end webpushr code -->
```

## Activation checklist (future, requires explicit owner approval)

1. **Resolve the service-worker scope conflict first (blocking).**
   The current Monetag Push integration registers `/sw.js` at **root scope `/`**
   (see `public/sw.js`, zone 12063398, live and working). Webpushr's official
   SDK hardcodes
   `navigator.serviceWorker.register("/webpushr-sw.js", { scope: "/" })` —
   also root scope. **Browsers keep only one active service worker registration
   per scope**, so the two push services cannot coexist: whichever registers
   last replaces the other and breaks its push subscription. Before any
   activation, decide which push provider to keep, or obtain a coexistence
   strategy from Monetag/Webpushr support. Do not attempt to merge or rewrite
   either vendor's service worker.

2. **Place the real snippet in `index.html`** (inside `<head>`), exactly once,
   using the real site key from the Webpushr dashboard — never commit the key.

3. **Update the CSP in `public/_headers`** (evidence-based, from Webpushr's
   official scripts, verified 2026-10-18):
   - `script-src` += `https://cdn.webpushr.com` (for `app.min.js` and the
     SW-side `importScripts` of `sw-server.min.js`) and a `'sha256-…'` hash
     token for the exact inline snippet body (keeps `'unsafe-inline'` out;
     recompute the SHA-256 from the final inserted bytes and re-validate
     against the built `dist/index.html` before deploying).
   - `connect-src` += `https://bot.webpushr.com`,
     `https://subscriber.webpushr.com`, `https://analytics.webpushr.com`,
     `https://notevents.webpushr.com` (the four hosts the official SDK calls
     via `fetch()`).
   - `worker-src 'self' blob:` needs no change (registration of a same-origin
     SW script is covered by `'self'`).
   - Runtime checks after deploy: whether the push-subscribe handshake needs
     `fcm.googleapis.com` in `connect-src`, and whether the prompt UI needs
     `cdn.webpushr.com` in `img-src`.

4. **Update `src/test/csp-security.test.ts`**: add the new origins/hash to the
   required lists so the change is a reviewed decision, and re-run the suite.

5. **Register nothing manually** — the Webpushr SDK registers its own service
   worker once the snippet is live (only after step 1 is resolved).
