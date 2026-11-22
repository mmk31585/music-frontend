import type { RouteLocationNormalizedGeneric, Router, RouteRecordRaw } from 'vue-router'

import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'

const mockIsEnabled = vi.fn()
const mockInit = vi.fn()
let mockFetched = false

vi.mock('@/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    init: mockInit,
    isEnabled: mockIsEnabled,
    store: {
      $dispose: () => {},
      $onAction: () => () => {},
      $patch: () => {},
      $reset: () => {},
      $subscribe: () => () => {},
      fetched: mockFetched,
      flags: null,
      isEnabled: mockIsEnabled,
      isLoaded: false,
      loading: false,
      setFlags: () => {},
    },
  }),
}))

async function createTestRouter(routes: RouteRecordRaw[]): Promise<Router> {
  const router = createRouter({
    history: createWebHistory(),
    routes: [
      { component: { template: '<div>Home</div>' }, name: 'app.home', path: '/' },
      ...routes,
    ],
  })
  installGuard(router)
  router.push('/')
  await router.isReady()
  return router
}

function getRouteMeta(route: RouteLocationNormalizedGeneric) {
  let meta = route.meta
  if (!meta.featureFlag) {
    for (const record of route.matched) {
      if (record.meta?.featureFlag) {
        meta = record.meta
        break
      }
    }
  }
  return meta
}

function installGuard(router: Router) {
  router.beforeEach(async (to) => {
    const meta = getRouteMeta(to)
    const featureFlag = meta.featureFlag as string | undefined
    if (featureFlag) {
      const { useFeatureFlags } = await import('@/composables/useFeatureFlags')
      const ff = useFeatureFlags()
      if (!ff.store.fetched) {
        await ff.init()
      }
      if (
        !ff.store.isEnabled(featureFlag as import('@/services/api/feature-flags').FeatureFlagKey)
      ) {
        return { name: 'app.home' }
      }
    }
    return true
  })
}

describe('featureFlag router guard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockIsEnabled.mockReset()
    mockInit.mockReset()
    mockFetched = false
  })

  it('allows navigation when feature is enabled', async () => {
    mockFetched = true
    mockIsEnabled.mockReturnValue(true)

    const router = await createTestRouter([
      {
        component: { template: '<div>Social</div>' },
        meta: { featureFlag: 'social' },
        name: 'app.social',
        path: '/social',
      },
    ])

    await router.push('/social')
    expect(router.currentRoute.value.name).toBe('app.social')
  })

  it('redirects to home when feature is disabled', async () => {
    mockFetched = true
    mockIsEnabled.mockReturnValue(false)

    const router = await createTestRouter([
      {
        component: { template: '<div>Social</div>' },
        meta: { featureFlag: 'social' },
        name: 'app.social',
        path: '/social',
      },
    ])

    await router.push('/social')
    expect(router.currentRoute.value.name).toBe('app.home')
  })

  it('calls init when store not fetched yet', async () => {
    mockFetched = false
    mockInit.mockImplementation(() => {
      mockFetched = true
    })
    mockIsEnabled.mockReturnValue(false)

    const router = await createTestRouter([
      {
        component: { template: '<div>AI</div>' },
        meta: { featureFlag: 'ai' },
        name: 'app.ai',
        path: '/ai',
      },
    ])

    await router.push('/ai')
    expect(mockInit).toHaveBeenCalledOnce()
    expect(router.currentRoute.value.name).toBe('app.home')
  })

  it('allows navigation when no featureFlag meta is set', async () => {
    mockFetched = true

    const router = await createTestRouter([
      {
        component: { template: '<div>About</div>' },
        meta: { title: 'About' },
        name: 'app.about',
        path: '/about',
      },
    ])

    await router.push('/about')
    expect(router.currentRoute.value.name).toBe('app.about')
    expect(mockIsEnabled).not.toHaveBeenCalled()
  })

  it('inherits featureFlag from parent route meta', async () => {
    mockFetched = true
    mockIsEnabled.mockReturnValue(false)

    const router = await createTestRouter([
      {
        children: [
          {
            component: { template: '<div>For You</div>' },
            name: 'app.recommendations.for-you',
            path: 'for-you',
          },
        ],
        component: { template: '<div><router-view /></div>' },
        meta: { featureFlag: 'recommendation' },
        path: '/recommendations',
      },
    ])

    await router.push('/recommendations/for-you')
    expect(router.currentRoute.value.name).toBe('app.home')
    expect(mockIsEnabled).toHaveBeenCalledWith('recommendation')
  })

  it('allows child route when parent feature is enabled', async () => {
    mockFetched = true
    mockIsEnabled.mockReturnValue(true)

    const router = await createTestRouter([
      {
        children: [
          {
            component: { template: '<div>For You</div>' },
            name: 'app.recommendations.for-you',
            path: 'for-you',
          },
        ],
        component: { template: '<div><router-view /></div>' },
        meta: { featureFlag: 'recommendation' },
        path: '/recommendations',
      },
    ])

    await router.push('/recommendations/for-you')
    expect(router.currentRoute.value.name).toBe('app.recommendations.for-you')
  })
})
