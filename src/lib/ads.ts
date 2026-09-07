export type AdPlacement = 'homepage' | 'article'

export interface AdPlacementConfig {
  enabled: boolean
  label: string
}

export interface AdsConfig {
  enabled: boolean
  placements: Record<AdPlacement, AdPlacementConfig>
}

function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback
  }
  return value === 'true' || value === '1'
}

// Provider-neutral advertisement configuration. Disabled by default; every ad
// is off until explicitly turned on via environment variables (VITE_ADS_*) or
// by editing this module. No provider IDs or scripts are hardcoded here.
export const adsConfig: AdsConfig = {
  enabled: envFlag(import.meta.env.VITE_ADS_ENABLED, false),
  placements: {
    homepage: {
      enabled: envFlag(import.meta.env.VITE_ADS_HOMEPAGE_ENABLED, false),
      label: 'إعلان',
    },
    article: {
      enabled: envFlag(import.meta.env.VITE_ADS_ARTICLE_ENABLED, false),
      label: 'إعلان',
    },
  },
}

export function isAdPlacementEnabled(placement: AdPlacement): boolean {
  if (!adsConfig.enabled) {
    return false
  }
  return adsConfig.placements[placement].enabled
}

export function getAdLabel(placement: AdPlacement): string {
  return adsConfig.placements[placement].label
}