/**
 * Shared artwork fallback, Persian monogram, and presigned URL safety helpers.
 * Keeps external S3/R2/Arvan/GCS presigned URLs untouched (no query mutation)
 * and provides deterministic obsidian-friendly gradients + loading timeouts.
 */

export const COVER_LOAD_TIMEOUT_MS = 10000
export const COVER_RETRY_DELAY_MS = 400

export interface CoverFieldSource {
  [key: string]: unknown
  cover_large?: null | string
  cover_medium?: null | string
  cover_small?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  image_url?: null | string
  imageUrl?: null | string
  thumbnail?: null | string
  track_cover_url?: null | string
}

export interface CoverCandidatesOptions {
  apiBase?: string
  fallbackSrc?: null | string
  src?: null | string
  trackId?: null | number | string
}

const DEFAULT_API_BASE = '/api/v1'
const BACKEND_TRACK_COVER_RE = /\/player\/tracks\/[^/]+\/cover(?:[?#]|$)/i

const PRESIGNED_QUERY_RE =
  /[?&](?:X-Amz-Algorithm|X-Amz-Signature|X-Amz-Credential|X-Amz-Expires|X-Amz-Security-Token|X-Goog-Signature|X-Goog-Credential|Signature|AWSAccessKeyId)=/i

const OBJECT_STORAGE_HOST_RE =
  /(?:\.s3[.-][a-z0-9-]+\.amazonaws\.com|\.r2\.cloudflarestorage\.com|\.arvanstorage\.(?:ir|com)|\.backblazeb2\.com|\.storage\.googleapis\.com)/i

const LEADING_PUNCT_RE = /^[\s"'«»()[\]{}.,:;!?؟،؛\-—–_]+/

const MONOGRAM_GRADIENTS: ReadonlyArray<readonly [string, string, string]> = [
  ['#0f3d39', '#132629', '#2dd4bf'], // Tehran turquoise
  ['#3d2b0d', '#1c1813', '#f59e0b'], // Warm amber / saffron
  ['#133046', '#111824', '#38bdf8'], // Caspian night sky
  ['#2a1f47', '#151320', '#a78bfa'], // Twilight violet
  ['#0d3b3e', '#101b1e', '#14b8a6'], // Deep teal
  ['#3b2416', '#1a1514', '#fb923c'], // Terracotta sunset
  ['#1a3335', '#10191a', '#5eead4'], // Mint obsidian
  ['#332a12', '#171612', '#fbbf24'], // Golestan gold
]

/**
 * Extract a single unicode-safe monogram character (Persian or Latin) from a label.
 */
export function getMonogram(label?: null | string): string {
  if (!label || typeof label !== 'string') return ''
  const cleaned = label.replace(LEADING_PUNCT_RE, '').trim()
  if (!cleaned) return ''
  const chars = Array.from(cleaned)
  const first = chars[0]
  if (!first) return ''
  return /[a-z]/i.test(first) ? first.toUpperCase() : first
}

/**
 * Deterministic "Tehran After Dark" gradient tokens for a given label/id.
 */
export function getMonogramStyle(seed?: null | number | string): {
  accent: string
  background: string
} {
  const key = seed == null ? '' : String(seed)
  const idx = hashSeed(key) % MONOGRAM_GRADIENTS.length
  const [start, end, accent] = MONOGRAM_GRADIENTS[idx]!
  return {
    accent,
    background: `radial-gradient(circle at 28% 22%, ${start} 0%, ${end} 68%, #0d0f14 100%)`,
  }
}

/**
 * Returns true if the URL points to an external object storage host
 * (AWS S3, Cloudflare R2, ArvanCloud, Backblaze B2, GCS).
 */
export function isExternalObjectStorageUrl(url?: null | string): boolean {
  if (!url || typeof url !== 'string') return false
  return OBJECT_STORAGE_HOST_RE.test(url)
}

/**
 * Returns the expiration timestamp (ms since epoch) encoded in a presigned URL,
 * or null if the URL does not carry a parseable expiration.
 */
export function getPresignedExpiresAt(url?: null | string): null | number {
  if (!url || typeof url !== 'string') return null
  try {
    const parsed = new URL(url)
    const amzDate = parsed.searchParams.get('X-Amz-Date')
    const amzExpires = parsed.searchParams.get('X-Amz-Expires')
    if (amzDate && amzExpires) {
      const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/i.exec(amzDate)
      const expiresSec = Number(amzExpires)
      if (m && Number.isFinite(expiresSec) && expiresSec > 0) {
        const signedAt = Date.UTC(
          Number(m[1]),
          Number(m[2]) - 1,
          Number(m[3]),
          Number(m[4]),
          Number(m[5]),
          Number(m[6]),
        )
        return signedAt + expiresSec * 1000
      }
    }
    const legacyExpires = parsed.searchParams.get('Expires')
    if (legacyExpires && /^\d+$/.test(legacyExpires)) {
      return Number(legacyExpires) * 1000
    }
  } catch {
    return null
  }
  return null
}

/**
 * Returns true if the URL is a signed / presigned URL whose query string must
 * NEVER be mutated (appending parameters like `muse_cors=1` invalidates SigV4).
 */
export function isPresignedUrl(url?: null | string): boolean {
  if (!url || typeof url !== 'string') return false
  return PRESIGNED_QUERY_RE.test(url)
}

/**
 * Returns true if a presigned URL has a parseable expiration that is still valid
 * for at least `minRemainingMs` milliseconds (default 60s).
 */
export function isFreshPresignedUrl(url?: null | string, minRemainingMs = 60_000): boolean {
  const expiresAt = getPresignedExpiresAt(url)
  if (expiresAt === null) return false
  return expiresAt - Date.now() >= minRemainingMs
}

/**
 * Pick the first non-empty cover URL string across all backend/frontend field aliases.
 */
export function resolveCoverField(source?: CoverFieldSource | null): string | undefined {
  if (!source || typeof source !== 'object') return undefined
  const candidates = [
    source.cover_url,
    source.coverUrl,
    source.cover_medium,
    source.cover_large,
    source.cover_small,
    source.track_cover_url,
    source.thumbnail,
    source.image_url,
    source.imageUrl,
  ]
  for (const value of candidates) {
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.length > 0) return trimmed
    }
  }
  return undefined
}

/**
 * Derive the backend cover redirect/proxy URL for a track ID.
 * Returns an empty string when `trackId` is absent.
 */
export function buildTrackCoverFallbackUrl(
  trackId?: null | number | string,
  apiBase?: string,
): string {
  if (trackId == null) return ''
  const id = String(trackId).trim()
  if (!id) return ''
  const rawBase =
    apiBase ??
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL)
      : DEFAULT_API_BASE)
  const trimmedBase = rawBase.replace(/\/+$/, '') || DEFAULT_API_BASE
  const base = /\/api\/v\d+$/i.test(trimmedBase)
    ? trimmedBase
    : trimmedBase.startsWith('http://') || trimmedBase.startsWith('https://')
      ? `${trimmedBase}/api/v1`
      : trimmedBase
  return `${base}/player/tracks/${encodeURIComponent(id)}/cover`
}

