import { afterEach, describe, expect, it } from 'vitest'
import { act } from '@testing-library/react'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderStaticH1, HOMEPAGE_H1_CLASS, SITE_NAME } from '../../scripts/generate-og.mjs'
import { PageTitle } from '../components/PageTitle.jsx'

// generate-og.mjs writes the static <h1> inside the #root container that
// main.tsx hands to createRoot(). This proves the running app still ends up with
// exactly ONE <h1>: React clears the container and renders its own heading. If
// this ever regressed, every prerendered page would ship two <h1> elements in
// the live DOM.
describe('static <h1> never duplicates the React <h1> at runtime', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('createRoot replaces the injected heading with the app PageTitle h1', async () => {
    // Reproduce byte-for-byte what the generator writes into dist/index.html.
    const generated = renderStaticH1(
      '<body>\n    <div id="root"></div>\n  </body>',
      SITE_NAME,
      HOMEPAGE_H1_CLASS,
    )
    const inner = generated.match(/<div id="root">([\s\S]*?)<\/div>/)
    expect(inner).not.toBeNull()

    document.body.innerHTML = `<div id="root">${inner[1]}</div>`
    // Before React runs: the crawler-visible heading.
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    expect(document.querySelector('h1').textContent).toBe(SITE_NAME)

    const container = document.getElementById('root')
    const root = createRoot(container)
    await act(async () => {
      root.render(createElement(PageTitle, { title: SITE_NAME, description: 'شعار الموقع' }))
    })

    // After React runs: still exactly one h1, now the React-owned one.
    const h1s = document.querySelectorAll('h1')
    expect(h1s).toHaveLength(1)
    expect(h1s[0].textContent).toBe(SITE_NAME)
    expect(h1s[0].getAttribute('data-seo-h1')).toBeNull()
    expect(document.querySelectorAll('[data-seo-h1]')).toHaveLength(0)

    await act(async () => {
      root.unmount()
    })
  })
})
