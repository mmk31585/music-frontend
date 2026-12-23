<template>
  <div>
    <button
      v-if="item.future"
      type="button"
      disabled
      class="text-tertiary flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium opacity-50"
      :title="`${item.label} (coming soon)`"
    >
      <component :is="item.icon" :size="18" class="shrink-0" />
      <span class="truncate">{{ item.label }}</span>
      <span class="text-muted ms-auto text-[9px] font-bold tracking-wider uppercase">Soon</span>
    </button>

    <RouterLink
      v-else-if="item.to"
      :to="item.to"
      class="group relative flex w-full items-center gap-3 rounded-xl transition-transform duration-150 motion-reduce:transition-none"
      :class="[nested ? 'px-2.5 py-2 text-[13px] font-medium' : 'px-3 py-2.5 text-sm font-medium', activeClass]"
      :aria-current="isActive ? 'page' : undefined"
    >
      <div
        v-if="isActive"
        class="nav-active-indicator bg-accent absolute inset-s-0 top-1/2 -translate-y-1/2 rounded-full"
        :class="nested ? 'h-4 w-0.5' : 'h-5 w-0.5'"
      />
      <component :is="item.icon" :size="nested ? 15 : 18" class="shrink-0" :class="iconClass" />
      <span class="truncate" :class="labelClass">{{ item.label }}</span>
      <SidebarBadge
        v-if="item.badge"
        :value="item.badge"
        :variant="item.badgeVariant"
        class="ms-auto"
      />
    </RouterLink>

    <div
      v-if="item.children?.length"
      class="ms-4 mt-1 space-y-0.5 border-s border-white/[0.06] ps-2.5"
    >
      <SidebarItem
        v-for="child in item.children"
        :key="child.id"
        :item="child"
        nested
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import type { NavItem } from './types'

import SidebarBadge from './SidebarBadge.vue'

defineOptions({ name: 'SidebarItem' })

const props = defineProps<{
  item: NavItem
  nested?: boolean
}>()

const route = useRoute()

const isActive = computed(() => {
  if (props.item.to === '/') return route.path === '/'
  if (!props.item.to) return false
  return route.path.startsWith(props.item.to)
})

const activeClass = computed(() => {
  if (!isActive.value) return 'text-secondary hover:bg-surface-hover hover:text-primary'
  return 'bg-surface-active text-primary shadow-xs'
})

const iconClass = computed(() => {
  return isActive.value ? 'text-accent' : 'text-tertiary group-hover:text-accent'
})

const labelClass = computed(() => {
  return isActive.value ? 'font-bold' : ''
})
</script>
