#!/usr/bin/env node
// Build-time generator for REAL video preview frames.
//
// The published video articles are uploaded MP4 files, and several of them have
// no editorial cover. A branded placeholder is not a preview, so this script
// decodes an actual frame out of each published MP4 with FFmpeg, writes it as an
// optimised 16:9 JPEG into `public/media/video-thumbnails/`, and records the
// mapping (video object path -> poster URL) in
// `src/lib/video-thumbnails.generated.json`, which the listing cards read.
//
// Why local files instead of the Supabase `media` bucket:
//   * The bucket's INSERT policy is admin-only (RLS), and the site ships only the
//     publishable/anon key, so a build cannot upload posters there.
//   * Same-origin posters mean no third-party image request, no extra Supabase
//     egress and no CSP change for the cards.
//   * No schema change is needed: the association lives in the generated
//     manifest, keyed by the stable storage path of the video object.
//
// Frame choice: a candidate timestamp 1.5-8s in (plus a frame near the middle
// for very short clips). A frame is rejected when it is near-black (mean
// luminance) or flat (standard deviation), so intro fades and black slates are
// skipped; when no candidate passes, the most detailed one is used rather than
// nothing.
//
// Fail-open, like scripts/generate-sitemap.mjs: a missing FFmpeg binary, missing
// credentials or a network failure leaves the committed posters and manifest
// untouched and exits 0, so `npm run build` never fails because of this step.
//
// Usage:
//   npm run video:thumbnails               # generate what is missing
//   npm run video:thumbnails -- --force    # regenerate every poster
//   npm run video:thumbnails -- --check-ffmpeg  # assert FFmpeg is available

import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'public', 'media', 'video-thumbnails')
const OUT_URL_DIR = '/media/video-thumbnails'
const MANIFEST = join(ROOT, 'src', 'lib', 'video-thumbnails.generated.json')

const SOURCE_LANGUAGE = 'arq'

// 640x360 exactly matches the 16 / 9 card media box; `cover` crops the source
// frame instead of letterboxing it.
const POSTER_WIDTH = 640
const POSTER_HEIGHT = 360
const POSTER_QUALITY = 3

// Reject near-black and flat frames. A real product/tech frame is far above
// both values; a black slate or a fade-in measures close to 0 / 0.
const MIN_MEAN_LUMA = 24
const MIN_LUMA_STDDEV = 7

// Preference order, not chronological: the brief asks for a frame about 1-3s in,
// so those are tried first, then the rest of the clip.
const CANDIDATE_TIMES = [1.5, 2.5, 3, 4, 5, 8, 12, 0.8]

const FORCE = process.argv.includes('--force')
// CI uses this to prove the toolchain is present instead of silently falling
// back to the committed posters when FFmpeg cannot be resolved.
const CHECK_FFMPEG = process.argv.includes('--check-ffmpeg')

function readEnvValue(fileName, key) {
  const path = join(ROOT, fileName)
  if (!existsSync(path)) return null
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = readFileSync(path, 'utf8').match(
    new RegExp(`^${escaped}\\s*=\\s*(.+)$`, 'm'),
  )
  if (!match) return null
  return match[1].trim().replace(/^["']|["']$/g, '')
}

function resolveSupabase() {
  const url =
    process.env.VITE_SUPABASE_URL ||
    readEnvValue('.env.local', 'VITE_SUPABASE_URL') ||
    readEnvValue('.env', 'VITE_SUPABASE_URL')
  const key =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    readEnvValue('.env.local', 'VITE_SUPABASE_PUBLISHABLE_KEY') ||
    readEnvValue('.env', 'VITE_SUPABASE_PUBLISHABLE_KEY')
  if (!url || !key) return null
  return { url, key }
}

// FFmpeg comes from the pinned `ffmpeg-static` devDependency, so a plain
// `npm ci` provides the exact same binary locally and on CI. FFMPEG_PATH still
// wins for an explicit override, and a system FFmpeg on PATH is the last resort.
function bundledFfmpeg() {
  try {
    const require = createRequire(import.meta.url)
    const binary = require('ffmpeg-static')
    return typeof binary === 'string' && binary ? binary : null
  } catch {
    return null
  }
}

function resolveFfmpeg() {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  const candidates = [
    process.env.FFMPEG_PATH,
    bundledFfmpeg(),
    join(ROOT, 'node_modules', 'ffmpeg-static', exe),
    'ffmpeg',
  ].filter(Boolean)

  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['-version'], { encoding: 'utf8' })
    if (probe.status === 0 && (probe.stdout ?? '').includes('ffmpeg version')) {
      return candidate
    }
  }
  return null
}

function probeDuration(ffmpeg, file) {
  const result = spawnSync(ffmpeg, ['-hide_banner', '-i', file], {
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  })
  const match = (result.stderr ?? '').match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  if (!match) return null
  return (
    Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
  )
}

