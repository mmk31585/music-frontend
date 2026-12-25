<template>
  <Transition name="slide-fade">
    <div
      v-if="modelValue"
      role="dialog"
      aria-modal="true"
      aria-label="منوی ناوبری"
      class="fixed inset-0 z-50 lg:hidden"
      :dir="dir"
    >
      <button
        type="button"
        aria-label="بستن منو"
        class="mobile-nav-backdrop absolute inset-0 backdrop-blur-xs"
        @click="closePanel"
      />

      <!-- Safe-area respecting drawer panel -->
      <div
        class="mobile-nav-drawer surface-sidebar border-border-default absolute inset-y-0 inset-s-0 flex w-80 max-w-[88vw] flex-col border-e shadow-2xl"
        style="
          padding-top: max(0.75rem, env(safe-area-inset-top, 0.75rem));
          padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0.75rem));
        "
      >
        <div class="drawer-header flex h-13 shrink-0 items-center justify-between border-b px-4">
          <RouterLink
            to="/"
            aria-label="صفحه اصلی MUSE"
            class="flex items-center gap-2.5"
            @click="closePanel"
          >
            <div
              class="drawer-brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <img
                src="/assets/brand/logo/muse-symbol.svg"
                alt=""
                aria-hidden="true"
                class="h-5 w-5 object-contain"
              />
            </div>
            <div class="flex flex-col leading-tight">
              <span class="text-primary text-sm font-bold tracking-[0.2em]">MUSE</span>
              <span class="drawer-subtitle text-[10px] font-medium">پلتفرم موسیقی</span>
            </div>
          </RouterLink>

          <button
            type="button"
            aria-label="بستن منو"
            class="drawer-close-btn flex h-11 w-11 items-center justify-center rounded-xl border sm:h-9 sm:w-9"
            @click="closePanel"
          >
            <X aria-hidden="true" class="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="ناوبری موبایل"
          class="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3 py-3"
          style="-webkit-overflow-scrolling: touch"
        >
          <template v-for="section in navSections" :key="section.id">
            <p class="drawer-section-label px-3 pt-3.5 pb-1 text-[11px] font-bold">
              {{ section.label }}
            </p>
            <RouterLink
              v-for="item in section.items"
              :key="item.to"
              :to="item.to"
              :aria-current="activeNavBase === item.to ? 'page' : undefined"
              class="drawer-link flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium"
              :class="
                activeNavBase === item.to
                  ? 'drawer-link--active border-s-2 font-semibold'
                  : ''
              "
              @click="closePanel"
            >
              <i aria-hidden="true" :class="item.icon" class="text-base" />
              <span class="truncate">{{ getLocalizedLabel(item.to, item.label) }}</span>
            </RouterLink>
          </template>
        </nav>

        <div class="drawer-footer mt-auto space-y-2 border-t px-3 pt-4">
          <template v-if="store.isAuthenticated">
            <div class="drawer-user-card flex items-center gap-3 rounded-xl border px-3 py-2.5">
              <AppAvatar :src="store.user?.avatarUrl ?? undefined" :fullName="displayName" size="md" />
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-bold">{{ displayName }}</p>
                <p class="drawer-subtitle text-[11px]">{{ isAdmin ? 'مدیر' : 'شنونده' }}</p>
              </div>
            </div>

            <button
              type="button"
              class="drawer-logout-btn flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold"
              @click="handleLogout"
            >
              <LogOut aria-hidden="true" class="h-5 w-5" />
              <span>خروج از حساب</span>
            </button>
          </template>

          <template v-else>
            <RouterLink
              :to="{ name: 'auth' }"
              class="drawer-login-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
              @click="closePanel"
            >
              <LogIn aria-hidden="true" class="h-5 w-5" />
              <span>ورود به حساب</span>
            </RouterLink>

            <RouterLink
              :to="{ name: 'auth' }"
              class="drawer-register-btn flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold"
              @click="closePanel"
            >
              <span>ثبت‌نام در میوز</span>
            </RouterLink>
          </template>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { LogIn, LogOut, X } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

import AppAvatar from '@/components/common/AppAvatar.vue'
import { useRTL } from '@/composables'
import { useAuth } from '@/composables/auth/useAuth'
import { usePageMeta } from '@/composables/usePageMeta'
import { useUserAuthStore } from '@/stores'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const route = useRoute()
const store = useUserAuthStore()
const { logout } = useAuth()
const { dir } = useRTL()
const { activeNavBase, browseItems, libraryItems, moreItems, socialItems } = usePageMeta(route)

