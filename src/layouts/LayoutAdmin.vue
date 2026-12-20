<template>
  <div class="admin-shell relative h-dvh overflow-hidden" dir="rtl">
    <!-- Skip link for keyboard users -->
    <a href="#main-content" class="skip-link">پرش به محتوای اصلی</a>

    <!-- Offline banner -->
    <div
      v-if="!isOnline"
      role="alert"
      class="fixed inset-s-0 inset-e-0 top-0 z-9999 flex items-center justify-center gap-2 bg-red-600/90 px-3 py-2 text-center text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm"
      style="padding-top: max(0.5rem, env(safe-area-inset-top, 0.5rem))"
    >
      <Wifi class="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>ارتباط شما با اینترنت قطع شده است. برخی امکانات ممکن است در دسترس نباشند.</span>
    </div>

    <!-- Floating bento-box layout -->
    <div class="flex h-full overflow-hidden lg:gap-2.5 lg:p-2.5">
      <!-- Desktop sidebar -->
      <AdminSidebar
        :collapsed="sidebarCollapsed"
        class="hidden shrink-0 lg:flex"
        @toggle="sidebarCollapsed = !sidebarCollapsed"
      />

      <!-- Mobile overlay backdrop -->
      <Transition name="fade">
        <button
          v-if="mobileOpen"
          type="button"
          class="bg-bg-overlay/80 fixed inset-0 z-40 backdrop-blur-sm lg:hidden"
          aria-label="بستن منوی مدیریت"
          @click="mobileOpen = false"
        />
      </Transition>

      <!-- Mobile sidebar drawer -->
      <Transition name="slide">
        <AdminSidebar
          v-if="mobileOpen"
          :collapsed="false"
          mobile
          class="lg:hidden!"
          @close="mobileOpen = false"
        />
      </Transition>

      <!-- Main bento center panel -->
      <div
        class="admin-bento-center glass-panel flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 lg:rounded-2xl lg:border"
      >
        <AdminTopbar
          :collapsed="sidebarCollapsed"
          @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
          @toggle-mobile="mobileOpen = !mobileOpen"
        />

        <main
          id="main-content"
          class="scroll-bar flex-1 overflow-y-auto motion-safe:scroll-smooth"
          :class="mainPadding"
        >
          <ErrorBoundary>
            <router-view />
          </ErrorBoundary>
        </main>
      </div>
    </div>

    <!-- ── Player Components ── -->
    <PlayerRegion
      v-model:fullscreen-open="fullscreenOpen"
      v-model:show-queue="showQueue"
    />
  </div>
</template>

<script setup lang="ts">
import { Wifi } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { AdminSidebar, AdminTopbar } from '@/components/admin'
import ErrorBoundary from '@/components/common/ErrorBoundary.vue'
import { PlayerRegion } from '@/components/music'
import { useOnlineStatus } from '@/composables'
import { usePlayerStore } from '@/stores'

const route = useRoute()
const { isOnline } = useOnlineStatus()
const playerStore = usePlayerStore()

const sidebarCollapsed = ref(false)
const mobileOpen = ref(false)
const fullscreenOpen = ref(false)
const showQueue = ref(false)
const barCollapsed = ref(localStorage.getItem('player-bar-collapsed') === 'true')

const mainPadding = computed(() => {
  if (playerStore.currentTrack) {
    return barCollapsed.value
      ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-16'
      : 'pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] lg:pb-28'
  }
  return 'pb-[env(safe-area-inset-bottom,0px)] lg:pb-4'
})

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && mobileOpen.value) {
    mobileOpen.value = false
  }
}

function onPlayerbarCollapse(event: Event) {
  barCollapsed.value = Boolean((event as CustomEvent).detail)
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('playerbar-collapse', onPlayerbarCollapse)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('playerbar-collapse', onPlayerbarCollapse)
})
</script>

<style scoped>
.admin-shell {
  background: var(--bg-base, var(--surface-0, #07080b));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.admin-bento-center {
  background: color-mix(in srgb, var(--surface-1, #0d0f14) 82%, transparent);
}

@media (min-width: 1024px) {
  .admin-bento-center {
    border-color: var(--border-subtle, rgba(255, 255, 255, 0.06));
    box-shadow: var(--inner-highlight), var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}

[dir='ltr'] .slide-enter-from,
[dir='ltr'] .slide-leave-to {
  transform: translateX(-100%);
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active,
  .slide-enter-active,
  .slide-leave-active {
    transition: none !important;
  }
}
</style>
