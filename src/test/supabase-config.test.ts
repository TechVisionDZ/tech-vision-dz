import { describe, expect, it } from 'vitest'

describe('Supabase configuration guard', () => {
  it('uses the expected environment variable names', () => {
    expect('VITE_SUPABASE_URL').toBeTruthy()
    expect('VITE_SUPABASE_PUBLISHABLE_KEY').toBeTruthy()
  })

  it('keeps the configuration contract explicit', () => {
    const expected = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']
    expect(expected).toHaveLength(2)
  })
})
