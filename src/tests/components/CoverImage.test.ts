import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'
import { normalizeTrackCard } from '@/services/api/home/types'
import {
  buildCoverCandidates,
  buildTrackCoverFallbackUrl,
  COVER_LOAD_TIMEOUT_MS,
  COVER_RETRY_DELAY_MS,
  resolveCoverField,
  shouldRetryCoverUrl,
} from '@/utils/coverFallback'

interface MockObserverRecord {
  callback: IntersectionObserverCallback
  disconnect: ReturnType<typeof vi.fn<() => void>>
  observe: ReturnType<typeof vi.fn<(target: Element) => void>>
}

let observers: MockObserverRecord[] = []

function installMockIntersectionObserver() {
  observers = []
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Document | Element | null = null
    readonly rootMargin: string = ''
    readonly thresholds: ReadonlyArray<number> = []
    private record: MockObserverRecord

    constructor(callback: IntersectionObserverCallback) {
      this.record = {
        callback,
        disconnect: vi.fn(),
        observe: vi.fn(),
      }
      observers.push(this.record)
    }

    disconnect() {
      this.record.disconnect()
    }

    observe(target: Element) {
      this.record.observe(target)
    }

    takeRecords(): IntersectionObserverEntry[] {
      return []
    }

    unobserve() {}
  }

  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
}

function triggerIntersect(index = 0, isIntersecting = true) {
  const record = observers[index]
  if (!record) throw new Error(`No observer at index ${index}`)
  record.callback(
    [{ isIntersecting } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  )
}

function makeAmzTimestamp(offsetMs: number): string {
  const d = new Date(Date.now() + offsetMs)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  )
}

