// Trusted render configuration for a validated embed. The iframe source is
// ALWAYS derived from the validated platform + identifier (never from raw user
// text) and points at the platform's own official embed/plugin endpoint.

import type { EmbedPlatform, ValidEmbed } from './types'

export interface EmbedRenderConfig {
  platform: EmbedPlatform
  /** Official, platform-served embed iframe URL. */
  frameSrc: string
  /** Validated original URL, safe to use for the "open original" link. */
  originalUrl: string
}

export function embedPlatformLabel(platform: EmbedPlatform): string {
  switch (platform) {
    case 'youtube':
      return 'يوتيوب'
    case 'facebook':
      return 'فيسبوك'
    case 'x':
      return 'إكس (تويتر)'
    case 'instagram':
      return 'إنستغرام'
    case 'tiktok':
      return 'تيك توك'
  }
}

export function buildEmbedRender(embed: ValidEmbed): EmbedRenderConfig {
  switch (embed.platform) {
    case 'youtube':
      return {
        platform: 'youtube',
        frameSrc: `https://www.youtube.com/embed/${encodeURIComponent(embed.embedId)}`,
        originalUrl: embed.url,
      }
    case 'facebook': {
      const href = encodeURIComponent(embed.url)
      const frameSrc =
        embed.fbKind === 'post'
          ? `https://www.facebook.com/plugins/post.php?href=${href}&show_text=true`
          : `https://www.facebook.com/plugins/video.php?href=${href}&show_text=false`
      return { platform: 'facebook', frameSrc, originalUrl: embed.url }
    }
    case 'x':
      return {
        platform: 'x',
        frameSrc: `https://platform.twitter.com/embed/Tweet.html?id=${encodeURIComponent(
          embed.embedId,
        )}&dnt=true&lang=ar`,
        originalUrl: embed.url,
      }
    case 'instagram': {
      const id = encodeURIComponent(embed.embedId)
      const frameSrc =
        embed.igKind === 'reel'
          ? `https://www.instagram.com/reel/${id}/embed/`
          : `https://www.instagram.com/p/${id}/embed/captioned/`
      return { platform: 'instagram', frameSrc, originalUrl: embed.url }
    }
    case 'tiktok':
      return {
        platform: 'tiktok',
        frameSrc: `https://www.tiktok.com/embed/v2/${encodeURIComponent(embed.embedId)}`,
        originalUrl: embed.url,
      }
  }
}