import { useState } from 'react'

interface BrandLogoProps {
  siteName: string
  logoPath: string
  logoDarkPath: string
}

export function BrandLogo({
  siteName,
  logoPath,
  logoDarkPath,
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return <span className="brand__mark">{siteName.slice(0, 1)}</span>
  }

  return (
    <>
      <img
        className="brand__logo brand__logo--light"
        src={`/${logoPath.replace(/^\//, '')}`}
        alt={siteName}
        onError={() => setFailed(true)}
      />
      <img
        className="brand__logo brand__logo--dark"
        src={`/${logoDarkPath.replace(/^\//, '')}`}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(true)}
      />
    </>
  )
}