/**
 * Build an ordered, deduplicated list of cover image candidates without mutating
 * any URL query string (zero `muse_cors=1` mutation on presigned URLs).
 *
 * When the primary URL is a presigned URL whose parseable expiry has already
 * passed and a fallback URL exists, the fallback URL is tried first (skipping
 * the guaranteed-403 expired URL).
 */
export function buildCoverCandidates(options: CoverCandidatesOptions): string[] {
  const candidates: string[] = []
  const add = (url?: null | string) => {
    if (typeof url !== 'string') return
    const trimmed = url.trim()
    if (trimmed && !candidates.includes(trimmed)) {
      candidates.push(trimmed)
    }
  }

  const primary = typeof options.src === 'string' ? options.src.trim() : ''
  const explicitFallback = typeof options.fallbackSrc === 'string' ? options.fallbackSrc.trim() : ''
  const derivedFallback = buildTrackCoverFallbackUrl(options.trackId, options.apiBase)

  const hasFallback = Boolean(explicitFallback || derivedFallback)
  const isExpiredPresigned =
    Boolean(primary) &&
    isPresignedUrl(primary) &&
    getPresignedExpiresAt(primary) !== null &&
    !isFreshPresignedUrl(primary, 0)

  if (primary && !(isExpiredPresigned && hasFallback)) {
    add(primary)
  }
  add(explicitFallback)
  add(derivedFallback)

  return candidates
}

/**
 * Returns true if a failed cover URL is eligible for 1 bounded retry.
 * Presigned URLs, inline data/blob URLs, and backend cover redirect endpoints
 * are never retried blindly — advance directly to the next fallback instead.
 */
export function shouldRetryCoverUrl(url?: null | string): boolean {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return false
  if (isPresignedUrl(trimmed)) return false
  if (BACKEND_TRACK_COVER_RE.test(trimmed)) return false
  return true
}

function hashSeed(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return hash
}

const MAX_PRELOAD_CACHE = 300
const preloadedCoverUrls = new Set<string>()

/**
 * Warm the browser image cache for a bounded batch of cover URLs.
 * Skips empty, inline, and expired presigned URLs, and never mutates query strings.
 */
export function preloadCoverUrls(urls: ReadonlyArray<null | string | undefined>, maxCount = 20): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return
  let count = 0
  for (const raw of urls) {
    if (count >= maxCount) break
    if (typeof raw !== 'string') continue
    const url = raw.trim()
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) continue
    if (preloadedCoverUrls.has(url)) continue
    if (isPresignedUrl(url) && getPresignedExpiresAt(url) !== null && !isFreshPresignedUrl(url, 30_000)) {
      continue
    }
    if (preloadedCoverUrls.size >= MAX_PRELOAD_CACHE) {
      const oldest = preloadedCoverUrls.values().next().value
      if (oldest) preloadedCoverUrls.delete(oldest)
    }
    preloadedCoverUrls.add(url)
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    count += 1
  }
}
