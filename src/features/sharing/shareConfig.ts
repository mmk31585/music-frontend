import { getMonogramStyle, isExternalObjectStorageUrl, isPresignedUrl } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

export interface LyricsTypographySpec {
  fontSize: number
  lineGap: number
  lineHeight: number
  maxWrapLines: number
}

export interface QuickShareUrls {
  telegram: string
  whatsapp: string
  x: string
}

export interface ShareCaptionInput {
  artistName?: null | string
  includeLyrics?: boolean
  lyricLines?: string[]
  personalNote?: string
  shareUrl?: string
  title: string
  type: ShareEntityType
}

export type ShareEntityType = 'album' | 'artist' | 'moment' | 'playlist' | 'track' | 'video'

export type ShareFormat = 'post' | 'story' | 'wide'

export interface ShareFormatSpec {
  aspectClass: string
  height: number
  id: ShareFormat
  label: string
  previewMaxWidth: string
  ratioLabel: string
  width: number
}

export type ShareTemplateId = 'cinematic' | 'classic' | 'lyrics' | 'moment' | 'soundwave' | 'typography'

export type ShareThemeId =
  | 'cover'
  | 'midnight-violet'
  | 'minimal-light'
  | 'obsidian-turquoise'
  | 'warm-amber'

export interface ShareThemePalette {
  accent: string
  accentGlow: string
  accentSoft: string
  badgeBg: string
  badgeBorder: string
  badgeText: string
  bgEnd: string
  bgMid: string
  bgStart: string
  id: ShareThemeId
  isLight: boolean
  label: string
  overlayBottom: string
  overlayMid: string
  overlayTop: string
  qrBg: string
  qrFg: string
  surface: string
  surfaceBorder: string
  swatch: string
  textMuted: string
  textPrimary: string
  textSecondary: string
}

export const SHARE_FORMATS: Record<ShareFormat, ShareFormatSpec> = {
  post: {
    aspectClass: 'aspect-square',
    height: 1080,
    id: 'post',
    label: 'پست مربع',
    previewMaxWidth: 'max-w-[290px]',
    ratioLabel: '۱:۱',
    width: 1080,
  },
  story: {
    aspectClass: 'aspect-9/16',
    height: 1920,
    id: 'story',
    label: 'استوری',
    previewMaxWidth: 'max-w-[248px]',
    ratioLabel: '۹:۱۶',
    width: 1080,
  },
  wide: {
    aspectClass: 'aspect-video',
    height: 675,
    id: 'wide',
    label: 'کارت عریض',
    previewMaxWidth: 'max-w-[390px]',
    ratioLabel: '۱۶:۹',
    width: 1200,
  },
}

export const SHARE_FORMAT_LIST: ShareFormatSpec[] = [
  SHARE_FORMATS.story,
  SHARE_FORMATS.post,
  SHARE_FORMATS.wide,
]

