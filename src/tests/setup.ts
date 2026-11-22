import { config } from '@vue/test-utils'
import { afterAll, beforeAll, beforeEach } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'

import { server } from '@/mocks/server'

// Mock localStorage for test environment (jsdom doesn't provide it by default)
if (typeof window !== 'undefined' && !window.localStorage) {
  const store = new Map<string, string>()
  ;(window as unknown as Record<string, unknown>).localStorage = {
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  } as Storage
}

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }))
afterAll(() => server.close())

beforeEach(() => {
  server.resetHandlers()
  if (typeof window !== 'undefined') window.localStorage.clear()
})

const router = createRouter({
  history: createWebHistory(),
  routes: [],
})

config.global.plugins = [router]
