import { describe, expect, it } from 'vitest'
import migration0067 from '../../supabase/migrations/0067_site_visit_analytics.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0067 (site-wide visitor analytics).
// The system depends on:
//   - a site_visits table with a (visitor_id, visit_date) uniqueness rule that
//     is the authoritative once-per-visitor-per-day deduplication
//   - Algiers-pinned day bucketing, applied identically everywhere
//   - RLS enabled with no direct anonymous write or read path
//   - a hardened SECURITY DEFINER record_site_visit() that validates its inputs
//     and inserts with ON CONFLICT DO NOTHING
//   - aggregate read paths that authorize themselves with public.is_admin()
//     (they are SECURITY DEFINER, so RLS does not protect them) and are granted
//     to `authenticated` only
//   - absolutely no PII column
//
// NOTE: This is structural coverage. Live verification against a real Supabase
// project is not exercised here, and the migration is intentionally NOT applied
// to the remote project as part of Phase 1.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

// SQL with all `--` line comments removed, so prose in the header (which
// legitimately mentions "no IP", "views_count", "increment_article_views", …)
// can never satisfy — or break — a structural assertion.
const sql = migration0067.replace(/--[^\n]*/g, '')

function createTableBody(): string {
  const match = sql.match(/create table public\.site_visits\s*\([\s\S]*?\n\);/)
  expect(match, 'migration must create table public.site_visits').toBeDefined()
  return match![0]
}

// Extracts one function definition, from its signature through its closing
// `$$;`. The signature is a regex fragment so multi-line signatures match.
function functionBody(name: string, signature: string): string {
  const fn = sql.match(
    new RegExp(
      `create or replace function public\\.${name}\\(\\s*${signature}[\\s\\S]*?\\$\\$;`,
    ),
  )
  expect(fn, `migration must define public.${name}(${signature})`).toBeDefined()
  return fn![0]
}

const recordSiteVisit = () =>
  functionBody('record_site_visit', 'p_visitor_id\\s+text,\\s*p_country_code\\s+text\\s+default\\s+null')
const stats = () => functionBody('get_site_visit_stats', '')
const daily = () => functionBody('get_site_visit_daily', 'p_days int')
const countries = () => functionBody('get_site_visit_countries', 'p_days int')

describe('site_visits table (0067)', () => {
  it('creates public.site_visits', () => {
    expect(re('create\\s+table\\s+public\\.site_visits\\s*\\(').test(sql)).toBe(true)
  })

  it('declares the required columns with the required types', () => {
    const body = createTableBody()
    expect(
      re('id\\s+uuid\\s+primary\\s+key\\s+default\\s+gen_random_uuid\\(\\)').test(body),
    ).toBe(true)
    expect(re('visitor_id\\s+text\\s+not\\s+null').test(body)).toBe(true)
    expect(re('country_code\\s+text').test(body)).toBe(true)
    expect(
      re(
        "visit_date\\s+date\\s+not\\s+null\\s+default\\s*\\(\\(now\\(\\)\\s+at\\s+time\\s+zone\\s+'Africa/Algiers'\\)::date\\)",
      ).test(body),
    ).toBe(true)
    expect(
      re('created_at\\s+timestamptz\\s+not\\s+null\\s+default\\s+now\\(\\)').test(body),
    ).toBe(true)
  })

  it('keeps country_code nullable and validates it as an ISO alpha-2 code', () => {
    const body = createTableBody()
    expect(re('country_code\\s+text\\s+constraint').test(body)).toBe(true)
    expect(
      re("check\\s*\\(\\s*country_code\\s+is\\s+null\\s+or\\s+country_code\\s*~\\s*'\\^\\[A-Z\\]\\{2\\}\\$'\\s*\\)").test(
        body,
      ),
    ).toBe(true)
  })

  it('bounds the visitor_id length so the column cannot hold a payload', () => {
    expect(
      re('check\\s*\\(\\s*char_length\\(visitor_id\\)\\s+between\\s+1\\s+and\\s+100\\s*\\)').test(
        createTableBody(),
      ),
    ).toBe(true)
  })

  it('enforces one visit per visitor per day', () => {
    expect(
      re('add\\s+constraint\\s+site_visits_visitor_day_key\\s+unique\\s*\\(\\s*visitor_id\\s*,\\s*visit_date\\s*\\)').test(
        sql,
      ),
    ).toBe(true)
  })

  it('indexes created_at, country_code and visit_date', () => {
    expect(
      re('create index site_visits_created_at_idx\\s+on public\\.site_visits\\s*\\(\\s*created_at\\s*\\)').test(
        sql,
      ),
    ).toBe(true)
    expect(
      re('create index site_visits_country_code_idx\\s+on public\\.site_visits\\s*\\(\\s*country_code\\s*\\)').test(
        sql,
      ),
    ).toBe(true)
    expect(
      re('create index site_visits_visit_date_idx\\s+on public\\.site_visits\\s*\\(\\s*visit_date\\s*\\)').test(
        sql,
      ),
    ).toBe(true)
  })
})

