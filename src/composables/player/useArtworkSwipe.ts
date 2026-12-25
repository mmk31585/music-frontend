import { computed, onUnmounted, ref, type Ref, watch } from 'vue'

export interface UseArtworkSwipeOptions {
  /** Ref to the album artwork element that owns horizontal track-skip gestures. */
  element: Ref<HTMLElement | null>
  /** Whether a next track is available. */
  hasNext: Ref<boolean>
  /** Whether a previous track is available. */
  hasPrevious: Ref<boolean>
  /** Called when the user swipes left past threshold. */
  onNext: () => void
  /** Called when the user swipes right past threshold. */
  onPrevious: () => void
}

const AXIS_LOCK_SLOP_PX = 10
const MAX_DRAG_PX = 140
const MAX_RESIST_PX = 36
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function useArtworkSwipe(options: UseArtworkSwipeOptions) {
  const { element, hasNext, hasPrevious, onNext, onPrevious } = options

  const dragX = ref(0)
  const isDragging = ref(false)
  const lastSwipeDirection = ref<'next' | 'prev' | null>(null)

  let reducedMotion = false
  if (typeof window !== 'undefined') {
    reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches
  }

  let startX = 0
  let startY = 0
  let startTime = 0
  let lastDx = 0
  let lastDy = 0
  let lock: 'horizontal' | 'none' | 'vertical' = 'none'
  let tracking = false

  function reset() {
    tracking = false
    lock = 'none'
    lastDx = 0
    lastDy = 0
    isDragging.value = false
    dragX.value = 0
  }

  function damp(dx: number): number {
    const blocked = (dx < 0 && !hasNext.value) || (dx > 0 && !hasPrevious.value)
    if (blocked) {
      return Math.sign(dx) * Math.min(MAX_RESIST_PX, Math.abs(dx) * 0.24)
    }
    return Math.sign(dx) * Math.min(MAX_DRAG_PX, Math.abs(dx) * 0.85)
  }

  function onTouchStart(event: TouchEvent) {
    if (event.touches.length !== 1) {
      reset()
      return
    }
    const touch = event.touches[0]
    if (!touch) return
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
      if (tracking) reset()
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

      if (absY >= absX * 0.9) {
        lock = 'vertical'
        tracking = false
        return
      }
      if (absX > absY * 1.15) {
        lock = 'horizontal'
      } else {
        return
      }
    }

    if (lock === 'horizontal') {
      // Stop parent pull-to-close from reacting while swiping artwork horizontally
      event.stopPropagation()
      if (!reducedMotion) {
        isDragging.value = true
        dragX.value = damp(dx)
      }
    }
  }

  function onTouchEnd(event: TouchEvent) {
    if (!tracking) return

    const dx = lastDx
    const dy = lastDy
    const wasHorizontal = lock === 'horizontal'
    const elapsed = Math.max(1, performance.now() - startTime)
    const velocity = Math.abs(dx) / elapsed
    const width = element.value?.clientWidth || 300
    const threshold = Math.min(76, Math.max(48, width * 0.22))

    reset()

    if (!wasHorizontal) return
    event.stopPropagation()
    if (Math.abs(dx) < Math.abs(dy) * 1.25) return

    const passedDistance = Math.abs(dx) >= threshold
    const passedFlick = Math.abs(dx) >= 38 && velocity >= 0.42
    if (!passedDistance && !passedFlick) return

    if (dx < 0 && hasNext.value) {
      lastSwipeDirection.value = 'next'
      onNext()
    } else if (dx > 0 && hasPrevious.value) {
      lastSwipeDirection.value = 'prev'
      onPrevious()
    }
  }

  function onTouchCancel() {
    reset()
  }

  const dragStyle = computed(() => {
    if (!isDragging.value && dragX.value === 0) return undefined
    const rotate = Math.max(-4, Math.min(4, dragX.value * 0.025))
    return {
      transform: `translate3d(${dragX.value}px, 0, 0) rotate(${rotate}deg)`,
      transition: isDragging.value ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      willChange: 'transform',
    }
  })

  let attached: HTMLElement | null = null

  function detach() {
    if (!attached) return
    attached.removeEventListener('touchstart', onTouchStart)
    attached.removeEventListener('touchmove', onTouchMove)
    attached.removeEventListener('touchend', onTouchEnd)
    attached.removeEventListener('touchcancel', onTouchCancel)
    attached = null
  }

  function attach(el: HTMLElement | null) {
    if (el === attached) return
    detach()
    if (!el) return
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('touchcancel', onTouchCancel, { passive: true })
    attached = el
  }

  watch(element, (el) => attach(el), { immediate: true })

  onUnmounted(() => {
    detach()
    reset()
  })

  return {
    dragStyle,
    dragX,
    isDragging,
    lastSwipeDirection,
  }
}
