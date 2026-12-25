import { ref, type Ref, watch } from 'vue'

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

/**
 * Module-level palette cache shared across all components.
 * Hydrated from sessionStorage so palettes survive page refreshes with zero green flash.
 */
const paletteCache = new Map<string, AlbumColorPalette>()
const failedUrls = new Set<string>()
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

function rgbToHex(r: number, g: number, b: number) {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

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

  const vibrantRaw =
    sorted.find((c) => {
      const max = Math.max(c.r, c.g, c.b)
      const min = Math.min(c.r, c.g, c.b)
      return max - min > 48 && max > 80
    }) || dominant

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

function loadAndExtract(url: string): Promise<AlbumColorPalette | null> {
  if (failedUrls.has(url)) {
    return Promise.resolve(null)
  }

  // Presigned S3 URLs without bucket CORS headers fail when fetched with
  // crossOrigin='anonymous' and spam console CORS errors on every card.
  if (/\.s3[.-][a-z0-9-]+\.amazonaws\.com/i.test(url)) {
    failedUrls.add(url)
    return Promise.resolve(null)
  }

  const existing = inFlightExtractions.get(url)
  if (existing) return existing

  const promise = (async (): Promise<AlbumColorPalette | null> => {
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Failed to load image'))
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
      paletteCache.set(url, extracted)
      persistCache()
      return extracted
    } catch {
      failedUrls.add(url)
      return null
    } finally {
      inFlightExtractions.delete(url)
    }
  })()

  inFlightExtractions.set(url, promise)
  return promise
}

function getInitialPalette(rawUrl: null | string | undefined): AlbumColorPalette {
  const url = rawUrl ? normalizeMediaUrl(rawUrl) : ''
  if (url) {
    const cached = paletteCache.get(url)
    if (cached) return cached
  }
  return { ...defaultPalette }
}

export function useAlbumColors(coverUrl: Ref<null | string | undefined>) {
  // Initialize synchronously from cache so freshly mounted/refreshed components have 0ms flash.
  const palette = ref<AlbumColorPalette>(getInitialPalette(coverUrl.value))
  const loading = ref(false)
  let extractGeneration = 0

  async function extract(rawUrl: string) {
    const url = normalizeMediaUrl(rawUrl)
    if (!url) {
      palette.value = { ...defaultPalette }
      return
    }

    const gen = ++extractGeneration
    const cached = paletteCache.get(url)
    if (cached) {
      palette.value = cached
      loading.value = false
      return
    }

    loading.value = true
    const result = await loadAndExtract(url)
    if (gen !== extractGeneration) return

    palette.value = result ?? { ...defaultPalette }
    loading.value = false
  }

  // Immediate watch with zero artificial debounce:
  // - cached palettes apply synchronously (0ms)
  // - uncached covers start decoding immediately and deduplicate across all components
  watch(
    coverUrl,
    (rawUrl) => {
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
