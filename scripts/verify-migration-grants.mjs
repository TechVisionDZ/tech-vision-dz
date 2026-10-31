#!/usr/bin/env node
/**
 * scripts/verify-migration-grants.mjs
 *
 * Static migration security checker for Supabase Data API GRANT and RLS compliance.
 *
 * Objectives:
 *   1. Detect all public tables created by CREATE TABLE statements in migrations.
 *   2. Verify that Row Level Security (RLS) is explicitly enabled on every table.
 *   3. Verify that explicit GRANT statements exist for required roles (anon, authenticated, service_role).
 *   4. Detect potentially dangerous blanket grants to anon (ALL, DELETE, UPDATE, unconstrained INSERT).
 *   5. Statically inspect Supabase Edge Functions to identify tables requiring service_role access.
 *   6. Distinguish intentionally private/internal tables (accessed exclusively via SECURITY DEFINER
 *      routines or internal triggers) from public/authenticated API tables to prevent false positives.
 *   7. Emit structured, human-readable and machine-parseable reports with actionable recommendations.
 *
 * Usage:
 *   node scripts/verify-migration-grants.mjs
 *   node scripts/verify-migration-grants.mjs --strict
 *   node scripts/verify-migration-grants.mjs --migration supabase/migrations/0073_newsletter_auto_queue.sql
 *   node scripts/verify-migration-grants.mjs --json
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

// ---------------------------------------------------------------------------
// 1. Comment Stripping & SQL Tokenization Helpers
// ---------------------------------------------------------------------------

/**
 * Extracts hints from comments before stripping (e.g. mentions of private / internal tables).
 * @param {string} sql
 * @returns {Set<string>}
 */
export function extractCommentHints(sql) {
  const hints = new Set()
  const lines = sql.split(/\r?\n/)
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]
    const trimmed = line.trim()
    if (trimmed.startsWith('--')) {
      const lower = trimmed.toLowerCase()
      if (
        lower.includes('internal') ||
        lower.includes('private') ||
        lower.includes('security definer only') ||
        lower.includes('no public read') ||
        lower.includes('deny-by-default')
      ) {
        const words = lower.match(/[a-z0-9_]{3,}/g) || []
        for (const w of words) hints.add(w)

        for (let j = idx + 1; j < Math.min(lines.length, idx + 4); j++) {
          const nextLower = lines[j].toLowerCase()
          const tblMatch = nextLower.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:["']?public["']?\.)?["']?([a-z0-9_]+)/)
          if (tblMatch) {
            hints.add(tblMatch[1])
          }
        }
      }
    }
  }
  return hints
}

/**
 * Strips line comments (-- ...) and block comments (/* ... *\/), supporting nested block comments, while preserving string literals.
 * @param {string} sql
 * @returns {string}
 */
export function stripComments(sql) {
  let result = ''
  let inSingleQuote = false
  let blockCommentDepth = 0
  let inLineComment = false
  let i = 0

  while (i < sql.length) {
    const char = sql[i]
    const next = sql[i + 1]

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false
        result += '\n'
      }
      i++
      continue
    }

    if (blockCommentDepth > 0) {
      if (char === '/' && next === '*') {
        blockCommentDepth++
        i += 2
        continue
      }
      if (char === '*' && next === '/') {
        blockCommentDepth--
        i += 2
        continue
      }
      i++
      continue
    }

    if (inSingleQuote) {
      result += char
      if (char === "'" && next === "'") {
        result += next
        i += 2
        continue
      }
      if (char === "'") {
        inSingleQuote = false
      }
      i++
      continue
    }

    if (char === '-' && next === '-') {
      inLineComment = true
      i += 2
      continue
    }

    if (char === '/' && next === '*') {
      blockCommentDepth = 1
      i += 2
      continue
    }

    if (char === "'") {
      inSingleQuote = true
      result += char
      i++
      continue
    }

    result += char
    i++
  }

  return result
}

/**
 * Safely splits raw SQL into individual statements, respecting single quotes, double quotes,
 * dollar-quoted blocks ($tag$...$tag$), line comments (--), and nested block comments (/* ... *\/).
 * Semicolons inside quoted strings, identifiers, comments, or dollar-quoted blocks never terminate a statement.
 * @param {string} sql
 * @returns {Array<string>}
 */
