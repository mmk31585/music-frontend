import { isExternalObjectStorageUrl, isPresignedUrl } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

import { encodeQRMatrix, generateMuseCodeBars } from './qrEncoder'

export interface ShareCardRenderOptions {
  accentColor?: string
  artistName?: null | string
  coverUrl?: null | string
  entityId: string
  format: ShareFormat
  lyricLines?: string[]
  personalNote?: string
  shareUrl: string
  showBranding: boolean
  showMuseCode: boolean
  showQr: boolean
  subtitle?: string
  template: ShareTemplateId
  title: string
}
export type ShareFormat = 'post' | 'story'

export type ShareTemplateId = 'cinematic' | 'classic' | 'lyrics' | 'moment' | 'soundwave' | 'typography'

export async function renderShareCardBlob(opts: ShareCardRenderOptions): Promise<Blob> {
  const width = 1080
  const height = opts.format === 'story' ? 1920 : 1080
  const accent = opts.accentColor || '#f59e0b'

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const coverImg = opts.coverUrl ? await loadImage(opts.coverUrl) : null

  // 1. Background
  ctx.fillStyle = '#08090c'
  ctx.fillRect(0, 0, width, height)

  if (coverImg) {
    ctx.save()
    ctx.globalAlpha = opts.template === 'cinematic' ? 0.55 : 0.34
    ctx.filter = opts.template === 'cinematic' ? 'blur(28px) saturate(1.3)' : 'blur(64px) saturate(1.4)'
    const scale = Math.max(width / coverImg.width, height / coverImg.height) * 1.1
    const dw = coverImg.width * scale
    const dh = coverImg.height * scale
    ctx.drawImage(coverImg, (width - dw) / 2, (height - dh) / 2, dw, dh)
    ctx.restore()
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height)
  grad.addColorStop(0, 'rgba(8,9,12,0.55)')
  grad.addColorStop(0.5, 'rgba(8,9,12,0.72)')
  grad.addColorStop(1, 'rgba(8,9,12,0.95)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // Subtle ambient glow
  const radial = ctx.createRadialGradient(width * 0.5, height * 0.32, 40, width * 0.5, height * 0.32, 560)
  radial.addColorStop(0, `${accent}33`)
  radial.addColorStop(1, 'transparent')
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, width, height)

  // 2. Top Branding Pill
  if (opts.showBranding) {
    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    drawRoundedRect(ctx, width / 2 - 120, 72, 240, 48, 24)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 22px Vazirmatn, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('MUSE · میوز', width / 2, 97)
    ctx.restore()
  }

  // 3. Center Composition by Template
  const isStory = opts.format === 'story'
  const centerY = isStory ? 620 : 420

  if (opts.template !== 'typography') {
    const artSize = opts.template === 'lyrics' ? (isStory ? 340 : 220) : isStory ? 560 : 380
    const artX = (width - artSize) / 2
    const artY = opts.template === 'lyrics' ? (isStory ? 220 : 150) : centerY - artSize / 2

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.65)'
    ctx.shadowBlur = 48
    ctx.shadowOffsetY = 20
    drawRoundedRect(ctx, artX, artY, artSize, artSize, 36)
    ctx.fillStyle = '#14151c'
    ctx.fill()
    ctx.clip()

    if (coverImg) {
      ctx.drawImage(coverImg, artX, artY, artSize, artSize)
    } else {
      const fb = ctx.createLinearGradient(artX, artY, artX + artSize, artY + artSize)
      fb.addColorStop(0, `${accent}55`)
      fb.addColorStop(1, '#1e202c')
      ctx.fillStyle = fb
      ctx.fillRect(artX, artY, artSize, artSize)
    }
    ctx.restore()
  }

  // 4. Title & Artist / Lyrics / Soundwave
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  if (opts.template === 'lyrics' && opts.lyricLines && opts.lyricLines.length > 0) {
    const cleanLines = opts.lyricLines.map((l) => l.trim()).filter(Boolean).slice(0, 4)
    const rtlRegex = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/
    const lyricFontSize = cleanLines.length === 1 ? 52 : cleanLines.length >= 4 ? 38 : 44
    const lineHeight = Math.round(lyricFontSize * 1.48)
    const padX = 92
    const maxW = width - padX * 2
    const startY = isStory ? 650 : 420

    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${lyricFontSize}px Vazirmatn, sans-serif`
    let usedH = 0
    for (const line of cleanLines) {
      const isRtl = rtlRegex.test(line)
      ctx.direction = isRtl ? 'rtl' : 'ltr'
      ctx.textAlign = isRtl ? 'right' : 'left'
      const drawX = isRtl ? width - padX : padX
      const hLine = drawWrappedText(ctx, line, drawX, startY + usedH, maxW, lineHeight, 3)
      usedH += hLine + 16
    }

    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.88)'
    ctx.font = '700 34px Vazirmatn, sans-serif'
    ctx.fillText(opts.title, width / 2, startY + usedH + 34)
    if (opts.artistName) {
      ctx.fillStyle = 'rgba(255,255,255,0.62)'
      ctx.font = '500 26px Vazirmatn, sans-serif'
      ctx.fillText(opts.artistName, width / 2, startY + usedH + 82)
    }
  } else {
    const titleY =
      opts.template === 'typography' ? (isStory ? 540 : 320) : isStory ? 960 : 660
    ctx.fillStyle = '#ffffff'
    ctx.font = opts.template === 'typography' ? '900 68px Vazirmatn, sans-serif' : '800 48px Vazirmatn, sans-serif'
    const titleH = drawWrappedText(ctx, opts.title, width / 2, titleY, width - 140, 66, 2)

    if (opts.artistName) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.font = '500 32px Vazirmatn, sans-serif'
      ctx.fillText(opts.artistName, width / 2, titleY + titleH + 16)
    }

    if (opts.template === 'soundwave') {
      const waveBars = generateMuseCodeBars(opts.entityId + '-wave', 28)
      const waveY = titleY + titleH + 92
      const barW = 10
      const gap = 12
      const totalW = waveBars.length * barW + (waveBars.length - 1) * gap
      let wx = (width - totalW) / 2
      ctx.fillStyle = accent
      for (const hNorm of waveBars) {
        const bh = Math.round(18 + hNorm * 66)
        drawRoundedRect(ctx, wx, waveY + (84 - bh) / 2, barW, bh, 5)
        ctx.fill()
        wx += barW + gap
      }
    }

    if (opts.template === 'moment' && opts.personalNote?.trim()) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.font = '500 28px Vazirmatn, sans-serif'
      drawWrappedText(ctx, opts.personalNote.trim(), width / 2, titleY + titleH + 88, width - 180, 44, 2)
    }
  }
  ctx.restore()

  // 5. Bottom Footer: MUSE Code & QR Code
  const footerY = height - 210
  if (opts.showMuseCode) {
    const bars = generateMuseCodeBars(opts.entityId, 20)
    const barW = 8
    const gap = 9
    const startX = opts.showQr ? 110 : (width - (bars.length * barW + (bars.length - 1) * gap)) / 2
    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    drawRoundedRect(ctx, startX - 24, footerY + 26, bars.length * (barW + gap) + 40, 84, 20)
    ctx.fill()

    ctx.fillStyle = accent
    let bx = startX
    for (const hNorm of bars) {
      const bh = Math.round(14 + hNorm * 44)
      drawRoundedRect(ctx, bx, footerY + 68 - bh / 2, barW, bh, 4)
      ctx.fill()
      bx += barW + gap
    }
    ctx.restore()
  }

  if (opts.showQr) {
    drawQrOnCanvas(ctx, opts.shareUrl, width - 240, footerY - 10, 148)
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to export PNG'))
    }, 'image/png')
  })
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
) {
  const matrix = encodeQRMatrix(url)
  const n = matrix.length
  const pad = 10
  const cell = (boxSize - pad * 2) / n

  ctx.save()
  drawRoundedRect(ctx, x, y, boxSize, boxSize, 16)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.fillStyle = '#090a0f'
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r]![c]) {
        ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell))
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
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3,
): number {
  const words = text.trim().split(/\s+/)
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
    visible[visible.length - 1] = `${visible[visible.length - 1]!.slice(0, -1)}…`
  }

  for (let i = 0; i < visible.length; i++) {
    ctx.fillText(visible[i]!, x, y + i * lineHeight)
  }
  return visible.length * lineHeight
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  const src = normalizeMediaUrl(url) || url
  const isCrossOriginS3 =
    typeof window !== 'undefined' &&
    (isExternalObjectStorageUrl(src) || isPresignedUrl(src)) &&
    !src.startsWith(window.location.origin)
  if (isCrossOriginS3) return Promise.resolve(null)

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}
