# Newsletter Delivery — Phase 1

Phase 1 introduces a secure, manually-invoked newsletter email delivery pipeline
for TECH VISION DZ. No cron, no scheduler, no admin-send UI yet — that is Phase 2.

## What was delivered

| Piece | Location | Purpose |
| --- | --- | --- |
| Migration `0062` | `supabase/migrations/0062_newsletter_delivery_and_unsubscribe.sql` | `unsubscribe_token` column, `newsletter_unsubscribe()` RPC, `newsletter_delivery_log` table |
| Edge Function | `supabase/functions/send-newsletter/` | Sends a campaign through Resend with per-recipient delivery logging |
| Function config | `supabase/config.toml` | `[functions.send-newsletter]` with `verify_jwt = false` |
| Unsubscribe query | `src/lib/supabase/queries/newsletter.ts` | `unsubscribeNewsletter(token)` frontend helper |
| Unsubscribe page | `src/pages/NewsletterUnsubscribePage.tsx` | Public `/newsletter/unsubscribe` route (no login required) |
| Tests | `src/test/newsletter-delivery.test.ts`, `newsletter-unsubscribe-page.test.tsx` | Pure helper + query + page behaviour coverage |

## Flow

```
Author (curl / dashboard / future UI)
   → POST /functions/v1/send-newsletter   (header: x-webhook-secret)
   → load active subscribers
   → per recipient:
        insert newsletter_delivery_log (queued)
        POST api.resend.com/emails     (List-Unsubscribe header + link)
        update log (sent | failed)
   → JSON summary { campaign_id, recipients, sent, failed }
```

## Security model

- **Secrets are server-side only.** `RESEND_API_KEY`, `NEWSLETTER_WEBHOOK_SECRET`,
  `NEWSLETTER_FROM_EMAIL`, `NEWSLETTER_SITE_URL`, `MAX_RECIPIENTS`, and the
  optional `NEWSLETTER_TEST_EMAIL` are set with
  `supabase secrets set` — they never appear in the frontend, `.env`, or
  `.env.example`.
- **Recipient cap is fail-safe.** `MAX_RECIPIENTS` is hard-capped at 100.
  Missing, blank, negative, zero, fractional, `NaN`, `Infinity`, or any
  non-integer value resolves to the default 100 — a configuration mistake can
  never weaken the cap (a negative value could previously bypass
  `Array.slice`).
- **Site URL fails closed.** `NEWSLETTER_SITE_URL` is required; there is no
  fallback. A missing, blank, or non-http(s) value refuses the request before
  any subscriber is loaded or any email is sent.
- **Authorization.** The function requires the `x-webhook-secret` header to
  match `NEWSLETTER_WEBHOOK_SECRET`. There is no public way to trigger a mass send.
- **Unsubscribe.** Each subscriber has a cryptographically random
  `unsubscribe_token`. The public page calls the `SECURITY DEFINER`
  `newsletter_unsubscribe(token)` RPC (granted to `anon` + `authenticated`),
  which returns only a boolean.
- **Delivery log.** `newsletter_delivery_log` has RLS with admin SELECT only.
  Writes are performed by the service-role client (RLS bypass) inside the edge
  function.
- **Idempotency.** Each email uses an `Idempotency-Key` derived from the
  delivery-log row id, so retries do not create duplicate sends.

## Test override

Set `NEWSLETTER_TEST_EMAIL` server-side, then send `{"test_email":
"someone@example.com", ...}`. The function only delivers to that single address.

Important safety constraint: the test address **must already be an active,
non-unsubscribed subscriber**. The override only narrows the recipient set; it
never bypasses the active-subscriber eligibility model. If the address is not an
existing active subscription, the request fails with a 400 error. The client
cannot select an arbitrary recipient — `test_email` must match the server-side
`NEWSLETTER_TEST_EMAIL` value exactly (after normalization).

## Send example (manual)

```bash
curl -X POST 'https://cjkfpnblatwnuqfwabwm.supabase.co/functions/v1/send-newsletter' \
  -H 'Authorization: Bearer <anon key>' \
  -H 'x-webhook-secret: <NEWSLETTER_WEBHOOK_SECRET>' \
  -H 'Content-Type: application/json' \
  -d '{
    "subject": "نشرة TECH VISION DZ الأسبوعية",
    "html": "<h1>أهلاً بك</h1><p>موضوع هذا الأسبوع…</p>"
  }'
```

## Phase 2 candidates (not implemented)

- Scheduled/automatic sends (Supabase cron or a scheduler edge function).
- Admin send UI backed by `newsletter_delivery_log` stats.
- Bounce/feedback (Resend webhooks) to auto-deactivate hard-bouncing
  subscribers.