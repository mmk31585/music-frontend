<template>
  <header
    ref="headerRef"
    class="app-header border-border-default bg-surface-1 sticky top-0 z-30 border-b backdrop-blur-md transition-shadow duration-300"
    :class="[isScrolled ? 'app-header--scrolled bg-surface-elevated shadow-lg' : 'bg-transparent']"
    style="padding-top: env(safe-area-inset-top, 0px)"
  >
    <div class="flex h-16 items-center justify-between gap-2 px-3 sm:h-18 sm:px-6 md:px-8 lg:px-10">
      <div class="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 md:flex-initial">
        <p class="text-primary min-w-0 truncate text-base font-bold tracking-tight sm:text-xl">
          {{ pageTitle }}
        </p>
      </div>

      <div class="hidden flex-1 items-center justify-center gap-2.5 px-6 md:flex lg:px-8">
        <RouterLink
          to="/"
          aria-label="صفحه اصلی"
          title="صفحه اصلی"
          :aria-current="isHome ? 'page' : undefined"
          class="header-nav-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full border backdrop-blur-md"
          :class="isHome ? 'header-nav-btn--solid' : ''"
        >
          <Home :size="18" :stroke-width="isHome ? 2.4 : 1.9" aria-hidden="true" />
        </RouterLink>
        <button
          type="button"
          aria-label="جستجوی آهنگ، هنرمند، آلبوم"
          aria-keyshortcuts="Control+K Meta+K"
          class="search-trigger group flex h-10 w-full max-w-lg items-center gap-3 rounded-full border px-4 text-sm backdrop-blur-md focus-visible:outline-none"
          @click="$emit('toggle-search')"
        >
          <Search
            aria-hidden="true"
            class="search-trigger-icon h-4 w-4 shrink-0"
          />
          <span class="search-trigger-text truncate text-[13px]">جستجوی آهنگ، هنرمند یا آلبوم...</span>
          <kbd
            dir="ltr"
            class="search-trigger-kbd ms-auto shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] leading-none font-semibold"
          >
            {{ shortcutLabel }}
          </kbd>
        </button>
        <RouterLink
          to="/browse"
          aria-label="مرور و کشف موسیقی"
          title="مرور و کشف موسیقی"
          :aria-current="isBrowse ? 'page' : undefined"
          class="header-nav-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full border backdrop-blur-md"
          :class="{ 'header-nav-btn--solid': isBrowse }"
        >
          <Compass :size="18" :stroke-width="isBrowse ? 2.4 : 1.9" aria-hidden="true" />
        </RouterLink>
      </div>

      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <template v-if="isAuthenticated">
          <RouterLink
            to="/notifications"
            aria-label="اعلان‌ها"
            class="bg-surface-overlay text-secondary hover:bg-surface-active hover:text-primary relative hidden h-10 w-10 items-center justify-center rounded-xl transition md:flex"
          >
            <Bell aria-hidden="true" class="text-sm" />
            <span
              v-if="unreadCount > 0"
              class="bg-accent text-accent-text absolute -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold"
              :class="isRTL ? '-left-0.5' : '-right-0.5'"
            >
              {{ unreadCount > 99 ? '۹۹+' : unreadCount }}
            </span>
          </RouterLink>

          <div ref="userMenuContainer" class="relative">
            <button
              type="button"
              ref="userButtonRef"
              aria-label="فهرست کاربری"
              aria-haspopup="true"
              :aria-expanded="showUserMenu"
              class="bg-accent text-accent-text hover:bg-accent-hover focus-visible:ring-accent/50 relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ring-2 ring-transparent transition-transform duration-200 sm:h-9 sm:w-9"
              :class="{ 'ring-accent/40': showUserMenu }"
              @click="showUserMenu = !showUserMenu"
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
            </button>
            <span
              v-if="unreadCount > 0"
              aria-hidden="true"
              class="bg-accent ring-surface-1 pointer-events-none absolute -top-0.5 h-2.5 w-2.5 rounded-full ring-2 md:hidden"
              :class="isRTL ? '-left-0.5' : '-right-0.5'"
            />

            <ProfileMenu
              v-if="showUserMenu"
              :user="user"
              :display-name="displayName"
              :initials="initials"
              :unread-count="unreadCount"
              @close="showUserMenu = false"
            />
          </div>
        </template>

        <template v-else>
          <RouterLink
            :to="{ name: 'auth' }"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center justify-center rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition sm:min-h-0 sm:px-5 sm:py-2 sm:text-sm"
          >
            <span class="sm:hidden">ورود</span>
            <span class="hidden sm:inline">ورود / ثبت‌نام</span>
          </RouterLink>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { Bell, Compass, Home, Search } from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useRTL } from '@/composables'