describe('site_visits PII posture (0067)', () => {
  it('declares no IP, user-agent, referrer, coordinate or account column', () => {
    const body = createTableBody()
    const forbidden = [
      /\bip\b/,
      /ip_address/,
      /ip_hash/,
      /user_agent/,
      /\bua\b/,
      /device/,
      /browser/,
      /\bos\b/,
      /referrer/,
      /referer/,
      /latitude/,
      /longitude/,
      /\blat\b/,
      /\blng\b/,
      /coordinates/,
      /geo_?point/,
      /\bcity\b/,
      /\bregion\b/,
      /postcode/,
      /zip_?code/,
      /time_?zone/,
      /user_id/,
      /\bemail\b/,
      /\bname\b/,
      /username/,
      /display_name/,
      /\burl\b/,
      /\bpath\b/,
      /page_?url/,
      /session_?id/,
      /fingerprint/,
    ]
    for (const pattern of forbidden) {
      expect(
        pattern.test(body),
        `site_visits must not declare a column matching ${pattern}`,
      ).toBe(false)
    }
  })

  it('never writes a PII field in any INSERT', () => {
    const inserts = sql.match(/insert into public\.site_visits[\s\S]*?;/gi) ?? []
    expect(inserts.length).toBeGreaterThan(0)
    for (const insert of inserts) {
      expect(
        re('\\bip\\b|user_agent|referrer|latitude|longitude|email|\\bname\\b').test(
          insert,
        ),
      ).toBe(false)
    }
  })
})

describe('site_visits access control (0067)', () => {
  it('enables row level security', () => {
    expect(re('alter table public\\.site_visits enable row level security').test(sql)).toBe(
      true,
    )
  })

  it('grants NO write privilege on the table to anyone', () => {
    expect(
      re('grant\\s+(insert|update|delete|all|truncate|references|trigger)[^;]*on public\\.site_visits').test(
        sql,
      ),
    ).toBe(false)
  })

  it('never grants any privilege on the table to anon', () => {
    expect(re('grant[^;]*on public\\.site_visits[^;]*to[^;]*anon').test(sql)).toBe(false)
  })

  it('exposes raw rows to admins only, through an is_admin() SELECT policy', () => {
    expect(
      re('create policy site_visits_select_admin\\s+on public\\.site_visits\\s+for select\\s+to authenticated\\s+using\\s*\\(\\s*public\\.is_admin\\(\\)\\s*\\)').test(
        sql,
      ),
    ).toBe(true)
  })

  it('defines no INSERT/UPDATE/DELETE policy on the table', () => {
    for (const action of ['insert', 'update', 'delete']) {
      expect(
        re(`on public\\.site_visits\\s+for ${action}`).test(sql),
        `site_visits must not have a ${action} policy`,
      ).toBe(false)
    }
  })
})

