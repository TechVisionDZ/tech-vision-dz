import { describe, expect, it } from 'vitest'
import migration0078 from '../../supabase/migrations/0078_primary_source_push_notifications.sql?raw'
import migration0077 from '../../supabase/migrations/0077_safe_push_notification_trigger.sql?raw'
import migration0076 from '../../supabase/migrations/0076_push_notification_queue_claim.sql?raw'
import migration0075 from '../../supabase/migrations/0075_firebase_push_notifications.sql?raw'
import migration0056 from '../../supabase/migrations/0056_multilingual_source_and_translation_status.sql?raw'
import migration0011 from '../../supabase/migrations/0011_articles.sql?raw'
import pushWorker from '../../supabase/functions/send-push-notification/index.ts?raw'
import adminQueries from '../../src/admin/lib/adminQueries.ts?raw'
import facebookArchiveImporter from '../../scripts/import-facebook-archive.mjs?raw'
import pushRecoveryWorkflow from '../../.github/workflows/push-notification-recovery.yml?raw'

function functionBlock(sql: string, name: string): string {
  return (
    sql.match(
      new RegExp(
        `create\\s+or\\s+replace\\s+function\\s+public\\.${name}\\s*\\([\\s\\S]*?\\$\\$;`,
        'i',
      ),
    )?.[0] ?? ''
  )
}

function triggerBlock(sql: string, name: string): string {
  return (
    sql.match(
      new RegExp(`create\\s+trigger\\s+${name}\\s+[\\s\\S]*?;`, 'i'),
    )?.[0] ?? ''
  )
}

function statementBlock(sql: string, start: RegExp): string {
  const match = start.exec(sql)
  if (!match) return ''
  const rest = sql.slice(match.index)
  const end = rest.indexOf(';')
  return end === -1 ? rest : rest.slice(0, end + 1)
}

