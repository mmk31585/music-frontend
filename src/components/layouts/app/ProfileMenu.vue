<template>
  <Teleport to="body" :disabled="!isMobile">
    <div
      :class="
        isMobile
          ? 'fixed inset-0 z-[200] flex items-end justify-center bg-black/50 backdrop-blur-xs'
          : 'contents'
      "
      @click="isMobile ? $emit('close') : undefined"
    >
      <div
        dir="rtl"
        role="menu"
        aria-label="منوی کاربری"
        class="border-border-default bg-surface-popover/95 overflow-hidden border shadow-2xl backdrop-blur-2xl"
        :class="[
          isMobile
            ? 'max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]'
            : [
                'absolute top-full z-50 mt-2.5 w-76 max-w-[calc(100vw-1.5rem)] rounded-2xl',
                isRTL ? 'left-0 origin-top-left' : 'right-0 origin-top-right',
              ],
        ]"
        @click.stop
      >
        <!-- Mobile drag handle -->
        <div v-if="isMobile" class="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <div class="bg-border-strong h-1 w-10 rounded-full" />
        </div>

        <!-- User Header -->
        <div class="border-border-default bg-surface-2/70 flex items-start gap-3 border-b p-4">
          <div
            class="bg-accent text-accent-text ring-border-default flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ring-1"
          >
            <img
              v-if="showAvatar"
              :src="userAvatarUrl!"
              :alt="displayName"
              referrerpolicy="no-referrer"
              class="h-full w-full object-cover"
              @error="avatarFailed = true"
            />
            <span v-else>{{ initials }}</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <p class="text-primary min-w-0 truncate text-sm font-bold" :title="displayName">
                <bdi>{{ displayName }}</bdi>
              </p>
              <span
                v-if="roleLabel"
                class="bg-accent-subtle text-accent shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ roleLabel }}
              </span>
            </div>
            <p
              v-if="userSubtitle"
              dir="ltr"
              class="text-tertiary mt-0.5 truncate text-start text-xs"
            >
              {{ userSubtitle }}
            </p>
          </div>

          <button
            type="button"
            aria-label="بستن منو"
            class="text-tertiary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 -mt-1 -me-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
            @click="$emit('close')"
          >
            <X aria-hidden="true" class="h-4 w-4" />
          </button>
        </div>

        <!-- Navigation Links -->
        <nav class="space-y-0.5 p-2">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            role="menuitem"
            class="text-secondary hover:bg-surface-hover hover:text-primary focus-visible:ring-accent/60 group flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none md:min-h-0"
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

        <!-- Install App (shown whenever app is not already installed) -->
        <div v-if="!isInstalled" class="border-border-default border-t px-2 pt-2">
          <button
            type="button"
            role="menuitem"
            class="text-accent hover:bg-accent-subtle focus-visible:ring-accent/60 group flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none md:min-h-0"
            @click="handleInstallApp"
          >
            <Download aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span class="flex-1 truncate text-start">نصب اپلیکیشن MUSE</span>
          </button>
          <p v-if="showManualInstallHint" class="text-tertiary px-3 pt-1 pb-1.5 text-[11px] leading-relaxed">
            از منوی مرورگر گزینه <span class="text-primary font-medium">Add to Home Screen</span> یا <span class="text-primary font-medium">Install app</span> را انتخاب کنید.
          </p>
        </div>

        <!-- Help & Shortcuts -->
        <div class="border-border-default border-t px-2 pt-2">
          <button
            type="button"
            role="menuitem"
            class="text-secondary hover:bg-surface-hover hover:text-primary focus-visible:ring-accent/60 group flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none md:min-h-0"
            @click="openHelp"
          >
            <HelpCircle aria-hidden="true" class="text-tertiary group-hover:text-primary h-4 w-4 shrink-0" />
            <span class="flex-1 truncate text-start">راهنما و میانبرها</span>
            <kbd class="bg-surface-2 text-tertiary rounded px-1.5 py-0.5 font-mono text-[10px]">?</kbd>
          </button>
        </div>

        <!-- Sign Out -->
        <div class="p-2">
          <button
            type="button"
            role="menuitem"
            class="text-danger hover:bg-danger-subtle focus-visible:ring-danger/50 group flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none md:min-h-0"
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
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { Bell, Bookmark, Download, Flag, Heart, HelpCircle, LogOut, Radio, Settings, Shield, Trophy, User, X } from 'lucide-vue-next'
import { type Component, computed, onMounted, onUnmounted, ref, watch } from 'vue'

import { useRTL } from '@/composables'
import { useAuth } from '@/composables/auth/useAuth'
import { usePwa } from '@/composables/usePwa'
import { useUserAuthStore } from '@/stores'
import { normalizeMediaUrl } from '@/utils/helpers'

import AppearancePanel from './AppearancePanel.vue'

interface NavItem {
  badge?: string
  icon: Component
  iconClass?: string
  label: string
  to: string
}

interface UserProfile {
  avatar_url?: null | string
  avatarUrl?: null | string
  email?: null | string
  phone?: null | string
  role?: null | string
  username?: null | string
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
  unreadCount?: number
  user: null | UserProfile
}>()

const emit = defineEmits<{
  close: []
}>()

const { isRTL } = useRTL()
const { logout } = useAuth()
const authStore = useUserAuthStore()
const { isInstallable, isInstalled, promptInstall } = usePwa()

const avatarFailed = ref(false)
const showManualInstallHint = ref(false)

async function handleInstallApp() {
  if (isInstallable.value) {
    const installed = await promptInstall()
    if (installed) {
      emit('close')
    }
    return
  }
  showManualInstallHint.value = !showManualInstallHint.value
}
const isMobile = ref(false)
const mobileQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)') : null

function updateMobile() {
  isMobile.value = mobileQuery?.matches ?? false
}

onMounted(() => {
  updateMobile()
  mobileQuery?.addEventListener?.('change', updateMobile)
})

onUnmounted(() => {
  mobileQuery?.removeEventListener?.('change', updateMobile)
})

const userAvatarUrl = computed(() => {
  const val = props.user?.avatarUrl || props.user?.avatar_url || null
  if (typeof val !== 'string' || val.trim().length === 0) return null
  return normalizeMediaUrl(val.trim())
})

watch(userAvatarUrl, () => {
  avatarFailed.value = false
})

const showAvatar = computed(() => Boolean(userAvatarUrl.value && !avatarFailed.value))

const userSubtitle = computed(() => {
  if (props.user?.username) return `@${props.user.username}`
  if (props.user?.phone) return props.user.phone
  return props.user?.email || ''
})

const roleLabel = computed(() => {
  const role = props.user?.role
  if (!role) return ''
  return ROLE_LABELS[role.toLowerCase()] ?? role
})

const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [
    { icon: User, label: 'پروفایل', to: '/user' },
    {
      badge: props.unreadCount && props.unreadCount > 0 ? String(props.unreadCount > 99 ? '99+' : props.unreadCount) : undefined,
      icon: Bell,
      label: 'اعلان‌ها',
      to: '/notifications',
    },
    { icon: Trophy, iconClass: 'text-amber-400', label: 'دستاوردها و امتیازها', to: '/gamification' },
    { icon: Radio, iconClass: 'text-spotify', label: 'شنیدن گروهی (Party)', to: '/social' },
    { icon: Bookmark, label: 'کتابخانه', to: '/library' },
    { icon: Heart, label: 'علاقه‌مندی‌ها', to: '/liked-tracks' },
    { icon: Flag, label: 'گزارش‌ها و بازخوردها', to: '/reports' },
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

function openHelp() {
  emit('close')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))
}
</script>