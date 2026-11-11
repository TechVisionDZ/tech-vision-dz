import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

function getInitialTheme(): Theme {
  // The pre-paint bootstrap in index.html already resolved and applied the
  // theme. Adopt that value so React's first render agrees with the pixels that
  // are already on screen instead of re-deciding (and re-flashing) in effect.
  const applied = document.documentElement.getAttribute('data-theme')
  if (applied === 'light' || applied === 'dark') return applied
  const stored = localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
    const favicon = document.querySelector<HTMLLinkElement>('#site-favicon')
    if (favicon) {
      favicon.href = theme === 'dark' ? '/favicon-dark.png' : '/favicon.png'
    }
  }, [theme])

  function toggleTheme() {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'))
  }

  return { theme, toggleTheme }
}
