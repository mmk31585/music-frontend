import type { DraftListItem } from '@/services/api/ingestion/types'

import { toEnglishDigits, toPersianDigits } from '@/utils/persian'

export const INGESTION_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const
export const DEFAULT_INGESTION_PAGE_SIZE = 50
export const INGESTION_PAGE_SIZE_STORAGE_KEY = 'muse:admin:ingestion:pageSize'

export type IngestionPageSize = (typeof INGESTION_PAGE_SIZE_OPTIONS)[number]

export interface StorageLike {
  getItem: (key: string) => null | string
  setItem: (key: string, value: string) => void
}

function getBrowserStorage(): null | StorageLike {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function isValidIngestionPageSize(value: unknown): value is IngestionPageSize {
  const num = Number(value)
  return (INGESTION_PAGE_SIZE_OPTIONS as readonly number[]).includes(num)
}

export function readPersistedIngestionPageSize(storage?: null | StorageLike): IngestionPageSize {
  const target = storage === undefined ? getBrowserStorage() : storage
  if (!target) return DEFAULT_INGESTION_PAGE_SIZE
  try {
    const raw = target.getItem(INGESTION_PAGE_SIZE_STORAGE_KEY)
    if (!raw) return DEFAULT_INGESTION_PAGE_SIZE
    const parsed = Number(raw)
    return isValidIngestionPageSize(parsed) ? parsed : DEFAULT_INGESTION_PAGE_SIZE
  } catch {
    return DEFAULT_INGESTION_PAGE_SIZE
  }
}

export function persistIngestionPageSize(
  size: number,
  storage?: null | StorageLike,
): IngestionPageSize {
  const safeSize = isValidIngestionPageSize(size) ? size : DEFAULT_INGESTION_PAGE_SIZE
  const target = storage === undefined ? getBrowserStorage() : storage
  if (!target) return safeSize
  try {
    target.setItem(INGESTION_PAGE_SIZE_STORAGE_KEY, String(safeSize))
  } catch {
    // Ignore storage quota or private-browsing errors
  }
  return safeSize
}

export function parsePageQuery(raw: unknown): number {
  const str = typeof raw === 'string' ? raw : Array.isArray(raw) ? String(raw[0] ?? '') : ''
  const num = Number(str)
  if (!Number.isFinite(num) || num < 1) return 1
  return Math.floor(num)
}

export type DuplicateKind = 'batch' | 'catalog' | 'draft'

export interface DuplicateMatch {
  existingId?: string
  existingStatus?: string
  existingTitle?: string
  /** True when match is an exact hash/server conflict that should not be force-uploaded. */
  hard: boolean
  kind: DuplicateKind
  reason: string
}

export interface ParsedFilename {
  artist: string
  title: string
}

export interface CatalogTrackLike {
  artistName?: string
  artists?: Array<{ name?: string }>
  id: number | string
  title?: string
}

const AUDIO_EXTENSIONS_RE = /\.(mp3|flac|ogg|m4a|aac|wav|opus)$/i
const LEADING_TRACK_NO_RE = /^\s*\d{1,3}\s*[-._)]\s*/
const DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640\u200C\u200D]/g

