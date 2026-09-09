// Typed representation of a validated, safe external embed. Only these shapes
// may ever flow into the render layer; everything is produced by the strict
// parser in `parse.ts` from a raw administrator URL and re-validated every time
// a stored marker line is read back.

export type EmbedPlatform = 'youtube' | 'facebook' | 'x' | 'instagram' | 'tiktok'

export type FacebookEmbedKind = 'post' | 'video' | 'reel'
export type InstagramEmbedKind = 'post' | 'reel'

export interface YoutubeEmbed {
  type: 'embed'
  platform: 'youtube'
  url: string
  embedId: string
}

export interface FacebookEmbed {
  type: 'embed'
  platform: 'facebook'
  url: string
  embedId: string
  fbKind: FacebookEmbedKind
}

export interface XEmbed {
  type: 'embed'
  platform: 'x'
  url: string
  embedId: string
}

export interface InstagramEmbed {
  type: 'embed'
  platform: 'instagram'
  url: string
  embedId: string
  igKind: InstagramEmbedKind
}

export interface TiktokEmbed {
  type: 'embed'
  platform: 'tiktok'
  url: string
  embedId: string
}

export type ValidEmbed =
  | YoutubeEmbed
  | FacebookEmbed
  | XEmbed
  | InstagramEmbed
  | TiktokEmbed

// A parsed article-body line: either a plain paragraph or a validated embed.
export type ArticleContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'embed'; embed: ValidEmbed }