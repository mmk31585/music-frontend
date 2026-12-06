import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { broadcastAuthEvent, useCrossTabAuth } from '@/composables/useCrossTabAuth'

describe('cross-tab auth', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('broadcasts logout event', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    const original = globalThis.BroadcastChannel
    const instance = { close, postMessage }
    // @ts-expect-error mock BroadcastChannel constructor
    globalThis.BroadcastChannel = vi.fn(function (this: any) {
      Object.assign(this, instance)
    })
    try {
      broadcastAuthEvent('auth.logout')
      expect(postMessage).toHaveBeenCalledWith({
        payload: undefined,
        timestamp: expect.any(Number),
        type: 'auth.logout',
      })
      expect(close).toHaveBeenCalled()
    } finally {
      globalThis.BroadcastChannel = original
    }
  })

  it('broadcasts login event with payload', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    const original = globalThis.BroadcastChannel
    const instance = { close, postMessage }
    // @ts-expect-error mock BroadcastChannel constructor
    globalThis.BroadcastChannel = vi.fn(function (this: any) {
      Object.assign(this, instance)
    })
    try {
      broadcastAuthEvent('auth.login', { access_token: 't', user: { id: 'u1' } })
      expect(postMessage).toHaveBeenCalledWith({
        payload: { access_token: 't', user: { id: 'u1' } },
        timestamp: expect.any(Number),
        type: 'auth.login',
      })
    } finally {
      globalThis.BroadcastChannel = original
    }
  })

  it('broadcasts blocked event', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    const original = globalThis.BroadcastChannel
    const instance = { close, postMessage }
    // @ts-expect-error mock BroadcastChannel constructor
    globalThis.BroadcastChannel = vi.fn(function (this: any) {
      Object.assign(this, instance)
    })
    try {
      broadcastAuthEvent('auth.blocked', { reason: 'suspended' })
      expect(postMessage).toHaveBeenCalledWith({
        payload: { reason: 'suspended' },
        timestamp: expect.any(Number),
        type: 'auth.blocked',
      })
    } finally {
      globalThis.BroadcastChannel = original
    }
  })

  it('broadcasts expired event', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    const original = globalThis.BroadcastChannel
    const instance = { close, postMessage }
    // @ts-expect-error mock BroadcastChannel constructor
    globalThis.BroadcastChannel = vi.fn(function (this: any) {
      Object.assign(this, instance)
    })
    try {
      broadcastAuthEvent('auth.expired')
      expect(postMessage).toHaveBeenCalledWith({
        payload: undefined,
        timestamp: expect.any(Number),
        type: 'auth.expired',
      })
    } finally {
      globalThis.BroadcastChannel = original
    }
  })

  it('no-op when BroadcastChannel is undefined', () => {
    const original = globalThis.BroadcastChannel
    // @ts-expect-error testing fallback
    delete (globalThis as any).BroadcastChannel
    expect(() => broadcastAuthEvent('auth.logout')).not.toThrow()
    globalThis.BroadcastChannel = original
  })

  describe('useCrossTabAuth composable', () => {
    it('initializes without BroadcastChannel gracefully', () => {
      const original = globalThis.BroadcastChannel
      // @ts-expect-error testing fallback
      delete (globalThis as any).BroadcastChannel
      const { isSyncEnabled } = useCrossTabAuth()
      expect(isSyncEnabled.value).toBe(false)
      globalThis.BroadcastChannel = original
    })
  })
})