// Mean luminance + standard deviation of a single decoded frame, measured on a
// tiny 32x18 grayscale render (cheap to decode, enough to tell a black slate
// from real footage).
function sampleFrame(ffmpeg, file, time) {
  const result = spawnSync(
    ffmpeg,
    [
      '-v', 'error',
      '-ss', String(time),
      '-i', file,
      '-frames:v', '1',
      '-vf', 'scale=32:18',
      '-pix_fmt', 'gray',
      '-f', 'rawvideo',
      'pipe:1',
    ],
    { maxBuffer: 1024 * 1024 },
  )
  const pixels = result.stdout
  if (!pixels || pixels.length < 32) return null

  let sum = 0
  let sumSquares = 0
  let lit = 0
  for (const value of pixels) {
    sum += value
    sumSquares += value * value
    if (value >= 32) lit += 1
  }
  const count = pixels.length
  const mean = sum / count
  const variance = Math.max(0, sumSquares / count - mean * mean)
  return {
    mean,
    stddev: Math.sqrt(variance),
    // Share of the frame that is actually lit. A dark teaser still beats a
    // loading bar because the subject covers far more pixels than the bar.
    litFraction: lit / count,
  }
}

// Fixed early timestamps plus an even grid across the whole clip. Promo videos
// often open on a logo or a loader animation and only show the product later, so
// sampling the entire timeline is what finds a representative frame.
function candidateTimes(duration) {
  if (duration === null || !Number.isFinite(duration) || duration <= 0) {
    return CANDIDATE_TIMES
  }
  const steps = Math.min(10, Math.max(3, Math.round(duration)))
  const grid = Array.from({ length: steps }, (_, index) =>
    Number(((duration * (index + 1)) / (steps + 1)).toFixed(2)),
  )
  const preferred = CANDIDATE_TIMES.filter((time) => time < duration - 0.2)
  const times = []
  for (const time of [...preferred, ...grid]) {
    if (!times.includes(time)) times.push(time)
  }
  return times.slice(0, 14)
}

// First representative frame that is neither black nor flat; otherwise the
// most detailed candidate, so a video always yields a frame if one decodes.
function chooseFrame(ffmpeg, file) {
  const duration = probeDuration(ffmpeg, file)
  const times = candidateTimes(duration)
  let bestFallback = null

  for (const time of times) {
    const stats = sampleFrame(ffmpeg, file, time)
    if (!stats) continue
    if (stats.mean >= MIN_MEAN_LUMA && stats.stddev >= MIN_LUMA_STDDEV) {
      return { time, stats }
    }
    // When every candidate is dark (a teaser cut on black, for example), the
    // most representative frame is the one whose subject covers the most area.
    const score = stats.litFraction * 100 + stats.stddev
    if (!bestFallback || score > bestFallback.score) {
      bestFallback = { time, stats, score }
    }
  }

  return bestFallback
}

function writePoster(ffmpeg, videoFile, time, outFile) {
  const filter =
    `scale=${POSTER_WIDTH}:${POSTER_HEIGHT}:force_original_aspect_ratio=increase,` +
    `crop=${POSTER_WIDTH}:${POSTER_HEIGHT},format=yuvj420p`
  const result = spawnSync(
    ffmpeg,
    [
      '-v', 'error',
      '-y',
      '-ss', String(time),
      '-i', videoFile,
      '-frames:v', '1',
      '-an',
      '-map_metadata', '-1',
      '-vf', filter,
      '-q:v', String(POSTER_QUALITY),
      '-f', 'image2',
      outFile,
    ],
    { maxBuffer: 8 * 1024 * 1024 },
  )
  if (result.status !== 0 || !existsSync(outFile)) return false
  return statSync(outFile).size > 1024
}

async function download(url, outFile) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  writeFileSync(outFile, Buffer.from(await response.arrayBuffer()))
}

function posterSlug(slug, storagePath) {
  const safe = String(slug ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
  if (safe) return safe
  const base = String(storagePath).split('/').pop() ?? 'video'
  return base.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9-]+/g, '-')
}

async function loadVideoArticles(supabase) {
  const { data, error } = await supabase
    .from('articles')
    .select(
      `id, video_url,
       article_translations ( language_code, slug, status ),
       article_media ( role, media ( storage_path, bucket ) )`,
    )
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(1000)

  if (error) throw new Error(error.message)

  const videos = []
  for (const row of data ?? []) {
    if (row.video_url?.trim()) continue // provider embed, not an MP4
    const media = (row.article_media ?? []).find((link) => link.role === 'video')
    if (!media?.media?.storage_path || !media.media.bucket) continue
    const translation =
      (row.article_translations ?? []).find(
        (t) => t.language_code === SOURCE_LANGUAGE && t.status === 'completed',
      ) ?? (row.article_translations ?? [])[0]
    if (!translation?.slug) continue
    videos.push({
      id: row.id,
      slug: translation.slug,
      bucket: media.media.bucket,
      storagePath: media.media.storage_path,
    })
  }
  return videos
}

