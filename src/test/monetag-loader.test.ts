import { beforeEach, describe, expect, it } from 'vitest'
import { loadMonetagScript } from '../lib/monetag'

const monetagScriptId = 'monetag-in-page-push'

describe('Monetag script loader', () => {
  beforeEach(() => {
    document.getElementById(monetagScriptId)?.remove()
  })

  it('inserts the configured script once and keeps it in the document', () => {
    loadMonetagScript()

    const script = document.getElementById(monetagScriptId) as HTMLScriptElement
    expect(script).toBeInTheDocument()
    expect(script.parentElement).toBe(document.head)
    expect(script.dataset.zone).toBe('11928500')
    expect(script.src).toBe('https://nap5k.com/tag.min.js')

    loadMonetagScript()

    expect(document.querySelectorAll(`#${monetagScriptId}`)).toHaveLength(1)
    expect(document.getElementById(monetagScriptId)).toBe(script)
    expect(script.parentElement).toBe(document.head)
  })
})