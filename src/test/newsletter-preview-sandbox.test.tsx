/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CampaignPreview } from '../admin/components/CampaignPreview'

const MALICIOUS = [
  '<h1>مرحبا</h1>',
  '<img src="x" onerror="parent.document.title=\'pwned\'">',
  '<script>parent.localStorage.clear()</script>',
].join('')

describe('CampaignPreview', () => {
  it('renders the campaign inside a script-free, opaque-origin iframe', () => {
    render(<CampaignPreview html={MALICIOUS} />)

    const frame = screen.getByTitle('معاينة النشرة البريدية') as HTMLIFrameElement
    expect(frame.tagName).toBe('IFRAME')
    // `sandbox=""` is the strictest sandbox: no allow-scripts, no
    // allow-same-origin, no navigation, no forms.
    expect(frame.getAttribute('sandbox')).toBe('')
    expect(frame.getAttribute('srcdoc')).toBe(MALICIOUS)
  })

  it('never injects the campaign markup into the admin document', () => {
    const { container } = render(<CampaignPreview html={MALICIOUS} />)

    expect(container.querySelector('h1')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('is the only rendering path used by the campaign editor', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/admin/pages/AdminNewsletterCampaignEditorPage.tsx'),
      'utf8',
    )
    expect(source).not.toContain('dangerouslySetInnerHTML')
    expect(source).toContain('<CampaignPreview html={html} />')
  })
})
