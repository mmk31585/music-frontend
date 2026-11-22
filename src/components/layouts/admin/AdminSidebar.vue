<template>
  <aside
    class="border-border-default bg-surface-800 fixed inset-s-0 top-0 z-40 flex h-screen flex-col border-e transition-transform duration-300 lg:static lg:h-screen"
    :class="collapsed ? 'w-17' : 'w-72'"
  >
    <div
      class="flex shrink-0 items-center gap-3"
      :class="collapsed ? 'justify-center px-2 pt-5 pb-4' : 'px-4 pt-5 pb-4'"
    >
      <div
        class="from-accent to-accent-active text-accent-text flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-sm font-bold shadow-lg"
        :style="{ boxShadow: '0 4px 16px var(--accent-glow)' }"
      >
        <Shield aria-hidden="true" class="text-sm" />
      </div>
      <div v-if="!collapsed" class="overflow-hidden">
        <h1 class="text-primary truncate text-sm leading-tight font-bold">Admin Panel</h1>
        <p class="text-muted mt-0.5 truncate text-[10px] leading-tight">Catalog & media control</p>
      </div>
    </div>

    <nav class="scroll-bar mt-2 flex-1 overflow-y-auto px-2">
      <template v-for="(section, sIdx) in navSections" :key="sIdx">
        <p
          v-if="!collapsed && section.label"
          class="text-muted mt-4 mb-1 px-3 text-[10px] font-semibold tracking-wider uppercase"
        >
          {{ section.label }}
        </p>

        <div class="space-y-0.5">
          <RouterLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            :class="navItemClass(item)"
            @click="$emit('close')"
          >
            <i aria-hidden="true" :class="item.icon" class="text-base" />
            <span v-if="!collapsed" class="truncate text-sm">{{ item.label }}</span>
          </RouterLink>
        </div>
      </template>
    </nav>

    <div class="border-border-subtle mt-auto shrink-0 border-t px-2 py-3">
      <RouterLink
        to="/"
        class="text-tertiary hover:bg-surface-active hover:text-primary flex items-center gap-3 rounded-xl px-3 py-2.5 transition"
        :class="collapsed ? 'justify-center' : ''"
        @click="$emit('close')"
      >
        <Home aria-hidden="true" class="" />
        <span v-if="!collapsed" class="text-sm">Back to app</span>
      </RouterLink>

      <button
        type="button"
        class="text-tertiary hover:bg-surface-active hover:text-primary flex w-full items-center gap-3 rounded-xl px-3 py-2.5 transition"
        :class="collapsed ? 'justify-center' : ''"
        @click="handleLogout"
      >
        <LogOut aria-hidden="true" class="" />
        <span v-if="!collapsed" class="text-sm">Logout</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { Home, LogOut, Shield } from 'lucide-vue-next'
import { useRoute } from 'vue-router'

import { useAuth } from '@/composables/auth/useAuth'

const props = defineProps<{
  collapsed: boolean
}>()

defineEmits<{
  close: []
  toggle: []
}>()

const route = useRoute()
const { logout } = useAuth()

interface NavItem {
  exact?: boolean
  icon: string
  label: string
  to: string
}

interface NavSection {
  items: NavItem[]
  label?: string
}

const navSections: NavSection[] = [
  {
    items: [{ exact: true, icon: 'pi pi-th-large', label: 'Dashboard', to: '/admin' }],
    label: 'Overview',
  },
  {
    items: [
      { icon: 'pi pi-database', label: 'Catalog', to: '/admin/catalog' },
      { icon: 'pi pi-play-circle', label: 'Tracks', to: '/admin/tracks' },
      { icon: 'pi pi-users', label: 'Artists', to: '/admin/artists' },
      { icon: 'pi pi-images', label: 'Albums', to: '/admin/albums' },
      { icon: 'pi pi-tags', label: 'Genres', to: '/admin/genres' },
    ],
    label: 'Catalog',
  },
  {
    items: [
      { icon: 'pi pi-user', label: 'Users', to: '/admin/users' },
      { icon: 'pi pi-upload', label: 'Media', to: '/admin/media' },
      { icon: 'pi pi-video', label: 'Videos', to: '/admin/videos' },
      { icon: 'pi pi-cloud-upload', label: 'Video Upload', to: '/admin/video-upload' },
      { icon: 'pi pi-globe', label: 'Import from Internet', to: '/admin/import' },
      { icon: 'pi pi-user-plus', label: 'Import by Artist', to: '/admin/import/artist' },
      { icon: 'pi pi-cloud-upload', label: 'Music Ingestion', to: '/admin/ingestion' },
      { icon: 'pi pi-shield', label: 'Moderation', to: '/admin/moderation' },
      { icon: 'pi pi-lock', label: 'Permissions', to: '/admin/permissions' },
    ],
    label: 'Management',
  },
  {
    items: [
      { icon: 'pi pi-credit-card', label: 'Subscriptions', to: '/admin/subscriptions' },
      { icon: 'pi pi-heart', label: 'Contributions', to: '/admin/contributions' },
    ],
    label: 'Finance',
  },
  {
    items: [
      { icon: 'pi pi-chart-bar', label: 'Analytics', to: '/admin/analytics' },
      { icon: 'pi pi-database', label: 'Cache', to: '/admin/cache' },
    ],
    label: 'Insights',
  },
]

function handleLogout() {
  void logout()
}

function isActive(item: NavItem): boolean {
  if (item.exact) {
    return route.path === item.to
  }
  return route.path.startsWith(item.to)
}

function navItemClass(item: NavItem): string {
  const active = isActive(item)
  return [
    'flex items-center gap-3 rounded-xl px-3 py-2.5 transition',
    props.collapsed && 'justify-center',
    active
      ? 'bg-accent-subtle text-accent'
      : 'text-secondary hover:bg-surface-active hover:text-primary',
  ]
    .filter(Boolean)
    .join(' ')
}
</script>
