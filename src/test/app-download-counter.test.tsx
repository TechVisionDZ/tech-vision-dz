import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { AppPage } from '../pages/AppPage'

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage download counter removal', () => {
  it('renders no download total or loading placeholder', () => {
    render(<AppPage />)
    expect(document.querySelector('.app-hero__download-count')).toBeNull()
    expect(document.body.textContent).not.toContain('1,248')
    expect(document.body.textContent).not.toContain('…')
  })
})
