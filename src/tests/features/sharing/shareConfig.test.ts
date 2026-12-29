import { describe, expect, it } from 'vitest'

import {
  buildQuickShareUrls,
  buildShareCaption,
  computeLyricsTypography,
  deriveDynamicThemeFromColor,
  detectTextDirection,
  formatDisplayUrl,
  getCompactQrUrl,
  normalizeLyricLines,
  resolveSafeCoverCandidates,
  sanitizeShareFilename,
  SHARE_FORMATS,
  SHARE_THEMES,
} from '@/features/sharing/shareConfig'

describe('shareConfig', () => {
  describe('aspect ratio specs', () => {
    it('defines exact export dimensions for story (9:16), post (1:1), and wide (16:9)', () => {
      expect(SHARE_FORMATS.story.width).toBe(1080)
      expect(SHARE_FORMATS.story.height).toBe(1920)
      expect(SHARE_FORMATS.post.width).toBe(1080)
      expect(SHARE_FORMATS.post.height).toBe(1080)
      expect(SHARE_FORMATS.wide.width).toBe(1200)
      expect(SHARE_FORMATS.wide.height).toBe(675)
    })
  })

  describe('detectTextDirection', () => {
    it('detects Persian text as rtl and English text as ltr', () => {
      expect(detectTextDirection('شب‌های تهران با صدای تو')).toBe('rtl')
      expect(detectTextDirection('Dancing in the midnight rain')).toBe('ltr')
      expect(detectTextDirection('   ')).toBe('rtl')
      expect(detectTextDirection('MUSE — میوز با تمام عشق')).toBe('rtl')
      expect(detectTextDirection('Hello world سلام')).toBe('ltr')
    })
  })

  describe('normalizeLyricLines', () => {
    it('strips LRC timestamps, trims whitespace, drops empties, and caps at 4 lines', () => {
      const input = [
        '[00:12.45]  در دل شب  ',
        '',
        '[01:02.00] خط دوم',
        '   ',
        'خط سوم',
        'خط چهارم',
        'خط پنجم که نباید باشد',
      ]
      expect(normalizeLyricLines(input)).toEqual(['در دل شب', 'خط دوم', 'خط سوم', 'خط چهارم'])
    })
  })

  describe('computeLyricsTypography', () => {
    it('scales font sizes down cleanly as lyric line count increases across formats', () => {
      for (const format of ['story', 'post', 'wide'] as const) {
        const one = computeLyricsTypography(1, format)
        const two = computeLyricsTypography(2, format)
        const four = computeLyricsTypography(4, format)
        expect(one.fontSize).toBeGreaterThan(two.fontSize)
        expect(two.fontSize).toBeGreaterThan(four.fontSize)
        expect(one.lineHeight).toBeGreaterThan(one.fontSize)
      }
    })
  })

  describe('sanitizeShareFilename', () => {
    it('produces clean PNG filenames preserving Persian and Latin characters', () => {
      expect(sanitizeShareFilename('ترنج / محسن نامجو?', 'track', 'story')).toBe(
        'muse-ترنج-محسن-نامجو-story.png',
      )
      expect(sanitizeShareFilename('Midnight Echoes: Live!', 'album', 'wide')).toBe(
        'muse-Midnight-Echoes-Live-wide.png',
      )
      expect(sanitizeShareFilename('///???', 'playlist', 'post')).toBe('muse-playlist-post.png')
    })
  })

  describe('buildShareCaption & buildQuickShareUrls', () => {
    it('includes lyric snippet and note when enabled', () => {
      const caption = buildShareCaption({
        artistName: 'محسن نامجو',
        includeLyrics: true,
        lyricLines: ['[00:10.00] ترنج من', 'کجایی'],
        personalNote: 'برای رانندگی شبانه',
        title: 'ترنج',
        type: 'track',
      })
      expect(caption).toContain('«ترنج من\nکجایی»')
      expect(caption).toContain('برای رانندگی شبانه')
      expect(caption).toContain('ترنج')
      expect(caption).toContain('محسن نامجو')
    })

    it('omits lyrics when includeLyrics is false', () => {
      const caption = buildShareCaption({
        artistName: 'Sogand',
        includeLyrics: false,
        lyricLines: ['Secret lyric line'],
        title: 'Tehran',
        type: 'track',
      })
      expect(caption).not.toContain('Secret lyric line')
      expect(caption).toContain('Tehran')
    })

    it('encodes Telegram, WhatsApp, and X quick share links cleanly', () => {
      const urls = buildQuickShareUrls('https://muse.app/track/42?ref=share', 'سلام دنیا #muse')
      expect(urls.telegram).toContain('https://t.me/share/url?url=')
      expect(urls.telegram).toContain(encodeURIComponent('https://muse.app/track/42?ref=share'))
      expect(urls.whatsapp).toContain('https://wa.me/?text=')
      expect(urls.whatsapp).toContain(encodeURIComponent('سلام دنیا #muse'))
      expect(urls.x).toContain('https://twitter.com/intent/tweet?text=')
      expect(urls.x).toContain(encodeURIComponent('https://muse.app/track/42?ref=share'))
    })
  })

  describe('theme & URL helpers', () => {
    it('provides Tehran After Dark preset themes with strong contrast polarity', () => {
      expect(SHARE_THEMES['obsidian-turquoise'].accent).toBe('#2DD4BF')
      expect(SHARE_THEMES['obsidian-turquoise'].isLight).toBe(false)
      expect(SHARE_THEMES['warm-amber'].accent).toBe('#F59E0B')
      expect(SHARE_THEMES['midnight-violet'].isLight).toBe(false)
      expect(SHARE_THEMES['minimal-light'].isLight).toBe(true)
    })

    it('derives valid dynamic theme even from dark or invalid hex inputs', () => {
      const darkDerived = deriveDynamicThemeFromColor('#112233')
      expect(darkDerived.id).toBe('cover')
      expect(darkDerived.accent).toMatch(/^#[0-9A-F]{6}$/)
      expect(darkDerived.isLight).toBe(false)

      const fallbackDerived = deriveDynamicThemeFromColor('not-a-color', 'seed-1')
      expect(fallbackDerived.accent).toMatch(/^#[0-9A-F]{6}$/)
    })

    it('formats short display URLs and strips ref query when QR URL is long', () => {
      expect(formatDisplayUrl('https://muse.app/track/123?ref=share')).toBe('muse.app/track/123')
      const longUrl = 'https://muse.app/track/123e4567-e89b-12d3-a456-426614174000?ref=share'
      expect(getCompactQrUrl(longUrl)).toBe(
        'https://muse.app/track/123e4567-e89b-12d3-a456-426614174000',
      )
      expect(getCompactQrUrl('https://muse.app/t/1?ref=share')).toBe('https://muse.app/t/1?ref=share')
    })
  })

  describe('resolveSafeCoverCandidates', () => {
    it('never exposes raw presigned S3/R2/Arvan URLs directly to exportable canvas', () => {
      const presigned =
        'https://bucket.s3.eu-central-1.amazonaws.com/cover.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef'
      const trackCandidates = resolveSafeCoverCandidates({
        apiBase: 'https://api.muse.app/api/v1',
        authToken: 'tok-123',
        coverUrl: presigned,
        entityId: 'track-9',
        entityType: 'track',
        origin: 'https://muse.app',
      })
      expect(trackCandidates).not.toContain(presigned)
      expect(trackCandidates).toEqual([
        'https://api.muse.app/api/v1/player/tracks/track-9/cover?token=tok-123',
        'https://api.muse.app/api/v1/public/media/cover/track-9',
      ])

      const albumCandidates = resolveSafeCoverCandidates({
        apiBase: 'https://api.muse.app/api/v1',
        coverUrl: presigned,
        entityId: 'alb-1',
        entityType: 'album',
        origin: 'https://muse.app',
      })
      expect(albumCandidates).toEqual([])
    })

    it('allows same-origin and relative covers directly', () => {
      const candidates = resolveSafeCoverCandidates({
        apiBase: '/api/v1',
        coverUrl: '/covers/toranj.jpg',
        entityId: 'alb-2',
        entityType: 'album',
        origin: 'https://muse.app',
      })
      expect(candidates).toEqual(['/covers/toranj.jpg'])
    })
  })
})
