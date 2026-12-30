import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { clearPlaybackTrackCache, usePlayerApi } from '@/services/api/player/routes'
import { AudioEngine } from '@/services/player/audio-engine'
import { PreloadManager } from '@/services/player/preload-manager'
import { getPresignedExpiresAt, isFreshPresignedUrl } from '@/utils/coverFallback'

const mockUseRequest = vi.fn()

vi.mock('@/composables/useRequest', () => ({
  useRequest: (...args: unknown[]) => mockUseRequest(...args),
}))

function formatAmzDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function makePresignedUrl(offsetMs: number, expiresSec = 900): string {
  const signedAt = new Date(Date.now() + offsetMs)
  const amzDate = formatAmzDate(signedAt)
  return `https://bucket.s3.us-east-1.amazonaws.com/audio/t1.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=${amzDate}&X-Amz-Expires=${expiresSec}&X-Amz-Signature=deadbeef`
}

describe('player startup performance optimizations', () => {
  beforeEach(() => {
    clearPlaybackTrackCache()
    mockUseRequest.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('presigned URL freshness helpers', () => {
    it('accepts fresh AWS SigV4 presigned URLs with >= 60s remaining', () => {
      const freshUrl = makePresignedUrl(0, 900)
      expect(getPresignedExpiresAt(freshUrl)).not.toBeNull()
      expect(isFreshPresignedUrl(freshUrl)).toBe(true)
    })

    it('rejects expired or nearly expired AWS SigV4 presigned URLs', () => {
      const expiredUrl = makePresignedUrl(-1000_000, 900)
      const almostExpiredUrl = makePresignedUrl(-870_000, 900) // ~30s remaining
      expect(isFreshPresignedUrl(expiredUrl)).toBe(false)
      expect(isFreshPresignedUrl(almostExpiredUrl)).toBe(false)
    })

    it('returns false/null for non-presigned URLs', () => {
      expect(getPresignedExpiresAt('/api/v1/player/tracks/t1/stream')).toBeNull()
      expect(isFreshPresignedUrl('/api/v1/player/tracks/t1/stream')).toBe(false)
    })
  })

  describe('buildPlaybackTrack direct presigned URL handling', () => {
    it('keeps a fresh presigned audio_url untouched without muse_cors mutation', () => {
      const freshUrl = makePresignedUrl(0, 900)
      const track = buildPlaybackTrack({
        audio_url: freshUrl,
        id: 't1',
        title: 'Fresh Track',
      })
      expect(track.streamUrl).toBe(freshUrl)
      expect(track.streamUrl).not.toContain('muse_cors=1')
    })

    it('falls back to /player/tracks/:id/stream when presigned audio_url is expired', () => {
      const expiredUrl = makePresignedUrl(-1000_000, 900)
      const track = buildPlaybackTrack({
        audio_url: expiredUrl,
        id: 't1',
        title: 'Expired Track',
      })
      expect(track.streamUrl).toContain('/player/tracks/t1/stream')
    })
  })

  describe('usePlayerApi().getPlaybackTrack caching & dedupe', () => {
    it('caches fresh playback metadata in memory so replay hits 0 network requests', async () => {
      const freshUrl = makePresignedUrl(0, 900)
      mockUseRequest.mockResolvedValueOnce({
        artistName: 'Artist',
        id: 't1',
        streamUrl: freshUrl,
        title: 'Track 1',
      })

      const api = usePlayerApi()
      const first = await api.getPlaybackTrack('t1')
      const second = await api.getPlaybackTrack('t1')

      expect(mockUseRequest).toHaveBeenCalledTimes(1)
      expect(first.streamUrl).toBe(freshUrl)
      expect(second).toEqual(first)
    })

    it('deduplicates concurrent in-flight requests for the same track ID', async () => {
      const freshUrl = makePresignedUrl(0, 900)
      mockUseRequest.mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  artistName: 'Artist',
                  id: 't2',
                  streamUrl: freshUrl,
                  title: 'Track 2',
                }),
              10,
            ),
          ),
      )

      const api = usePlayerApi()
      const [a, b] = await Promise.all([api.getPlaybackTrack('t2'), api.getPlaybackTrack('t2')])

      expect(mockUseRequest).toHaveBeenCalledTimes(1)
      expect(a).toEqual(b)
    })

    it('does not cache presigned URLs that are expiring within 60 seconds', async () => {
      const expiringUrl = makePresignedUrl(-870_000, 900)
      const freshUrl = makePresignedUrl(0, 900)
      mockUseRequest
        .mockResolvedValueOnce({
          artistName: 'Artist',
          id: 't3',
          streamUrl: expiringUrl,
          title: 'Track 3',
        })
        .mockResolvedValueOnce({
          artistName: 'Artist',
          id: 't3',
          streamUrl: freshUrl,
          title: 'Track 3',
        })

      const api = usePlayerApi()
      await api.getPlaybackTrack('t3')
      const second = await api.getPlaybackTrack('t3')

      expect(mockUseRequest).toHaveBeenCalledTimes(2)
      expect(second.streamUrl).toBe(freshUrl)
    })
  })

  describe('AudioEngine & PreloadManager CORS defaults', () => {
    it('does not force crossOrigin=anonymous on AudioEngine by default', () => {
      const engine = new AudioEngine()
      expect(engine.element.crossOrigin).toBeNull()
      expect(engine.element.preload).toBe('auto')
      expect(engine.usesCors).toBe(false)
      engine.dispose()
    })

    it('does not force crossOrigin=anonymous on PreloadManager by default', () => {
      const pm = new PreloadManager()
      const loadSpy = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
      const nextUrl = 'https://bucket.s3.us-east-1.amazonaws.com/audio/next.mp3'
      pm.preload(nextUrl)
      const preloadEl = (pm as unknown as { slots: Map<string, HTMLAudioElement> }).slots.get(nextUrl)
      expect(preloadEl).toBeDefined()
      expect(preloadEl?.crossOrigin).toBeNull()
      expect(loadSpy).not.toHaveBeenCalled()
      pm.cancel()
    })

    it('does not call redundant audio.load() when switching to a new src', async () => {
      const engine = new AudioEngine()
      const loadSpy = vi.spyOn(engine.element, 'load').mockImplementation(() => {})
      await engine.load('https://bucket.s3.us-east-1.amazonaws.com/audio/a.mp3')
      expect(loadSpy).not.toHaveBeenCalled()
      expect(engine.element.crossOrigin).toBeNull()
      engine.dispose()
    })
  })
})