describe('record_site_visit (0067)', () => {
  it('is SECURITY DEFINER with a pinned empty search_path', () => {
    expect(re('language\\s+plpgsql\\s+volatile\\s+security\\s+definer').test(recordSiteVisit())).toBe(
      true,
    )
    expect(re("set\\s+search_path\\s*=\\s*''").test(recordSiteVisit())).toBe(true)
  })

  it('revokes execute from public and grants it only to anon and authenticated', () => {
    expect(
      re('revoke\\s+execute\\s+on\\s+function\\s+public\\.record_site_visit\\(text,\\s*text\\)\\s+from\\s+public').test(
        sql,
      ),
    ).toBe(true)
    expect(
      re('grant\\s+execute\\s+on\\s+function\\s+public\\.record_site_visit\\(text,\\s*text\\)\\s+to\\s+anon,\\s*authenticated').test(
        sql,
      ),
    ).toBe(true)
  })

  it('trims the visitor id and rejects empty values before writing', () => {
    expect(
      re("v_visitor_id\\s*:=\\s*left\\(btrim\\(coalesce\\(p_visitor_id,\\s*''\\)\\),\\s*100\\)").test(
        recordSiteVisit(),
      ),
    ).toBe(true)
    expect(
      re("if v_visitor_id = '' then\\s+return false;\\s+end if;").test(recordSiteVisit()),
    ).toBe(true)
  })

  it('normalizes the country code to uppercase and accepts only two ASCII letters', () => {
    expect(
      re("v_country_code\\s*:=\\s*upper\\(btrim\\(coalesce\\(p_country_code,\\s*''\\)\\)\\)").test(
        recordSiteVisit(),
      ),
    ).toBe(true)
    expect(
      re("if v_country_code = '' then\\s+v_country_code\\s*:=\\s*null;").test(recordSiteVisit()),
    ).toBe(true)
    expect(
      re("elsif v_country_code !~ '\\^\\[A-Z\\]\\{2\\}\\$' then\\s+v_country_code\\s*:=\\s*null;").test(
        recordSiteVisit(),
      ),
    ).toBe(true)
  })

  it('computes the visit day server-side in Africa/Algiers', () => {
    expect(
      re("v_visit_date\\s+date\\s*:=\\s*\\(now\\(\\)\\s+at\\s+time\\s+zone\\s+'Africa/Algiers'\\)::date").test(
        recordSiteVisit(),
      ),
    ).toBe(true)
  })

  it('inserts with ON CONFLICT (visitor_id, visit_date) DO NOTHING', () => {
    expect(
      re('insert into public\\.site_visits\\s*\\(\\s*visitor_id,\\s*country_code,\\s*visit_date\\s*\\)\\s*values\\s*\\(\\s*v_visitor_id,\\s*v_country_code,\\s*v_visit_date\\s*\\)\\s*on conflict\\s*\\(\\s*visitor_id,\\s*visit_date\\s*\\)\\s+do nothing').test(
        recordSiteVisit(),
      ),
    ).toBe(true)
  })

  it('never updates, deletes or overwrites an existing visit', () => {
    expect(re('update\\s+public\\.site_visits').test(recordSiteVisit())).toBe(false)
    expect(re('delete\\s+from\\s+public\\.site_visits').test(recordSiteVisit())).toBe(false)
    expect(re('on conflict[\\s\\S]*?do update').test(recordSiteVisit())).toBe(false)
  })

  it('returns true only when a row was actually inserted', () => {
    expect(re('returns boolean').test(recordSiteVisit())).toBe(true)
    expect(re('return found').test(recordSiteVisit())).toBe(true)
  })
})

