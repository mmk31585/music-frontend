import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export interface MainTabRoute {
  key: 'home' | 'library' | 'search'
  name: string
  path: string
}

export const MAIN_TAB_ROUTES: readonly MainTabRoute[] = [
  { key: 'home', name: 'app.home', path: '/' },
  { key: 'search', name: 'search', path: '/search' },
  { key: 'library', name: 'library', path: '/library' },
] as const

const INTERACTIVE_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="slider"]',
  '[role="listbox"]',
  '[role="dialog"]',
  '[role="menu"]',
  '[data-swipe-ignore]',
  '.p-slider',
  '.p-dialog',
  '.p-drawer',
].join(', ')

const EDGE_GUARD_PX = 16
const AXIS_LOCK_SLOP_PX = 10
const MAX_DRAG_PREVIEW_PX = 56
const MAX_EDGE_RESIST_PX = 24
const MOBILE_MAX_WIDTH_QUERY = '(max-width: 1023px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Maps a route path to its main mobile tab index (0=Home, 1=Search/Browse, 2=Library).
 * Returns -1 for any non-tab route so swipe navigation stays disabled on detail pages.
 */
export function getMainTabIndex(path: string): number {
  const clean = path.split('?')[0]?.split('#')[0] ?? '/'
  if (clean === '/' || clean === '') return 0
  if (clean === '/search' || clean === '/browse') return 1
  if (clean === '/library') return 2
  return -1
}

/**
 * Returns a canonical tab key for scroll restoration and active-state matching.
 */
export function getMainTabKey(path: string): MainTabRoute['key'] | null {
  const index = getMainTabIndex(path)
  return index >= 0 ? (MAIN_TAB_ROUTES[index]?.key ?? null) : null
}

/**
 * Checks whether a touch target sits inside an element that owns horizontal gestures
 * (inputs, sliders, dialogs, or horizontally scrollable carousels/chip strips).
 */
export function shouldIgnoreSwipeTarget(target: EventTarget | null, boundary: HTMLElement | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.closest(INTERACTIVE_SELECTOR)) return true

  let current: HTMLElement | null = target
  while (current && current !== boundary) {
    const style = window.getComputedStyle(current)
    const overflowX = style.overflowX
    const isScrollableX = overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'overlay'
    if (isScrollableX && current.scrollWidth > current.clientWidth + 2) {
      return true
    }
    current = current.parentElement
  }

  return false
}

export interface UseMobileTabSwipeOptions {
  /** Container element that listens for horizontal swipe gestures (typically <main>). */
  container: Ref<HTMLElement | null>
  /** Disable gestures while overlays, fullscreen player, or dialogs are open. */
  disabled?: Ref<boolean>
}

