import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive, ref } from 'vue'

const mockRoute = reactive({ path: '/' })
const mockPush = vi.fn(async (to: string) => {
  mockRoute.path = to
})

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return {
    ...actual,
    useRoute: () => mockRoute,
    useRouter: () => ({ push: mockPush }),
  }
})

import {
  getMainTabIndex,
  getMainTabKey,
  shouldIgnoreSwipeTarget,
  useMobileTabSwipe,
} from '@/composables/useMobileTabSwipe'

function createTouchEvent(type: string, x: number, y: number, target?: EventTarget): TouchEvent {
  const touch = {
    clientX: x,
    clientY: y,
    identifier: 1,
    pageX: x,
    pageY: y,
    screenX: x,
    screenY: y,
    target: target ?? document.body,
  } as Touch

  const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent
  Object.defineProperty(event, 'touches', { value: type === 'touchend' || type === 'touchcancel' ? [] : [touch] })
  Object.defineProperty(event, 'changedTouches', { value: [touch] })
  if (target) {
    Object.defineProperty(event, 'target', { value: target })
  }
  return event
}

function mockMatchMedia(opts: { mobile?: boolean; reducedMotion?: boolean } = {}) {
  const { mobile = true, reducedMotion = false } = opts
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    dispatchEvent: vi.fn(),
    matches: query.includes('max-width') ? mobile : query.includes('prefers-reduced-motion') ? reducedMotion : false,
    media: query,
    onchange: null,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  }))
}

function mountSwipeHarness(initialPath = '/', disabledInitial = false) {
  mockRoute.path = initialPath
  mockPush.mockClear()

  const disabled = ref(disabledInitial)
  let api!: ReturnType<typeof useMobileTabSwipe>

  const Harness = defineComponent({
    setup() {
      const container = ref<HTMLElement | null>(null)
      api = useMobileTabSwipe({ container, disabled })
      return { container }
    },
    template: `
      <main ref="container" style="width: 390px; height: 800px;">
        <div class="content">Content</div>
        <input class="search-input" type="text" />
        <div class="carousel" style="overflow-x: auto;">
          <div class="carousel-item">Card</div>
        </div>
        <div data-swipe-ignore class="ignored">Ignored</div>
      </main>
    `,
  })

  const wrapper = mount(Harness, { attachTo: document.body })
  const mainEl = wrapper.find('main').element as HTMLElement
  Object.defineProperty(mainEl, 'clientWidth', { configurable: true, value: 390 })

  return { api, disabled, mainEl, wrapper }
}

function performSwipe(el: HTMLElement, fromX: number, fromY: number, toX: number, toY: number, target?: HTMLElement) {
  const t = target ?? el
  t.dispatchEvent(createTouchEvent('touchstart', fromX, fromY, t))
  const midX = fromX + (toX - fromX) * 0.5
  const midY = fromY + (toY - fromY) * 0.5
  t.dispatchEvent(createTouchEvent('touchmove', midX, midY, t))
  t.dispatchEvent(createTouchEvent('touchmove', toX, toY, t))
  t.dispatchEvent(createTouchEvent('touchend', toX, toY, t))
}