import { useUserAuthStore } from '@/stores'
import { normalizeMediaUrl } from '@/utils/helpers'

import ProfileMenu from './ProfileMenu.vue'

const { isRTL } = useRTL()
const route = useRoute()

defineEmits<{
  'toggle-search': []
}>()

defineProps<{
  pageTitle: string
  unreadCount: number
}>()

const isHome = computed(() => route.path === '/')
const isBrowse = computed(() => route.path === '/browse')

const store = useUserAuthStore()
const headerRef = ref<HTMLElement | null>(null)
const userButtonRef = ref<HTMLElement | null>(null)
const userMenuContainer = ref<HTMLElement | null>(null)
const isScrolled = ref(false)
const shortcutLabel = ref('Ctrl+K')
const showUserMenu = ref(false)

const isAuthenticated = computed(() => store.isAuthenticated)
const user = computed(() => store.user)
const avatarFailed = ref(false)

const userAvatarUrl = computed(() => {
  const raw = user.value as null | { avatar_url?: null | string; avatarUrl?: null | string }
  const val = raw?.avatarUrl || raw?.avatar_url || null
  if (typeof val !== 'string' || val.trim().length === 0) return null
  return normalizeMediaUrl(val.trim())
})

watch(userAvatarUrl, () => {
  avatarFailed.value = false
})

const showAvatar = computed(() => Boolean(userAvatarUrl.value && !avatarFailed.value))

const displayName = computed(() => {
  const raw = store.user as null | {
    display_name?: null | string
    displayName?: null | string
    name?: null | string
    username?: null | string
  }
  return (raw?.displayName || raw?.display_name || raw?.username || raw?.name || 'کاربر').trim()
})

const initials = computed(() => {
  const name = displayName.value || '?'
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    const first = Array.from(words[0]!)[0] ?? ''
    const last = Array.from(words[words.length - 1]!)[0] ?? ''
    return (first + last).toUpperCase()
  }
  return Array.from(name).slice(0, 2).join('').toUpperCase()
})

function onClickOutside(e: MouseEvent) {
  if (
    showUserMenu.value &&
    userMenuContainer.value &&
    !userMenuContainer.value.contains(e.target as Node)
  ) {
    showUserMenu.value = false
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && showUserMenu.value) {
    showUserMenu.value = false
    userButtonRef.value?.focus()
  }
}

let scrollContainer: HTMLElement | null = null
let unmounted = false

function attachScrollListener() {
  if (unmounted || scrollContainer) return
  const el = document.getElementById('main-content')
  if (!el) return
  scrollContainer = el
  scrollContainer.addEventListener('scroll', onMainScroll, { passive: true })
  onMainScroll()
}

function onMainScroll() {
  isScrolled.value = Boolean(scrollContainer && scrollContainer.scrollTop > 0)
}

onMounted(() => {
  if (typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent)) {
    shortcutLabel.value = '⌘K'
  }
  document.addEventListener('click', onClickOutside)
  document.addEventListener('keydown', onKeyDown)

  attachScrollListener()
  if (!scrollContainer) {
    void nextTick(attachScrollListener)
  }
})

onUnmounted(() => {
  unmounted = true
  document.removeEventListener('click', onClickOutside)
  document.removeEventListener('keydown', onKeyDown)
  scrollContainer?.removeEventListener('scroll', onMainScroll)
  scrollContainer = null
})
</script>

