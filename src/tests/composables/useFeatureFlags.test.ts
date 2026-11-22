import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockList = vi.fn()

vi.mock('@/services/api/feature-flags', () => ({
  FeatureFlagsApiRoutes: { ALL: '/features' },
  useFeatureFlagsApi: () => ({ list: mockList }),
}))

describe('useFeatureFlags', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    mockList.mockReset()
    vi.resetModules()
  })

  it('isEnabled returns true for unknown keys before init', async () => {
    const { useFeatureFlags } = await import('@/composables/useFeatureFlags')
    const ff = useFeatureFlags()
    expect(ff.isEnabled('nonexistent')).toBe(true)
  })

  it('init fetches flags and stores them', async () => {
    mockList.mockResolvedValue({
      ai: true,
      analytics: true,
      contribution: true,
      creator: false,
      gamification: true,
      moderation: true,
      notification: true,
      reactions: true,
      recommendation: true,
      search: true,
      social: false,
      subscription: true,
      tips: true,
    })

    const { useFeatureFlags } = await import('@/composables/useFeatureFlags')
    const ff = useFeatureFlags()
    await ff.init()

    expect(ff.store.fetched).toBe(true)
    expect(ff.isEnabled('social')).toBe(false)
    expect(ff.isEnabled('creator')).toBe(false)
    expect(ff.isEnabled('analytics')).toBe(true)
  })

  it('init does not fetch twice if already fetched', async () => {
    mockList.mockResolvedValue({
      ai: true,
      analytics: true,
      contribution: true,
      creator: true,
      gamification: true,
      moderation: true,
      notification: true,
      reactions: true,
      recommendation: true,
      search: true,
      social: true,
      subscription: true,
      tips: true,
    })

    const { useFeatureFlags } = await import('@/composables/useFeatureFlags')
    const ff = useFeatureFlags()
    await ff.init()
    expect(mockList).toHaveBeenCalledTimes(1)

    await ff.init()
    expect(mockList).toHaveBeenCalledTimes(1)
  })

  it('init handles API errors gracefully', async () => {
    mockList.mockRejectedValue(new Error('Network error'))

    const { useFeatureFlags } = await import('@/composables/useFeatureFlags')
    const ff = useFeatureFlags()
    await ff.init()

    expect(ff.store.fetched).toBe(true)
  })
})