export const SHARE_THEMES: Record<Exclude<ShareThemeId, 'cover'>, ShareThemePalette> = {
  'midnight-violet': {
    accent: '#A78BFA',
    accentGlow: 'rgba(167, 139, 250, 0.28)',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    badgeBg: 'rgba(24, 18, 41, 0.72)',
    badgeBorder: 'rgba(167, 139, 250, 0.34)',
    badgeText: '#F5F3FF',
    bgEnd: '#07060C',
    bgMid: '#151026',
    bgStart: '#1D1433',
    id: 'midnight-violet',
    isLight: false,
    label: 'بنفش نیمه‌شب',
    overlayBottom: 'rgba(7, 6, 12, 0.94)',
    overlayMid: 'rgba(13, 10, 24, 0.68)',
    overlayTop: 'rgba(17, 12, 30, 0.56)',
    qrBg: '#FFFFFF',
    qrFg: '#0B0914',
    surface: 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: 'rgba(255, 255, 255, 0.14)',
    swatch: 'linear-gradient(135deg, #2E1B5E 0%, #A78BFA 100%)',
    textMuted: 'rgba(233, 229, 255, 0.62)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(241, 238, 255, 0.82)',
  },
  'minimal-light': {
    accent: '#0F766E',
    accentGlow: 'rgba(45, 212, 191, 0.22)',
    accentSoft: 'rgba(15, 118, 110, 0.11)',
    badgeBg: 'rgba(255, 255, 255, 0.78)',
    badgeBorder: 'rgba(15, 23, 42, 0.12)',
    badgeText: '#0F172A',
    bgEnd: '#DCE5F0',
    bgMid: '#EDF2F8',
    bgStart: '#F8FAFC',
    id: 'minimal-light',
    isLight: true,
    label: 'مینیمال روشن',
    overlayBottom: 'rgba(232, 239, 247, 0.92)',
    overlayMid: 'rgba(241, 245, 249, 0.76)',
    overlayTop: 'rgba(248, 250, 252, 0.72)',
    qrBg: '#FFFFFF',
    qrFg: '#0F172A',
    surface: 'rgba(255, 255, 255, 0.68)',
    surfaceBorder: 'rgba(15, 23, 42, 0.12)',
    swatch: 'linear-gradient(135deg, #F8FAFC 0%, #CBD5E1 58%, #0F766E 100%)',
    textMuted: 'rgba(30, 41, 59, 0.62)',
    textPrimary: '#0F172A',
    textSecondary: 'rgba(15, 23, 42, 0.78)',
  },
  'obsidian-turquoise': {
    accent: '#2DD4BF',
    accentGlow: 'rgba(45, 212, 191, 0.26)',
    accentSoft: 'rgba(45, 212, 191, 0.15)',
    badgeBg: 'rgba(8, 20, 22, 0.72)',
    badgeBorder: 'rgba(45, 212, 191, 0.36)',
    badgeText: '#ECFEFF',
    bgEnd: '#05080A',
    bgMid: '#0A171A',
    bgStart: '#0E2427',
    id: 'obsidian-turquoise',
    isLight: false,
    label: 'فیروزه‌ای شبانه',
    overlayBottom: 'rgba(5, 8, 10, 0.95)',
    overlayMid: 'rgba(7, 15, 18, 0.70)',
    overlayTop: 'rgba(8, 18, 20, 0.56)',
    qrBg: '#FFFFFF',
    qrFg: '#061214',
    surface: 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: 'rgba(255, 255, 255, 0.13)',
    swatch: 'linear-gradient(135deg, #0E2A2D 0%, #2DD4BF 100%)',
    textMuted: 'rgba(218, 245, 242, 0.62)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(232, 250, 248, 0.82)',
  },
  'warm-amber': {
    accent: '#F59E0B',
    accentGlow: 'rgba(245, 158, 11, 0.28)',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    badgeBg: 'rgba(24, 16, 8, 0.74)',
    badgeBorder: 'rgba(245, 158, 11, 0.36)',
    badgeText: '#FFFBEB',
    bgEnd: '#080706',
    bgMid: '#181108',
    bgStart: '#26190B',
    id: 'warm-amber',
    isLight: false,
    label: 'کهربایی گرم',
    overlayBottom: 'rgba(8, 7, 6, 0.95)',
    overlayMid: 'rgba(18, 12, 7, 0.70)',
    overlayTop: 'rgba(20, 14, 8, 0.56)',
    qrBg: '#FFFFFF',
    qrFg: '#140F08',
    surface: 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: 'rgba(255, 255, 255, 0.13)',
    swatch: 'linear-gradient(135deg, #3A250B 0%, #F59E0B 100%)',
    textMuted: 'rgba(254, 243, 199, 0.62)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 248, 225, 0.82)',
  },
}

export const SHARE_TEMPLATE_LIST: Array<{ id: ShareTemplateId; label: string }> = [
  { id: 'classic', label: 'کلاسیک' },
  { id: 'cinematic', label: 'سینمایی' },
  { id: 'soundwave', label: 'موج صوتی' },
  { id: 'moment', label: 'لحظه' },
  { id: 'typography', label: 'تایپوگرافی' },
]

export const MAX_LYRIC_LINES = 4

const RTL_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g
const LTR_CHAR_RE = /[A-Za-z]/g
const LRC_TIMESTAMP_RE = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g
const S3_URL_RE = /\.s3[.-][a-z0-9-]+\.amazonaws\.com/i
const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

export interface CoverCandidateOptions {
  apiBase?: string
  authToken?: null | string
  coverUrl?: null | string
  entityId?: null | number | string
  entityType?: ShareEntityType
  origin?: string
}

/**
 * Builds encoded quick-share links for Telegram, WhatsApp, and X.
 */