describe('admin aggregate functions (0067)', () => {
  it('all three are SECURITY DEFINER, stable and pin an empty search_path', () => {
    for (const fn of [stats, daily, countries]) {
      expect(re('security\\s+definer').test(fn())).toBe(true)
      expect(re("set\\s+search_path\\s*=\\s*''").test(fn())).toBe(true)
      expect(re('language\\s+(plpgsql|sql)\\s+stable').test(fn())).toBe(true)
    }
  })

  it('authorize themselves with public.is_admin()', () => {
    for (const fn of [stats, daily, countries]) {
      expect(re('public\\.is_admin\\(\\)').test(fn())).toBe(true)
    }
  })

  it('are revoked from public and granted to authenticated only, never to anon', () => {
    const signatures = [
      'get_site_visit_stats\\(\\)',
      'get_site_visit_daily\\(int\\)',
      'get_site_visit_countries\\(int\\)',
    ]
    for (const signature of signatures) {
      expect(
        re(`revoke\\s+execute\\s+on\\s+function\\s+public\\.${signature}\\s+from\\s+public`).test(
          sql,
        ),
      ).toBe(true)
      expect(
        re(`grant\\s+execute\\s+on\\s+function\\s+public\\.${signature}\\s+to\\s+authenticated`).test(
          sql,
        ),
      ).toBe(true)
      expect(
        re(`grant\\s+execute\\s+on\\s+function\\s+public\\.${signature}\\s+to[^;]*anon`).test(sql),
      ).toBe(false)
    }
  })

  it('report today, yesterday, 7-day, 30-day, unique-visitor and lifetime totals', () => {
    for (const key of [
      'today',
      'yesterday',
      'last_7_days',
      'last_30_days',
      'unique_visitors_30d',
      'lifetime',
    ]) {
      expect(
        re(`'${key}'\\s*,\\s*v_`).test(stats()),
        `get_site_visit_stats must report ${key}`,
      ).toBe(true)
    }
    expect(re('sv\\.visit_date = v_today').test(stats())).toBe(true)
    expect(re('sv\\.visit_date = v_today - 1').test(stats())).toBe(true)
    expect(re('sv\\.visit_date >= v_today - 6').test(stats())).toBe(true)
    expect(re('sv\\.visit_date >= v_today - 29').test(stats())).toBe(true)
  })

  it('returns a zeroed object to non-admins instead of data', () => {
    const guard = stats().match(/if not public\.is_admin\(\) then[\s\S]*?end if;/)
    expect(guard).toBeDefined()
    for (const key of [
      'today',
      'yesterday',
      'last_7_days',
      'last_30_days',
      'unique_visitors_30d',
      'lifetime',
    ]) {
      expect(re(`'${key}',\\s*0`).test(guard![0])).toBe(true)
    }
  })

  it('zero-fills the daily series so the chart axis has no gaps', () => {
    expect(re('from generate_series\\(').test(daily())).toBe(true)
    expect(re('left join public\\.site_visits sv').test(daily())).toBe(true)
    expect(re('count\\(sv\\.id\\) as visitors').test(daily())).toBe(true)
    expect(re("interval '1 day'").test(daily())).toBe(true)
  })

  it('buckets every aggregate day boundary in Africa/Algiers', () => {
    for (const fn of [stats, daily, countries]) {
      expect(
        re("at time zone 'Africa/Algiers'").test(fn()),
        'aggregate day boundaries must be pinned to Africa/Algiers',
      ).toBe(true)
    }
  })

  it('clamps the p_days window so a caller cannot request an unbounded range', () => {
    for (const fn of [daily, countries]) {
      expect(
        re('greatest\\(1,\\s*least\\(coalesce\\(p_days,\\s*30\\),\\s*366\\)\\)').test(fn()),
      ).toBe(true)
    }
  })

  it('never returns a raw visitor identifier from any aggregate', () => {
    for (const fn of [stats, daily, countries]) {
      expect(re('returns table \\([^)]*visitor_id').test(fn())).toBe(false)
      expect(re("'visitor_id'").test(fn())).toBe(false)
    }
  })

  it('groups countries by country_code only and excludes unknown countries', () => {
    expect(
      re('returns table \\(country_code text, visitors bigint, total bigint\\)').test(
        countries(),
      ),
    ).toBe(true)
    expect(re('sv\\.country_code is not null').test(countries())).toBe(true)
    expect(re('group by sv\\.country_code').test(countries())).toBe(true)
  })
})

describe('non-destructive scope (0067)', () => {
  it('does not touch the article view counter, its RPC or its event table', () => {
    expect(/alter table public\.articles/i.test(sql)).toBe(false)
    expect(/views_count/i.test(sql)).toBe(false)
    expect(/increment_article_views/i.test(sql)).toBe(false)
    expect(/article_view_events/i.test(sql)).toBe(false)
  })

  it('does not drop or replace any existing object', () => {
    expect(/^\s*drop\s/im.test(sql)).toBe(false)
  })

  it('does not require an npm dependency or a change to wrangler/CSP', () => {
    expect(/wrangler\.jsonc/.test(sql)).toBe(false)
    expect(/Content-Security-Policy/i.test(sql)).toBe(false)
  })
})
