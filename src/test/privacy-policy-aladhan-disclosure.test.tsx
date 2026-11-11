import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage'

function renderPolicy(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PrivacyPolicyPage />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
})

// The Aladhan integration sends a request from the visitor's browser with fixed
// application coordinates, so the policy has to say so plainly: what is sent,
// what is not (device location), and what the provider may see.
describe('Privacy policy — Aladhan disclosure', () => {
  it('discloses the integration, fixed coordinates and IP exposure in Arabic', () => {
    renderPolicy('/privacy-policy')
    const text = document.body.textContent ?? ''

    expect(text).toContain('Aladhan')
    expect(text).toContain('البليدة')
    expect(text).toMatch(/إحداثيات ثابتة/)
    expect(text).toMatch(/لا يقرأ موقعك الجغرافي/)
    expect(text).toContain('IP')
    expect(text).toMatch(/نوع المتصفح/)
    expect(text).toMatch(/مواقيت الصلاة/)
  })

  it('discloses the integration, fixed coordinates and IP exposure in English', () => {
    renderPolicy('/privacy-policy?lang=en')
    const text = document.body.textContent ?? ''

    expect(text).toContain('Aladhan')
    expect(text).toContain('Blida')
    expect(text).toMatch(/fixed\s+coordinates/)
    expect(text).toMatch(/never reads your device's location/)
    expect(text).toContain('IP address')
    expect(text).toMatch(/browser type/)
    expect(text).toMatch(/prayer times/)
  })

  it('does not claim that the provider receives no personal data', () => {
    const arabic = renderPolicy('/privacy-policy')
    const arabicText = document.body.textContent ?? ''
    arabic.unmount()

    const english = renderPolicy('/privacy-policy?lang=en')
    const englishText = document.body.textContent ?? ''
    english.unmount()

    expect(arabicText).not.toMatch(/لا يتلقى|لا يستقبل/)
    expect(englishText.toLowerCase()).not.toContain('no personal data')
  })
})
