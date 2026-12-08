export async function getVisitorCountryCode(): Promise<string | null> {
  try {
    const res = await fetch('/country', { credentials: 'same-origin' })
    if (!res.ok) return null
    const data = (await res.json()) as { country?: unknown }
    const c = typeof data.country === 'string' ? data.country.toUpperCase().trim() : ''
    return /^[A-Z]{2}$/.test(c) ? c : null
  } catch {
    return null
  }
}