describe('coverFallback helpers', () => {
  it('resolves all cover field aliases and skips blank values', () => {
    expect(resolveCoverField({ cover_url: '   ', coverUrl: 'https://cdn/camel.jpg' })).toBe(
      'https://cdn/camel.jpg',
    )
    expect(resolveCoverField({ cover_large: 'https://cdn/large.jpg' })).toBe(
      'https://cdn/large.jpg',
    )
    expect(resolveCoverField({ cover_small: 'https://cdn/small.jpg' })).toBe(
      'https://cdn/small.jpg',
    )
    expect(resolveCoverField({ thumbnail: 'https://cdn/thumb.jpg' })).toBe('https://cdn/thumb.jpg')
    expect(resolveCoverField({ image_url: 'https://cdn/image.jpg' })).toBe('https://cdn/image.jpg')
    expect(resolveCoverField({ track_cover_url: 'https://cdn/trk.jpg' })).toBe(
      'https://cdn/trk.jpg',
    )
    expect(resolveCoverField({ imageUrl: 'https://cdn/image-camel.jpg' })).toBe(
      'https://cdn/image-camel.jpg',
    )
    expect(resolveCoverField({})).toBeUndefined()
  })

  it('normalizes TrackCardResponse with extended cover aliases', () => {
    expect(
      normalizeTrackCard({ id: 't1', thumbnail: 'https://cdn/thumb.jpg', title: 'A' }).cover_url,
    ).toBe('https://cdn/thumb.jpg')
    expect(
      normalizeTrackCard({ id: 't2', image_url: 'https://cdn/img.jpg', title: 'B' }).cover_url,
    ).toBe('https://cdn/img.jpg')
    expect(
      normalizeTrackCard({ coverUrl: 'https://cdn/camel.jpg', id: 't3', title: 'C' }).cover_url,
    ).toBe('https://cdn/camel.jpg')
  })

  it('builds backend cover fallback URL safely', () => {
    expect(buildTrackCoverFallbackUrl('track 1/2', 'https://api.muse.ir/api/v1/')).toBe(
      'https://api.muse.ir/api/v1/player/tracks/track%201%2F2/cover',
    )
    expect(buildTrackCoverFallbackUrl('', 'https://api.muse.ir/api/v1')).toBe('')
    expect(buildTrackCoverFallbackUrl(null, 'https://api.muse.ir/api/v1')).toBe('')
  })

  it('preserves fresh presigned URLs without mutation and skips expired ones when fallback exists', () => {
    const freshUrl = `https://bucket.s3.eu-central-1.amazonaws.com/cover.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=${makeAmzTimestamp(-60_000)}&X-Amz-Expires=3600&X-Amz-Signature=abc`
    const freshCandidates = buildCoverCandidates({
      apiBase: '/api/v1',
      src: freshUrl,
      trackId: 't-1',
    })
    expect(freshCandidates).toEqual([freshUrl, '/api/v1/player/tracks/t-1/cover'])
    expect(freshCandidates[0]).not.toContain('muse_cors=1')

    const expiredUrl = `https://bucket.s3.eu-central-1.amazonaws.com/cover.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=${makeAmzTimestamp(-7200_000)}&X-Amz-Expires=900&X-Amz-Signature=old`
    const expiredCandidates = buildCoverCandidates({
      apiBase: '/api/v1',
      src: expiredUrl,
      trackId: 't-2',
    })
    expect(expiredCandidates).toEqual(['/api/v1/player/tracks/t-2/cover'])
  })

  it('orders primary, explicit fallbackSrc, and derived backend cover without duplicates', () => {
    expect(
      buildCoverCandidates({
        apiBase: '/api/v1',
        fallbackSrc: 'https://cdn.example/fallback.jpg',
        src: 'https://cdn.example/primary.jpg',
        trackId: 't-3',
      }),
    ).toEqual([
      'https://cdn.example/primary.jpg',
      'https://cdn.example/fallback.jpg',
      '/api/v1/player/tracks/t-3/cover',
    ])

    expect(
      buildCoverCandidates({
        apiBase: '/api/v1',
        fallbackSrc: '/api/v1/player/tracks/t-3/cover',
        src: 'https://cdn.example/primary.jpg',
        trackId: 't-3',
      }),
    ).toEqual(['https://cdn.example/primary.jpg', '/api/v1/player/tracks/t-3/cover'])
  })

  it('only retries non-presigned non-backend cover URLs', () => {
    expect(shouldRetryCoverUrl('https://cdn.example/cover.jpg')).toBe(true)
    expect(shouldRetryCoverUrl('/static/cover.jpg')).toBe(true)
    expect(shouldRetryCoverUrl('data:image/png;base64,abc')).toBe(false)
    expect(shouldRetryCoverUrl('blob:https://muse.ir/123')).toBe(false)
    expect(shouldRetryCoverUrl('/api/v1/player/tracks/42/cover')).toBe(false)
    expect(
      shouldRetryCoverUrl(
        'https://bucket.s3.amazonaws.com/c.jpg?X-Amz-Signature=deadbeef&X-Amz-Expires=300',
      ),
    ).toBe(false)
  })
})