<style scoped>
.app-header {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 76%, transparent);
  border-bottom-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.app-header--scrolled {
  background: color-mix(in srgb, var(--surface-elevated, var(--c-surface, #161820)) 90%, transparent);
  border-bottom-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
}

.search-trigger {
  background: color-mix(in srgb, var(--surface-2, #14151c) 86%, transparent);
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 2px 12px rgba(0, 0, 0, 0.16);
  color: var(--text-secondary, rgba(255, 255, 255, 0.62));
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 200ms ease,
    color 180ms ease,
    transform 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-trigger:hover {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 94%, transparent);
  border-color: color-mix(in srgb, var(--accent, #2dd4bf) 42%, rgba(255, 255, 255, 0.16));
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--accent, #2dd4bf) 18%, transparent),
    0 8px 24px -6px var(--accent-glow, rgba(45, 212, 191, 0.22));
  color: var(--text-primary, rgba(255, 255, 255, 0.96));
}

.search-trigger:active {
  transform: scale(0.99);
}

.search-trigger:focus-visible {
  border-color: var(--accent, var(--c-primary, #10b981));
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 36%, transparent),
    0 6px 24px -4px var(--accent-glow, rgba(16, 185, 129, 0.25));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.search-trigger-icon {
  color: var(--accent, var(--c-primary, #10b981));
  opacity: 0.85;
  transition:
    opacity 180ms ease,
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.search-trigger:hover .search-trigger-icon,
.search-trigger:focus-visible .search-trigger-icon {
  opacity: 1;
  transform: scale(1.06);
}

.search-trigger-kbd {
  background: var(--surface-active, rgba(255, 255, 255, 0.07));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
  transition:
    border-color 180ms ease,
    color 180ms ease;
}

.search-trigger:hover .search-trigger-kbd,
.search-trigger:focus-visible .search-trigger-kbd {
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 30%, transparent);
  color: var(--text-secondary, rgba(255, 255, 255, 0.78));
}

.header-nav-btn,
.mobile-menu-btn,
.mobile-search-btn {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 78%, transparent);
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-secondary, var(--c-text-muted, rgba(255, 255, 255, 0.7)));
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease,
    color 180ms ease,
    transform 150ms ease;
}

.header-nav-btn:hover,
.mobile-menu-btn:hover,
.mobile-search-btn:hover {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 35%, transparent);
  box-shadow: 0 0 16px -4px var(--accent-glow, rgba(16, 185, 129, 0.22));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.header-nav-btn--solid {
  background: var(--accent, #2dd4bf);
  border-color: var(--accent, #2dd4bf);
  box-shadow: 0 4px 16px -2px var(--accent-glow, rgba(45, 212, 191, 0.35));
  color: var(--accent-text, #042f2e);
}

.header-nav-btn--solid:hover {
  background: var(--accent-hover, #5eead4);
  border-color: var(--accent-hover, #5eead4);
  color: var(--accent-text, #042f2e);
}

.header-nav-btn:active,
.mobile-menu-btn:active,
.mobile-search-btn:active {
  transform: scale(0.95);
}

.header-nav-btn:focus-visible,
.mobile-menu-btn:focus-visible,
.mobile-search-btn:focus-visible {
  border-color: var(--accent, var(--c-primary, #10b981));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 36%, transparent);
  outline: none;
}

.menu-pop-enter-active {
  transition:
    opacity 0.15s ease-out,
    transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);
}
.menu-pop-leave-active {
  transition:
    opacity 0.1s ease-in,
    transform 0.1s ease-in;
}
.menu-pop-enter-from {
  opacity: 0;
  transform: translateY(-4px) scale(0.96);
}
.menu-pop-leave-to {
  opacity: 0;
  transform: translateY(-2px) scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  .app-header,
  .search-trigger,
  .search-trigger-icon,
  .search-trigger-kbd,
  .header-nav-btn,
  .mobile-menu-btn,
  .mobile-search-btn,
  .menu-pop-enter-active,
  .menu-pop-leave-active {
    animation: none !important;
    transition: none !important;
  }
}
</style>
