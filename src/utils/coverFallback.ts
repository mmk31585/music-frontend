/**
 * Shared artwork fallback, Persian monogram, and presigned URL safety helpers.
 * Keeps external S3/R2/Arvan/GCS presigned URLs untouched (no query mutation)
 * and provides deterministic obsidian-friendly gradients + loading timeouts.
 */

export const COVER_LOAD_TIMEOUT_MS = 5000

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
 * Returns true if the URL is a signed / presigned URL whose query string must
 * NEVER be mutated (appending parameters like `muse_cors=1` invalidates SigV4).
 */
export function isPresignedUrl(url?: null | string): boolean {
  if (!url || typeof url !== 'string') return false
  return PRESIGNED_QUERY_RE.test(url)
}

function hashSeed(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return hash
}