export function normalizeMatchText(raw: string): string {
  if (!raw) return ''
  return toEnglishDigits(raw)
    .normalize('NFKC')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(DIACRITICS_RE, '')
    .toLowerCase()
    .replace(/[_]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseArtistTitleFromFilename(filename: string): ParsedFilename {
  const withoutExt = filename.replace(AUDIO_EXTENSIONS_RE, '').replace(LEADING_TRACK_NO_RE, '').trim()
  const cleaned = withoutExt.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  const sepMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/)
  if (sepMatch && sepMatch[1] && sepMatch[2]) {
    return {
      artist: sepMatch[1].trim(),
      title: sepMatch[2].trim(),
    }
  }
  return { artist: '', title: cleaned }
}

export function batchFileKey(file: Pick<File, 'name' | 'size'>): string {
  return `${normalizeMatchText(file.name.replace(AUDIO_EXTENSIONS_RE, ''))}::${file.size}`
}

export function findDraftDuplicate(
  file: Pick<File, 'name' | 'size'>,
  sha256: null | string,
  drafts: readonly DraftListItem[],
): DuplicateMatch | null {
  if (sha256) {
    const normalizedHash = sha256.toLowerCase()
    const hashMatch = drafts.find((d) => d.fileHash && d.fileHash.toLowerCase() === normalizedHash)
    if (hashMatch) {
      return {
        existingId: hashMatch.id,
        existingStatus: hashMatch.status,
        existingTitle: hashMatch.title || hashMatch.originalFilename,
        hard: true,
        kind: 'draft',
        reason: 'از قبل موجود است',
      }
    }
  }

  const normalizedName = normalizeMatchText(file.name.replace(AUDIO_EXTENSIONS_RE, ''))
  const fileMatch = drafts.find(
    (d) =>
      d.fileSize === file.size &&
      normalizeMatchText(d.originalFilename.replace(AUDIO_EXTENSIONS_RE, '')) === normalizedName,
  )
  if (fileMatch) {
    return {
      existingId: fileMatch.id,
      existingStatus: fileMatch.status,
      existingTitle: fileMatch.title || fileMatch.originalFilename,
      hard: false,
      kind: 'draft',
      reason: 'از قبل موجود است',
    }
  }

  const parsed = parseArtistTitleFromFilename(file.name)
  const normTitle = normalizeMatchText(parsed.title)
  const normArtist = normalizeMatchText(parsed.artist)
  if (normTitle.length >= 3 && normArtist.length >= 2) {
    const metaMatch = drafts.find((d) => {
      const dt = normalizeMatchText(d.title ?? '')
      const da = normalizeMatchText(d.artist ?? '')
      return dt === normTitle && da.includes(normArtist)
    })
    if (metaMatch) {
      return {
        existingId: metaMatch.id,
        existingStatus: metaMatch.status,
        existingTitle: metaMatch.title || metaMatch.originalFilename,
        hard: false,
        kind: 'draft',
        reason: 'از قبل موجود است',
      }
    }
  }

  return null
}

export function findCatalogDuplicate(
  parsed: ParsedFilename,
  tracks: readonly CatalogTrackLike[],
): DuplicateMatch | null {
  const normTitle = normalizeMatchText(parsed.title)
  const normArtist = normalizeMatchText(parsed.artist)
  if (normTitle.length < 3) return null

  const match = tracks.find((t) => {
    const tt = normalizeMatchText(t.title ?? '')
    if (!tt || tt !== normTitle) return false
    if (!normArtist) return false
    const artistNames = [
      t.artistName ?? '',
      ...(t.artists?.map((a) => a.name ?? '') ?? []),
    ]
      .map((a) => normalizeMatchText(a))
      .filter(Boolean)
    return artistNames.some((name) => name === normArtist || name.includes(normArtist) || normArtist.includes(name))
  })

  if (!match) return null
  return {
    existingId: String(match.id),
    existingTitle: match.title || parsed.title,
    hard: false,
    kind: 'catalog',
    reason: 'از قبل موجود است',
  }
}

export async function computeFileSha256(file: File): Promise<null | string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null
  try {
    const buffer = await file.arrayBuffer()
    const digest = await crypto.subtle.digest('SHA-256', buffer)
    const bytes = new Uint8Array(digest)
    let hex = ''
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i]!.toString(16).padStart(2, '0')
    }
    return hex
  } catch {
    return null
  }
}

export function isDuplicateUploadError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as {
    code?: string
    data?: { code?: string; message?: string }
    message?: string
    response?: { status?: number }
    status?: number
  }
  const status = e.response?.status ?? e.status
  if (status === 409) return true
  const code = String(e.code ?? e.data?.code ?? '').toUpperCase()
  if (code === 'CONFLICT' || code === 'DUPLICATE') return true
  const msg = `${e.message ?? ''} ${e.data?.message ?? ''}`.toLowerCase()
  return (
    msg.includes('already exists') ||
    msg.includes('duplicate') ||
    msg.includes('conflict') ||
    msg.includes('تکراری') ||
    msg.includes('موجود است')
  )
}

export function isCancelUploadError(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: string; message?: string; name?: string }
  return (
    e.code === 'ERR_CANCELED' ||
    e.name === 'AbortError' ||
    e.name === 'CanceledError' ||
    String(e.message ?? '').toLowerCase() === 'canceled'
  )
}

export function isRetryableUploadError(err: unknown): boolean {
  const e = err as null | {
    code?: string
    message?: string
    response?: { status?: number }
    status?: number
  }
  const status = e?.response?.status ?? e?.status
  if (
    status === 429 ||
    status === 408 ||
    (typeof status === 'number' && status >= 500 && status <= 504)
  ) {
    return true
  }
  const code = (e?.code || '').toUpperCase()
  if (code === 'ERR_NETWORK' || code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
    return true
  }
  const msg = (e?.message || '').toLowerCase()
  return (
    msg.includes('too many requests') ||
    msg.includes('rate limit') ||
    msg.includes('network error') ||
    msg.includes('429')
  )
}

export function getRetryDelayMs(err: unknown, attempt: number): number {
  const e = err as null | {
    response?: { headers?: Record<string, string | undefined>; status?: number }
  }
  const retryAfterHeader =
    e?.response?.headers?.['retry-after'] ?? e?.response?.headers?.['Retry-After']
  if (retryAfterHeader) {
    const secs = Number(retryAfterHeader)
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(20_000, Math.round(secs * 1000))
    }
  }
  const base = 1500 * Math.pow(2, attempt - 1)
  const jitter = Math.round(Math.random() * 400)
  return Math.min(15_000, base + jitter)
}

export function formatMB(bytes: number): string {
  const mb = Math.max(0, bytes) / (1024 * 1024)
  return toPersianDigits(mb >= 100 ? mb.toFixed(0) : mb.toFixed(1))
}

export function formatSpeedMBps(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return ''
  const mbps = bytesPerSec / (1024 * 1024)
  if (mbps >= 1) {
    return `${toPersianDigits(mbps.toFixed(1))} مگ/ثانیه`
  }
  const kbps = Math.round(bytesPerSec / 1024)
  return `${toPersianDigits(kbps)} ک‌با/ثانیه`
}
