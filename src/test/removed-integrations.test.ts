import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.css', '.html', '.json'])

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stats = statSync(full)
    if (stats.isDirectory()) walk(full, files)
    else if (TEXT_EXTENSIONS.has(entry.slice(entry.lastIndexOf('.')))) files.push(full)
  }
  return files
}

function shippedSources(): string[] {
  const files = walk(resolve(root, 'src')).filter(
    (file) => !/[\\/]src[\\/]test[\\/]/.test(file) && !file.endsWith('vendor-integration-cleanup.ts'),
  )
  files.push(...walk(resolve(root, 'public')).filter((file) => !file.endsWith('.xml')))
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
    expect(offendingFiles(/(?:clarity\.ms|window\.clarity|clarity\s*\(\s*['"])/i)).toEqual([])
    expect(offendingFiles(/monetag/i)).toEqual([])
    expect(offendingFiles(/5gvci/i)).toEqual([])
    expect(offendingFiles(/3nbf4/i)).toEqual([])
    expect(offendingFiles(/adsterra/i)).toEqual([])
    expect(offendingFiles(/nresystems/i)).toEqual([])
    expect(offendingFiles(/storageimagedisplay/i)).toEqual([])
    expect(offendingFiles(/webpushr/i)).toEqual([])
  })

  it('keeps removed vendor modules deleted', () => {
    for (const path of [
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
    const publicJs = walk(resolve(root, 'public')).filter((file) => file.endsWith('.js'))
    expect(publicJs).toEqual([])
  })

  it('registers no service worker anywhere in the app', () => {
    expect(offendingFiles(/serviceWorker\s*\.\s*register/)).toEqual([])
    expect(offendingFiles(/navigator\.serviceWorker\.register/)).toEqual([])
  })

  it('privacy-safe visit analytics uses no raw IP/fingerprint and only first-party RPC', () => {
    const visitor = readFileSync(resolve(root, 'src/lib/visitorId.ts'), 'utf8')
    expect(visitor).toContain('tvdz_visitor_id')
    expect(visitor).not.toMatch(/ip|fingerprint|userAgent/i)
    const tracker = readFileSync(resolve(root, 'src/components/SiteVisitTracker.tsx'), 'utf8')
    expect(tracker).toContain('recordSiteVisit')
  })

  it('keeps the privacy policy accurate about third-party scripts', () => {
    const policy = readFileSync(resolve(root, 'src/pages/PrivacyPolicyPage.tsx'), 'utf8')
    expect(policy).not.toMatch(/Clarity|Monetag|Adsterra/i)
    expect(policy).not.toMatch(/Google Fonts/)
  })
})