export function useMobileTabSwipe(options: UseMobileTabSwipeOptions) {
  const { container, disabled } = options
  const route = useRoute()
  const router = useRouter()

  const activeTabIndex = computed(() => getMainTabIndex(route.path))
  const transitionName = ref<'page' | 'tab-slide-next' | 'tab-slide-prev'>('page')
  const dragOffsetX = ref(0)
  const isDragging = ref(false)

  // Track directional transitions whenever navigating between main tabs via tap, swipe, or browser history.
  watch(
    () => route.path,
    (nextPath, prevPath) => {
      if (!prevPath) {
        transitionName.value = 'page'
        return
      }
      const fromIndex = getMainTabIndex(prevPath)
      const toIndex = getMainTabIndex(nextPath)
      if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
        transitionName.value = toIndex > fromIndex ? 'tab-slide-next' : 'tab-slide-prev'
      } else {
        transitionName.value = 'page'
      }
    },
    { flush: 'sync' },
  )

  let mobileMedia: MediaQueryList | null = null
  let reducedMotionMedia: MediaQueryList | null = null

  let startX = 0
  let startY = 0
  let startTime = 0
  let lastDx = 0
  let lastDy = 0
  let lock: 'horizontal' | 'none' | 'vertical' = 'none'
  let tracking = false

  function resetGesture() {
    tracking = false
    lock = 'none'
    lastDx = 0
    lastDy = 0
    isDragging.value = false
    dragOffsetX.value = 0
  }

  function isGestureAllowed(): boolean {
    if (disabled?.value) return false
    if (activeTabIndex.value === -1) return false
    if (mobileMedia && !mobileMedia.matches) return false
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) return false
    return true
  }

  function computeDampedOffset(dx: number): number {
    const idx = activeTabIndex.value
    const isAtLeadingEdge = dx > 0 && idx === 0
    const isAtTrailingEdge = dx < 0 && idx === MAIN_TAB_ROUTES.length - 1
    if (isAtLeadingEdge || isAtTrailingEdge) {
      return Math.sign(dx) * Math.min(MAX_EDGE_RESIST_PX, Math.abs(dx) * 0.22)
    }
    return Math.sign(dx) * Math.min(MAX_DRAG_PREVIEW_PX, Math.abs(dx) * 0.4)
  }

  function onTouchStart(event: TouchEvent) {
    if (event.touches.length !== 1) {
      resetGesture()
      return
    }
    if (!isGestureAllowed()) return

    const touch = event.touches[0]
    if (!touch) return

    // Preserve native OS edge back/forward gestures.
    if (touch.clientX < EDGE_GUARD_PX || touch.clientX > window.innerWidth - EDGE_GUARD_PX) {
      return
    }

    if (shouldIgnoreSwipeTarget(event.target, container.value)) {
      return
    }

    startX = touch.clientX
    startY = touch.clientY
    startTime = performance.now()
    lastDx = 0
    lastDy = 0
    lock = 'none'
    tracking = true
  }

  function onTouchMove(event: TouchEvent) {
    if (!tracking || event.touches.length !== 1) {
      if (tracking) resetGesture()
      return
    }

    const touch = event.touches[0]
    if (!touch) return

    const dx = touch.clientX - startX
    const dy = touch.clientY - startY
    lastDx = dx
    lastDy = dy

    if (lock === 'none') {
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)
      if (absX < AXIS_LOCK_SLOP_PX && absY < AXIS_LOCK_SLOP_PX) return

      if (absY >= absX * 0.85) {
        lock = 'vertical'
        tracking = false
        return
      }
      if (absX > absY * 1.25) {
        lock = 'horizontal'
      } else {
        return
      }
    }

    if (lock === 'horizontal') {
      if (!reducedMotionMedia?.matches) {
        isDragging.value = true
        dragOffsetX.value = computeDampedOffset(dx)
      }
    }
  }

  function onTouchEnd() {
    if (!tracking) return

    const dx = lastDx
    const dy = lastDy
    const wasHorizontal = lock === 'horizontal'
    const elapsed = Math.max(1, performance.now() - startTime)
    const velocity = Math.abs(dx) / elapsed
    const currentIndex = activeTabIndex.value
    const width = container.value?.clientWidth || window.innerWidth || 360
    const distanceThreshold = Math.min(72, Math.max(48, width * 0.22))

    resetGesture()

    if (!wasHorizontal || currentIndex === -1 || disabled?.value) return
    if (Math.abs(dx) < Math.abs(dy) * 1.35) return

    const passedDistance = Math.abs(dx) >= distanceThreshold
    const passedFlick = Math.abs(dx) >= 40 && velocity >= 0.45
    if (!passedDistance && !passedFlick) return

    // Swipe left (dx < 0) advances to next tab: Home -> Search -> Library
    // Swipe right (dx > 0) returns to previous tab: Library -> Search -> Home
    const targetIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1
    const targetRoute = MAIN_TAB_ROUTES[targetIndex]
    if (!targetRoute) return

    transitionName.value = targetIndex > currentIndex ? 'tab-slide-next' : 'tab-slide-prev'
    void router.push(targetRoute.path)
  }

  function onTouchCancel() {
    resetGesture()
  }

  const dragStyle = computed(() => {
    if (!isDragging.value && dragOffsetX.value === 0) return undefined
    return {
      transform: `translate3d(${dragOffsetX.value}px, 0, 0)`,
      transition: isDragging.value ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      willChange: 'transform',
    }
  })

  let attachedEl: HTMLElement | null = null

  function detachListeners() {
    if (!attachedEl) return
    attachedEl.removeEventListener('touchstart', onTouchStart)
    attachedEl.removeEventListener('touchmove', onTouchMove)
    attachedEl.removeEventListener('touchend', onTouchEnd)
    attachedEl.removeEventListener('touchcancel', onTouchCancel)
    attachedEl = null
  }

  function attachListeners(el: HTMLElement | null) {
    if (el === attachedEl) return
    detachListeners()
    if (!el) return
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('touchcancel', onTouchCancel, { passive: true })
    attachedEl = el
  }

  onMounted(() => {
    mobileMedia = window.matchMedia(MOBILE_MAX_WIDTH_QUERY)
    reducedMotionMedia = window.matchMedia(REDUCED_MOTION_QUERY)
    attachListeners(container.value)
  })

  watch(container, (el) => {
    attachListeners(el)
  })

  onUnmounted(() => {
    detachListeners()
    resetGesture()
  })

  return {
    activeTabIndex,
    dragOffsetX,
    dragStyle,
    isDragging,
    transitionName,
  }
}
