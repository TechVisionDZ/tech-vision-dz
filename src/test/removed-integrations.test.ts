/// <reference types="node" />
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Regression guard for the Phase 9 hardening pass: the advertising, analytics
// and push integrations were permanently removed, and nothing may quietly
// reintroduce them. The checks read the shipped sources as text (the same
// convention the migration contract tests use), so an import or a dormant
// script tag cannot slip back in unnoticed.

const root = process.cwd()

const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.css', '.html', '.json'])

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stats = statSync(full)
    if (stats.isDirectory()) {
      walk(full, files)
    } else if (TEXT_EXTENSIONS.has(entry.slice(entry.lastIndexOf('.')))) {
      files.push(full)
    }
  }
  return files
}

/** Every shipped text file, excluding tests and the cleanup module itself. */
function shippedSources(): string[] {
  const files = walk(resolve(root, 'src')).filter(
    (file) =>
      !/[\\/]src[\\/]test[\\/]/.test(file) &&
      !file.endsWith('vendor-integration-cleanup.ts'),
  )
  files.push(
    ...walk(resolve(root, 'public')).filter((file) => !file.endsWith('.xml')),
  )
  files.push(resolve(root, 'index.html'))
  return files
}

function offendingFiles(pattern: RegExp): string[] {
  return shippedSources()
    .filter((file) => pattern.test(readFileSync(file, 'utf8')))
    .map((file) => relative(root, file))
}

describe('removed advertising and analytics integrations', () => {
  it('are not referenced by any shipped source file', () => {
    expect(
      offendingFiles(/(?:clarity\.ms|window\.clarity|clarity\s*\(\s*['"])/i),
    ).toEqual([])
    expect(offendingFiles(/monetag/i)).toEqual([])
    expect(offendingFiles(/5gvci/i)).toEqual([])
    expect(offendingFiles(/3nbf4/i)).toEqual([])
    expect(offendingFiles(/adsterra/i)).toEqual([])
    expect(offendingFiles(/nresystems/i)).toEqual([])
    expect(offendingFiles(/storageimagedisplay/i)).toEqual([])
    expect(offendingFiles(/webpushr/i)).toEqual([])
  })

  it('no longer ships their modules', () => {
    for (const path of [
      'src/lib/visitorId.ts',
      'src/lib/siteVisitTracker.ts',
      'src/lib/viewTracker.ts',
      'src/components/SiteVisitBeacon.tsx',
      'src/components/AdsterraNativeBanner.tsx',
      'src/components/AdsterraReferralBanner.tsx',
      'public/sw.js',
      'public/webpushr-sw.js',
    ]) {
      expect(existsSync(resolve(root, path)), `${path} must stay deleted`).toBe(false)
    }
  })

  it('serves no JavaScript file from public/, so no worker can be registered from it', () => {
    const publicJs = walk(resolve(root, 'public')).filter((file) =>
      file.endsWith('.js'),
    )
    expect(publicJs).toEqual([])
  })

  it('registers no service worker anywhere in the app', () => {
    // The only service-worker code left is the cleanup that unregisters the
    // vendor worker; nothing may call register().
    expect(offendingFiles(/serviceWorker\s*\.\s*register/)).toEqual([])
    expect(offendingFiles(/navigator\.serviceWorker\.register/)).toEqual([])
  })

  it('records no visit, article-view or country tracking from the browser', () => {
    expect(offendingFiles(/\.rpc\(\s*'record_site_visit'/)).toEqual([])
    expect(offendingFiles(/\.rpc\(\s*'increment_article_views'/)).toEqual([])
  })

  it('keeps the privacy policy accurate about third-party scripts', () => {
    const policy = readFileSync(resolve(root, 'src/pages/PrivacyPolicyPage.tsx'), 'utf8')
    expect(policy).not.toMatch(/Clarity|Monetag|Adsterra/i)
    expect(policy).toMatch(/لا يُحمَّل أي سكربت إعلاني أو تحليلي/)
    expect(policy).toMatch(/No third-party advertising or analytics script/)
    // Typography is self-hosted since Phase 10, so the policy must not list a
    // font provider as a third party the browser talks to.
    expect(policy).not.toMatch(/Google Fonts/)
  })
})
