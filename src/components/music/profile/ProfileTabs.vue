<template>
  <div
    class="profile-tabs no-scrollbar flex snap-x snap-proximity gap-1.5 overflow-x-auto rounded-2xl p-1.5"
    role="tablist"
    :aria-label="ariaLabel"
  >
    <button
      v-for="tab in tabs"
      :key="tab.key"
      :id="`tab-${tab.key}`"
      type="button"
      role="tab"
      :aria-selected="activeTab === tab.key"
      :aria-controls="`tabpanel-${tab.key}`"
      class="profile-tab flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap sm:px-4 sm:text-sm"
      :class="activeTab === tab.key ? 'profile-tab--active' : 'profile-tab--idle'"
      @click="$emit('update:activeTab', tab.key)"
    >
      <component :is="tab.iconComponent" v-if="tab.iconComponent" aria-hidden="true" class="h-4 w-4 shrink-0" />
      <i v-else-if="tab.icon" aria-hidden="true" :class="tab.icon" class="text-xs" />
      <span>{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        class="profile-tab-count inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums"
        :class="activeTab === tab.key ? 'profile-tab-count--active' : 'profile-tab-count--idle'"
      >
        {{ toPersianDigits(tab.count) }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import { toPersianDigits } from '@/utils/persian'

defineProps<{
  activeTab: string
  ariaLabel?: string
  tabs: { count?: number; icon?: string; iconComponent?: Component; key: string; label: string }[]
}>()

defineEmits<{
  'update:activeTab': [key: string]
}>()
</script>

<style scoped>
.profile-tabs {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 24px rgba(0, 0, 0, 0.2));
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.profile-tabs::-webkit-scrollbar {
  display: none;
}

.profile-tab {
  transition:
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
  border: 1px solid transparent;
}

.profile-tab:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

.profile-tab--active {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 34%, transparent);
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.profile-tab--idle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.56));
}

.profile-tab--idle:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.profile-tab-count--active {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.profile-tab-count--idle {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 85%, transparent);
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

@media (prefers-reduced-motion: reduce) {
  .profile-tab {
    transition: none;
  }
}
</style>
