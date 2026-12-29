import { useUserAuthStore } from '@/stores/user-auth'
import { COVER_LOAD_TIMEOUT_MS, getMonogram } from '@/utils/coverFallback'

import { encodeQRMatrix, generateMuseCodeBars } from './qrEncoder'
import {
  computeLyricsTypography,
  detectTextDirection,
  formatDisplayUrl,
  getCompactQrUrl,
  normalizeLyricLines,
  resolveSafeCoverCandidates,
  resolveShareTheme,
  SHARE_FORMATS,
  type ShareEntityType,
  type ShareFormat,
  type ShareTemplateId,
  type ShareThemeId,
  type ShareThemePalette,
} from './shareConfig'

export type { ShareFormat, ShareTemplateId, ShareThemeId }

export interface ShareCardRenderOptions {
  accentColor?: null | string
  artistName?: null | string
  coverUrl?: null | string
  entityId: string
  entityType?: ShareEntityType
  format: ShareFormat
  includeLyrics?: boolean
  lyricLines?: string[]
  personalNote?: string
  pixelRatio?: number
  shareUrl: string
  showBranding: boolean
  showMuseCode: boolean
  showQr: boolean
  showUrl?: boolean
  subtitle?: string
  template: ShareTemplateId
  theme?: ShareThemeId
  title: string
}

const FONT_FAMILY = "'Vazirmatn', 'Inter', system-ui, -apple-system, sans-serif"
const MAX_CANVAS_PIXELS = 12_000_000
const FONT_READY_TIMEOUT_MS = 1400

export async function renderShareCardBlob(opts: ShareCardRenderOptions): Promise<Blob> {
  const canvas = await renderShareCardCanvas(opts)
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to export PNG'))
      }, 'image/png')
    } catch (error) {
      reject(error instanceof Error ? error : new Error('Failed to export PNG'))
    }
  })
}

export async function renderShareCardCanvas(opts: ShareCardRenderOptions): Promise<HTMLCanvasElement> {
  await ensureFontsReady()

  const spec = SHARE_FORMATS[opts.format]
  const width = spec.width
  const height = spec.height
  const requestedRatio = opts.pixelRatio ?? (typeof window !== 'undefined' ? Math.max(2, window.devicePixelRatio || 2) : 2)
  const maxSafeRatio = Math.sqrt(MAX_CANVAS_PIXELS / (width * height))
  const scale = Math.max(1, Math.min(requestedRatio, maxSafeRatio, 2))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')
  ctx.scale(scale, scale)

  const safeCover = await loadSafeCoverImage(opts)
  const extractedAccent = safeCover && opts.theme === 'cover' ? extractDominantAccent(safeCover) : null
  const theme = resolveShareTheme(
    opts.theme ?? 'cover',
    extractedAccent ?? opts.accentColor,
    `${opts.entityId}-${opts.title}`,
  )

  const cleanLyrics = resolveActiveLyrics(opts)
  const hasLyrics = cleanLyrics.length > 0
  const isArtist = opts.entityType === 'artist'
  const note = (opts.personalNote || '').trim()

  // 1. Background (theme gradient + optional blurred cover + ambient glow)
  drawBackground(ctx, width, height, safeCover, theme, opts.template)

  // 2. Top subtle glass border
  drawOuterFrame(ctx, width, height, theme)

  // 3. Layout branches cleanly between Wide (16:9 split) and Vertical (Story / Square)
  if (opts.format === 'wide') {
    drawWideLayout(ctx, width, height, opts, safeCover, theme, cleanLyrics, hasLyrics, isArtist, note)
  } else {
    drawVerticalLayout(ctx, width, height, opts, safeCover, theme, cleanLyrics, hasLyrics, isArtist, note)
  }

  return canvas
}

function computeWrappedBlockHeight(
  wrapped: Array<{ lines: string[] }>,
  lineHeight: number,
  lineGap: number,
): number {
  let total = 0
  for (let i = 0; i < wrapped.length; i++) {
    total += wrapped[i]!.lines.length * lineHeight
    if (i < wrapped.length - 1) total += lineGap
  }
  return total
}