describe('useMobileTabSwipe', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    mockMatchMedia({ mobile: true, reducedMotion: false })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  describe('route mapping helpers', () => {
    it('maps main tabs accurately and ignores non-tab routes', () => {
      expect(getMainTabIndex('/')).toBe(0)
      expect(getMainTabIndex('/search')).toBe(1)
      expect(getMainTabIndex('/search?q=pop')).toBe(1)
      expect(getMainTabIndex('/browse')).toBe(1)
      expect(getMainTabIndex('/library')).toBe(2)
      expect(getMainTabIndex('/track/123')).toBe(-1)
      expect(getMainTabIndex('/settings')).toBe(-1)

      expect(getMainTabKey('/')).toBe('home')
      expect(getMainTabKey('/search')).toBe('search')
      expect(getMainTabKey('/library')).toBe('library')
      expect(getMainTabKey('/track/123')).toBeNull()
    })
  })

  describe('conflict detection', () => {
    it('ignores inputs, data-swipe-ignore, and horizontally scrollable carousels', () => {
      const { mainEl, wrapper } = mountSwipeHarness('/')
      const inputEl = wrapper.find('.search-input').element as HTMLElement
      const ignoredEl = wrapper.find('.ignored').element as HTMLElement
      const carouselEl = wrapper.find('.carousel').element as HTMLElement
      const carouselItemEl = wrapper.find('.carousel-item').element as HTMLElement
      const contentEl = wrapper.find('.content').element as HTMLElement

      Object.defineProperty(carouselEl, 'scrollWidth', { configurable: true, value: 900 })
      Object.defineProperty(carouselEl, 'clientWidth', { configurable: true, value: 360 })

      expect(shouldIgnoreSwipeTarget(inputEl, mainEl)).toBe(true)
      expect(shouldIgnoreSwipeTarget(ignoredEl, mainEl)).toBe(true)
      expect(shouldIgnoreSwipeTarget(carouselItemEl, mainEl)).toBe(true)
      expect(shouldIgnoreSwipeTarget(contentEl, mainEl)).toBe(false)

      wrapper.unmount()
    })
  })

  describe('horizontal swipe navigation', () => {
    it('navigates Home -> Search -> Library on swipe left', async () => {
      const { api, mainEl, wrapper } = mountSwipeHarness('/')

      performSwipe(mainEl, 280, 300, 120, 305)
      expect(mockPush).toHaveBeenLastCalledWith('/search')
      expect(mockRoute.path).toBe('/search')
      expect(api.transitionName.value).toBe('tab-slide-next')

      performSwipe(mainEl, 280, 300, 120, 305)
      expect(mockPush).toHaveBeenLastCalledWith('/library')
      expect(mockRoute.path).toBe('/library')
      expect(api.transitionName.value).toBe('tab-slide-next')

      // At trailing edge, stays on Library
      mockPush.mockClear()
      performSwipe(mainEl, 280, 300, 120, 305)
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockRoute.path).toBe('/library')

      wrapper.unmount()
    })

    it('navigates Library -> Search -> Home on swipe right', () => {
      const { api, mainEl, wrapper } = mountSwipeHarness('/library')

      performSwipe(mainEl, 120, 300, 280, 305)
      expect(mockPush).toHaveBeenLastCalledWith('/search')
      expect(mockRoute.path).toBe('/search')
      expect(api.transitionName.value).toBe('tab-slide-prev')

      performSwipe(mainEl, 120, 300, 280, 305)
      expect(mockPush).toHaveBeenLastCalledWith('/')
      expect(mockRoute.path).toBe('/')
      expect(api.transitionName.value).toBe('tab-slide-prev')

      // At leading edge, stays on Home
      mockPush.mockClear()
      performSwipe(mainEl, 120, 300, 280, 305)
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockRoute.path).toBe('/')

      wrapper.unmount()
    })

    it('does not navigate on vertical scroll', () => {
      const { mainEl, wrapper } = mountSwipeHarness('/')
      performSwipe(mainEl, 200, 200, 225, 420)
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockRoute.path).toBe('/')
      wrapper.unmount()
    })

    it('does not navigate when swiping a horizontal carousel', () => {
      const { mainEl, wrapper } = mountSwipeHarness('/')
      const carouselEl = wrapper.find('.carousel').element as HTMLElement
      const carouselItemEl = wrapper.find('.carousel-item').element as HTMLElement
      Object.defineProperty(carouselEl, 'scrollWidth', { configurable: true, value: 900 })
      Object.defineProperty(carouselEl, 'clientWidth', { configurable: true, value: 360 })

      performSwipe(mainEl, 280, 300, 120, 300, carouselItemEl)
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockRoute.path).toBe('/')
      wrapper.unmount()
    })

    it('does not navigate when touch starts near screen edge', () => {
      const { mainEl, wrapper } = mountSwipeHarness('/search')
      performSwipe(mainEl, 8, 300, 200, 300)
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockRoute.path).toBe('/search')
      wrapper.unmount()
    })

    it('does not navigate when disabled or on desktop viewport', () => {
      const { mainEl, wrapper } = mountSwipeHarness('/', true)
      performSwipe(mainEl, 280, 300, 120, 300)
      expect(mockPush).not.toHaveBeenCalled()
      wrapper.unmount()

      mockMatchMedia({ mobile: false })
      const desktop = mountSwipeHarness('/')
      performSwipe(desktop.mainEl, 280, 300, 120, 300)
      expect(mockPush).not.toHaveBeenCalled()
      desktop.wrapper.unmount()
    })

    it('resets drag state cleanly on touchcancel', () => {
      const { api, mainEl, wrapper } = mountSwipeHarness('/')
      mainEl.dispatchEvent(createTouchEvent('touchstart', 260, 300, mainEl))
      mainEl.dispatchEvent(createTouchEvent('touchmove', 200, 302, mainEl))
      expect(api.isDragging.value).toBe(true)

      mainEl.dispatchEvent(createTouchEvent('touchcancel', 200, 302, mainEl))
      expect(api.isDragging.value).toBe(false)
      expect(api.dragOffsetX.value).toBe(0)
      expect(mockPush).not.toHaveBeenCalled()
      wrapper.unmount()
    })

    it('uses directional transitions on programmatic router navigation and page transition on detail routes', async () => {
      const { api, wrapper } = mountSwipeHarness('/')

      await mockPush('/library')
      expect(api.transitionName.value).toBe('tab-slide-next')

      await mockPush('/search')
      expect(api.transitionName.value).toBe('tab-slide-prev')

      await mockPush('/track/abc')
      expect(api.transitionName.value).toBe('page')

      wrapper.unmount()
    })
  })
})