describe('CoverImage.vue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installMockIntersectionObserver()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('does NOT start timeout for off-screen lazy images until intersecting', async () => {
    const wrapper = mount(CoverImage, {
      props: {
        alt: 'آهنگ تست',
        lazy: true,
        src: 'https://cdn.example/lazy.jpg',
        trackId: 't-lazy',
      },
    })

    expect(observers).toHaveLength(1)
    expect(wrapper.find('img').attributes('loading')).toBe('lazy')
    expect(wrapper.find('img').attributes('src')).toBe('https://cdn.example/lazy.jpg')

    // Wait well past timeout while still off-screen
    vi.advanceTimersByTime(COVER_LOAD_TIMEOUT_MS * 3)
    await nextTick()

    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.find('img').attributes('src')).toBe('https://cdn.example/lazy.jpg')
    expect(wrapper.find('.artwork-fallback').exists()).toBe(false)

    // Scroll into view -> timeout arms and advances to backend cover fallback
    triggerIntersect(0, true)
    vi.advanceTimersByTime(COVER_LOAD_TIMEOUT_MS)
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toContain('/player/tracks/t-lazy/cover')

    // Fallback also times out -> renders ArtworkFallback (no infinite skeleton)
    vi.advanceTimersByTime(COVER_LOAD_TIMEOUT_MS)
    await nextTick()

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.artwork-fallback').exists()).toBe(true)
    expect(wrapper.find('.cover-skeleton').exists()).toBe(false)
  })

  it('renders eager + fetchpriority=high and arms timeout immediately', async () => {
    const wrapper = mount(CoverImage, {
      props: {
        alt: 'Hero Track',
        fetchpriority: 'high',
        lazy: false,
        src: 'https://cdn.example/hero.jpg',
        trackId: 't-hero',
      },
    })

    const img = wrapper.find('img')
    expect(img.attributes('loading')).toBe('eager')
    expect(img.attributes('fetchpriority')).toBe('high')
    expect(observers).toHaveLength(0)

    vi.advanceTimersByTime(COVER_LOAD_TIMEOUT_MS)
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toContain('/player/tracks/t-hero/cover')
  })

  it('retries non-presigned URL once without mutation before switching to backend fallback', async () => {
    const wrapper = mount(CoverImage, {
      props: {
        alt: 'Track Retry',
        lazy: false,
        src: 'https://cdn.example/flaky.jpg',
        trackId: 't-retry',
      },
    })

    // First error schedules 1 bounded retry on the exact same URL
    await wrapper.find('img').trigger('error')
    vi.advanceTimersByTime(COVER_RETRY_DELAY_MS)
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toBe('https://cdn.example/flaky.jpg')
    expect(wrapper.find('img').attributes('src')).not.toContain('muse_cors=1')

    // Second error moves to backend track cover fallback
    await wrapper.find('img').trigger('error')
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toContain('/player/tracks/t-retry/cover')

    // Fallback error renders ArtworkFallback immediately
    await wrapper.find('img').trigger('error')
    await nextTick()

    expect(wrapper.find('.artwork-fallback').exists()).toBe(true)
    expect(wrapper.emitted('error')).toHaveLength(1)
  })

  it('skips retry on presigned URL error and immediately switches to backend fallback', async () => {
    const presignedUrl = `https://bucket.s3.eu-central-1.amazonaws.com/c.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=${makeAmzTimestamp(-60_000)}&X-Amz-Expires=3600&X-Amz-Signature=sig`
    const wrapper = mount(CoverImage, {
      props: {
        alt: 'Presigned Track',
        lazy: false,
        src: presignedUrl,
        trackId: 't-s3',
      },
    })

    await wrapper.find('img').trigger('error')
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toContain('/player/tracks/t-s3/cover')
  })

  it('tries derived backend cover when primary src is missing and resets cleanly when src changes', async () => {
    const wrapper = mount(CoverImage, {
      props: {
        alt: 'Missing Cover',
        lazy: false,
        src: '',
        trackId: 't-blank',
      },
    })

    expect(wrapper.find('img').attributes('src')).toContain('/player/tracks/t-blank/cover')

    // Exhaust fallback -> shows ArtworkFallback
    await wrapper.find('img').trigger('error')
    await nextTick()
    expect(wrapper.find('.artwork-fallback').exists()).toBe(true)

    // Changing src/trackId resets error state and starts loading new image
    await wrapper.setProps({ src: 'https://cdn.example/new.jpg', trackId: 't-new' })
    await nextTick()

    expect(wrapper.find('.artwork-fallback').exists()).toBe(false)
    expect(wrapper.find('img').attributes('src')).toBe('https://cdn.example/new.jpg')

    await wrapper.find('img').trigger('load')
    await nextTick()
    expect(wrapper.find('.cover-skeleton').exists()).toBe(false)
    expect(wrapper.emitted('load')?.[0]?.[1]).toBe('https://cdn.example/new.jpg')
  })
})
