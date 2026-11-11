---
title: Phase 2 — Automatic Newsletter Delivery & Reliability Specification
description: Technical architecture, sender response contracts, continuation rules, retry bounds, and deployment prerequisites for automatic newsletter delivery.
---

# Phase 2 — Automatic Newsletter Delivery & Reliability Specification

> **Status:** Code & validation implementation complete. Automated sending is **disabled by default** via `NEWSLETTER_AUTOSEND_ENABLED != "true"`. Nothing has been pushed or deployed.

---

## 1. Overview & Architecture

Automatic newsletter delivery exposes publish-time news updates directly to active subscribers. The design cleanly separates queueing/orchestration (`newsletter-autosend`) from actual email transport (`send-newsletter`).

```
[Articles publish trigger] ──> [newsletter_auto_queue]
                                       │
                                (Cron / Trigger)
                                       │
                                       ▼
                          [newsletter-autosend function]
                                       │
                         (POST /v1/send-newsletter)
                                       │
                                       ▼
                           [send-newsletter function] ──> [Resend API]
```

---

## 2. Sender Response Contract (`send-newsletter`)

`send-newsletter` executes sending in safe, bounded batches (default: ≤100 recipients per call, hard total safety ceiling: 5,000 active subscribers).

### HTTP Status & Response Body Mapping

| HTTP Status | Condition | Response Payload Structure |
| :--- | :--- | :--- |
| **200 OK** | Batch completed cleanly (either `remaining == 0` with status `'sent'`, or `remaining > 0` with status `'partial'`). | `{ ok: true, campaign_id: string, recipients: N, sent: N, failed: 0, uncertain: 0, remaining: R, status: "sent" \| "partial" }` |
| **502 Bad Gateway** | Delivery errors occurred during the batch (`failed > 0` or `uncertain > 0`). | `{ ok: false, campaign_id: string, recipients: N, sent: S, failed: F, uncertain: U, remaining: R, status: "partial" \| "failed", error: "..." }` |
| **413 Payload Too Large** | Active subscribers exceed the safety limit (`MAX_TOTAL_RECIPIENTS`). Refused to prevent truncation. | `{ ok: false, code: "recipient_limit_exceeded", error: "...", limit: 5000, eligible_at_least: 5001 }` |
| **409 Conflict** | Campaign already sending (`locked_at` fresh) or already completed. | `{ error: "This campaign is already sending or has been sent." }` |
| **400 Bad Request** | Invalid inputs, missing parameters, or invalid test mode status. | `{ error: "..." }` |
| **401 / 403** | Missing/invalid webhook secret or missing admin role. | `{ error: "..." }` |
| **500 Internal Error**| Sanitized server error (DB failures, unhandled runtime errors). Raw error strings are masked. | `{ ok: false, error: "..." }` |

### Numeric Response Validation (`parseSenderResponse`)

`newsletter-autosend` parses the sender response strictly:
1. `recipients`, `sent`, `failed`, `uncertain`, and `remaining` MUST be non-negative integers (`typeof n === 'number' && Number.isInteger(n) && n >= 0`).
2. Sum consistency MUST hold: `recipients === sent + failed + uncertain`.
3. `remaining` MUST NOT be missing, negative, string, or non-integer. Invalid `remaining` values are **never converted into zero**.
4. Responses failing numeric validation are rejected with reason `malformed_counts` or `inconsistent_counts`.

---

## 3. Batch Continuation & Autosend Loop Behavior

When an article campaign contains more subscribers than a single batch size (100):
1. `newsletter-autosend` loops up to `AUTOSEND_MAX_BATCH_CALLS_PER_RUN = 50` batch calls per run (covering up to 5,000 recipients).
2. On each batch call:
   - If response `status === 'sent'` or `remaining === 0`, the campaign completes and returns `{ outcome: 'dispatched' }`.
   - If response `status === 'partial'` and `remaining > 0` AND `uncertain === 0`: continuation proceeds immediately to the next batch call in the same run.
   - If `failed > 0` occurred in a partial batch, but the batch succeeded in recording progress and `status === 'partial'`, continuation is allowed provided `uncertain === 0`.
3. If `uncertain > 0` occurs in a batch, continuation **pauses immediately** and returns `{ outcome: 'failed', reason: '...' }` to prevent blind retries.
4. If the 50-batch budget is exhausted with `remaining > 0`, the queue row returns `{ outcome: 'failed', reason: 'batch budget reached ...' }` and will be resumed on the next cron sweep.

---

## 4. Retry Rules & Safety Bounds

1. **Attempt Cap:** Campaign sends are strictly bounded at `MAX_SEND_ATTEMPTS = 3`.
2. **Partial Continuations:** Batch continuation calls for a `'partial'` campaign do NOT increment `attempts_count`.
3. **Stale Lease Recovery:** A campaign stuck in `'sending'` with `locked_at` older than 15 minutes (`DEFAULT_STALE_CLAIM_MS`) is reclaimed as an interrupted job recovery (counts toward attempt limit).
4. **Idempotency:** Re-invocations load already-sent subscriber IDs (`loadAlreadySentSubscriberIds`) and exclude them via `pendingRecipients`.

---

## 5. GitHub Actions Workflow Integration

Location: `.github/workflows/newsletter-autosend.yml`
- **Schedule:** Runs every 15 minutes (`cron: '*/15 * * * *'`).
- **Response Verification:** Runs an inline Python script to inspect `/tmp/autosend.json`:
  - Verifies HTTP status 2xx.
  - Verifies JSON structure and `ok == True`.
  - Exits explicitly (`exit 0`) if `enabled == False`.
  - Fails the workflow (`exit 1`) if `failed > 0` queue items are reported.
- **Secret Separation:** GitHub runner uses `SUPABASE_URL` and `NEWSLETTER_AUTOSEND_WEBHOOK_SECRET` for dispatching. Supabase Edge Function secrets manage actual delivery (`NEWSLETTER_WEBHOOK_SECRET`, `RESEND_API_KEY`).

---

## 6. Concurrency Analysis & Database-Dependent Scope

The following reliability features require database schema additions and are **deferred until production database migration history is established**:

1. **Queue Lock Tokens:** Unique claim tokens per `newsletter_auto_queue` claim execution to prevent race conditions during lease release.
2. **Dead-Letter Table (`newsletter_dead_letters`):** Permanent storage for queue rows that exhaust 3 attempts or suffer recipient limit rejections.
3. **Lease Extension RPC:** Dedicated RPC for active batch processors to extend `locked_at` during long multi-batch runs.

### Deployment Prerequisites Before Database Migration

1. Verify whether migrations `0072_newsletter_campaign_retry_batching.sql` and `0073_newsletter_auto_queue.sql` have been executed on the target database environment.
2. Ensure forward-only migration numbering starting from the latest applied migration in production.