describe('push notification MSA-only strategy in migration 0078', () => {
  const enqueue = functionBlock(
    migration0078,
    'enqueue_push_notification_for_article',
  )
  const publishTrigger = functionBlock(
    migration0078,
    'queue_push_notification_on_publish',
  )
  const translationTrigger = functionBlock(
    migration0078,
    'queue_push_notification_on_translation_complete',
  )
  const primaryTranslationTrigger = functionBlock(
    migration0078,
    'queue_push_notification_on_primary_translation_complete',
  )
  const eligibilityGuard = functionBlock(
    migration0078,
    'set_push_notification_eligibility',
  )
  const claim = functionBlock(migration0078, 'claim_push_notification_queue')

  const primarySlugSelect = statementBlock(
    enqueue,
    /select\s+t\.slug\s+into\s+v_primary_slug/i,
  )
  const arabicSelect = statementBlock(
    enqueue,
    /select\s+t\.title,\s+case\s+when\s+btrim\(t\.excerpt/i,
  )
  const translationTriggerSql = triggerBlock(
    migration0078,
    'trg_article_translations_queue_push_notification',
  )
  const primaryTranslationTriggerSql = triggerBlock(
    migration0078,
    'trg_article_translations_queue_push_notification_primary',
  )

  it('uses only the completed Modern Standard Arabic (ar) translation for title and excerpt', () => {
    expect(arabicSelect).toMatch(/t\.language_code = 'ar'/i)
    expect(arabicSelect).toMatch(/t\.status = 'completed'/i)
    expect(arabicSelect).toMatch(/btrim\(t\.title, E'[^']*'\) <> ''/i)
    expect(enqueue).toMatch(
      /values\s*\(\s*p_article_id,\s*v_arabic_title,\s*v_arabic_excerpt,\s*v_primary_slug,\s*v_article\.published_at\s*\)/i,
    )
  })

  it('never falls back to arq for notification text', () => {
    expect(enqueue).not.toMatch(/primary_translation\.(?:title|excerpt)/i)
    expect(enqueue).not.toMatch(/v_primary_(?:title|excerpt)/i)
    expect(enqueue).not.toMatch(/coalesce\([^)]*primary[^)]*title/i)
    expect(enqueue).not.toMatch(/arq/i)
    expect(enqueue).not.toMatch(
      /(?:v_arabic_title|v_arabic_excerpt)\s*:=\s*(?!null)/i,
    )
  })

  it('uses the canonical primary-language (arq) slug for the notification link', () => {
    expect(enqueue).toMatch(
      /select l\.code\s+into v_primary_language\s+from public\.languages as l\s+where l\.is_primary = true/i,
    )
    expect(primarySlugSelect).toMatch(/t\.language_code = v_primary_language/i)
    expect(primarySlugSelect).toMatch(/t\.status = 'completed'/i)
    expect(primarySlugSelect).toMatch(/btrim\(t\.slug, E'[^']*'\) <> ''/i)
    expect(enqueue).toMatch(
      /v_arabic_title,\s*v_arabic_excerpt,\s*v_primary_slug/i,
    )
    expect(enqueue).not.toMatch(/v_arabic_slug|ar_translation\.slug/i)
  })

  it('scenario A: enqueues when a published article already has a completed ar translation', () => {
    expect(enqueue).toMatch(/v_article\.status <> 'published'/i)
    expect(enqueue).toMatch(/v_article\.published_at is null/i)
    expect(arabicSelect).toMatch(/t\.status = 'completed'/i)
    expect(enqueue).toMatch(
      /insert into public\.push_notification_queue[\s\S]*?on conflict\s*\(article_id\)\s*do nothing/i,
    )
    expect(enqueue).toMatch(/v_article\.published_at/i)
  })

  it('scenario B: a pending ar translation does not enqueue and leaves the article eligible', () => {
    expect(arabicSelect).toMatch(/t\.status = 'completed'/i)
    expect(arabicSelect).not.toMatch(/t\.status\s+in\s*\(/i)
    expect(enqueue).toMatch(
      /if not found then\s+raise warning[\s\S]*?return;\s+end if;/i,
    )
    expect(enqueue).not.toMatch(/update\s+public\.articles/i)
    expect(claim).not.toMatch(/update\s+public\.articles/i)
  })

  it('scenario C: a missing ar translation does not enqueue arq text', () => {
    expect(enqueue).not.toMatch(/primary_translation\.(?:title|excerpt)/i)
    expect(enqueue).toMatch(
      /no completed Modern Standard Arabic translation with a usable title/i,
    )
    expect(enqueue).not.toMatch(/raise exception/i)
  })

  it('scenario D: failed, outdated, empty, or invalid ar rows are not enqueued', () => {
    expect(arabicSelect).toMatch(/t\.status = 'completed'/i)
    expect(arabicSelect).toMatch(/btrim\(t\.title, E'[^']*'\) <> ''/i)
    expect(enqueue).toMatch(
      /if not found then\s+raise warning[\s\S]*?return;\s+end if;/i,
    )
  })

  it('handles ar completion after publication through a dedicated translation trigger', () => {
    expect(translationTriggerSql).toMatch(
      /after insert or update of status on public\.article_translations/i,
    )
    expect(translationTriggerSql).toMatch(
      /when\s*\(\s*new\.language_code = 'ar'\s+and\s+new\.status = 'completed'\s*\)/i,
    )
    expect(translationTriggerSql).toMatch(
      /execute function public\.queue_push_notification_on_translation_complete\(\)/i,
    )
    expect(translationTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article\(new\.article_id\)/i,
    )
    expect(translationTrigger).not.toMatch(
      /insert into public\.push_notification_queue/i,
    )
  })

  it('handles late primary-language (arq) completion and slug correction through a dedicated trigger', () => {
    expect(primaryTranslationTriggerSql).toMatch(
      /after insert or update of status, slug, language_code on public\.article_translations/i,
    )
    expect(primaryTranslationTriggerSql).toMatch(
      /when\s*\(\s*new\.status = 'completed'\s+and\s+btrim\(new\.slug, E'[^']*'\) <> ''\s*\)/i,
    )
    expect(primaryTranslationTriggerSql).toMatch(
      /execute function public\.queue_push_notification_on_primary_translation_complete\(\)/i,
    )

    expect(primaryTranslationTrigger).toMatch(
      /select l\.code\s+into v_primary_language\s+from public\.languages as l\s+where l\.is_primary = true/i,
    )
    expect(primaryTranslationTrigger).toMatch(
      /new\.language_code = v_primary_language/i,
    )
    expect(primaryTranslationTrigger).toMatch(/new\.status = 'completed'/i)
    expect(primaryTranslationTrigger).toMatch(
      /btrim\(new\.slug, E'[^']*'\) <> ''/i,
    )
    expect(primaryTranslationTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article\(new\.article_id\)/i,
    )
    expect(primaryTranslationTrigger).not.toMatch(
      /insert into public\.push_notification_queue/i,
    )
    expect(primaryTranslationTrigger).not.toMatch(/title|excerpt/i)
  })

  it('keeps both translation completion paths without duplicating queue rows', () => {
    expect(translationTriggerSql).toMatch(
      /when\s*\(\s*new\.language_code = 'ar'/i,
    )
    expect(primaryTranslationTriggerSql).toMatch(
      /when\s*\(\s*new\.status = 'completed'/i,
    )
    expect(primaryTranslationTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article/i,
    )
    expect(enqueue).toMatch(
      /insert into public\.push_notification_queue[\s\S]*?on conflict\s*\(article_id\)\s*do nothing/i,
    )
  })

  it('handles ar completed before publication through the existing publication trigger', () => {
    expect(migration0075).toMatch(
      /create trigger trg_articles_queue_push_notification\s+after update of status on public\.articles/i,
    )
    expect(migration0075).toMatch(
      /old\.status is distinct from 'published'\s+and new\.status = 'published'/i,
    )
    expect(migration0077).not.toMatch(/create\s+trigger/i)
    expect(migration0078).not.toMatch(
      /create\s+trigger\s+trg_articles_queue_push_notification/i,
    )
    expect(publishTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article\(new\.id\)/i,
    )
    expect(publishTrigger).not.toMatch(
      /insert into public\.push_notification_queue/i,
    )
  })

  it('retries a failed ar translation that later becomes completed', () => {
    expect(translationTriggerSql).toMatch(/update of status/i)
    expect(translationTriggerSql).toMatch(
      /new\.status = 'completed'/i,
    )
    expect(translationTriggerSql).not.toMatch(/old\.status/i)
  })

  it('treats whitespace-only Arabic titles as invalid and normalizes blank excerpts', () => {
    expect(arabicSelect).toMatch(/btrim\(t\.title, E'[^']*'\) <> ''/i)
    expect(arabicSelect).toMatch(
      /when\s+btrim\(t\.excerpt, E'[^']*'\) = ''\s+then null/i,
    )
    expect(enqueue).not.toMatch(/btrim\(t\.title\)/i)
    expect(enqueue).not.toMatch(/btrim\(t\.excerpt\)/i)
    expect(enqueue).toMatch(
      /if not found then\s+raise warning[\s\S]*?return;\s+end if;/i,
    )
  })

  it('requires a completed primary-language translation with a usable slug', () => {
    expect(primarySlugSelect).toMatch(/t\.status = 'completed'/i)
    expect(primarySlugSelect).toMatch(/btrim\(t\.slug, E'[^']*'\) <> ''/i)
    expect(enqueue).toMatch(
      /no completed primary-language translation with a usable slug/i,
    )
    expect(enqueue).not.toMatch(/primary_translation\.(?:title|excerpt)/i)
  })

  it('prevents duplicate enqueue attempts for the same article on both paths', () => {
    expect(migration0075).toMatch(/article_id uuid primary key/i)
    expect(enqueue).toMatch(/on conflict\s*\(article_id\)\s*do nothing/i)
    expect(claim).toMatch(/on conflict\s*\(article_id\)\s*do nothing/i)
    expect(publishTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article/i,
    )
    expect(translationTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article/i,
    )
    expect(primaryTranslationTrigger).toMatch(
      /perform public\.enqueue_push_notification_for_article/i,
    )
  })

  it('preserves historical-import protections and never infers eligibility from timestamps', () => {
    expect(migration0078).toMatch(
      /add column if not exists is_historical_import boolean not null default false,\s*add column if not exists push_notification_eligible boolean not null default false/i,
    )
    expect(eligibilityGuard).toMatch(
      /if v_request_role = 'authenticated' then[\s\S]*?new\.push_notification_eligible := true;/i,
    )
    expect(adminQueries).toMatch(
      /\.from\('articles'\)\s*\.insert\(\{[\s\S]*?status:\s*'draft'/i,
    )
    expect(adminQueries).not.toMatch(
      /\.from\('articles'\)\s*\.insert\(\{[^}]*is_historical_import/i,
    )
    expect(facebookArchiveImporter).toMatch(
      /is_historical_import:\s*true,\s*status:\s*'draft'/i,
    )
    expect(facebookArchiveImporter).toMatch(/published_at:\s*publishedAt/i)
    expect(eligibilityGuard).toMatch(
      /elsif v_request_role = 'service_role' then\s+new\.push_notification_eligible := not new\.is_historical_import;/i,
    )
    expect(eligibilityGuard).not.toMatch(/published_at|created_at/i)
    expect(enqueue).toMatch(
      /if v_article\.push_notification_eligible is not true\s+or v_article\.is_historical_import is true then\s+return;\s+end if;/i,
    )
    expect(claim).toMatch(/a\.push_notification_eligible is true/i)
    expect(claim).toMatch(/a\.is_historical_import is not true/i)
  })

  it('keeps the eligibility marker and import provenance immutable after insert', () => {
    expect(migration0078).toMatch(
      /create trigger trg_articles_push_notification_eligibility[\s\S]*before insert or update on public\.articles/i,
    )
    expect(eligibilityGuard).toMatch(/tg_op = 'insert'/i)
    expect(eligibilityGuard).toMatch(
      /if new\.is_historical_import then\s+raise exception/i,
    )
    expect(eligibilityGuard).toMatch(
      /new\.is_historical_import := old\.is_historical_import;\s*new\.push_notification_eligible := old\.push_notification_eligible;/i,
    )
  })

  it('recovers only published, eligible articles that have a completed ar translation', () => {
    expect(claim).toMatch(/a\.status = 'published'/i)
    expect(claim).toMatch(/a\.published_at is not null/i)
    expect(claim).toMatch(/a\.push_notification_eligible is true/i)
    expect(claim).toMatch(/a\.is_historical_import is not true/i)
    expect(claim).toMatch(
      /join lateral\s*\([\s\S]*?t\.language_code = v_primary_language[\s\S]*?t\.status = 'completed'[\s\S]*?btrim\(t\.slug, E'[^']*'\) <> ''[\s\S]*?\) as primary_translation on true/i,
    )
    expect(claim).toMatch(
      /join lateral\s*\([\s\S]*?t\.language_code = 'ar'[\s\S]*?t\.status = 'completed'[\s\S]*?btrim\(t\.title, E'[^']*'\) <> ''[\s\S]*?\) as arabic_translation on true/i,
    )
    expect(claim).toMatch(
      /recovery_candidates\.title,\s*recovery_candidates\.excerpt,\s*recovery_candidates\.slug/i,
    )
    expect(claim).not.toMatch(/primary_translation\.(?:title|excerpt)/i)
  })

  it('bounds recovery and keeps it concurrency-safe and deduplicated', () => {
    expect(claim).toMatch(
      /not exists\s*\([\s\S]*?existing\.article_id = a\.id[\s\S]*?\)/i,
    )
    expect(claim).toMatch(
      /order by a\.published_at asc,\s*a\.id asc\s+for update of a skip locked\s+limit 20/i,
    )
    expect(claim).toMatch(/on conflict\s*\(article_id\)\s*do nothing/i)
  })

  it('preserves the existing pending, failed, and stale-processing retry rules', () => {
    for (const sql of [migration0076, migration0078]) {
      expect(sql).toMatch(/q\.status in \('pending', 'failed'\)/i)
      expect(sql).toMatch(/q\.attempts_count < 3/i)
      expect(sql).toMatch(/for update skip locked/i)
      expect(sql).toMatch(/limit 20/i)
    }
    expect(claim).toMatch(
      /q\.last_attempt_at < now\(\) - interval '15 minutes'/i,
    )
  })

  it('never blocks publication or translation when enqueueing fails', () => {
    expect(enqueue).toMatch(/exception\s+when\s+others\s+then/i)
    expect(enqueue).toMatch(/raise warning[\s\S]*sqlstate/i)
    expect(enqueue).not.toMatch(/raise exception/i)
    expect(publishTrigger).toMatch(/return new;/i)
    expect(publishTrigger).not.toMatch(/raise exception/i)
    expect(translationTrigger).toMatch(/return new;/i)
    expect(translationTrigger).not.toMatch(/raise exception/i)

    const guardIndex = enqueue.search(/if not found then/i)
    const insertIndex = enqueue.search(
      /insert into public\.push_notification_queue/i,
    )
    expect(guardIndex).toBeGreaterThan(-1)
    expect(insertIndex).toBeGreaterThan(guardIndex)
  })

  it('keeps the helper, trigger functions, and claim RPC locked down', () => {
    for (const block of [
      enqueue,
      publishTrigger,
      translationTrigger,
      primaryTranslationTrigger,
      claim,
    ]) {
      expect(block).toMatch(/security definer/i)
      expect(block).toMatch(/set search_path = ''/i)
    }
    expect(migration0078).toMatch(
      /revoke all on function public\.enqueue_push_notification_for_article\(uuid\)\s+from public, anon, authenticated/i,
    )
    expect(migration0078).toMatch(
      /revoke all on function public\.queue_push_notification_on_publish\(\)\s+from public, anon, authenticated/i,
    )
    expect(migration0078).toMatch(
      /revoke all on function public\.queue_push_notification_on_translation_complete\(\)\s+from public, anon, authenticated/i,
    )
    expect(migration0078).toMatch(
      /revoke all on function public\.queue_push_notification_on_primary_translation_complete\(\)\s+from public, anon, authenticated/i,
    )
    expect(migration0078).toMatch(
      /revoke all on function public\.claim_push_notification_queue\(\)[\s\S]*from public, anon, authenticated/i,
    )
    expect(migration0078).toMatch(
      /grant execute on function public\.claim_push_notification_queue\(\)\s*to service_role/i,
    )
  })

  it('does not recreate the existing 0075 queue table, trigger, index, RLS, or grants', () => {
    expect(migration0078).not.toMatch(
      /create\s+table(?:\s+if\s+not\s+exists)?\s+public\.push_notification_queue/i,
    )
    expect(migration0078).not.toMatch(
      /create\s+index\s+push_notification_queue_pending_idx/i,
    )
    expect(migration0078).not.toMatch(/enable\s+row\s+level\s+security/i)
    expect(migration0078).not.toMatch(
      /grant\s+select,\s*insert,\s*update\s+on\s+public\.push_notification_queue/i,
    )
    expect(migration0078).not.toMatch(
      /create\s+trigger\s+trg_articles_queue_push_notification/i,
    )
    expect(migration0078).not.toMatch(
      /drop\s+trigger[^;]*trg_articles_queue_push_notification/i,
    )
    expect(migration0075).toMatch(
      /create trigger trg_articles_queue_push_notification/i,
    )
  })

  it('keeps the existing publish rule requiring the primary-language source translation', () => {
    const publishRules = functionBlock(
      migration0056,
      'enforce_article_publish_rules',
    )
    expect(publishRules).toMatch(/new\.status\s*=\s*'published'/i)
    expect(publishRules).toMatch(
      /t\.language_code\s*=\s*\(select code from public\.languages where is_primary\)/i,
    )
    expect(publishRules).toMatch(
      /raise exception[\s\S]*primary-language \(source\) translation/i,
    )
  })

  it('keeps arq as the website primary language, never as notification text', () => {
    expect(migration0056).toMatch(
      /values\s*\('arq',\s*'Algerian Arabic'[\s\S]*?true,\s*true/is,
    )
    expect(migration0056).toMatch(
      /t\.language_code\s*=\s*\(select code from public\.languages where is_primary\)/i,
    )
    expect(enqueue).toMatch(
      /from public\.languages as l\s+where l\.is_primary = true/i,
    )
    expect(enqueue).not.toMatch(/primary_translation\.(?:title|excerpt)/i)
  })

  it('preserves the article worker’s existing news-topic and Android channel contract', () => {
    expect(pushWorker).toMatch(/topic:\s*["']news["']/i)
    expect(pushWorker).toMatch(
      /channel_id:\s*["']techvision_news_channel["']/i,
    )
    expect(migration0078).not.toMatch(/topic\s*:/i)
  })

  it('documents that articles have no local title or excerpt columns', () => {
    const articlesTable =
      migration0011.match(
        /create table if not exists public\.articles \([\s\S]*?\n\);/i,
      )?.[0] ?? ''
    expect(articlesTable).not.toMatch(/\btitle\b/i)
    expect(articlesTable).not.toMatch(/\bexcerpt\b/i)
  })

  it('recovers missed entries, late arq slugs, stale processing, and retryable failures on a later claim', () => {
    expect(claim).toMatch(
      /insert into public\.push_notification_queue[\s\S]*?from recovery_candidates/i,
    )
    expect(claim).toMatch(
      /not exists\s*\([\s\S]*?existing\.article_id = a\.id[\s\S]*?\)/i,
    )
    expect(claim).toMatch(
      /t\.language_code = v_primary_language[\s\S]*?t\.status = 'completed'[\s\S]*?btrim\(t\.slug, E'[^']*'\) <> ''/i,
    )
    expect(claim).toMatch(
      /t\.language_code = 'ar'[\s\S]*?t\.status = 'completed'[\s\S]*?btrim\(t\.title, E'[^']*'\) <> ''/i,
    )
    expect(claim).toMatch(/q\.status in \('pending', 'failed'\)/i)
    expect(claim).toMatch(
      /q\.status = 'processing'[\s\S]*?q\.last_attempt_at < now\(\) - interval '15 minutes'/i,
    )
    expect(claim).toMatch(/q\.attempts_count < 3/i)
    expect(claim).toMatch(/for update skip locked/i)
    expect(claim).toMatch(/limit 20/i)
    expect(claim).toMatch(/on conflict \(article_id\) do nothing/i)
  })
})

describe('push notification recovery workflow', () => {
  it('schedules a recovery run every five minutes and supports manual dispatch', () => {
    expect(pushRecoveryWorkflow).toMatch(/workflow_dispatch:/)
    expect(pushRecoveryWorkflow).toMatch(
      /schedule:\s*\n\s*-\s*cron:\s*['"]\*\/5 \* \* \* \*['"]/,
    )
  })

  it('posts to the production function with the repository secret header', () => {
    expect(pushRecoveryWorkflow).toContain(
      'https://cjkfpnblatwnuqfwabwm.supabase.co/functions/v1/send-push-notification',
    )
    expect(pushRecoveryWorkflow).toMatch(
      /PUSH_WEBHOOK_SECRET:\s*\$\{\{\s*secrets\.PUSH_WEBHOOK_SECRET\s*\}\}/,
    )
    expect(pushRecoveryWorkflow).toMatch(
      /x-push-webhook-secret:\s*\$\{PUSH_WEBHOOK_SECRET\}/,
    )
    expect(pushRecoveryWorkflow).toMatch(/curl\b/)
    expect(pushRecoveryWorkflow).toMatch(/--max-time\s+60/)
  })

  it('prevents overlapping recovery runs', () => {
    expect(pushRecoveryWorkflow).toMatch(
      /concurrency:\s*\n\s*group:\s*push-notification-recovery/,
    )
    expect(pushRecoveryWorkflow).toMatch(/cancel-in-progress:\s*false/)
  })

  it('fails visibly on an unsuccessful HTTP response', () => {
    expect(pushRecoveryWorkflow).toMatch(
      /if \[\s*"\$\{status\}"\s+-lt\s+200\s*\]\s*\|\|\s*\[\s*"\$\{status\}"\s+-ge\s+300\s*\]/,
    )
    expect(pushRecoveryWorkflow).toMatch(/::error::send-push-notification returned HTTP/)
    expect(pushRecoveryWorkflow).toMatch(/exit 1/)
    expect(pushRecoveryWorkflow).toMatch(/data\.get\("success"\) is not True/)
  })

  it('never hardcodes or prints the webhook secret', () => {
    const secretHeaders =
      pushRecoveryWorkflow.match(/x-push-webhook-secret:[^\n]*/gi) ?? []
    expect(secretHeaders).toHaveLength(1)
    expect(secretHeaders[0]).toContain('${PUSH_WEBHOOK_SECRET}')
    expect(pushRecoveryWorkflow).not.toMatch(/set\s+-x/)
    expect(pushRecoveryWorkflow).not.toMatch(
      /echo[^\n]*PUSH_WEBHOOK_SECRET/i,
    )
    expect(pushRecoveryWorkflow).not.toMatch(
      /PUSH_WEBHOOK_SECRET\s*[:=]\s*['"][^'"]+['"]/,
    )
  })
})