function drawArtwork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
  coverImg: HTMLImageElement | null,
  theme: ShareThemePalette,
  title: string,
  entityId: string,
  isArtist: boolean,
) {
  const effectiveRadius = isArtist ? size / 2 : radius

  ctx.save()
  ctx.shadowColor = theme.isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.65)'
  ctx.shadowBlur = Math.round(size * 0.14)
  ctx.shadowOffsetY = Math.round(size * 0.055)
  drawRoundedRect(ctx, x, y, size, size, effectiveRadius)
  ctx.fillStyle = theme.isLight ? '#E2E8F0' : '#12151D'
  ctx.fill()
  ctx.restore()

  ctx.save()
  drawRoundedRect(ctx, x, y, size, size, effectiveRadius)
  ctx.clip()

  if (coverImg) {
    // Center-crop cover image cleanly without distortion
    const imgRatio = coverImg.width / Math.max(1, coverImg.height)
    let sx = 0
    let sy = 0
    let sw = coverImg.width
    let sh = coverImg.height
    if (imgRatio > 1) {
      sw = coverImg.height
      sx = (coverImg.width - sw) / 2
    } else if (imgRatio < 1) {
      sh = coverImg.width
      sy = (coverImg.height - sh) / 2
    }
    ctx.drawImage(coverImg, sx, sy, sw, sh, x, y, size, size)
  } else {
    drawProceduralArtwork(ctx, x, y, size, theme, title, entityId)
  }
  ctx.restore()

  // Crisp hairline border around artwork
  ctx.save()
  drawRoundedRect(ctx, x, y, size, size, effectiveRadius)
  ctx.strokeStyle = theme.isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  coverImg: HTMLImageElement | null,
  theme: ShareThemePalette,
  template: ShareTemplateId,
) {
  const baseGrad = ctx.createLinearGradient(0, 0, width, height)
  baseGrad.addColorStop(0, theme.bgStart)
  baseGrad.addColorStop(0.5, theme.bgMid)
  baseGrad.addColorStop(1, theme.bgEnd)
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  if (coverImg) {
    ctx.save()
    ctx.globalAlpha = theme.isLight
      ? template === 'cinematic'
        ? 0.18
        : 0.11
      : template === 'cinematic'
        ? 0.56
        : 0.34
    ctx.filter = template === 'cinematic' ? 'blur(26px) saturate(1.32)' : 'blur(68px) saturate(1.38)'
    const scale = Math.max(width / coverImg.width, height / coverImg.height) * 1.14
    const dw = coverImg.width * scale
    const dh = coverImg.height * scale
    ctx.drawImage(coverImg, (width - dw) / 2, (height - dh) / 2, dw, dh)
    ctx.restore()
  }

  const overlay = ctx.createLinearGradient(0, 0, 0, height)
  overlay.addColorStop(0, theme.overlayTop)
  overlay.addColorStop(0.52, theme.overlayMid)
  overlay.addColorStop(1, theme.overlayBottom)
  ctx.fillStyle = overlay
  ctx.fillRect(0, 0, width, height)

  // Primary ambient radial glow
  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.34,
    24,
    width * 0.5,
    height * 0.34,
    Math.max(width, height) * 0.48,
  )
  glow.addColorStop(0, theme.accentGlow)
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  // Secondary subtle opposite glow for depth
  const glow2 = ctx.createRadialGradient(
    width * 0.82,
    height * 0.82,
    12,
    width * 0.82,
    height * 0.82,
    Math.max(width, height) * 0.36,
  )
  glow2.addColorStop(0, theme.accentSoft)
  glow2.addColorStop(1, 'transparent')
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, width, height)
}