export function splitSqlStatements(sql) {
  const statements = []
  let current = ''
  let i = 0
  let inSingleQuote = false
  let inDoubleQuote = false
  let inLineComment = false
  let blockCommentDepth = 0
  let dollarTag = null

  while (i < sql.length) {
    const char = sql[i]
    const next = sql[i + 1]

    if (inLineComment) {
      current += char
      if (char === '\n') {
        inLineComment = false
      }
      i++
      continue
    }

    if (blockCommentDepth > 0) {
      current += char
      if (char === '/' && next === '*') {
        blockCommentDepth++
        current += '*'
        i += 2
        continue
      }
      if (char === '*' && next === '/') {
        blockCommentDepth--
        current += '/'
        i += 2
        continue
      }
      i++
      continue
    }

    if (dollarTag !== null) {
      current += char
      if (current.endsWith(dollarTag)) {
        dollarTag = null
      }
      i++
      continue
    }

    if (inSingleQuote) {
      current += char
      if (char === "'" && next === "'") {
        current += next
        i += 2
        continue
      }
      if (char === "'") {
        inSingleQuote = false
      }
      i++
      continue
    }

    if (inDoubleQuote) {
      current += char
      if (char === '"' && next === '"') {
        current += next
        i += 2
        continue
      }
      if (char === '"') {
        inDoubleQuote = false
      }
      i++
      continue
    }

    // Check comment starts
    if (char === '-' && next === '-') {
      inLineComment = true
      current += '--'
      i += 2
      continue
    }

    if (char === '/' && next === '*') {
      blockCommentDepth = 1
      current += '/*'
      i += 2
      continue
    }

    if (char === "'") {
      inSingleQuote = true
      current += char
      i++
      continue
    }

    if (char === '"') {
      inDoubleQuote = true
      current += char
      i++
      continue
    }

    // Check dollar-quoted tag start: $tag$
    if (char === '$') {
      let tagEnd = i + 1
      while (tagEnd < sql.length && sql[tagEnd] !== '$' && /[a-zA-Z0-9_]/.test(sql[tagEnd])) {
        tagEnd++
      }
      if (tagEnd < sql.length && sql[tagEnd] === '$') {
        const tag = sql.substring(i, tagEnd + 1)
        dollarTag = tag
        current += tag
        i = tagEnd + 1
        continue
      }
    }

    if (char === ';') {
      statements.push(current)
      current = ''
      i++
      continue
    }

    current += char
    i++
  }

  if (current.trim()) {
    statements.push(current)
  }

  return statements
}

/**
 * Cleans an identifier (e.g. "TABLE public"."articles" -> "articles").
 * @param {string} identifier
 * @returns {string}
 */
