#!/usr/bin/env node
// Build-time generator for public/sources.json.
// Generates the sources manifest from src/data/technologySources.ts
// so it stays in sync with the canonical source data.

import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_PUBLIC = join(ROOT, 'public', 'sources.json')

// Try to import the TS module
const sourcesPath = pathToFileURL(join(ROOT, 'src', 'data', 'technologySources.ts')).href

function slugify(value) {
  if (!value || typeof value !== 'string') return ''
  // Try to get a stable slug
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function generateId(source, index) {
  // Try to generate deterministic id from URL domain or name
  try {
    const url = new URL(source.url)
    const hostname = url.hostname.replace(/^www\./, '')
    // Use first part of domain or full sanitized
    const domain = hostname.split('.')[0]
    if (domain && domain.length > 0) {
      return domain
    }
  } catch {}
  // Fallback to slugified name
  const slug = slugify(source.name)
  if (slug) return slug
  return `source-${index}`
}

async function main() {
  try {
    const mod = await import(sourcesPath)
    const { technologySources, sourceCategories } = mod

    if (!Array.isArray(technologySources)) {
      throw new Error('technologySources not found or not an array')
    }
    if (!Array.isArray(sourceCategories)) {
      throw new Error('sourceCategories not found or not an array')
    }

    // Track used ids to ensure uniqueness
    const usedIds = new Set()
    const sources = technologySources.map((source, index) => {
      let id = generateId(source, index)
      // Ensure uniqueness
      let finalId = id
      let counter = 1
      while (usedIds.has(finalId)) {
        finalId = `${id}-${counter}`
        counter++
      }
      usedIds.add(finalId)

      const entry = {
        id: finalId,
        name: source.name,
        url: source.url,
        categoryId: source.categoryId,
        order: index,
      }

      // Add descriptions - Arabic is available, English may not be
      if (source.description) {
        entry.descriptions = {
          ar: source.description,
        }
        // Only add en if it existed in some form - not present in current data
      }

      if (source.logoPath) {
        entry.logoPath = source.logoPath
      }
      if (source.logoBackground) {
        entry.logoBackground = source.logoBackground
      }

      return entry
    })

    const manifest = {
      schemaVersion: 1,
      lastUpdated: new Date().toISOString(),
      categories: sourceCategories.map((cat) => ({
        id: cat.id,
        title: cat.title,
        description: cat.description,
      })),
      sources,
    }

    mkdirSync(dirname(OUT_PUBLIC), { recursive: true })
    writeFileSync(OUT_PUBLIC, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
    console.log(`[sources] wrote ${OUT_PUBLIC} with ${sources.length} sources`)
  } catch (error) {
    console.error('[sources] Error generating sources.json:', error)
    process.exit(1)
  }
}

const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === join(process.argv[1])

if (isDirectRun || process.argv[1] && process.argv[1].includes('generate-sources')) {
  main()
}

export { generateId, slugify }
