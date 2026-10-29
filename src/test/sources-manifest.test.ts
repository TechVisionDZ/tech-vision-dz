import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { sourceCategories, technologySources, type SourceCategory } from '../data/technologySources'

describe('sources manifest', () => {
  it('generates a valid sources.json in public/ with all canonical sources', () => {
    const manifestPath = resolve(process.cwd(), 'public', 'sources.json')
    const raw = readFileSync(manifestPath, 'utf8')
    const manifest = JSON.parse(raw)

    expect(manifest.schemaVersion).toBe(1)
    expect(typeof manifest.lastUpdated).toBe('string')
    expect(new Date(manifest.lastUpdated).toString()).not.toBe('Invalid Date')

    expect(Array.isArray(manifest.categories)).toBe(true)
    expect(manifest.categories).toHaveLength(sourceCategories.length)
    for (const category of sourceCategories) {
      expect(manifest.categories.find((c: SourceCategory) => c.id === category.id)).toEqual(
        expect.objectContaining({
          id: category.id,
          title: category.title,
          description: category.description,
        }),
      )
    }

    expect(Array.isArray(manifest.sources)).toBe(true)
    expect(manifest.sources).toHaveLength(technologySources.length)

    const ids = manifest.sources.map((s: { id: string }) => s.id)
    expect(new Set(ids).size).toBe(ids.length)

    for (let i = 0; i < technologySources.length; i++) {
      const source = technologySources[i]
      const entry = manifest.sources[i]
      expect(entry.name).toBe(source.name)
      expect(entry.url).toBe(source.url)
      expect(entry.categoryId).toBe(source.categoryId)
      if (source.logoPath) {
        expect(entry.logoPath).toBe(source.logoPath)
      }
      if (source.logoBackground) {
        expect(entry.logoBackground).toBe(source.logoBackground)
      }
      expect(typeof entry.id).toBe('string')
      expect(entry.id.length).toBeGreaterThan(0)
      // URL and paths must match canonical data
      expect(entry.url).toMatch(/^https:\/\//)
    }
  })
})