function readManifest() {
  if (!existsSync(MANIFEST)) return { posters: {} }
  try {
    const parsed = JSON.parse(readFileSync(MANIFEST, 'utf8'))
    return { posters: parsed.posters ?? {} }
  } catch {
    return { posters: {} }
  }
}

function writeManifest(posters) {
  const sorted = Object.fromEntries(
    Object.entries(posters).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  )
  const content = `${JSON.stringify({ posters: sorted }, null, 2)}\n`
  if (existsSync(MANIFEST) && readFileSync(MANIFEST, 'utf8') === content) {
    return false
  }
  mkdirSync(dirname(MANIFEST), { recursive: true })
  writeFileSync(MANIFEST, content, 'utf8')
  return true
}

function removeOrphans(posters) {
  if (!existsSync(OUT_DIR)) return
  const keep = new Set(
    Object.values(posters).map((url) => url.split('/').pop()),
  )
  for (const name of readdirSync(OUT_DIR)) {
    if (!keep.has(name)) {
      rmSync(join(OUT_DIR, name), { force: true })
    }
  }
}

async function main() {
  if (CHECK_FFMPEG) {
    const ffmpeg = resolveFfmpeg()
    if (!ffmpeg) {
      console.error(
        '[video-thumbnails] FFmpeg not found. Run `npm ci` (it installs the ' +
          'pinned ffmpeg-static devDependency), or set FFMPEG_PATH.',
      )
      process.exitCode = 1
      return
    }
    const version = spawnSync(ffmpeg, ['-version'], { encoding: 'utf8' }).stdout ?? ''
    console.log(
      `[video-thumbnails] FFmpeg OK: ${version.split('\n')[0].trim()} (${ffmpeg})`,
    )
    return
  }

  const credentials = resolveSupabase()
  if (!credentials) {
    console.warn(
      '[video-thumbnails] Supabase credentials missing; keeping the committed posters.',
    )
    return
  }

  const ffmpeg = resolveFfmpeg()
  if (!ffmpeg) {
    console.warn(
      '[video-thumbnails] FFmpeg not found (set FFMPEG_PATH or install ffmpeg); ' +
        'keeping the committed posters.',
    )
    return
  }

  const supabase = createClient(credentials.url, credentials.key)
  let videos
  try {
    videos = await loadVideoArticles(supabase)
  } catch (error) {
    console.warn(
      `[video-thumbnails] could not read published videos (${error.message}); ` +
        'keeping the committed posters.',
    )
    return
  }

  if (videos.length === 0) {
    console.log('[video-thumbnails] no published uploaded videos.')
    return
  }

  mkdirSync(OUT_DIR, { recursive: true })
  const previous = readManifest().posters
  const posters = {}
  const tmpDir = join(ROOT, '.video-thumbnails-tmp')
  mkdirSync(tmpDir, { recursive: true })

  let generated = 0
  let cached = 0
  let failed = 0

  for (const video of videos) {
    const fileName = `${posterSlug(video.slug, video.storagePath)}.jpg`
    const outFile = join(OUT_DIR, fileName)
    const posterUrl = `${OUT_URL_DIR}/${fileName}`

    if (!FORCE && existsSync(outFile) && statSync(outFile).size > 1024) {
      posters[video.storagePath] = posterUrl
      cached += 1
      continue
    }

    const videoFile = join(tmpDir, `${video.id}.mp4`)
    try {
      const publicUrl = `${credentials.url}/storage/v1/object/public/${video.bucket}/${video.storagePath}`
      await download(publicUrl, videoFile)
      const frame = chooseFrame(ffmpeg, videoFile)
      if (!frame) {
        throw new Error('no decodable frame')
      }
      if (!writePoster(ffmpeg, videoFile, frame.time, outFile)) {
        throw new Error('frame encoding failed')
      }
      posters[video.storagePath] = posterUrl
      generated += 1
      const size = Math.round(statSync(outFile).size / 1024)
      console.log(
        `[video-thumbnails] ${video.slug}: frame at ${frame.time}s ` +
          `(luma ${frame.stats.mean.toFixed(1)}, detail ${frame.stats.stddev.toFixed(1)}) -> ${fileName} (${size} KB)`,
      )
    } catch (error) {
      // Keep a previously generated poster for the same video if there is one.
      if (previous[video.storagePath] && existsSync(join(ROOT, 'public', previous[video.storagePath]))) {
        posters[video.storagePath] = previous[video.storagePath]
        cached += 1
      } else {
        failed += 1
      }
      console.warn(`[video-thumbnails] ${video.slug}: ${error.message}`)
    } finally {
      rmSync(videoFile, { force: true })
    }
  }

  rmSync(tmpDir, { recursive: true, force: true })
  const manifestChanged = writeManifest(posters)
  removeOrphans(posters)

  console.log(
    `[video-thumbnails] ${generated} generated, ${cached} reused, ${failed} failed; ` +
      `manifest ${manifestChanged ? 'updated' : 'unchanged'} (${Object.keys(posters).length} video(s)).`,
  )
}

await main()
