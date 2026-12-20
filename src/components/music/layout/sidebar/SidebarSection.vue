<template>
  <div class="border-border-subtle bg-surface-hover/30 rounded-2xl border px-2 py-2">
    <p
      v-if="section.id !== 'main'"
      class="text-muted px-2 pt-1 pb-1 text-[11px] font-bold tracking-[0.15em] uppercase select-none"
    >
      {{ section.label }}
    </p>
    <div class="space-y-0.5">
      <template v-for="item in section.items" :key="item.id">
        <SidebarItem :item="item" />
        <slot name="after-item" :item="item" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NavSection } from './types'

import SidebarItem from './SidebarItem.vue'

defineProps<{
  section: NavSection
}>()
</script>
