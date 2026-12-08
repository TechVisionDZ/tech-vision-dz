import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('app download/public access guards', () => {
  it('keeps app download public and gates only github release route', () => {
    const app = readFileSync(resolve(root(), 'src/App.tsx'), 'utf8')
    expect(app).toContain("path=\"/go/release/:appKey\"")
    expect(app).toContain("path=\"/go/d/:slug\"")
  })
  it('app page uses internal release gate link', () => {
    const page = readFileSync(resolve(root(), 'src/pages/AppPage.tsx'), 'utf8')
    expect(page).toContain('/go/release/tech-vision-dz-android')
    expect(page).toContain('recordAppDownload')
  })
  it('noor page uses internal release gate link', () => {
    const page = readFileSync(resolve(root(), 'src/pages/NoorPage.tsx'), 'utf8')
    expect(page).toContain('/go/release/noor-android')
    expect(page).toContain('recordAppDownload')
  })
})

function root() { return resolve(process.cwd()) }
