import { describe, expect, it } from 'vitest'
import {
  parseArticleLines,
  parseEmbedLine,
  parseEmbedUrl,
  serializeEmbedLine,
} from '../lib/embeds/parse'

describe('parseEmbedUrl — supported platforms', () => {
  it('detects YouTube watch URLs', () => {
    const embed = parseEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(embed?.platform).toBe('youtube')
    expect(embed?.embedId).toBe('dQw4w9WgXcQ')
  })

  it('detects YouTube youtu.be short URLs', () => {
    const embed = parseEmbedUrl('https://youtu.be/dQw4w9WgXcQ')
    expect(embed?.platform).toBe('youtube')
    expect(embed?.embedId).toBe('dQw4w9WgXcQ')
  })

  it('detects YouTube short URLs', () => {
    const embed = parseEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')
    expect(embed?.platform).toBe('youtube')
    expect(embed?.embedId).toBe('dQw4w9WgXcQ')
  })

  it('accepts YouTube query strings and trailers', () => {
    const embed = parseEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=42')
    expect(embed?.embedId).toBe('dQw4w9WgXcQ')
  })

  it('detects Facebook post URLs', () => {
    const embed = parseEmbedUrl(
      'https://www.facebook.com/techvisiondz/posts/123456789',
    )
    expect(embed?.platform).toBe('facebook')
    if (embed?.platform === 'facebook') {
      expect(embed.fbKind).toBe('post')
      expect(embed.embedId).toBe('123456789')
    } else {
      expect.unreachable('expected a facebook embed')
    }
  })

  it('detects Facebook video URLs', () => {
    const embed = parseEmbedUrl(
      'https://www.facebook.com/techvisiondz/videos/123456789',
    )
    expect(embed?.platform).toBe('facebook')
    if (embed?.platform === 'facebook') {
      expect(embed.fbKind).toBe('video')
    } else {
      expect.unreachable('expected a facebook embed')
    }
  })

  it('detects Facebook reel URLs', () => {
    const embed = parseEmbedUrl('https://www.facebook.com/techvisiondz/reel/123456789')
    expect(embed?.platform).toBe('facebook')
    if (embed?.platform === 'facebook') {
      expect(embed.fbKind).toBe('reel')
    } else {
      expect.unreachable('expected a facebook embed')
    }
  })

  it('detects Facebook permalink URLs', () => {
    const embed = parseEmbedUrl(
      'https://www.facebook.com/permalink.php?story_fbid=123456789&id=987654321',
    )
    expect(embed?.platform).toBe('facebook')
    if (embed?.platform === 'facebook') {
      expect(embed.fbKind).toBe('post')
      expect(embed.embedId).toBe('123456789')
    } else {
      expect.unreachable('expected a facebook embed')
    }
  })

  it('detects X (twitter.com) status URLs', () => {
    const embed = parseEmbedUrl(
      'https://twitter.com/techvisiondz/status/1234567890123456789',
    )
    expect(embed?.platform).toBe('x')
    expect(embed?.embedId).toBe('1234567890123456789')
  })

  it('detects X (x.com) status URLs', () => {
    const embed = parseEmbedUrl(
      'https://x.com/techvisiondz/status/1234567890123456789',
    )
    expect(embed?.platform).toBe('x')
    expect(embed?.embedId).toBe('1234567890123456789')
  })

  it('detects Instagram post URLs', () => {
    const embed = parseEmbedUrl('https://www.instagram.com/p/AbCdEfGhIjK/')
    expect(embed?.platform).toBe('instagram')
    if (embed?.platform === 'instagram') {
      expect(embed.igKind).toBe('post')
      expect(embed.embedId).toBe('AbCdEfGhIjK')
    } else {
      expect.unreachable('expected an instagram embed')
    }
  })

  it('detects Instagram reel URLs', () => {
    const embed = parseEmbedUrl('https://www.instagram.com/reel/AbCdEfGhIjK/')
    expect(embed?.platform).toBe('instagram')
    if (embed?.platform === 'instagram') {
      expect(embed.igKind).toBe('reel')
    } else {
      expect.unreachable('expected an instagram embed')
    }
  })

  it('detects TikTok video URLs', () => {
    const embed = parseEmbedUrl(
      'https://www.tiktok.com/@techvisiondz/video/7123456789012345678',
    )
    expect(embed?.platform).toBe('tiktok')
    expect(embed?.embedId).toBe('7123456789012345678')
  })

  it('trims surrounding whitespace', () => {
    const embed = parseEmbedUrl('  https://youtu.be/dQw4w9WgXcQ  ')
    expect(embed?.embedId).toBe('dQw4w9WgXcQ')
  })
})