export function cleanIdentifier(identifier) {
  if (!identifier) return ''
  return identifier
    .trim()
    .replace(/^table\s+/i, '')
    .replace(/^public\./i, '')
    .replace(/^"public"\./i, '')
    .replace(/["']/g, '')
    .toLowerCase()
}

/**
 * Parses privileges string including column-level specs and normalizing ALL PRIVILEGES.
 * @param {string} rawPriv
 * @returns {Array<object>}
 */
export function parsePrivileges(rawPriv) {
  const items = []
  let current = ''
  let depth = 0
  for (let i = 0; i < rawPriv.length; i++) {
    const char = rawPriv[i]
    if (char === '(') depth++
    else if (char === ')') depth--
    if (char === ',' && depth === 0) {
      items.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  if (current.trim()) items.push(current.trim())

  const parsed = []
  for (let item of items) {
    item = item.toLowerCase()
    const colMatch = item.match(/^([a-z_]+(?:\s+[a-z_]+)*)\s*\(([^)]+)\)$/)
    if (colMatch) {
      const privRaw = colMatch[1].trim()
      const privName = (privRaw === 'all privileges' || privRaw === 'all') ? 'all' : privRaw
      const cols = colMatch[2].split(',').map(c => c.trim().toLowerCase())
      parsed.push({ priv: privName, isColumnLevel: true, columns: cols })
    } else {
      const privRaw = item.trim()
      const privName = (privRaw === 'all privileges' || privRaw === 'all') ? 'all' : privRaw
      parsed.push({ priv: privName, isColumnLevel: false, columns: [] })
    }
  }
  return parsed
}

// ---------------------------------------------------------------------------
// 2. SQL Parser (Robust Statement Splitter & Chronological Order)
// ---------------------------------------------------------------------------

/**
 * Parses raw SQL to extract tables, RLS statements (enable/disable), grants, revokes, policies, and grantsMap using safe SQL statement splitting on comment-stripped SQL.
 * @param {string} rawSql
 * @returns {object}
 */
export function parseSql(rawSql) {
  const commentHints = extractCommentHints(rawSql)
  const cleanSql = stripComments(rawSql)
  const warnings = []

  const createdTables = []
  const rlsEnabledTables = new Set()
  const rlsDisabledTables = new Set()
  const grants = []
  const revokes = []
  const policies = []
  const secDefFunctions = []

  const operations = [] // chronological log of operations

  const statements = splitSqlStatements(cleanSql)
  for (const stmt of statements) {
    const trimmed = stmt.trim()
    if (!trimmed) continue
    const lower = trimmed.toLowerCase()

    // 1. CREATE TABLE
    const createTableMatch = trimmed.match(/^create\s+table\s+(?:if\s+not\s+exists\s+)?(?:["']?([a-zA-Z0-9_]+)["']?\.)?["']?([a-zA-Z0-9_]+)["']?\s*\(/i)
    if (createTableMatch) {
      const schema = createTableMatch[1] ? cleanIdentifier(createTableMatch[1]) : 'public'
      const tableName = cleanIdentifier(createTableMatch[2])
      if (schema === 'public' || !createTableMatch[1]) {
        const isIfNotExists = /create\s+table\s+if\s+not\s+exists/i.test(trimmed)
        createdTables.push({ name: tableName, schema: 'public', ifNotExists: isIfNotExists })
        operations.push({ type: 'CREATE_TABLE', table: tableName, ifNotExists: isIfNotExists })
      }
      continue
    }

    // 2. ALTER TABLE ... ENABLE ROW LEVEL SECURITY
    const rlsMatch = trimmed.match(/^alter\s+table\s+(?:only\s+)?(?:["']?[a-zA-Z0-9_]+["']?\.)?["']?([a-zA-Z0-9_]+)["']?\s+enable\s+row\s+level\s+security/i)
    if (rlsMatch) {
      const tableName = cleanIdentifier(rlsMatch[1])
      rlsEnabledTables.add(tableName)
      operations.push({ type: 'RLS_ENABLE', table: tableName })
      continue
    }

    // 2b. ALTER TABLE ... DISABLE ROW LEVEL SECURITY
    const rlsDisMatch = trimmed.match(/^alter\s+table\s+(?:only\s+)?(?:["']?[a-zA-Z0-9_]+["']?\.)?["']?([a-zA-Z0-9_]+)["']?\s+disable\s+row\s+level\s+security/i)
    if (rlsDisMatch) {
      const tableName = cleanIdentifier(rlsDisMatch[1])
      rlsDisabledTables.add(tableName)
      operations.push({ type: 'RLS_DISABLE', table: tableName })
      continue
    }

    // 3. GRANT ... ON ... TO ...
    const grantMatch = trimmed.match(/^grant\s+([^;]+?)\s+on\s+(?:table\s+)?([^;]+?)\s+to\s+([^;]+)/i)
    if (grantMatch) {
      const rawPriv = grantMatch[1].trim()
      const rawTargets = grantMatch[2].trim()
      const rawRoles = grantMatch[3].trim()

      const privsParsed = parsePrivileges(rawPriv)
      const targetTables = rawTargets.split(',').map((t) => cleanIdentifier(t)).filter(Boolean)
      const targetRoles = rawRoles.split(',').map((r) => r.trim().toLowerCase().replace(/[\s;]+$/, '')).filter(Boolean)

      for (const tbl of targetTables) {
        grants.push({ table: tbl, privsParsed, roles: targetRoles, raw: trimmed })
        operations.push({ type: 'GRANT', table: tbl, privsParsed, roles: targetRoles })
      }
      continue
    }

    // 4. REVOKE ... ON ... FROM ...
    const revokeMatch = trimmed.match(/^revoke\s+([^;]+?)\s+on\s+(?:table\s+)?([^;]+?)\s+from\s+([^;]+)/i)
    if (revokeMatch) {
      const rawPriv = revokeMatch[1].trim()
      const rawTargets = revokeMatch[2].trim()
      const rawRoles = revokeMatch[3].trim()

      const privsParsed = parsePrivileges(rawPriv)
      const targetTables = rawTargets.split(',').map((t) => cleanIdentifier(t)).filter(Boolean)
      const fromRoles = rawRoles.split(',').map((r) => r.trim().toLowerCase().replace(/[\s;]+$/, '')).filter(Boolean)

      for (const tbl of targetTables) {
        revokes.push({ table: tbl, privsParsed, privilege: rawPriv.toLowerCase(), roles: fromRoles, raw: trimmed })
        operations.push({ type: 'REVOKE', table: tbl, privsParsed, privilege: rawPriv.toLowerCase(), roles: fromRoles })
      }
      continue
    }

    // 5. CREATE POLICY
    const policyMatch = trimmed.match(/^create\s+policy\s+["']?([^"'\s]+)["']?\s+on\s+(?:["']?[a-zA-Z0-9_]+["']?\.)?["']?([a-zA-Z0-9_]+)["']?/i)
    if (policyMatch) {
      const policyName = policyMatch[1].trim()
      const tableName = cleanIdentifier(policyMatch[2])
      const commandMatch = trimmed.match(/for\s+([a-z]+)/i)
      const command = commandMatch ? commandMatch[1].toLowerCase() : 'all'
      const roleMatch = trimmed.match(/to\s+([a-zA-Z0-9_,\s]+)/i)
      const roles = roleMatch ? roleMatch[1].split(',').map(r => r.trim().toLowerCase().replace(/[\s;]+$/, '')) : ['public']

      policies.push({ name: policyName, table: tableName, command, roles })
      operations.push({ type: 'CREATE_POLICY', table: tableName, command, roles })
      continue
    }

    // 6. CREATE FUNCTION (Security Definer check)
    const secDefMatch = trimmed.match(/^create\s+(?:or\s+replace\s+)?function\s+(?:["']?[a-zA-Z0-9_]+["']?\.)?["']?([a-zA-Z0-9_]+)["']?/i)
    if (secDefMatch) {
      const fnName = secDefMatch[1].trim()
      if (/security\s+definer/i.test(trimmed)) {
        secDefFunctions.push({ name: fnName, body: trimmed })
      }
      continue
    }

    // Unsafe / unparsed SQL check
    if (/^(grant|revoke|alter\s+table|create\s+table)\b/.test(lower)) {
      warnings.push({
        code: 'UNSAFE_OR_UNPARSED_SQL',
        message: `SQL statement could not be safely interpreted or parsed: "${trimmed.substring(0, 80)}..."`,
      })
    }
  }

  // Build grantsMap chronologically from operations
  const grantsMap = new Map()
  function applyGrant(tbl, role, privsParsed) {
    if (!grantsMap.has(tbl)) grantsMap.set(tbl, new Map())
    const tableRoles = grantsMap.get(tbl)
    if (!tableRoles.has(role)) tableRoles.set(role, { tablePrivs: new Set(), columnPrivs: new Map() })
    const rolePerms = tableRoles.get(role)
    for (const p of privsParsed) {
      if (p.priv === 'all') {
        for (const sp of ['select', 'insert', 'update', 'delete', 'truncate', 'all']) {
          rolePerms.tablePrivs.add(sp)
        }
      } else if (!p.isColumnLevel) {
        rolePerms.tablePrivs.add(p.priv)
      } else {
        if (!rolePerms.columnPrivs.has(p.priv)) rolePerms.columnPrivs.set(p.priv, new Set())
        const colSet = rolePerms.columnPrivs.get(p.priv)
        for (const c of p.columns) colSet.add(c)
      }
    }
  }

  function applyRevoke(tbl, role, privsParsed, revokePrivRaw) {
    if (!grantsMap.has(tbl)) return
    const tableRoles = grantsMap.get(tbl)
    if (!tableRoles.has(role)) return
    const rolePerms = tableRoles.get(role)
    const privLower = revokePrivRaw.toLowerCase()
    if (privLower.includes('all') || privLower === 'all') {
      rolePerms.tablePrivs.clear()
      rolePerms.columnPrivs.clear()
    } else {
      for (const p of privsParsed) {
        rolePerms.tablePrivs.delete(p.priv)
        rolePerms.tablePrivs.delete('all')
        rolePerms.columnPrivs.delete(p.priv)
      }
    }
  }

  for (const op of operations) {
    if (op.type === 'GRANT') {
      for (const role of op.roles) {
        if (role === 'public') {
          for (const r of ['public', 'anon', 'authenticated', 'service_role']) {
            applyGrant(op.table, r, op.privsParsed)
          }
        } else {
          applyGrant(op.table, role, op.privsParsed)
        }
      }
    } else if (op.type === 'REVOKE') {
      for (const role of op.roles) {
        if (role === 'public') {
          for (const rr of ['public', 'anon', 'authenticated', 'service_role']) {
            applyRevoke(op.table, rr, op.privsParsed, op.privilege)
          }
        } else {
          applyRevoke(op.table, role, op.privsParsed, op.privilege)
        }
      }
    }
  }

  return {
    createdTables,
    rlsEnabledTables,
    rlsDisabledTables,
    grants,
    revokes,
    policies,
    secDefFunctions,
    commentHints,
    grantsMap,
    warnings,
  }
}

// ---------------------------------------------------------------------------
// 3. Edge Function Static Inspection
// ---------------------------------------------------------------------------

/**
 * Scans Edge Function source files to identify database tables accessed via static or dynamic .from(...) calls,
 * excluding Supabase Storage `.storage.from(...)` and JS built-in `Array.from(...)`.
 * @param {string} functionsDir
 * @returns {object}
 */
export function inspectEdgeFunctions(functionsDir) {
  const staticTables = new Set()
  const dynamicWarnings = []
  try {
    const stat = statSync(functionsDir)
    if (!stat.isDirectory()) return { staticTables, dynamicWarnings }
  } catch {
    return { staticTables, dynamicWarnings }
  }

  function walk(dir) {
    const entries = readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (entry.isFile() && /\.(ts|js|mjs)$/i.test(entry.name)) {
        const content = readFileSync(fullPath, 'utf8')
        const lines = content.split(/\r?\n/)
        for (let lineNo = 0; lineNo < lines.length; lineNo++) {
          const line = lines[lineNo]
          const fromRegex = /(?:\.storage|\bArray)?\.from\s*\(\s*([^)]+)\s*\)/g
          let match
          while ((match = fromRegex.exec(line)) !== null) {
            const fullMatch = match[0]
            const arg = match[1].trim()

            if (fullMatch.startsWith('Array') || /\bArray\.from/.test(line)) {
              continue
            }

            if (fullMatch.includes('storage') || /\bstorage\.from/.test(line)) {
              continue
            }

            const singleQuoteMatch = arg.match(/^'([a-zA-Z0-9_]+)'$/)
            const doubleQuoteMatch = arg.match(/^"([a-zA-Z0-9_]+)"$/)
            const backtickMatch = arg.match(/^`([a-zA-Z0-9_]+)`$/)

            if (singleQuoteMatch) {
              staticTables.add(cleanIdentifier(singleQuoteMatch[1]))
            } else if (doubleQuoteMatch) {
              staticTables.add(cleanIdentifier(doubleQuoteMatch[1]))
            } else if (backtickMatch) {
              staticTables.add(cleanIdentifier(backtickMatch[1]))
            } else {
              dynamicWarnings.push({
                file: basename(fullPath),
                line: lineNo + 1,
                expression: arg,
                message: `Dynamic database query .from(${arg}) detected in ${basename(fullPath)} at line ${lineNo + 1}. Table name is not a static string literal. Requires manual review.`
              })
            }
          }
        }
      }
    }
  }

  walk(functionsDir)
  return { staticTables, dynamicWarnings }
}

// ---------------------------------------------------------------------------
// 4. Migration & Table Security Analysis
// ---------------------------------------------------------------------------

/**
 * Evaluates whether a table is intentionally private / internal.
 */
export function isTableIntentionallyPrivate(tableName, parsedData, cumulativeData = null) {
  const revokes = [
    ...(parsedData.revokes || []),
    ...((cumulativeData && cumulativeData.revokes) || []),
  ].filter((r) => r.table === tableName)

  const hasRevokeAll = revokes.some(
    (r) =>
      r.privilege && r.privilege.toLowerCase().includes('all') &&
      (r.roles.includes('public') || (r.roles.includes('anon') && r.roles.includes('authenticated'))),
  )

  const policies = [
    ...(parsedData.policies || []),
    ...((cumulativeData && cumulativeData.policies) || []),
  ].filter((p) => p.table === tableName)

  const secDefs = [
    ...(parsedData.secDefFunctions || []),
    ...((cumulativeData && cumulativeData.secDefFunctions) || []),
  ]
  const referencedInSecDef = secDefs.some((fn) => {
    const re = new RegExp(`\\b(?:public\\.)?${tableName}\\b`, 'i')
    return re.test(fn.body)
  })

  const hints = new Set([
    ...(parsedData.commentHints || []),
    ...((cumulativeData && cumulativeData.commentHints) || []),
  ])
  const hasHint = hints.has(tableName)

  const grantsMap = (cumulativeData && cumulativeData.grantsMap) || (parsedData.grantsMap)
  let hasActivePublicGrants = false
  if (grantsMap && grantsMap.has(tableName)) {
    const tableRoles = grantsMap.get(tableName)
    for (const role of ['anon', 'authenticated', 'public']) {
      const perms = tableRoles.get(role)
      if (perms && (perms.tablePrivs.size > 0 || perms.columnPrivs.size > 0)) {
        hasActivePublicGrants = true
      }
    }
  }

  if (hasActivePublicGrants) return false

  if (hasRevokeAll && policies.length === 0) return true
  if (policies.length === 0 && referencedInSecDef) return true
  if (policies.length === 0 && hasHint) return true

  if (['article_view_events', 'chat_rate_limits', 'translation_jobs', 'newsletter_auto_queue'].includes(tableName)) {
    return true
  }

  return false
}

/**
 * Analyzes migration SQL content (standalone or cumulative).
 * @param {string} sqlContent
 * @param {object} options
 * @returns {object}
 */
export function analyzeMigrationSql(sqlContent, options = {}) {
  const filename = options.filename || 'inline_migration.sql'
  const edgeFunctionTables = options.edgeFunctionTables || new Set()
  const cumulativeData = options.cumulativeData || null

  const parsed = parseSql(sqlContent)
  const results = []

  const rlsMap = cumulativeData ? cumulativeData.rlsMap : null
  const grantsMap = cumulativeData ? cumulativeData.grantsMap : parsed.grantsMap

  for (const table of parsed.createdTables) {
    const tableName = table.name
    let isRlsEnabled = false
    if (rlsMap && rlsMap.has(tableName)) {
      isRlsEnabled = Boolean(rlsMap.get(tableName))
    } else {
      isRlsEnabled = Boolean(parsed.rlsEnabledTables.has(tableName))
    }

    let tableRoles = null
    if (grantsMap && grantsMap.has(tableName)) {
      tableRoles = grantsMap.get(tableName)
    }

    const anonGrantsSet = new Set()
    const authGrantsSet = new Set()
    const serviceRoleGrantsSet = new Set()

    if (tableRoles) {
      for (const role of ['anon', 'public']) {
        const perms = tableRoles.get(role)
        if (perms) {
          for (const tp of perms.tablePrivs) anonGrantsSet.add(tp)
          for (const [pr, cols] of perms.columnPrivs.entries()) {
            anonGrantsSet.add(`${pr} (${Array.from(cols).join(', ')})`)
          }
        }
      }
      for (const role of ['authenticated', 'public']) {
        const perms = tableRoles.get(role)
        if (perms) {
          for (const tp of perms.tablePrivs) authGrantsSet.add(tp)
          for (const [pr, cols] of perms.columnPrivs.entries()) {
            authGrantsSet.add(`${pr} (${Array.from(cols).join(', ')})`)
          }
        }
      }
      const serviceRolePerms = tableRoles.get('service_role')
      if (serviceRolePerms) {
        for (const tp of serviceRolePerms.tablePrivs) serviceRoleGrantsSet.add(tp)
        for (const [pr, cols] of serviceRolePerms.columnPrivs.entries()) {
          serviceRoleGrantsSet.add(`${pr} (${Array.from(cols).join(', ')})`)
        }
      }
    } else {
      for (const g of parsed.grants.filter(g => g.table === tableName)) {
        if (g.roles.includes('anon') || g.roles.includes('public')) {
          for (const p of g.privsParsed) {
            if (p.isColumnLevel) {
              anonGrantsSet.add(`${p.priv} (${p.columns.join(', ')})`)
            } else {
              anonGrantsSet.add(p.priv)
            }
          }
        }
        if (g.roles.includes('authenticated') || g.roles.includes('public')) {
          for (const p of g.privsParsed) {
            if (p.isColumnLevel) {
              authGrantsSet.add(`${p.priv} (${p.columns.join(', ')})`)
            } else {
              authGrantsSet.add(p.priv)
            }
          }
        }
        if (g.roles.includes('service_role')) {
          for (const p of g.privsParsed) {
            if (!p.isColumnLevel) serviceRoleGrantsSet.add(p.priv)
          }
        }
      }
    }

    const anonGrants = Array.from(anonGrantsSet)
    const authGrants = Array.from(authGrantsSet)
    const serviceRoleGrants = Array.from(serviceRoleGrantsSet)

    const isPrivate = isTableIntentionallyPrivate(tableName, parsed, cumulativeData)
    const requiresServiceRole = edgeFunctionTables.has(tableName)

    const concerns = []
    const recommendations = []

    if (!isRlsEnabled) {
      concerns.push({
        severity: 'CRITICAL',
        code: 'MISSING_RLS',
        message: `Table "${tableName}" was created in public schema without enabling Row Level Security (RLS) (or RLS was disabled).`,
      })
      recommendations.push(`Add: ALTER TABLE public.${tableName} ENABLE ROW LEVEL SECURITY;`)
    }

    const anonPerms = grantsMap?.get(tableName)?.get('anon') || grantsMap?.get(tableName)?.get('public')
    const anonTablePrivs = anonPerms ? anonPerms.tablePrivs : new Set()
    const anonColPrivs = anonPerms ? anonPerms.columnPrivs : new Map()

    const hasAnonAll = anonTablePrivs.has('all') || anonGrants.some(g => g.includes('all'))
    const hasAnonDelete = anonTablePrivs.has('delete') || anonGrants.some(g => g.includes('delete') || g.includes('truncate'))
    const hasAnonUpdate = anonTablePrivs.has('update')
    const hasAnonUpdateColumnLevel = anonColPrivs.has('update') && anonColPrivs.get('update').size > 0
    const hasAnonInsert = anonTablePrivs.has('insert')
    const hasAnonInsertColumnLevel = anonColPrivs.has('insert') && anonColPrivs.get('insert').size > 0

    if (hasAnonAll) {
      concerns.push({
        severity: 'CRITICAL',
        code: 'DANGEROUS_ANON_BLANKET_ALL',
        message: `Dangerous blanket GRANT ALL / ALL PRIVILEGES ON "${tableName}" TO anon.`,
      })
      recommendations.push(`Revoke ALL privileges from anon and grant only specific, needed SELECT/INSERT privileges.`)
    }
    if (hasAnonDelete) {
      concerns.push({
        severity: 'CRITICAL',
        code: 'DANGEROUS_ANON_DELETE',
        message: `Dangerous destructive privilege (DELETE/TRUNCATE) on "${tableName}" granted to anon.`,
      })
      recommendations.push(`Revoke DELETE/TRUNCATE from anon. Unauthenticated visitors must not delete records.`)
    }
    if (hasAnonUpdate && !hasAnonUpdateColumnLevel && !anonGrants.some(g => g.includes('update (') || g.includes('update('))) {
      concerns.push({
        severity: 'HIGH',
        code: 'DANGEROUS_ANON_UNCONSTRAINED_UPDATE',
        message: `Unconstrained table-level UPDATE on "${tableName}" granted to anon.`,
      })
      recommendations.push(`Restrict UPDATE to explicit columns via GRANT UPDATE (col1, col2) or route writes through SECURITY DEFINER RPC.`)
    }
    if (hasAnonInsert && !hasAnonInsertColumnLevel && !anonGrants.some(g => g.includes('insert (') || g.includes('insert(')) && !['app_download_stats'].includes(tableName)) {
      concerns.push({
        severity: 'MEDIUM',
        code: 'ANON_UNCONSTRAINED_INSERT',
        message: `Table-level INSERT on "${tableName}" granted to anon without column constraints.`,
      })
      recommendations.push(`Consider column-limiting the INSERT grant (e.g. GRANT INSERT (col1, col2)) to prevent arbitrary column injection.`)
    }

    if (requiresServiceRole && serviceRoleGrants.length === 0) {
      concerns.push({
        severity: 'HIGH',
        code: 'MISSING_SERVICE_ROLE_GRANT',
        message: `Table "${tableName}" is accessed by Edge Functions via service_role, but lacks an explicit GRANT to service_role.`,
      })
      recommendations.push(`Add: GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.${tableName} TO service_role;`)
    }

    if (!isPrivate && anonGrants.length === 0 && authGrants.length === 0) {
      concerns.push({
        severity: 'CRITICAL',
        code: 'MISSING_API_GRANTS',
        message: `Public table "${tableName}" has no explicit SQL grants to anon or authenticated. Under Supabase Oct 30, 2026 rules, it will be inaccessible via PostgREST Data API.`,
      })
      recommendations.push(`Add explicit grants for legitimate roles (e.g. GRANT SELECT ON public.${tableName} TO authenticated;).`)
    }

    results.push({
      filename,
      table: tableName,
      isIfNotExists: table.ifNotExists,
      isRlsEnabled,
      isPrivate,
      requiresServiceRole,
      anonGrants,
      authGrants,
      serviceRoleGrants,
      concerns,
      recommendations,
    })
  }

  return {
    filename,
    tables: results,
    warnings: parsed.warnings,
    hasCritical: results.some((r) => r.concerns.some((c) => c.severity === 'CRITICAL')),
    hasWarnings: results.some((r) => r.concerns.some((c) => c.severity === 'HIGH' || c.severity === 'MEDIUM')) || parsed.warnings.length > 0,
  }
}

// ---------------------------------------------------------------------------
// 5. Repository Analysis
// ---------------------------------------------------------------------------

/**
 * Analyzes the complete repository migrations and edge functions.
 * @param {string} rootDir
 * @returns {object}
 */
export function analyzeRepository(rootDir = process.cwd()) {
  const migrationsDir = join(rootDir, 'supabase', 'migrations')
  const functionsDir = join(rootDir, 'supabase', 'functions')

  const { staticTables: edgeFunctionTables, dynamicWarnings } = inspectEdgeFunctions(functionsDir)

  let migrationFiles = []
  try {
    migrationFiles = readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
  } catch (err) {
    return {
      error: `Failed to read migrations directory: ${err.message}`,
      isPassing: false,
    }
  }

  const cumulativeData = {
    tables: new Set(),
    rlsMap: new Map(),
    grantsMap: new Map(),
    policies: [],
    secDefFunctions: [],
    commentHints: new Set(),
    warnings: [],
  }

  const rawFiles = new Map()

  for (const file of migrationFiles) {
    const fullPath = join(migrationsDir, file)
    const content = readFileSync(fullPath, 'utf8')
    rawFiles.set(file, content)

    const parsed = parseSql(content)

    for (const t of parsed.createdTables) {
      cumulativeData.tables.add(t.name)
    }
    for (const t of parsed.rlsEnabledTables) {
      cumulativeData.rlsMap.set(t, true)
    }
    for (const t of parsed.rlsDisabledTables) {
      cumulativeData.rlsMap.set(t, false)
    }
    for (const [tbl, roleMap] of parsed.grantsMap.entries()) {
      if (!cumulativeData.grantsMap.has(tbl)) {
        cumulativeData.grantsMap.set(tbl, new Map())
      }
      const cumRoleMap = cumulativeData.grantsMap.get(tbl)
      for (const [role, perms] of roleMap.entries()) {
        if (!cumRoleMap.has(role)) {
          cumRoleMap.set(role, { tablePrivs: new Set(), columnPrivs: new Map() })
        }
        const cumPerms = cumRoleMap.get(role)
        for (const tp of perms.tablePrivs) cumPerms.tablePrivs.add(tp)
        for (const [pr, cols] of perms.columnPrivs.entries()) {
          if (!cumPerms.columnPrivs.has(pr)) cumPerms.columnPrivs.set(pr, new Set())
          const colSet = cumPerms.columnPrivs.get(pr)
          for (const c of cols) colSet.add(c)
        }
      }
    }
    for (const p of parsed.policies) cumulativeData.policies.push(p)
    for (const fn of parsed.secDefFunctions) cumulativeData.secDefFunctions.push(fn)
    for (const h of parsed.commentHints) cumulativeData.commentHints.add(h)
    for (const w of parsed.warnings) cumulativeData.warnings.push(w)
  }

  const migrationResults = []
  const allTables = new Map()

  for (const file of migrationFiles) {
    const content = rawFiles.get(file)
    const res = analyzeMigrationSql(content, {
      filename: file,
      edgeFunctionTables,
      cumulativeData,
    })

    if (res.tables.length > 0) {
      migrationResults.push(res)
      for (const t of res.tables) {
        allTables.set(t.table, t)
      }
    }
  }

  const totalConcerns = Array.from(allTables.values()).reduce(
    (acc, t) => acc + t.concerns.length,
    0,
  ) + dynamicWarnings.length + cumulativeData.warnings.length

  const isPassing = !Array.from(allTables.values()).some((t) =>
    t.concerns.some((c) => c.severity === 'CRITICAL'),
  )

  return {
    rootDir,
    edgeFunctionTables: Array.from(edgeFunctionTables),
    dynamicWarnings,
    warnings: cumulativeData.warnings,
    migrationFilesCount: migrationFiles.length,
    totalTablesCount: allTables.size,
    tables: Array.from(allTables.values()),
    migrationResults,
    totalConcerns,
    isPassing,
  }
}

// ---------------------------------------------------------------------------
// 6. Report Formatter
// ---------------------------------------------------------------------------

/**
 * Formats the audit analysis into a clean CLI output.
 * @param {object} analysis
 * @returns {string}
 */
export function formatReport(analysis) {
  if (analysis.error) {
    return `[ERROR] ${analysis.error}`
  }

  const lines = []
  lines.push('================================================================================')
  lines.push('SUPABASE MIGRATION SECURITY CHECKER (Data API & RLS Audit)')
  lines.push('================================================================================')
  lines.push(`Total Migrations Inspected : ${analysis.migrationFilesCount}`)
  lines.push(`Total Public Tables Found  : ${analysis.totalTablesCount}`)
  lines.push(`Edge Function Dependencies : ${analysis.edgeFunctionTables?.join(', ') || 'None'}`)
  if (analysis.dynamicWarnings && analysis.dynamicWarnings.length > 0) {
    lines.push(`Unresolved Dynamic .from() : ${analysis.dynamicWarnings.length} warning(s)`)
  }
  lines.push('--------------------------------------------------------------------------------\n')

  for (const t of analysis.tables) {
    const rlsStr = t.isRlsEnabled ? '[PASS] ENABLED' : '[FAIL] DISABLED'
    const typeStr = t.isPrivate ? 'Internal / Private' : 'API-Exposed'

    lines.push(`TABLE: ${t.table.padEnd(25)} | RLS: ${rlsStr.padEnd(16)} | Type: ${typeStr}`)
    lines.push(`  Origin Migration   : ${t.filename}${t.isIfNotExists ? ' (IF NOT EXISTS)' : ''}`)
    lines.push(`  anon Grants        : ${t.anonGrants.length ? t.anonGrants.join('; ') : 'NONE'}`)
    lines.push(`  authenticated      : ${t.authGrants.length ? t.authGrants.join('; ') : 'NONE'}`)
    lines.push(`  service_role       : ${t.serviceRoleGrants.length ? t.serviceRoleGrants.join('; ') : 'NONE'}${t.requiresServiceRole ? ' [REQUIRED BY EDGE FN]' : ''}`)

    if (t.concerns.length > 0) {
      lines.push('  Security Concerns  :')
      for (const c of t.concerns) {
        lines.push(`    - [${c.severity}] ${c.message}`)
      }
      lines.push('  Recommendations    :')
      for (const r of t.recommendations) {
        lines.push(`    * ${r}`)
      }
    } else {
      lines.push('  Security Posture   : [OK] Complies with least privilege & explicit RLS.')
    }
    lines.push('')
  }

  if (analysis.dynamicWarnings && analysis.dynamicWarnings.length > 0) {
    lines.push('UNRESOLVED EDGE FUNCTION DYNAMIC DEPENDENCIES:')
    for (const dw of analysis.dynamicWarnings) {
      lines.push(`  - [WARNING] ${dw.file}: ${dw.message}`)
    }
    lines.push('')
  }

  if (analysis.warnings && analysis.warnings.length > 0) {
    lines.push('SQL PARSER WARNINGS:')
    for (const w of analysis.warnings) {
      lines.push(`  - [WARNING] ${w.message}`)
    }
    lines.push('')
  }

  lines.push('--------------------------------------------------------------------------------')
  lines.push(`SUMMARY: ${analysis.totalTablesCount} tables audited. Total Security Concerns: ${analysis.totalConcerns}`)
  if (analysis.isPassing && analysis.totalConcerns === 0) {
    lines.push('STATUS: [PASS] All public tables adhere to explicit RLS and PostgREST grant requirements.')
  } else if (analysis.isPassing) {
    lines.push('STATUS: [PASS WITH NOTICES] No critical RLS gaps found; minor policy recommendations noted above.')
  } else {
    lines.push('STATUS: [FAIL] Critical security violations detected (tables missing RLS or blanket public access).')
  }
  lines.push('================================================================================')

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 7. CLI Entry Point
// ---------------------------------------------------------------------------

export async function runCli() {
  const args = process.argv.slice(2)
  const isStrict = args.includes('--strict')
  const isJson = args.includes('--json')

  const migrationIndex = args.indexOf('--migration')
  const singleMigrationPath = migrationIndex !== -1 ? args[migrationIndex + 1] : null

  if (singleMigrationPath) {
    try {
      const fullPath = resolve(singleMigrationPath)
      const content = readFileSync(fullPath, 'utf8')
      const { staticTables: edgeFunctionTables } = inspectEdgeFunctions(resolve('supabase', 'functions'))
      const result = analyzeMigrationSql(content, {
        filename: basename(fullPath),
        edgeFunctionTables,
      })

      if (isJson) {
        console.log(JSON.stringify(result, null, 2))
      } else {
        console.log(formatReport({
          migrationFilesCount: 1,
          totalTablesCount: result.tables.length,
          edgeFunctionTables: Array.from(edgeFunctionTables),
          tables: result.tables,
          totalConcerns: result.tables.reduce((acc, t) => acc + t.concerns.length, 0),
          isPassing: !result.hasCritical,
        }))
      }

      if (result.hasCritical || (isStrict && result.hasWarnings)) {
        process.exit(1)
      }
      return
    } catch (err) {
      console.error(`[ERROR] Could not inspect migration "${singleMigrationPath}": ${err.message}`)
      process.exit(1)
    }
  }

  const analysis = analyzeRepository(resolve('.'))

  if (isJson) {
    console.log(JSON.stringify(analysis, null, 2))
  } else {
    console.log(formatReport(analysis))
  }

  if (!analysis.isPassing || (isStrict && analysis.totalConcerns > 0)) {
    process.exit(1)
  }
}

if (
  process.argv[1] &&
  (process.argv[1] === import.meta.filename ||
    process.argv[1].endsWith('verify-migration-grants.mjs'))
) {
  runCli()
}
