import { ref, type Ref, watch } from 'vue'

import { useUserAuthStore } from '@/stores/user-auth'
import {
  COVER_LOAD_TIMEOUT_MS,
  getMonogramStyle,
  isExternalObjectStorageUrl,
  isPresignedUrl,
} from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

export interface AlbumColorPalette {
  dark: string
  dominant: string
  gradient: string
  light: string
  muted: string
  vibrant: string
}

const CACHE_STORAGE_KEY = 'muse_album_colors_v1'
const MAX_PERSISTED_ENTRIES = 60

const defaultPalette: AlbumColorPalette = {
  dark: '#0a0a0a',
  dominant: '#1a1a2e',
  gradient: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #121212 100%)',
  light: '#404060',
  muted: '#1a1a2e',
  vibrant: '#2dd4bf',
}

function buildDeterministicPalette(seed?: null | string): AlbumColorPalette {
  if (!seed) return { ...defaultPalette }
  const { accent } = getMonogramStyle(seed)
  return {
    dark: '#0a0c12',
    dominant: '#131620',
    gradient: `linear-gradient(135deg, #0a0c12 0%, #131620 52%, ${accent}33 100%)`,
    light: '#3a4258',
    muted: '#161923',
    vibrant: accent,
  }
}

/**
 * Module-level palette cache shared across all components.
 * Hydrated from sessionStorage so palettes survive page refreshes with zero green flash.
 */
const paletteCache = new Map<string, AlbumColorPalette>()
const failedUrls = new Map<string, number>()
const FAILED_RETRY_MS = 30_000
const inFlightExtractions = new Map<string, Promise<AlbumColorPalette | null>>()

function loadPersistedCache() {
  if (typeof window === 'undefined') return
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, AlbumColorPalette>
    if (!parsed || typeof parsed !== 'object') return
    for (const [key, val] of Object.entries(parsed)) {
      if (val && typeof val.vibrant === 'string' && typeof val.dominant === 'string') {
        paletteCache.set(key, val)
      }
    }
  } catch {
    // Ignore corrupt or unavailable sessionStorage
  }
}

function persistCache() {
  if (typeof window === 'undefined') return
  try {
    const entries = [...paletteCache.entries()].slice(-MAX_PERSISTED_ENTRIES)
    const obj: Record<string, AlbumColorPalette> = {}
    for (const [k, v] of entries) obj[k] = v
    sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj))
  } catch {
    // Ignore quota or unavailable sessionStorage
  }
}

loadPersistedCache()

