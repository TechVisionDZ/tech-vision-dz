import { useEffect, useState } from 'react'

interface BrandLogoProps {
  siteName: string
  logoPath: string
  logoDarkPath: string
}

// Displayed width of `.brand__logo` (height 2.25rem at the wordmark's 1023:522
// ratio) and the 1x/2x/3x derivatives generated from the same artwork.
const LOGO_WIDTH = 71
const LOGO_HEIGHT = 36
const LOGO_WIDTHS = [71, 141, 212] as const

function resolveTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'light'
    ? 'light'
    : 'dark'
}

// Only the bundled brand artwork has generated derivatives. A logo uploaded
// through settings is an arbitrary URL, so it keeps the plain `src` path.
function logoSrcSet(path: string): string | undefined {
  const match = /^\/?images\/(logo|logo-dark)\.png$/.exec(path)
  if (!match) {
    return undefined
  }
  const base = match[1]
  return LOGO_WIDTHS.map((width) => `/images/${base}-${width}.webp ${width}w`).join(
    ', ',
  )
}

export function BrandLogo({
  siteName,
  logoPath,
  logoDarkPath,
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false)
  const [theme, setTheme] = useState(resolveTheme)

  useEffect(() => {
    let active = true
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'data-theme'
        ) {
          if (active) setTheme(resolveTheme())
          return
        }
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    return () => {
      active = false
      observer.disconnect()
    }
  }, [])

  if (failed) {
    return <span className="brand__mark">{siteName.slice(0, 1)}</span>
  }

  const activeLogoPath =
    theme === 'light' ? logoPath : logoDarkPath || logoPath
  const srcSet = logoSrcSet(activeLogoPath)

  return (
    <img
      className="brand__logo"
      src={`/${activeLogoPath.replace(/^\//, '')}`}
      srcSet={srcSet}
      sizes={srcSet ? `${LOGO_WIDTH}px` : undefined}
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      alt={siteName}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
