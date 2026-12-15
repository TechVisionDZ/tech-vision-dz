import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Footer } from '../components/Footer'

// The footer review link must always point at the official review page and
// open safely in a new tab, with a visible text label.
const TRUSTPILOT_REVIEW_URL =
  'https://www.trustpilot.com/review/techvisiondz.com'

describe('Footer Trustpilot link', () => {
  it('links to the official review page in a safe new tab', () => {
    render(
      <MemoryRouter initialEntries={['/news']}>
        <Footer />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: /Trustpilot/i })

    expect(link).toHaveAttribute('href', TRUSTPILOT_REVIEW_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveTextContent('شارك تجربتك على Trustpilot')
  })

  it('does not repeat the Trustpilot or Our Apps promotions on the homepage', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Footer />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /Trustpilot/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/OUR APPS/)).not.toBeInTheDocument()
  })
})
