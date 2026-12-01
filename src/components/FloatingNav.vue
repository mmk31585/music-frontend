<template>
  <Transition name="fade-slide">
    <button
      v-if="isOpen"
      ref="floatingRef"
      data-floating-nav
      type="button"
      class="ring-border-default hover:bg-accent hover:text-accent-text focus-visible:ring-spotify/60 fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-white px-3 py-2 shadow-xl ring-1 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-neutral-900"
      aria-label="Navigate"
      @click="toggleNav"
      @keydown.enter="toggleNav"
      @keydown.space.prevent="toggleNav"
    >
      <Home class="text-primary h-5 w-5" aria-hidden="true" />

      <span class="text-primary/80 hidden text-xs sm:block">Navigate</span>

      <!-- Indicator for active section -->
      <div
        v-if="activeIndex >= 0 && activeIndex < itemCount"
        class="bg-accent absolute -right-1 -bottom-1 h-2 w-2 animate-pulse rounded-full shadow-md"
      />
    </button>
  </Transition>
</template>

<script setup lang="ts">
import { Bell, Bookmark, Home, Search, Settings, User } from 'lucide-vue-next'
import { onMounted, onUnmounted, ref } from 'vue'

// Default items for the floating nav
const items = [
  { icon: Home, id: 0, label: 'Home' },
  { icon: Search, id: 1, label: 'Search' },
  { icon: Bell, id: 2, label: 'Alerts' },
  { icon: User, id: 3, label: 'Profile' },
  { icon: Bookmark, id: 4, label: 'Saved' },
  { icon: Settings, id: 5, label: 'Settings' },
]

// State
const isOpen = ref(false)
const activeIndex = ref(0)
const containerRef = ref<HTMLElement | null>(null)

// Item count (exclude the last duplicate Profile from React version)
const itemCount = items.length

// Close on outside click / Escape. Handlers are declared at module scope so
// the matching onUnmounted can actually remove them (declaring them inside
// onMounted made them unreachable here and left listeners attached).
function handleClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  const shouldClose = !target.closest('[data-floating-nav]') && target !== containerRef.value

  if (shouldClose) {
    isOpen.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

// Toggle nav open/close
function toggleNav() {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    // Position indicator based on first item
    activeIndex.value = 0
  }
}

onMounted(() => {
  document.addEventListener('click', handleClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
/* Fade + slide transition for accessibility */
.fade-slide-enter-active {
  transition:
    opacity 150ms ease,
    transform 150ms ease;
}
.fade-slide-leave-active {
  transition:
    opacity 150ms ease,
    transform 150ms ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

/* Pulse animation for active indicator */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.2);
  }
}

.animate-pulse {
  animation: pulse 2s ease-in-out infinite;
}

/* When nav is expanded - show full menu */
.expanded {
  width: 320px;
  padding: 12px;
  border-radius: var(--radius-lg, 14px);
  box-shadow: var(--shadow-lg, 0 8px 24px rgba(0, 0, 0, 0.12));
}

/* Reduce motion */
@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none;
    opacity: 1;
  }
}
</style>
