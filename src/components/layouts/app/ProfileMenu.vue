<template>
  <div
    role="menu"
    aria-label="User menu"
    class="border-border-default bg-surface-800/95 absolute top-full z-50 mt-2.5 w-72 overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md"
    :class="isRTL ? 'left-0 origin-top-left' : 'right-0 origin-top-right'"
    @click.stop
  >
    <!-- User Header -->
    <div class="border-border-default bg-surface-900/40 flex items-start gap-3 border-b p-4">
      <div
        class="bg-accent text-accent-text ring-border-default flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ring-1"
      >
        <img
          v-if="showAvatar"
          :src="user!.avatarUrl!"
          :alt="displayName"
          class="h-full w-full object-cover"
          @error="avatarFailed = true"
        />
        <span v-else>{{ initials }}</span>
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <p class="text-primary truncate text-sm font-semibold">{{ displayName }}</p>
          <span
            v-if="user?.role"
            class="bg-accent-subtle text-accent shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase"
          >
            {{ user.role }}
          </span>
        </div>
        <p v-if="user?.email" class="text-muted mt-0.5 truncate text-xs">
          {{ user.email }}
        </p>
      </div>

      <button
        type="button"
        aria-label="Close menu"
        class="text-tertiary hover:bg-surface-active hover:text-primary -mt-1 -mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors"
        @click="$emit('close')"
      >
        <X aria-hidden="true" class="h-4 w-4" />
      </button>
    </div>

    <!-- Navigation Links -->
    <nav class="p-1.5">
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        role="menuitem"
        class="text-secondary hover:bg-surface-hover hover:text-primary group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
        @click="$emit('close')"
      >
        <component
          :is="item.icon"
          aria-hidden="true"
          class="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105"
          :class="item.iconClass ?? 'text-tertiary group-hover:text-primary'"
        />
        <span class="flex-1 truncate">{{ item.label }}</span>
        <span
          v-if="item.badge"
          class="bg-warning-subtle text-warning rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
        >
          {{ item.badge }}
        </span>
      </RouterLink>
    </nav>

    <!-- Appearance Settings -->
    <div class="border-border-default border-t px-4 py-3">
      <AppearancePanel />
    </div>

    <!-- Sign Out -->
    <div class="border-border-default border-t p-1.5">
      <button
        type="button"
        role="menuitem"
        class="text-danger/80 hover:bg-danger-subtle hover:text-danger group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
        @click="handleLogout"
      >
        <LogOut
          aria-hidden="true"
          class="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
        />
        <span>Sign out</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Bookmark, Heart, LogOut, Settings, Shield, User, X } from 'lucide-vue-next'
import { type Component, computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useRTL } from '@/composables'
import { wsClient } from '@/services/socket/client'
import { usePlayerStore, useUserAuthStore } from '@/stores'

import AppearancePanel from './AppearancePanel.vue'

interface NavItem {
  badge?: string
  icon: Component
  iconClass?: string
  label: string
  to: string
}

interface UserProfile {
  avatarUrl?: null | string
  email?: null | string
  role?: null | string
}

const props = defineProps<{
  displayName: string
  initials: string
  user: null | UserProfile
}>()

const emit = defineEmits<{
  close: []
}>()

const { isRTL } = useRTL()
const router = useRouter()
const authStore = useUserAuthStore()
const playerStore = usePlayerStore()

const avatarFailed = ref(false)

watch(
  () => props.user?.avatarUrl,
  () => {
    avatarFailed.value = false
  },
)

const showAvatar = computed(() => Boolean(props.user?.avatarUrl && !avatarFailed.value))

const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [
    { icon: User, label: 'Profile', to: '/profile' },
    { icon: Bookmark, label: 'Library', to: '/library' },
    { icon: Heart, label: 'Favorites', to: '/liked-tracks' },
    { icon: Settings, label: 'Settings', to: '/settings' },
  ]

  if (authStore.isAdmin) {
    items.push({
      badge: 'Admin',
      icon: Shield,
      iconClass: 'text-warning',
      label: 'Admin Panel',
      to: '/admin',
    })
  }

  return items
})

function handleLogout() {
  emit('close')
  authStore.logout()
  wsClient.disconnect()
  playerStore.$reset()
  router.push('/')
}
</script>