function drawBrandingBadge(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  theme: ShareThemePalette,
  align: 'center' | 'left' | 'right' = 'center',
  compact = false,
) {
  const height = compact ? 40 : 48
  const width = compact ? 196 : 228
  const x = align === 'center' ? centerX - width / 2 : align === 'left' ? centerX : centerX - width

  ctx.save()
  drawRoundedRect(ctx, x, y, width, height, height / 2)
  ctx.fillStyle = theme.badgeBg
  ctx.fill()
  ctx.strokeStyle = theme.badgeBorder
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Accent indicator dot
  const dotX = x + 22
  const dotY = y + height / 2
  ctx.beginPath()
  ctx.arc(dotX, dotY, compact ? 5 : 6, 0, Math.PI * 2)
  ctx.fillStyle = theme.accent
  ctx.fill()

  ctx.fillStyle = theme.badgeText
  ctx.direction = 'ltr'
  ctx.font = `700 ${compact ? 18 : 21}px ${FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('MUSE · میوز', x + width / 2 + 8, y + height / 2 + 1)
  ctx.restore()
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  padX: number,
  opts: ShareCardRenderOptions,
  theme: ShareThemePalette,
  isStory: boolean,
) {
  const qrSize = isStory ? 132 : 112
  const footerBaseY = height - (isStory ? 92 : 64) - qrSize
  const leftGroup = opts.showMuseCode
  const rightQr = opts.showQr

  if (rightQr) {
    drawQrOnCanvas(
      ctx,
      getCompactQrUrl(opts.shareUrl),
      width - padX - qrSize,
      footerBaseY,
      qrSize,
      theme,
    )
  }

  if (leftGroup) {
    const pillW = isStory ? 290 : 252
    const pillH = isStory ? 74 : 64
    const pillX = rightQr ? padX : (width - pillW) / 2
    const pillY = footerBaseY + Math.round((qrSize - pillH) / 2) - (opts.showUrl && !rightQr ? 16 : 0)
    drawMuseCodePill(ctx, pillX, pillY, pillW, pillH, opts.entityId, theme)

    if (opts.showUrl) {
      const label = formatDisplayUrl(opts.shareUrl)
      ctx.save()
      ctx.direction = 'ltr'
      ctx.font = `600 ${isStory ? 20 : 17}px ${FONT_FAMILY}`
      ctx.fillStyle = theme.textMuted
      ctx.textAlign = rightQr ? 'left' : 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(label, rightQr ? pillX + 4 : width / 2, pillY + pillH + 10)
      ctx.restore()
    }
  } else if (opts.showUrl) {
    const label = formatDisplayUrl(opts.shareUrl)
    ctx.save()
    ctx.direction = 'ltr'
    ctx.font = `600 ${isStory ? 22 : 19}px ${FONT_FAMILY}`
    ctx.fillStyle = theme.textMuted
    ctx.textAlign = rightQr ? 'left' : 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, rightQr ? padX : width / 2, footerBaseY + qrSize / 2)
    ctx.restore()
  }
}

function drawLyricsBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  wrappedLines: Array<{ dir: 'ltr' | 'rtl'; lines: string[] }>,
  fontSize: number,
  lineHeight: number,
  lineGap: number,
  theme: ShareThemePalette,
  radius: number,
) {
  const blockDir = wrappedLines[0]?.dir ?? 'rtl'
  const isRtl = blockDir === 'rtl'

  ctx.save()
  drawRoundedRect(ctx, x, y, width, height, radius)
  ctx.fillStyle = theme.surface
  ctx.fill()
  ctx.strokeStyle = theme.surfaceBorder
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Accent vertical quote bar on the reading-start side
  const barW = 6
  const barPadY = 18
  const barX = isRtl ? x + width - 18 - barW : x + 18
  drawRoundedRect(ctx, barX, y + barPadY, barW, Math.max(24, height - barPadY * 2), 3)
  ctx.fillStyle = theme.accent
  ctx.fill()

  const textPadX = 38
  let cursorY = y + Math.round((height - computeWrappedBlockHeight(wrappedLines, lineHeight, lineGap)) / 2)
  ctx.fillStyle = theme.textPrimary
  ctx.font = `700 ${fontSize}px ${FONT_FAMILY}`
  ctx.textBaseline = 'top'

  for (let idx = 0; idx < wrappedLines.length; idx++) {
    const entry = wrappedLines[idx]!
    const entryRtl = entry.dir === 'rtl'
    ctx.direction = entry.dir
    ctx.textAlign = entryRtl ? 'right' : 'left'
    const drawX = entryRtl ? x + width - textPadX : x + textPadX

    for (const ln of entry.lines) {
      ctx.fillText(ln, drawX, cursorY)
      cursorY += lineHeight
    }
    if (idx < wrappedLines.length - 1) {
      cursorY += lineGap
    }
  }
  ctx.restore()
}

function drawMuseCodePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  seed: string,
  theme: ShareThemePalette,
) {
  ctx.save()
  drawRoundedRect(ctx, x, y, width, height, 18)
  ctx.fillStyle = theme.surface
  ctx.fill()
  ctx.strokeStyle = theme.surfaceBorder
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()

  const bars = generateMuseCodeBars(seed, 20)
  const gap = Math.max(4, Math.floor((width - 40) / (bars.length * 2.1)))
  const barW = Math.max(4, Math.floor((width - 40 - gap * (bars.length - 1)) / bars.length))
  drawSoundwave(ctx, x + width / 2, y + height / 2, bars.length, barW, gap, height - 20, seed, theme.accent)
}

function drawOuterFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ShareThemePalette,
) {
  ctx.save()
  ctx.strokeStyle = theme.isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.10)'
  ctx.lineWidth = 2
  drawRoundedRect(ctx, 20, 20, width - 40, height - 40, 32)
  ctx.stroke()
  ctx.restore()
}

function drawProceduralArtwork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  theme: ShareThemePalette,
  title: string,
  entityId: string,
) {
  const grad = ctx.createLinearGradient(x, y, x + size, y + size)
  grad.addColorStop(0, theme.bgStart)
  grad.addColorStop(0.5, theme.accentSoft)
  grad.addColorStop(1, theme.bgEnd)
  ctx.fillStyle = theme.isLight ? '#E2E8F0' : theme.bgMid
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = grad
  ctx.fillRect(x, y, size, size)

  // Glowing accent orb
  const orb = ctx.createRadialGradient(
    x + size * 0.3,
    y + size * 0.28,
    size * 0.04,
    x + size * 0.3,
    y + size * 0.28,
    size * 0.72,
  )
  orb.addColorStop(0, theme.accentGlow)
  orb.addColorStop(1, 'transparent')
  ctx.fillStyle = orb
  ctx.fillRect(x, y, size, size)

  // Subtle concentric vinyl grooves
  ctx.save()
  ctx.strokeStyle = theme.isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = Math.max(1.2, size * 0.005)
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size * (0.18 + i * 0.095), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  // Seeded subtle diagonal wave lines
  const bars = generateMuseCodeBars(`${entityId}-art`, 12)
  ctx.save()
  ctx.fillStyle = theme.isLight ? 'rgba(15, 118, 110, 0.14)' : 'rgba(255, 255, 255, 0.08)'
  const barW = Math.max(3, size * 0.018)
  const gap = Math.max(4, size * 0.022)
  const totalW = bars.length * barW + (bars.length - 1) * gap
  let bx = x + (size - totalW) / 2
  const by = y + size * 0.79
  for (const hNorm of bars) {
    const bh = Math.round(size * 0.03 + hNorm * size * 0.075)
    drawRoundedRect(ctx, bx, by - bh / 2, barW, bh, barW / 2)
    ctx.fill()
    bx += barW + gap
  }
  ctx.restore()

  // Crisp monogram or music note glyph
  const monogram = getMonogram(title) || '♪'
  ctx.save()
  ctx.fillStyle = theme.accent
  ctx.font = `800 ${Math.round(size * 0.34)}px ${FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = detectTextDirection(monogram)
  ctx.fillText(monogram, x + size / 2, y + size * 0.48)
  ctx.restore()
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
  theme: ShareThemePalette,
) {
  const matrix = encodeQRMatrix(url)
  const n = matrix.length
  const pad = Math.max(8, Math.round(boxSize * 0.08))
  const cell = (boxSize - pad * 2) / n

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.22)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6
  drawRoundedRect(ctx, x, y, boxSize, boxSize, 18)
  ctx.fillStyle = theme.qrBg
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.fillStyle = theme.qrFg
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r]![c]) {
        ctx.fillRect(
          x + pad + c * cell,
          y + pad + r * cell,
          Math.ceil(cell + 0.15),
          Math.ceil(cell + 0.15),
        )
      }
    }
  }
  ctx.restore()
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawSoundwave(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  count: number,
  barW: number,
  gap: number,
  maxH: number,
  seed: string,
  color: string,
) {
  const waveBars = generateMuseCodeBars(`${seed}-wave`, count)
  const totalW = waveBars.length * barW + (waveBars.length - 1) * gap
  let bx = centerX - totalW / 2

  ctx.save()
  ctx.fillStyle = color
  for (const hNorm of waveBars) {
    const bh = Math.max(8, Math.round(maxH * (0.2 + hNorm * 0.78)))
    drawRoundedRect(ctx, bx, centerY - bh / 2, barW, bh, barW / 2)
    ctx.fill()
    bx += barW + gap
  }
  ctx.restore()
}

function drawVerticalLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: ShareCardRenderOptions,
  coverImg: HTMLImageElement | null,
  theme: ShareThemePalette,
  cleanLyrics: string[],
  hasLyrics: boolean,
  isArtist: boolean,
  note: string,
) {
  const isStory = opts.format === 'story'
  const padX = isStory ? 84 : 76
  const maxTextW = width - padX * 2
  const showFooter = opts.showQr || opts.showMuseCode || opts.showUrl

  const topSafe = opts.showBranding ? (isStory ? 168 : 128) : isStory ? 96 : 72
  const bottomSafe = showFooter ? (isStory ? 264 : 210) : isStory ? 110 : 80
  const availableH = height - topSafe - bottomSafe

  if (opts.showBranding) {
    drawBrandingBadge(ctx, width / 2, isStory ? 78 : 54, theme, 'center', !isStory)
  }

  // Measure every visible section before drawing so the entire block is tightly centered.
  const showArt = opts.template !== 'typography'
  const artSize = !showArt
    ? 0
    : hasLyrics
      ? isStory
        ? cleanLyrics.length >= 4
          ? 240
          : 280
        : cleanLyrics.length >= 4
          ? 164
          : 196
      : isStory
        ? 540
        : 368

  const lyricSpec = computeLyricsTypography(cleanLyrics.length || 1, opts.format)
  const wrappedLyrics = hasLyrics
    ? wrapLyricLines(ctx, cleanLyrics, maxTextW - 56, lyricSpec.fontSize, lyricSpec.maxWrapLines)
    : []
  const lyricBlockH = hasLyrics
    ? computeWrappedBlockHeight(wrappedLyrics, lyricSpec.lineHeight, lyricSpec.lineGap) + (isStory ? 56 : 44)
    : 0

  const titleFontSize = opts.template === 'typography' ? (isStory ? 74 : 58) : hasLyrics ? (isStory ? 42 : 34) : isStory ? 52 : 42
  const titleLineH = Math.round(titleFontSize * 1.32)
  const titleLines = measureWrappedLines(ctx, opts.title, maxTextW, `800 ${titleFontSize}px ${FONT_FAMILY}`, 2)
  const titleH = titleLines.length * titleLineH

  const subText = (opts.artistName || opts.subtitle || '').trim()
  const subFontSize = isStory ? 30 : 25
  const subH = subText ? Math.round(subFontSize * 1.4) : 0

  const showWave = opts.template === 'soundwave'
  const waveH = showWave ? (isStory ? 76 : 60) : 0

  const showNote = Boolean(note) && (opts.template === 'moment' || !hasLyrics)
  const noteFontSize = isStory ? 28 : 22
  const noteLineH = Math.round(noteFontSize * 1.45)
  const noteLines = showNote
    ? measureWrappedLines(ctx, note, maxTextW - 56, `500 ${noteFontSize}px ${FONT_FAMILY}`, 2)
    : []
  const noteH = noteLines.length > 0 ? noteLines.length * noteLineH + 34 : 0

  // Compute balanced inter-element gaps
  const gapArt = showArt ? (hasLyrics ? (isStory ? 46 : 30) : isStory ? 54 : 36) : 0
  const gapLyrics = hasLyrics ? (isStory ? 44 : 28) : 0
  const gapSub = subH > 0 ? (isStory ? 12 : 8) : 0
  const gapWave = showWave ? (isStory ? 38 : 26) : 0
  const gapNote = noteH > 0 ? (isStory ? 34 : 22) : 0

  const totalH =
    artSize +
    gapArt +
    lyricBlockH +
    gapLyrics +
    titleH +
    gapSub +
    subH +
    gapWave +
    waveH +
    gapNote +
    noteH

  let cursorY = topSafe + Math.max(0, (availableH - totalH) / 2)

  // Draw Artwork
  if (showArt) {
    drawArtwork(
      ctx,
      (width - artSize) / 2,
      cursorY,
      artSize,
      isStory ? 40 : 28,
      coverImg,
      theme,
      opts.title,
      opts.entityId,
      isArtist,
    )
    cursorY += artSize + gapArt
  }

  // Draw Lyrics Card (tightly sized, auto RTL/LTR)
  if (hasLyrics) {
    drawLyricsBlock(
      ctx,
      padX,
      cursorY,
      maxTextW,
      lyricBlockH,
      wrappedLyrics,
      lyricSpec.fontSize,
      lyricSpec.lineHeight,
      lyricSpec.lineGap,
      theme,
      isStory ? 28 : 22,
    )
    cursorY += lyricBlockH + gapLyrics
  }

  // Draw Title
  const titleDir = detectTextDirection(opts.title)
  ctx.save()
  ctx.direction = titleDir
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = theme.textPrimary
  ctx.font = `800 ${titleFontSize}px ${FONT_FAMILY}`
  for (let i = 0; i < titleLines.length; i++) {
    ctx.fillText(titleLines[i]!, width / 2, cursorY + i * titleLineH)
  }
  ctx.restore()
  cursorY += titleH + gapSub

  // Draw Artist / Subtitle
  if (subText) {
    ctx.save()
    ctx.direction = detectTextDirection(subText)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = theme.textSecondary
    ctx.font = `500 ${subFontSize}px ${FONT_FAMILY}`
    ctx.fillText(truncateText(ctx, subText, maxTextW), width / 2, cursorY)
    ctx.restore()
    cursorY += subH
  }

  // Draw Soundwave
  if (showWave) {
    cursorY += gapWave
    drawSoundwave(ctx, width / 2, cursorY + waveH / 2, isStory ? 34 : 28, isStory ? 11 : 9, isStory ? 12 : 10, waveH, opts.entityId, theme.accent)
    cursorY += waveH
  }

  // Draw Personal Note pill
  if (noteLines.length > 0) {
    cursorY += gapNote
    const noteDir = detectTextDirection(note)
    ctx.save()
    drawRoundedRect(ctx, padX + 20, cursorY, maxTextW - 40, noteH, 20)
    ctx.fillStyle = theme.surface
    ctx.fill()
    ctx.strokeStyle = theme.surfaceBorder
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.direction = noteDir
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = theme.textSecondary
    ctx.font = `500 ${noteFontSize}px ${FONT_FAMILY}`
    for (let i = 0; i < noteLines.length; i++) {
      ctx.fillText(noteLines[i]!, width / 2, cursorY + 17 + i * noteLineH)
    }
    ctx.restore()
  }

  // Draw Footer
  if (showFooter) {
    drawFooter(ctx, width, height, padX, opts, theme, isStory)
  }
}

function drawWideLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: ShareCardRenderOptions,
  coverImg: HTMLImageElement | null,
  theme: ShareThemePalette,
  cleanLyrics: string[],
  hasLyrics: boolean,
  isArtist: boolean,
  note: string,
) {
  const padX = 72
  const padTop = 58
  const padBottom = 56
  const showFooter = opts.showQr || opts.showMuseCode || opts.showUrl
  const footerH = showFooter ? 92 : 0
  const bodyTop = padTop + (opts.showBranding ? 56 : 12)
  const bodyBottom = height - padBottom - footerH - 12
  const bodyH = bodyBottom - bodyTop

  const mainDir = detectTextDirection(hasLyrics ? cleanLyrics.join(' ') : opts.title)
  const isRtl = mainDir === 'rtl'

  if (opts.showBranding) {
    drawBrandingBadge(ctx, isRtl ? width - padX : padX, padTop - 4, theme, isRtl ? 'right' : 'left', true)
  }

  const showArt = opts.template !== 'typography'
  const artSize = showArt ? Math.min(340, bodyH - 16) : 0
  const artGap = showArt ? 56 : 0
  const artX = isRtl ? width - padX - artSize : padX
  const artY = bodyTop + (bodyH - artSize) / 2

  if (showArt) {
    drawArtwork(ctx, artX, artY, artSize, 28, coverImg, theme, opts.title, opts.entityId, isArtist)
  }

  const contentX = isRtl ? padX : padX + artSize + artGap
  const contentW = width - padX * 2 - (showArt ? artSize + artGap : 0)
  const textAnchorX = isRtl ? contentX + contentW : contentX

  // Measure content block vertically for tight centering
  const lyricSpec = computeLyricsTypography(cleanLyrics.length || 1, 'wide')
  const wrappedLyrics = hasLyrics
    ? wrapLyricLines(ctx, cleanLyrics, contentW - 44, lyricSpec.fontSize, lyricSpec.maxWrapLines)
    : []
  const lyricBlockH = hasLyrics
    ? computeWrappedBlockHeight(wrappedLyrics, lyricSpec.lineHeight, lyricSpec.lineGap) + 34
    : 0

  const titleSize = opts.template === 'typography' ? 54 : hasLyrics ? 34 : 44
  const titleLineH = Math.round(titleSize * 1.28)
  const titleLines = measureWrappedLines(ctx, opts.title, contentW, `800 ${titleSize}px ${FONT_FAMILY}`, 2)
  const titleH = titleLines.length * titleLineH

  const subText = (opts.artistName || opts.subtitle || '').trim()
  const subSize = 23
  const subH = subText ? 34 : 0

  const showWave = opts.template === 'soundwave'
  const waveH = showWave ? 50 : 0

  const showNote = Boolean(note) && (opts.template === 'moment' || !hasLyrics)
  const noteSize = 21
  const noteLines = showNote
    ? measureWrappedLines(ctx, note, contentW - 36, `500 ${noteSize}px ${FONT_FAMILY}`, 2)
    : []
  const noteH = noteLines.length > 0 ? noteLines.length * 30 + 22 : 0

  const totalH =
    lyricBlockH +
    (hasLyrics ? 24 : 0) +
    titleH +
    (subH ? 8 + subH : 0) +
    (showWave ? 22 + waveH : 0) +
    (noteH ? 18 + noteH : 0)

  let cursorY = bodyTop + Math.max(0, (bodyH - totalH) / 2)

  if (hasLyrics) {
    drawLyricsBlock(
      ctx,
      contentX,
      cursorY,
      contentW,
      lyricBlockH,
      wrappedLyrics,
      lyricSpec.fontSize,
      lyricSpec.lineHeight,
      lyricSpec.lineGap,
      theme,
      20,
    )
    cursorY += lyricBlockH + 24
  }

  ctx.save()
  ctx.direction = detectTextDirection(opts.title)
  ctx.textAlign = isRtl ? 'right' : 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = theme.textPrimary
  ctx.font = `800 ${titleSize}px ${FONT_FAMILY}`
  for (let i = 0; i < titleLines.length; i++) {
    ctx.fillText(titleLines[i]!, textAnchorX, cursorY + i * titleLineH)
  }
  ctx.restore()
  cursorY += titleH

  if (subText) {
    cursorY += 8
    ctx.save()
    ctx.direction = detectTextDirection(subText)
    ctx.textAlign = isRtl ? 'right' : 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = theme.textSecondary
    ctx.font = `500 ${subSize}px ${FONT_FAMILY}`
    ctx.fillText(truncateText(ctx, subText, contentW), textAnchorX, cursorY)
    ctx.restore()
    cursorY += subH
  }

  if (showWave) {
    cursorY += 22
    const waveBars = generateMuseCodeBars(`${opts.entityId}-wave`, 26)
    const barW = 7
    const gap = 8
    const waveW = waveBars.length * barW + (waveBars.length - 1) * gap
    const waveStartX = isRtl ? textAnchorX - waveW : textAnchorX
    drawSoundwave(ctx, waveStartX + waveW / 2, cursorY + waveH / 2, waveBars.length, barW, gap, waveH, opts.entityId, theme.accent)
    cursorY += waveH
  }

  if (noteLines.length > 0) {
    cursorY += 18
    ctx.save()
    drawRoundedRect(ctx, contentX, cursorY, contentW, noteH, 16)
    ctx.fillStyle = theme.surface
    ctx.fill()
    ctx.strokeStyle = theme.surfaceBorder
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.direction = detectTextDirection(note)
    ctx.textAlign = isRtl ? 'right' : 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = theme.textSecondary
    ctx.font = `500 ${noteSize}px ${FONT_FAMILY}`
    for (let i = 0; i < noteLines.length; i++) {
      ctx.fillText(noteLines[i]!, isRtl ? contentX + contentW - 18 : contentX + 18, cursorY + 11 + i * 30)
    }
    ctx.restore()
  }

  if (showFooter) {
    const footerY = height - padBottom - 74
    const leftEdge = padX
    const rightEdge = width - padX

    if (opts.showQr) {
      drawQrOnCanvas(ctx, getCompactQrUrl(opts.shareUrl), isRtl ? leftEdge : rightEdge - 88, footerY - 14, 88, theme)
    }

    if (opts.showMuseCode) {
      const codeX = isRtl
        ? opts.showQr
          ? leftEdge + 110
          : leftEdge
        : opts.showQr
          ? rightEdge - 110 - 208
          : rightEdge - 208
      drawMuseCodePill(ctx, codeX, footerY + 6, 208, 56, opts.entityId, theme)
    }

    if (opts.showUrl) {
      const label = formatDisplayUrl(opts.shareUrl)
      ctx.save()
      ctx.direction = 'ltr'
      ctx.font = `600 18px ${FONT_FAMILY}`
      ctx.fillStyle = theme.textMuted
      ctx.textAlign = isRtl ? 'right' : 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, isRtl ? rightEdge : leftEdge, footerY + 34)
      ctx.restore()
    }
  }
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return
  try {
    const fontLoads = [
      document.fonts.load(`500 28px ${FONT_FAMILY}`),
      document.fonts.load(`700 36px ${FONT_FAMILY}`),
      document.fonts.load(`800 48px ${FONT_FAMILY}`),
    ]
    await Promise.race([
      Promise.allSettled(fontLoads).then(() => document.fonts.ready),
      new Promise<void>((resolve) => setTimeout(resolve, FONT_READY_TIMEOUT_MS)),
    ])
  } catch {
    // Proceed with fallback system font cleanly
  }
}

