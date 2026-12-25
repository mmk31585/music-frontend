<template>
  <nav
    aria-label="ناوبری اصلی"
    class="mobile-bottom-nav fixed inset-x-4 z-40 rounded-full border shadow-[0_14px_38px_rgba(0,0,0,0.58)] backdrop-blur-2xl md:hidden"
    style="
      bottom: max(0.625rem, env(safe-area-inset-bottom, 0px));
      padding-left: env(safe-area-inset-left, 0px);
      padding-right: env(safe-area-inset-right, 0px);
    "
  >
    <div class="relative flex h-14 items-center px-2">
      <!-- Sliding active pill indicator (synced strictly to Vue Router state) -->
      <div
        v-if="activeIndex >= 0"
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-1.5 inset-x-2 flex"
      >
        <div
          class="active-pill-track flex h-full items-center justify-center"
          :style="indicatorStyle"
        >
          <span class="active-pill bg-accent/16 border-accent/25 h-full w-full max-w-[92px] rounded-full border" />
        </div>
      </div>

      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        :aria-label="tab.label"
        :title="tab.label"
        :aria-current="isActive(tab.to) ? 'page' : undefined"
        class="bottom-nav-tab relative z-10 flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full"
        :class="{ 'bottom-nav-tab--active': isActive(tab.to) }"
        @click="onTabClick(tab.to)"
      >
        <span class="bottom-nav-icon relative flex items-center justify-center">
          <component
            :is="tab.icon"
            :size="20"
            :stroke-width="isActive(tab.to) ? 2.4 : 1.85"
            aria-hidden="true"
          />
        </span>
        <span class="text-[10px] leading-none font-semibold">
          {{ tab.label }}
        </span>
      </RouterLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import { Home, Library, Search } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { getMainTabIndex, useRTL } from '@/composables'

interface NavTab {
  icon: Component
  label: string
  to: string
}

const route = useRoute()
const { dir } = useRTL()

const tabs: NavTab[] = [
  { icon: Home, label: 'خانه', to: '/' },
  { icon: Search, label: 'جستجو', to: '/search' },
  { icon: Library, label: 'کتابخانه', to: '/library' },
]

const activeIndex = computed(() => getMainTabIndex(route.path))

const indicatorStyle = computed(() => {
  const index = activeIndex.value
  if (index < 0) return { opacity: 0 }
  const sign = dir.value === 'rtl' ? -1 : 1
  return {
    transform: `translate3d(${sign * index * 100}%, 0, 0)`,
    width: `${100 / tabs.length}%`,
  }
})

function isActive(to: string): boolean {
  if (to === '/') return activeIndex.value === 0
  if (to === '/search') return activeIndex.value === 1
  if (to === '/library') return activeIndex.value === 2
  return route.path.startsWith(to)
}

function onTabClick(to: string) {
  if (!isActive(to)) return
  const main = document.getElementById('main-content')
  if (main && main.scrollTop > 20) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    main.scrollTo({ behavior: prefersReducedMotion ? 'auto' : 'smooth', top: 0 })
  }
}
</script>

<style scoped>
.mobile-bottom-nav {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface, #141720)) 88%, transparent);
  border-color: var(--border-default, rgba(255, 255, 255, 0.1));
}

.active-pill-track {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.active-pill {
  box-shadow: 0 0 18px color-mix(in srgb, var(--accent, #2dd4bf) 18%, transparent);
}

.bottom-nav-tab {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
  -webkit-tap-highlight-color: transparent;
  transition:
    color 200ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bottom-nav-tab:focus-visible {
  outline: 2px solid var(--accent, #2dd4bf);
  outline-offset: -2px;
}

.bottom-nav-tab:hover {
  color: var(--text-secondary, rgba(255, 255, 255, 0.8));
}

.bottom-nav-tab:active {
  transform: scale(0.92);
}

.bottom-nav-icon {
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bottom-nav-tab--active {
  color: var(--accent, #2dd4bf);
}

.bottom-nav-tab--active .bottom-nav-icon {
  transform: scale(1.05);
}

@media (prefers-reduced-motion: reduce) {
  .active-pill-track,
  .bottom-nav-tab,
  .bottom-nav-icon {
    animation: none !important;
    transition: none !important;
  }
}
</style>
