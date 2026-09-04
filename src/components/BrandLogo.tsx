import { useEffect, useState } from 'react'

interface BrandLogoProps {
  siteName: string
  logoPath: string
  logoDarkPath: string
}

function resolveTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'light'
    ? 'light'
    : 'dark'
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

  return (
    <img
      className="brand__logo"
      src={`/${activeLogoPath.replace(/^\//, '')}`}
      alt={siteName}
      onError={() => setFailed(true)}
    />
  )
}
