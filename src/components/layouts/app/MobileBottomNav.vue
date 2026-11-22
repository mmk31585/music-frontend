<template>
  <nav
    aria-label="Main navigation"
    class="fixed inset-x-0 bottom-0 z-40 bg-gray-950 shadow-lg lg:hidden"
    style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0.75rem))"
  >
    <div class="flex items-center justify-around px-1 pt-2">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="flex flex-col items-center rounded-xl px-2 py-0.5 text-[10px] font-medium transition-colors duration-200"
        :class="
          isActive(tab.to)
            ? 'bg-accent/20 text-accent ring-accent/5 ring-1'
            : 'text-muted hover:bg-surface-hover hover:text-secondary'
        "
      >
        <div
          class="flex size-8 items-center justify-center rounded-xl transition-transform duration-200"
        >
          <i aria-hidden="true" :class="tab.icon" class="text-lg" />
        </div>
        <span>{{ tab.label }}</span>
      </RouterLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const tabs = [
  { icon: 'pi pi-home', label: 'خانه', to: '/' },
  { icon: 'pi pi-search', label: 'جستجو', to: '/search' },
  { icon: 'pi pi-video', label: 'ویدیوها', to: '/videos' },
  { icon: 'pi pi-bookmark', label: 'کتابخانه', to: '/library' },
  { icon: 'pi pi-user', label: 'پروفایل', to: '/profile' },
]

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}
</script>

<style scoped></style>