function extractPalette(imageData: ImageData): AlbumColorPalette {
  const pixels = imageData.data
  const colorBuckets = new Map<string, number>()
  const step = 4

  for (let i = 0; i < pixels.length; i += step * 4) {
    const r = pixels[i]!
    const g = pixels[i + 1]!
    const b = pixels[i + 2]!
    const a = pixels[i + 3]!
    if (a < 128) continue
    const key = `${Math.round(r / 16) * 16},${Math.round(g / 16) * 16},${Math.round(b / 16) * 16}`
    colorBuckets.set(key, (colorBuckets.get(key) || 0) + 1)
  }

  const sorted = [...colorBuckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([key]) => {
      const [r, g, b] = key.split(',').map(Number)
      return { b: b!, g: g!, r: r! }
    })

  if (sorted.length === 0) {
    return { ...defaultPalette }
  }

  const dominant = sorted[0]!

  // Prefer saturated, vibrant hues (matches Android Palette behavior instead of picking dark/gray pixels)
  let vibrantRaw = dominant
  let bestScore = -1
  for (const c of sorted) {
    const max = Math.max(c.r, c.g, c.b)
    const min = Math.min(c.r, c.g, c.b)
    const sat = max === 0 ? 0 : (max - min) / max
    const luma = (c.r * 299 + c.g * 587 + c.b * 114) / 1000
    // Penalize near-black and near-white pixels
    const lumaWeight = luma < 28 || luma > 238 ? 0.15 : 1
    const score = (sat * 1.6 + (max - min) / 255) * lumaWeight
    if (score > bestScore && max - min > 24) {
      bestScore = score
      vibrantRaw = c
    }
  }

  // Gently lift very dark vibrant colors so play controls always stay legible on obsidian
  const maxChannel = Math.max(vibrantRaw.r, vibrantRaw.g, vibrantRaw.b, 1)
  const liftScale = maxChannel < 165 ? 185 / maxChannel : 1
  const vibrant = {
    b: Math.min(255, Math.round(vibrantRaw.b * liftScale)),
    g: Math.min(255, Math.round(vibrantRaw.g * liftScale)),
    r: Math.min(255, Math.round(vibrantRaw.r * liftScale)),
  }

  const dark = sorted.reduce((acc, c) => (c.r + c.g + c.b < acc.r + acc.g + acc.b ? c : acc))
  const light = sorted.reduce((acc, c) => (c.r + c.g + c.b > acc.r + acc.g + acc.b ? c : acc))
  const muted = sorted.length > 2 ? sorted[2]! : dominant

  const gradient = `linear-gradient(135deg, ${rgbToHex(dark.r, dark.g, dark.b)} 0%, ${rgbToHex(dominant.r, dominant.g, dominant.b)} 50%, ${rgbToHex(muted.r, muted.g, muted.b)} 100%)`

  return {
    dark: rgbToHex(dark.r, dark.g, dark.b),
    dominant: rgbToHex(dominant.r, dominant.g, dominant.b),
    gradient,
    light: rgbToHex(light.r, light.g, light.b),
    muted: rgbToHex(muted.r, muted.g, muted.b),
    vibrant: rgbToHex(vibrant.r, vibrant.g, vibrant.b),
  }
}