function extractDominantAccent(img: HTMLImageElement): null | string {
  try {
    const sample = document.createElement('canvas')
    sample.width = 32
    sample.height = 32
    const ctx = sample.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, 32, 32)
    const { data } = ctx.getImageData(0, 0, 32, 32)

    let bestScore = -1
    let bestHex: null | string = null
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]!
      const g = data[i + 1]!
      const b = data[i + 2]!
      const a = data[i + 3]!
      if (a < 180) continue
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      const luma = (r * 299 + g * 587 + b * 114) / 1000
      const lumaWeight = luma < 35 || luma > 235 ? 0.15 : 1
      const score = (sat * 1.8 + (max - min) / 255) * lumaWeight
      if (score > bestScore && max - min > 20) {
        bestScore = score
        bestHex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase()
      }
    }
    return bestHex
  } catch {
    return null
  }
}

/**
 * Probes a 1×1 offscreen canvas to guarantee the decoded image will NEVER taint
 * the final high-DPI export canvas during `toBlob()`.
 */
function isCanvasExportSafe(img: HTMLImageElement): boolean {
  try {
    const probe = document.createElement('canvas')
    probe.width = 1
    probe.height = 1
    const ctx = probe.getContext('2d')
    if (!ctx) return false
    ctx.drawImage(img, 0, 0, 1, 1)
    ctx.getImageData(0, 0, 1, 1)
    return true
  } catch {
    return false
  }
}

function loadAndVerifyCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    const timer = setTimeout(() => {
      img.onload = null
      img.onerror = null
      resolve(null)
    }, COVER_LOAD_TIMEOUT_MS)

    img.onload = () => {
      clearTimeout(timer)
      if (isCanvasExportSafe(img)) {
        resolve(img)
      } else {
        resolve(null)
      }
    }

    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }

    img.src = url
  })
}

async function loadSafeCoverImage(opts: ShareCardRenderOptions): Promise<HTMLImageElement | null> {
  if (!opts.coverUrl && opts.entityType !== 'track' && opts.entityType !== 'moment') {
    return null
  }

  let authToken: null | string = null
  try {
    authToken = useUserAuthStore().token ?? null
  } catch {
    authToken = null
  }

  const candidates = resolveSafeCoverCandidates({
    authToken,
    coverUrl: opts.coverUrl,
    entityId: opts.entityId,
    entityType: opts.entityType,
  })

  for (const url of candidates) {
    const img = await loadAndVerifyCorsImage(url)
    if (img) return img
  }
  return null
}

function measureWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
  maxLines: number,
): string[] {
  const clean = text.trim()
  if (!clean) return []

  ctx.save()
  ctx.font = font
  const words = clean.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)

  const visible = lines.slice(0, maxLines)
  if (lines.length > maxLines && visible.length > 0) {
    visible[visible.length - 1] = truncateText(ctx, `${visible[visible.length - 1]!}…`, maxWidth)
  }
  ctx.restore()
  return visible
}

function resolveActiveLyrics(opts: ShareCardRenderOptions): string[] {
  const explicitShow = opts.includeLyrics ?? opts.template === 'lyrics'
  if (!explicitShow) return []
  return normalizeLyricLines(opts.lyricLines)
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out.trimEnd()}…`
}

function wrapLyricLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxWidth: number,
  fontSize: number,
  maxWrapLines: number,
): Array<{ dir: 'ltr' | 'rtl'; lines: string[] }> {
  ctx.save()
  ctx.font = `700 ${fontSize}px ${FONT_FAMILY}`
  const result = lines.map((line) => ({
    dir: detectTextDirection(line),
    lines: measureWrappedLines(ctx, line, maxWidth, `700 ${fontSize}px ${FONT_FAMILY}`, maxWrapLines),
  }))
  ctx.restore()
  return result
}
