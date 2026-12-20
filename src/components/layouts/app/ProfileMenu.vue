<template>
  <div
    dir="rtl"
    role="menu"
    aria-label="منوی کاربری"
    class="border-border-default bg-surface-800/95 absolute top-full z-50 mt-2.5 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md"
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
            v-if="roleLabel"
            class="bg-accent-subtle text-accent shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
          >
            {{ roleLabel }}
          </span>
        </div>
        <p v-if="user?.email" dir="ltr" class="text-muted mt-0.5 truncate text-start text-xs">
          {{ user.email }}
        </p>
      </div>

      <button
        type="button"
        aria-label="بستن منو"
        class="text-tertiary hover:bg-surface-active hover:text-primary -mt-1 -me-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none"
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
          class="h-4 w-4 shrink-0 rotate-180 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
        />
        <span>خروج از حساب</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Bookmark, Heart, LogOut, Settings, Shield, User, X } from 'lucide-vue-next'
import { type Component, computed, ref, watch } from 'vue'

import { useRTL } from '@/composables'
import { useAuth } from '@/composables/auth/useAuth'
import { useUserAuthStore } from '@/stores'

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

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدیر',
  artist: 'هنرمند',
  creator: 'هنرمند',
  moderator: 'ناظر',
  super_admin: 'مدیر کل',
  user: 'کاربر',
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
const { logout } = useAuth()
const authStore = useUserAuthStore()

const avatarFailed = ref(false)

watch(
  () => props.user?.avatarUrl,
  () => {
    avatarFailed.value = false
  },
)

const showAvatar = computed(() => Boolean(props.user?.avatarUrl && !avatarFailed.value))

const roleLabel = computed(() => {
  const role = props.user?.role
  if (!role) return ''
  return ROLE_LABELS[role.toLowerCase()] ?? role
})

const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [
    { icon: User, label: 'پروفایل', to: '/profile' },
    { icon: Bookmark, label: 'کتابخانه', to: '/library' },
    { icon: Heart, label: 'علاقه‌مندی‌ها', to: '/liked-tracks' },
    { icon: Settings, label: 'تنظیمات', to: '/settings' },
  ]

  if (authStore.isAdmin) {
    items.push({
      badge: 'مدیر',
      icon: Shield,
      iconClass: 'text-warning',
      label: 'پنل مدیریت',
      to: '/admin',
    })
  }

  return items
})

function handleLogout() {
  emit('close')
  void logout()
}
</script>