export function buildQuickShareUrls(shareUrl: string, caption: string): QuickShareUrls {
  const url = shareUrl.trim()
  const text = caption.trim()
  const combined = url ? (text ? `${text}\n${url}` : url) : text

  return {
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(combined)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  }
}

/**
 * Builds a clean caption string suitable for clipboard copy, Web Share, Telegram, WhatsApp, and X.
 */
export function buildShareCaption(input: ShareCaptionInput): string {
  const cleanTitle = input.title.trim()
  const cleanArtist = input.artistName?.trim() || ''
  const selectedLyrics = input.includeLyrics ? normalizeLyricLines(input.lyricLines, MAX_LYRIC_LINES) : []
  const note = input.personalNote?.trim() || ''
  const parts: string[] = []

  if (selectedLyrics.length > 0) {
    parts.push(`«${selectedLyrics.join('\n')}»`)
  }

  if (note) {
    parts.push(note)
  }

  switch (input.type) {
    case 'album':
      parts.push(`💿 آلبوم «${cleanTitle}»${cleanArtist ? ` از ${cleanArtist}` : ''} — گوش بده در میوز`)
      break
    case 'artist':
      parts.push(`🎤 آثار «${cleanTitle}» در میوز`)
      break
    case 'moment':
      parts.push(
        `✨ لحظه‌ای با «${cleanTitle}»${cleanArtist ? ` — ${cleanArtist}` : ''} در میوز`,
      )
      break
    case 'playlist':
      parts.push(`🎶 پلی‌لیست «${cleanTitle}» در میوز`)
      break
    case 'track':
      parts.push(
        selectedLyrics.length > 0
          ? `🎵 ${cleanTitle}${cleanArtist ? ` — ${cleanArtist}` : ''} | شنیدن در میوز`
          : `🎵 در حال گوش دادن به «${cleanTitle}»${cleanArtist ? ` از ${cleanArtist}` : ''} — شنیدن در میوز`,
      )
      break
    case 'video':
      parts.push(`🎬 ویدیو «${cleanTitle}» در میوز`)
      break
  }

  return parts.join('\n\n')
}

/**
 * Balanced font sizing for 1..4 lyric lines across Story, Post, and Wide cards.
 * Keeps single-line quotes bold & intentional and multi-line quotes compact with zero dead space.
 */
export function computeLyricsTypography(lineCount: number, format: ShareFormat): LyricsTypographySpec {
  const count = Math.max(1, Math.min(MAX_LYRIC_LINES, lineCount))

  if (format === 'wide') {
    if (count === 1) return { fontSize: 34, lineGap: 10, lineHeight: 50, maxWrapLines: 2 }
    if (count === 2) return { fontSize: 28, lineGap: 10, lineHeight: 42, maxWrapLines: 2 }
    if (count === 3) return { fontSize: 24, lineGap: 8, lineHeight: 36, maxWrapLines: 1 }
    return { fontSize: 21, lineGap: 7, lineHeight: 32, maxWrapLines: 1 }
  }

  if (format === 'post') {
    if (count === 1) return { fontSize: 44, lineGap: 14, lineHeight: 66, maxWrapLines: 3 }
    if (count === 2) return { fontSize: 36, lineGap: 12, lineHeight: 54, maxWrapLines: 2 }
    if (count === 3) return { fontSize: 31, lineGap: 10, lineHeight: 46, maxWrapLines: 2 }
    return { fontSize: 27, lineGap: 8, lineHeight: 40, maxWrapLines: 2 }
  }

  // Story (9:16)
  if (count === 1) return { fontSize: 54, lineGap: 16, lineHeight: 82, maxWrapLines: 3 }
  if (count === 2) return { fontSize: 44, lineGap: 14, lineHeight: 66, maxWrapLines: 3 }
  if (count === 3) return { fontSize: 38, lineGap: 12, lineHeight: 56, maxWrapLines: 2 }
  return { fontSize: 34, lineGap: 10, lineHeight: 50, maxWrapLines: 2 }
}

/**
 * Derives a high-contrast dark "Tehran After Dark" palette from a cover accent hex color.
 */
