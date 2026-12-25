<template>
  <nav
    aria-label="ناوبری اصلی"
    class="mobile-bottom-nav border-border-subtle fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl lg:hidden"
    style="
      padding-bottom: max(0.375rem, env(safe-area-inset-bottom, 0px));
      padding-left: env(safe-area-inset-left, 0px);
      padding-right: env(safe-area-inset-right, 0px);
    "
  >
    <div class="flex h-12 items-center justify-around px-3">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        :aria-label="tab.label"
        :title="tab.label"
        :aria-current="isActive(tab.to) ? 'page' : undefined"
        class="bottom-nav-tab flex min-h-[44px] flex-1 items-center justify-center rounded-xl"
        :class="{ 'bottom-nav-tab--active': isActive(tab.to) }"
      >
        <span class="bottom-nav-icon relative flex h-9 w-14 items-center justify-center rounded-full">
          <component
            :is="tab.icon"
            :size="22"
            :stroke-width="isActive(tab.to) ? 2.4 : 1.9"
            aria-hidden="true"
          />
          <span
            v-if="isActive(tab.to)"
            aria-hidden="true"
            class="bg-accent absolute bottom-0.5 h-1 w-1 rounded-full"
          />
        </span>
      </RouterLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import { Home, Library, Search } from 'lucide-vue-next'
import { useRoute } from 'vue-router'

interface NavTab {
  icon: Component
  label: string
  to: string
}

const route = useRoute()

const tabs: NavTab[] = [
  { icon: Home, label: 'خانه', to: '/' },
  { icon: Search, label: 'جستجو', to: '/search' },
  { icon: Library, label: 'کتابخانه', to: '/library' },
]

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}
</script>

<style scoped>
.mobile-bottom-nav {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 90%, transparent);
  border-top-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.bottom-nav-tab {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
  -webkit-tap-highlight-color: transparent;
  transition:
    color 180ms ease,
    transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bottom-nav-tab:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: -2px;
}

.bottom-nav-tab:hover {
  color: var(--text-secondary, rgba(255, 255, 255, 0.8));
}

.bottom-nav-tab:active {
  transform: scale(0.92);
}

.bottom-nav-icon {
  transition:
    background-color 180ms ease,
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bottom-nav-tab--active {
  color: var(--accent, var(--c-primary, #10b981));
}

.bottom-nav-tab--active .bottom-nav-icon {
  background: var(--accent-subtle, color-mix(in srgb, var(--c-primary, #10b981) 14%, transparent));
  transform: scale(1.04);
}

@media (prefers-reduced-motion: reduce) {
  .bottom-nav-tab,
  .bottom-nav-icon {
    animation: none !important;
    transition: none !important;
  }
}
</style>
