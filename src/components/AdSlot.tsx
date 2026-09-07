import { getAdLabel, isAdPlacementEnabled } from '../lib/ads'
import type { AdPlacement } from '../lib/ads'

interface AdSlotProps {
  placement: AdPlacement
  className?: string
}

export function AdSlot({ placement, className = '' }: AdSlotProps) {
  if (!isAdPlacementEnabled(placement)) {
    return null
  }

  const label = getAdLabel(placement)

  return (
    <aside
      className={`ad-slot ad-slot--${placement} ${className}`.trim()}
      aria-label={label}
    >
      <span className="ad-slot__label">{label}</span>
      <div className="ad-slot__content" />
    </aside>
  )
}