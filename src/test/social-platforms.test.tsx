import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { SOCIAL_PLATFORMS } from '../admin/lib/adminQueries'
import { SocialIcon } from '../components/SocialIcon'
import type { SocialPlatform } from '../lib/supabase/types'
import threadsSvg from '../assets/icons/Threads.svg?raw'

const NEW_PLATFORMS: SocialPlatform[] = [
  'snapchat',
  'reddit',
  'vk',
  'okru',
  'weibo',
  'rednote',
  'imo',
  'bluesky',
  'linktree',
]

function latestPlatformConstraint(): Set<string> {
  const files = import.meta.glob('../../supabase/migrations/*.sql', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as unknown as Record<string, string>
  const ordered = Object.entries(files).sort(
    ([a], [b]) => Number.parseInt(a.split(/[\\/]/).pop() ?? '', 10) -
      Number.parseInt(b.split(/[\\/]/).pop() ?? '', 10),
  )
  const pattern =
    /constraint\s+social_links_platform_check\s+check\s*\(([\s\S]*?)\)/gi
  let lastBlock = ''
  for (const [, content] of ordered) {
    for (const match of content.matchAll(pattern)) {
      lastBlock = match[1]
    }
  }
  return new Set(
    [...lastBlock.matchAll(/'([^']+)'/g)].map((match) => match[1]),
  )
}

function iconMarkup(platform: SocialPlatform) {
  const { container } = render(<SocialIcon platform={platform} />)
  return {
    img: container.querySelector('img'),
    path: container.querySelector('svg path')?.getAttribute('d') ?? '',
  }
}

describe('social platform catalog', () => {
  it('exposes every requested platform exactly once', () => {
    const values = SOCIAL_PLATFORMS.map((platform) => platform.value)
    expect(new Set(values).size).toBe(values.length)

    for (const platform of NEW_PLATFORMS) {
      const entry = SOCIAL_PLATFORMS.find((item) => item.value === platform)
      expect(entry, `${platform} is missing from SOCIAL_PLATFORMS`).toBeDefined()
      expect(entry?.label.trim().length).toBeGreaterThan(0)
    }
  })

  it('matches the latest social_links platform check constraint', () => {
    const allowed = latestPlatformConstraint()
    const catalogued = new Set(SOCIAL_PLATFORMS.map((item) => item.value))

    expect(allowed.size).toBeGreaterThan(0)
    expect([...allowed].sort()).toEqual([...catalogued].sort())
  })

  it('renders a dedicated brand icon for every new platform', () => {
    const fallback = iconMarkup('unknown-platform' as SocialPlatform).path

    for (const platform of NEW_PLATFORMS) {
      const { img, path } = iconMarkup(platform)

      if (platform === 'imo') {
        expect(img, 'imo uses its full-colour brand asset').not.toBeNull()
        expect(img?.getAttribute('src')).toBeTruthy()
        continue
      }

      expect(path.length, `${platform} has no inline icon path`).toBeGreaterThan(
        20,
      )
      expect(path, `${platform} fell back to the generic icon`).not.toBe(
        fallback,
      )
    }
  })
})

describe('Threads icon', () => {
  const threadsAssetPath = threadsSvg.match(/ d="([^"]+)"/)?.[1]

  it('renders the official mark inline with the current theme colour', () => {
    expect(threadsAssetPath).toBeTruthy()

    const { container } = render(<SocialIcon platform="threads" />)
    const svg = container.querySelector('svg')

    expect(container.querySelector('img')).toBeNull()
    expect(svg?.getAttribute('fill')).toBe('currentColor')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 192 192')
    expect(container.querySelector('path')?.getAttribute('d')).toBe(
      threadsAssetPath,
    )
  })
})