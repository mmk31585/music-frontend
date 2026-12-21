<template>
  <div class="layout-shell relative">
    <a href="#main-content" class="skip-link">پرش به محتوای اصلی</a>

    <div role="status" aria-live="polite" aria-atomic="true" class="sr-only">
      {{ trackAnnouncement }}
    </div>

    <div
      v-if="!isOnline"
      role="alert"
      class="fixed inset-s-0 inset-e-0 top-0 z-9999 flex items-center justify-center gap-2 bg-red-600/90 px-3 py-2 text-center text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm"
      style="padding-top: max(0.5rem, env(safe-area-inset-top, 0.5rem))"
    >
      <Wifi class="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>ارتباط شما با اینترنت قطع شده است. برخی امکانات ممکن است در دسترس نباشند.</span>
    </div>

    <div class="flex h-dvh overflow-hidden lg:gap-2.5 lg:p-2.5" :dir="rtlDir">
      <MusicSidebar />

      <div
        class="bento-center bg-surface-1/80 border-border-subtle flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 lg:rounded-2xl lg:border lg:backdrop-blur-xl"
      >
        <MusicAppHeader
          :page-title="pageTitle"
          :unread-count="unreadCount"
          @toggle-mobile="mobileOpen = true"
          @toggle-search="searchOpen = true"
        />

        <main
          id="main-content"
          class="scroll-bar flex-1 overflow-y-auto scroll-pt-20 scroll-pb-28 motion-safe:scroll-smooth"
          :class="mainPadding"
        >
          <ErrorBoundary>
            <RouterView v-slot="{ Component }">
              <Transition name="page" mode="out-in">
                <KeepAlive :max="3">
                  <component :is="Component" />
                </KeepAlive>
              </Transition>
            </RouterView>
          </ErrorBoundary>
        </main>
      </div>

      <MusicRightPane
        @toggle-fullscreen="fullscreenOpen = !fullscreenOpen"
        @toggle-queue-overlay="showQueue = !showQueue"
      />

      <MobileNavPanel v-model="mobileOpen" />

      <SearchOverlay v-model:visible="searchOpen" />
      <RadioMode
        v-model:visible="radioVisible"
        :seed-id="radioSeedId"
        :seed-label="radioSeedLabel"
      />
      <ReportIssueDialog />
      <PlayerRegion
        v-model:fullscreen-open="fullscreenOpen"
        v-model:show-queue="showQueue"
      />
      <MobileBottomNav />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Wifi } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ErrorBoundary from '@/components/common/ErrorBoundary.vue'
import { MobileBottomNav, MobileNavPanel, MusicAppHeader } from '@/components/layouts'
import { MusicSidebar, PlayerRegion, RadioMode, ReportIssueDialog, SearchOverlay } from '@/components/music'
import MusicRightPane from '@/components/music/layout/MusicRightPane.vue'
import { useNotificationCount, useOnlineStatus, usePageMeta, useRTL } from '@/composables'
import { usePlayerStore } from '@/stores'

const route = useRoute()
const playerStore = usePlayerStore()

const mobileOpen = ref(false)
const fullscreenOpen = ref(false)
const showQueue = ref(false)
const searchOpen = ref(false)

const radioVisible = ref(false)
const radioSeedId = ref('')
const radioSeedLabel = ref('')

function openRadio(trackId: string, seedLabel?: string) {
  radioSeedId.value = trackId
  radioSeedLabel.value = seedLabel || ''
  radioVisible.value = true
}
provide('openRadio', openRadio)

const { dir: rtlDir } = useRTL()
const { isOnline } = useOnlineStatus()
const { pageTitle } = usePageMeta(route)
const { unreadCount } = useNotificationCount()

const trackAnnouncement = ref('')
const lastAnnouncedTrackId = ref<null | string>(null)

watch(
  () => ({
    artistName: playerStore.currentTrack?.artistName,
    id: playerStore.currentTrack?.id ?? null,
    isPlaying: playerStore.isPlaying,
    title: playerStore.currentTrack?.title,
  }),
  ({ artistName, id, isPlaying, title }) => {
    if (!id) {
      lastAnnouncedTrackId.value = null
      return
    }
    if (!title || !isPlaying || id === lastAnnouncedTrackId.value) return
    lastAnnouncedTrackId.value = id
    trackAnnouncement.value = artistName
      ? `در حال پخش: ${title} از ${artistName}`
      : `در حال پخش: ${title}`
  },
)

const barCollapsed = ref(localStorage.getItem('player-bar-collapsed') === 'true')

function onPlayerbarCollapse(e: Event) {
  barCollapsed.value = Boolean((e as CustomEvent).detail)
}

onMounted(() => {
  window.addEventListener('playerbar-collapse', onPlayerbarCollapse)
})

onUnmounted(() => {
  window.removeEventListener('playerbar-collapse', onPlayerbarCollapse)
})

const mainPadding = computed(() => {
  if (playerStore.currentTrack) {
    return barCollapsed.value
      ? 'pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:pb-16'
      : 'pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:pb-28'
  }
  return 'pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-0'
})
</script>

<style scoped>
.layout-shell {
  background: var(--c-background, #050507);
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.bento-center {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 80%, transparent);
}

@media (min-width: 1024px) {
  .bento-center {
    border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
    box-shadow: var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none !important;
  }
}
</style>