export function deriveDynamicThemeFromColor(
  rawHex?: null | string,
  seed?: null | string,
): ShareThemePalette {
  const fallbackAccent = seed ? getMonogramStyle(seed).accent : '#2DD4BF'
  const normalizedHex = normalizeHex(rawHex) || normalizeHex(fallbackAccent) || '#2DD4BF'
  const rgb = hexToRgb(normalizedHex)

  // Gently lift dark colors so the accent always pops cleanly against obsidian backgrounds.
  const maxC = Math.max(rgb.r, rgb.g, rgb.b, 1)
  const lift = maxC < 170 ? 205 / maxC : 1
  const accentRgb = {
    b: Math.min(255, Math.round(rgb.b * lift)),
    g: Math.min(255, Math.round(rgb.g * lift)),
    r: Math.min(255, Math.round(rgb.r * lift)),
  }
  const accent = rgbToHex(accentRgb.r, accentRgb.g, accentRgb.b)

  const mix = (factor: number) =>
    rgbToHex(
      Math.round(8 + accentRgb.r * factor),
      Math.round(10 + accentRgb.g * factor),
      Math.round(14 + accentRgb.b * factor),
    )

  return {
    accent,
    accentGlow: rgba(accentRgb.r, accentRgb.g, accentRgb.b, 0.28),
    accentSoft: rgba(accentRgb.r, accentRgb.g, accentRgb.b, 0.16),
    badgeBg: rgba(Math.round(6 + accentRgb.r * 0.08), Math.round(8 + accentRgb.g * 0.08), Math.round(12 + accentRgb.b * 0.08), 0.72),
    badgeBorder: rgba(accentRgb.r, accentRgb.g, accentRgb.b, 0.36),
    badgeText: '#FFFFFF',
    bgEnd: mix(0.03),
    bgMid: mix(0.11),
    bgStart: mix(0.22),
    id: 'cover',
    isLight: false,
    label: 'رنگ کاور',
    overlayBottom: 'rgba(6, 8, 12, 0.94)',
    overlayMid: 'rgba(8, 10, 15, 0.68)',
    overlayTop: 'rgba(8, 10, 15, 0.52)',
    qrBg: '#FFFFFF',
    qrFg: '#090A0F',
    surface: 'rgba(255, 255, 255, 0.065)',
    surfaceBorder: 'rgba(255, 255, 255, 0.14)',
    swatch: `linear-gradient(135deg, ${mix(0.28)} 0%, ${accent} 100%)`,
    textMuted: 'rgba(255, 255, 255, 0.62)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.84)',
  }
}

/**
 * Detects dominant text direction for Persian (RTL) vs English/Latin (LTR).
 * Falls back to `'rtl'` for neutral/empty strings (Persian-first app).
 */
export function detectTextDirection(text: string): 'ltr' | 'rtl' {
  const cleaned = (text || '').trim()
  if (!cleaned) return 'rtl'

  const rtlMatches = cleaned.match(RTL_CHAR_RE)?.length ?? 0
  const ltrMatches = cleaned.match(LTR_CHAR_RE)?.length ?? 0

  if (rtlMatches === 0 && ltrMatches > 0) return 'ltr'
  if (ltrMatches === 0 && rtlMatches > 0) return 'rtl'
  if (rtlMatches === 0 && ltrMatches === 0) return 'rtl'

  return rtlMatches >= ltrMatches ? 'rtl' : 'ltr'
}

/**
 * Shortens a share URL to a clean display label for the card footer (e.g. `muse.app/track/abc`).
 */
export function formatDisplayUrl(shareUrl: string): string {
  const raw = (shareUrl || '').trim()
  if (!raw) return 'muse.app'
  try {
    const parsed = new URL(raw)
    const cleanPath = parsed.pathname.replace(/\/+$/, '')
    const full = `${parsed.host}${cleanPath}`
    return full.length > 34 ? `${full.slice(0, 31)}…` : full
  } catch {
    return raw.length > 34 ? `${raw.slice(0, 31)}…` : raw
  }
}

/**
 * Strips `?ref=share` when the full URL exceeds QR Version 4 byte capacity (62 bytes)
 * so encoded QR matrices stay intact and scannable.
 */
export function getCompactQrUrl(shareUrl: string): string {
  const trimmed = (shareUrl || '').trim()
  if (!trimmed) return 'https://muse.app'
  const byteLen = new TextEncoder().encode(trimmed).length
  if (byteLen <= 62) return trimmed
  try {
    const parsed = new URL(trimmed)
    parsed.searchParams.delete('ref')
    const stripped = parsed.toString()
    if (new TextEncoder().encode(stripped).length <= 62) return stripped
    return stripped
  } catch {
    return trimmed
  }
}