const labelMap: Record<string, string> = {
  '/': 'خانه',
  '/ai/mood-explorer': 'کشف حال‌وهوا',
  '/ai/playlist-generator': 'پلی‌لیست هوشمند',
  '/contributions': 'مشارکت‌ها',
  '/creator-dashboard': 'پنل هنرمند',
  '/explore': 'کاوش',
  '/gamification': 'دستاوردها',
  '/library': 'کتابخانه',
  '/notifications': 'اعلان‌ها',
  '/playlists': 'پلی‌لیست‌ها',
  '/profile': 'پروفایل',
  '/recently-played': 'تاریخچه پخش',
  '/recommendations': 'پیشنهادها',
  '/search': 'جستجو',
  '/settings': 'تنظیمات',
  '/social': 'جامعه',
  '/subscription': 'اشتراک',
  '/user': 'پروفایل',
}

const navSections = computed(() => [
  { id: 'browse', items: browseItems, label: 'کشف موسیقی' },
  { id: 'library', items: libraryItems, label: 'کتابخانه' },
  { id: 'social', items: socialItems, label: 'اجتماعی' },
  { id: 'more', items: moreItems, label: 'بیشتر' },
])

function getLocalizedLabel(to: string, fallback: string) {
  return labelMap[to] ?? fallback
}

const isAdmin = computed(() => store.isAdmin)
const displayName = computed(
  () => store.user?.displayName || store.user?.username || store.user?.name || '',
)

function closePanel() {
  emit('update:modelValue', false)
}

function handleLogout() {
  closePanel()
  void logout()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.modelValue) {
    closePanel()
  }
}

onMounted(() => {
  document.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
.mobile-nav-backdrop {
  background: rgba(0, 0, 0, 0.62);
  border: 0;
  cursor: pointer;
}

.mobile-nav-drawer {
  background: color-mix(in srgb, var(--surface-sidebar, var(--c-surface, #0c0d12)) 95%, transparent);
  backdrop-filter: blur(20px);
  border-inline-end-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
}

.drawer-header {
  border-bottom-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.drawer-brand-mark {
  background: var(--c-primary-container, var(--accent-subtle, color-mix(in srgb, var(--accent, #10b981) 14%, transparent)));
  border: 1px solid color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
  font-size: 18px;
  line-height: 1;
}

.drawer-subtitle {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
}

.drawer-close-btn {
  background: var(--surface-3, var(--c-surface-container, #1a1c24));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.drawer-close-btn:hover {
  background: var(--surface-active, rgba(255, 255, 255, 0.09));
}

.drawer-section-label {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

.drawer-link {
  border-inline-start-color: transparent;
  color: var(--text-secondary, var(--c-text-muted, rgba(255, 255, 255, 0.68)));
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.drawer-link:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.drawer-link--active {
  background: var(--accent-subtle, color-mix(in srgb, var(--c-primary, #10b981) 14%, transparent));
  border-inline-start-color: var(--accent, var(--c-primary, #10b981));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.96)));
}

.drawer-link--active i {
  color: var(--accent, var(--c-primary, #10b981));
}

.drawer-footer {
  border-top-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.07)));
}

.drawer-user-card {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 85%, transparent);
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
}

.drawer-logout-btn {
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.drawer-logout-btn:hover {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  color: var(--danger, #ef4444);
}

.drawer-login-btn {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #000000);
  transition:
    background-color 160ms ease,
    opacity 160ms ease;
}

.drawer-login-btn:hover {
  background: var(--accent-hover, #34d399);
}

.drawer-register-btn {
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.12)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
  transition: background-color 160ms ease;
}

.drawer-register-btn:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
}

.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: opacity 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-fade-enter-active .mobile-nav-drawer,
.slide-fade-leave-active .mobile-nav-drawer {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  opacity: 0;
}

.slide-fade-enter-from .mobile-nav-drawer,
.slide-fade-leave-to .mobile-nav-drawer {
  transform: translateX(-100%);
}

[dir='rtl'].slide-fade-enter-from .mobile-nav-drawer,
[dir='rtl'].slide-fade-leave-to .mobile-nav-drawer {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .drawer-close-btn,
  .drawer-link,
  .drawer-logout-btn,
  .drawer-login-btn,
  .drawer-register-btn,
  .slide-fade-enter-active,
  .slide-fade-leave-active,
  .slide-fade-enter-active .mobile-nav-drawer,
  .slide-fade-leave-active .mobile-nav-drawer {
    animation: none !important;
    transition: none !important;
  }
}
</style>
