<template>
  <nav
    aria-label="ناوبری اصلی"
    class="mobile-bottom-nav border-border-subtle bg-surface-1/90 fixed inset-x-0 bottom-0 z-40 border-t shadow-lg backdrop-blur-xl lg:hidden"
    style="
      padding-bottom: max(0.5rem, env(safe-area-inset-bottom, 0px));
      padding-left: env(safe-area-inset-left, 0px);
      padding-right: env(safe-area-inset-right, 0px);
    "
  >
    <div class="flex h-14 items-center justify-around gap-0.5 px-1.5">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        :aria-current="isActive(tab.to) ? 'page' : undefined"
        class="bottom-nav-tab flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium"
        :class="isActive(tab.to) ? 'bottom-nav-tab--active font-semibold' : ''"
      >
        <span class="bottom-nav-icon flex h-7 w-11 items-center justify-center rounded-full">
          <component
            :is="tab.icon"
            :size="19"
            :stroke-width="isActive(tab.to) ? 2.4 : 1.9"
            aria-hidden="true"
          />
        </span>
        <span class="bottom-nav-label max-w-full truncate">{{ tab.label }}</span>
      </RouterLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import { Home, Library, Search, Settings, User } from 'lucide-vue-next'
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
  { icon: User, label: 'پروفایل', to: '/user' },
  { icon: Settings, label: 'تنظیمات', to: '/settings' },
]

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  if (to === '/user') {
    return route.path.startsWith('/user') || route.path.startsWith('/profile')
  }
  return route.path.startsWith(to)
}
</script>

<style scoped>
.mobile-bottom-nav {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 88%, transparent);
  border-top-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.07)));
}

.bottom-nav-tab {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
  line-height: 1.15;
  -webkit-tap-highlight-color: transparent;
  transition:
    color 180ms ease,
    background-color 180ms ease,
    transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bottom-nav-label {
  line-height: 1.15;
}

.bottom-nav-tab:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: -2px;
}

.bottom-nav-tab:hover {
  color: var(--text-secondary, rgba(255, 255, 255, 0.8));
}

.bottom-nav-tab:active {
  transform: scale(0.94);
}

.bottom-nav-icon {
  transition:
    background-color 180ms ease,
    box-shadow 180ms ease,
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bottom-nav-tab--active {
  color: var(--accent, var(--c-primary, #10b981));
}

.bottom-nav-tab--active .bottom-nav-icon {
  background: var(--accent-subtle, color-mix(in srgb, var(--c-primary, #10b981) 16%, transparent));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 22%, transparent);
  transform: translateY(-1px) scale(1.03);
}

@media (prefers-reduced-motion: reduce) {
  .bottom-nav-tab,
  .bottom-nav-icon {
    animation: none !important;
    transition: none !important;
  }
}
</style>