describe('parseEmbedUrl — malicious and unsupported input', () => {
  const invalid = [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://evil-example.com/hello',
    'https://www.youtube.com.attacker.example/watch?v=dQw4w9WgXcQ',
    'random text',
    'https://',
    'watch?v=dQw4w9WgXcQ',
    'https://youtu.be/',
    'https://www.youtube.com/watch',
    'https://www.youtube.com/watch?v=',
    'https://www.youtube.com/watch?v=ab', // id too short
    'https://youtu.be/dQw4w9WgXcQ/extra',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ/extra',
    'https://x.com/user', // not a status URL
    'https://x.com/user/status/notanumber',
    'https://twitter.com/user/status/123"><iframe src="https://evil.example">',
    'https://www.instagram.com/p/ab/', // shortcode too short
    'https://www.instagram.com/photos/AbCdEfGhIjK/', // wrong path
    'https://www.tiktok.com/@user/video/12345', // id too short
    'https://www.tiktok.com/video/7123456789012345678', // missing @username
    'https://www.facebook.com/user/post/123456789', // wrong kind
    'https://www.facebook.com/user/posts/123', // id too short
    'https://www.facebook.com/', // no content
    'https://www.facebook.com/permalink.php?story_fbid=123456789',
    'https://www.youtube.com/watch?v=<img/src=1 onerror=alert(1)>',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ"><script>alert(1)</script>',
    'https://attacker@youtube.com/watch?v=dQw4w9WgXcQ', // userinfo
    'HTTPS://www.youtube.co.uk/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ',
    'https://tiktok.com/@a/video/7123456789012345678/extra',
  ]

  for (const input of invalid) {
    it(`rejects ${JSON.stringify(input)}`, () => {
      expect(parseEmbedUrl(input)).toBeNull()
    })
  }
})

describe('serializeEmbedLine / parseEmbedLine', () => {
  it('round-trips a YouTube embed', () => {
    const embed = parseEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(embed).not.toBeNull()
    const line = serializeEmbedLine(embed!)
    const reread = parseEmbedLine(line)
    expect(reread?.platform).toBe('youtube')
    expect(reread?.embedId).toBe('dQw4w9WgXcQ')
  })

  it('round-trips a Facebook embed preserving its kind', () => {
    const embed = parseEmbedUrl('https://www.facebook.com/x/videos/123456789')
    expect(embed).not.toBeNull()
    const reread = parseEmbedLine(serializeEmbedLine(embed!))
    if (embed?.platform === 'facebook' && reread?.platform === 'facebook') {
      expect(reread.fbKind).toBe(embed.fbKind)
    } else {
      expect.unreachable('expected facebook embeds')
    }
  })

  it('round-trips an Instagram reel', () => {
    const embed = parseEmbedUrl('https://www.instagram.com/reel/AbCdEfGhIjK/')
    expect(embed).not.toBeNull()
    const reread = parseEmbedLine(serializeEmbedLine(embed!))
    if (embed?.platform === 'instagram' && reread?.platform === 'instagram') {
      expect(reread.igKind).toBe('reel')
    } else {
      expect.unreachable('expected instagram embeds')
    }
  })

  it('rejects non-embed JSON lines', () => {
    expect(parseEmbedLine('{"type":"text","platform":"youtube","url":"https://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}')).toBeNull()
  })

  it('never trusts a stored marker without re-validating the URL', () => {
    const marker = '{"type":"embed","platform":"youtube","url":"http://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}'
    expect(parseEmbedLine(marker)).toBeNull()
  })

  it('rejects a marker whose embedId does not match the URL', () => {
    const marker = '{"type":"embed","platform":"youtube","url":"https://youtu.be/dQw4w9WgXcQ","embedId":"OtherId123456"}'
    expect(parseEmbedLine(marker)).toBeNull()
  })

  it('rejects a marker whose platform does not match the URL', () => {
    const marker = '{"type":"embed","platform":"instagram","url":"https://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}'
    expect(parseEmbedLine(marker)).toBeNull()
  })

  it('rejects plain paragraphs and empty lines', () => {
    expect(parseEmbedLine('فقرة عادية')).toBeNull()
    expect(parseEmbedLine('   ')).toBeNull()
  })
})

describe('parseArticleLines', () => {
  it('splits a body into paragraphs and embeds', () => {
    const embed = parseEmbedUrl('https://youtu.be/dQw4w9WgXcQ')!
    const marker = serializeEmbedLine(embed)
    const blocks = parseArticleLines(['فقرة أولى', marker, 'فقرة ثانية'])
    expect(blocks).toHaveLength(3)
    expect(blocks[0]).toEqual({ type: 'paragraph', text: 'فقرة أولى' })
    expect(blocks[1].type).toBe('embed')
    expect(blocks[2]).toEqual({ type: 'paragraph', text: 'فقرة ثانية' })
  })

  it('treats an invalid marker as plain text', () => {
    const blocks = parseArticleLines([
      '{"type":"embed","platform":"youtube","url":"http://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}',
    ])
    expect(blocks[0].type).toBe('paragraph')
  })
})