/**
 * Cleans raw lyric lines: removes LRC timestamps, trims whitespace,
 * drops empties, and caps at `maxLines` (default 4).
 */
export function normalizeLyricLines(lines: readonly string[] | undefined, maxLines = MAX_LYRIC_LINES): string[] {
  if (!lines || lines.length === 0) return []
  return lines
    .map((line) => line.replace(LRC_TIMESTAMP_RE, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, Math.max(1, maxLines))
}

/**
 * Resolves CORS-safe image URLs suitable for drawing onto an exportable `<canvas>`.
 * NEVER returns raw external S3/R2/Arvan/B2/GCS presigned URLs (which taint or fail CORS).
 * Routes track/moment covers through backend proxy endpoints when available.
 */
export function resolveSafeCoverCandidates(opts: CoverCandidateOptions): string[] {
  const candidates: string[] = []
  const add = (u?: null | string) => {
    const cleaned = (u || '').trim()
    if (cleaned && !candidates.includes(cleaned)) candidates.push(cleaned)
  }

  const normalized = opts.coverUrl ? normalizeMediaUrl(opts.coverUrl) || opts.coverUrl : ''
  const origin = opts.origin ?? (typeof window !== 'undefined' ? window.location.origin : '')
  const apiBase = (opts.apiBase ?? String(import.meta.env.VITE_API_BASE_URL || '/api/v1')).replace(
    /\/+$/,
    '',
  )

  const isInlineSafe = normalized.startsWith('data:') || normalized.startsWith('blob:')
  const isRelative = normalized.startsWith('/') && !normalized.startsWith('//')
  const isSameOrigin = Boolean(origin && normalized.startsWith(origin))
  const isExternalObjectStore =
    isExternalObjectStorageUrl(normalized) || isPresignedUrl(normalized) || S3_URL_RE.test(normalized)

  // 1. Inline / relative / same-origin covers are always canvas-safe.
  if (normalized && (isInlineSafe || isRelative || isSameOrigin)) {
    add(normalized)
  }

  // 2. For tracks/moments, backend proxy endpoints serve cover bytes with CORS support.
  const isTrackLike = opts.entityType === 'track' || opts.entityType === 'moment'
  if (isTrackLike && opts.entityId != null && String(opts.entityId).trim()) {
    const encodedId = encodeURIComponent(String(opts.entityId).trim())
    if (opts.authToken) {
      add(`${apiBase}/player/tracks/${encodedId}/cover?token=${encodeURIComponent(opts.authToken)}`)
    }
    add(`${apiBase}/public/media/cover/${encodedId}`)
  }

  // 3. Non-S3, non-presigned external URLs may support CORS — allow last as a guarded candidate.
  //    (Canvas loader still runs a 1x1 taint probe before drawing onto export canvas.)
  if (normalized && !isInlineSafe && !isRelative && !isSameOrigin && !isExternalObjectStore) {
    add(normalized)
  }

  return candidates
}

export function resolveShareTheme(
  themeId: ShareThemeId,
  coverAccentHex?: null | string,
  seed?: null | string,
): ShareThemePalette {
  if (themeId === 'cover') {
    return deriveDynamicThemeFromColor(coverAccentHex, seed)
  }
  return SHARE_THEMES[themeId]
}

/**
 * Generates a clean, filesystem-safe PNG filename preserving Persian and Latin characters.
 */
export function sanitizeShareFilename(title: string, type: string, format: ShareFormat): string {
  const safeType = (type || 'card').toLowerCase().replace(/[^a-z0-9-]+/g, '') || 'card'
  const cleaned = (title || '')
    .trim()
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*#%&{}$!'`@+=]+/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)

  if (!cleaned) return `muse-${safeType}-${format}.png`
  return `muse-${cleaned}-${format}.png`
}

function hexToRgb(hex: string): { b: number; g: number; r: number } {
  const clean = hex.slice(1)
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean
  const num = Number.parseInt(full, 16)
  return {
    b: num & 255,
    g: (num >> 8) & 255,
    r: (num >> 16) & 255,
  }
}

function normalizeHex(raw?: null | string): null | string {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return null
  return trimmed.toUpperCase()
}

function rgba(r: number, g: number, b: number, a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}