function rgbToHex(r: number, g: number, b: number) {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const S3_URL_RE = /\.s3[.-][a-z0-9-]+\.amazonaws\.com/i

export function useAlbumColors(
  coverUrl: Ref<null | string | undefined>,
  trackId?: Ref<null | string | undefined>,
) {
  let authStore: ReturnType<typeof useUserAuthStore> | undefined
  try {
    authStore = useUserAuthStore()
  } catch {
    authStore = undefined
  }

  // Initialize synchronously from cache so freshly mounted/refreshed components have 0ms flash.
  const palette = ref<AlbumColorPalette>(getInitialPalette(coverUrl.value, trackId?.value))
  const loading = ref(false)
  let extractGeneration = 0

  async function extract(rawUrl: string) {
    const url = normalizeMediaUrl(rawUrl)
    if (!url) {
      palette.value = { ...defaultPalette }
      return
    }

    const gen = ++extractGeneration
    const cacheKey = trackId?.value ? `track:${trackId.value}` : url
    const cached = paletteCache.get(cacheKey) ?? paletteCache.get(url)
    if (cached) {
      palette.value = cached
      loading.value = false
      return
    }

    const candidates = resolveCoverCandidates(url, trackId?.value)
    if (candidates.length === 0) {
      palette.value = buildDeterministicPalette(trackId?.value || url)
      loading.value = false
      return
    }

    loading.value = true
    let result: AlbumColorPalette | null = null
    for (const candidateUrl of candidates) {
      result = await loadAndExtract(candidateUrl, cacheKey)
      if (gen !== extractGeneration) return
      if (result) {
        paletteCache.set(url, result)
        break
      }
    }

    palette.value = result ?? buildDeterministicPalette(trackId?.value || url)
    loading.value = false
  }

  // Immediate watch with zero artificial debounce:
  // - cached palettes apply synchronously (0ms)
  // - uncached covers start decoding immediately and deduplicate across all components
  // - re-runs automatically if trackId or auth token becomes available after mount
  watch(
    [coverUrl, () => trackId?.value, () => authStore?.token],
    ([rawUrl]) => {
      if (!rawUrl) {
        ++extractGeneration
        palette.value = { ...defaultPalette }
        loading.value = false
        return
      }
      void extract(rawUrl)
    },
    { immediate: true },
  )

  return {
    extract,
    loading,
    palette,
  }
}

function getInitialPalette(
  rawUrl: null | string | undefined,
  rawTrackId?: null | string | undefined,
): AlbumColorPalette {
  if (rawTrackId) {
    const cachedByTrack = paletteCache.get(`track:${rawTrackId}`)
    if (cachedByTrack) return cachedByTrack
  }
  const url = rawUrl ? normalizeMediaUrl(rawUrl) : ''
  if (url) {
    const cached = paletteCache.get(url)
    if (cached) return cached
  }
  return { ...defaultPalette }
}

function withCorsBust(url: string): string {
  // Never mutate presigned or external object storage URLs — SigV4 signs the
  // exact query string, so appending any parameter causes S3/R2/Arvan to 403.
  if (
    /[?&]muse_cors=1\b/.test(url) ||
    isPresignedUrl(url) ||
    isExternalObjectStorageUrl(url) ||
    S3_URL_RE.test(url) ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url
  }
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}muse_cors=1`
}

function loadAndExtract(url: string, cacheKey = url): Promise<AlbumColorPalette | null> {
  const failedAt = failedUrls.get(url)
  if (failedAt && Date.now() - failedAt < FAILED_RETRY_MS) {
    return Promise.resolve(null)
  }

  const existing = inFlightExtractions.get(url)
  if (existing) return existing

  const promise = (async (): Promise<AlbumColorPalette | null> => {
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'

      await new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          img.onload = null
          img.onerror = null
          reject(new Error('Image load timed out'))
        }, COVER_LOAD_TIMEOUT_MS)
        img.onload = () => {
          clearTimeout(timeoutId)
          resolve()
        }
        img.onerror = () => {
          clearTimeout(timeoutId)
          reject(new Error('Failed to load image'))
        }
        img.src = url
      })

      const canvas = document.createElement('canvas')
      const size = 64
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null

      ctx.drawImage(img, 0, 0, size, size)
      const imageData = ctx.getImageData(0, 0, size, size)

      const extracted = extractPalette(imageData)
      failedUrls.delete(url)
      paletteCache.set(cacheKey, extracted)
      persistCache()
      return extracted
    } catch {
      failedUrls.set(url, Date.now())
      return null
    } finally {
      inFlightExtractions.delete(url)
    }
  })()

  inFlightExtractions.set(url, promise)
  return promise
}

function buildCoverProxyUrl(trackId?: null | string): null | string {
  if (!trackId) return null
  const apiBase = import.meta.env.VITE_API_BASE_URL || ''
  if (!apiBase) return null
  try {
    const auth = useUserAuthStore()
    const token = auth.token
    if (!token) return null
    const base = apiBase.replace(/\/+$/, '')
    return `${base}/player/tracks/${encodeURIComponent(trackId)}/cover?token=${encodeURIComponent(token)}`
  } catch {
    return null
  }
}

function resolveCoverCandidates(url: string, trackId?: null | string): string[] {
  const proxy = buildCoverProxyUrl(trackId)
  const candidates: string[] = []
  const add = (u: null | string) => {
    if (u && !candidates.includes(u)) candidates.push(u)
  }
  if (isPresignedUrl(url) || isExternalObjectStorageUrl(url) || S3_URL_RE.test(url)) {
    // NEVER probe external S3/R2/Arvan/GCS presigned URLs with crossOrigin='anonymous'
    // because missing bucket CORS headers spam browser console errors. Only use our
    // CORS-enabled backend cover proxy; otherwise callers fall back deterministically.
    add(proxy)
  } else {
    // Prefer CORS-busted URL before raw URL to bypass non-CORS <img> cache from Home page.
    const corsUrl = withCorsBust(url)
    add(corsUrl)
    add(proxy)
    add(url)
  }
  return candidates
}
