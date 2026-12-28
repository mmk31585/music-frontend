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

    <div class="flex h-dvh overflow-hidden md:gap-2 md:p-2 lg:gap-2.5 lg:p-2.5" :dir="rtlDir">
      <MusicSidebar />

      <div
        class="bento-center bg-surface-1/80 border-border-subtle flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 md:rounded-2xl md:border md:backdrop-blur-xl"
      >
        <MusicAppHeader
          :page-title="pageTitle"
          :unread-count="unreadCount"
          @toggle-search="searchOpen = true"
        />

        <main
          id="main-content"
          ref="mainRef"
          class="scroll-bar main-scroll-area flex-1 overflow-x-hidden overflow-y-auto scroll-pt-20 scroll-pb-28 motion-safe:scroll-smooth"
          :class="mainPadding"
        >
          <div class="min-h-full" :style="dragStyle">
            <ErrorBoundary>
              <RouterView v-slot="{ Component }">
                <Transition :name="transitionName" mode="out-in" @after-enter="restoreTabScroll">
                  <KeepAlive :max="4">
                    <component :is="Component" />
                  </KeepAlive>
                </Transition>
              </RouterView>
            </ErrorBoundary>

            <footer
              class="border-border-subtle/70 text-tertiary mx-auto mt-10 w-full max-w-6xl border-t px-4 pt-6 pb-8 text-xs sm:px-6 lg:px-8"
              aria-label="پیوندهای مفید و اطلاعات میوز"
            >
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="space-y-1">
                  <p class="text-secondary font-bold">میوز (MUSE) — پخش آنلاین موسیقی فارسی و بین‌المللی</p>
                  <p class="text-tertiary leading-relaxed">
                    کشف موسیقی بر اساس حال‌وهوا، پیشنهادهای هوشمند، متن همگام‌شده و کتابخانه شخصی.
                  </p>
                </div>
                <nav class="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="لینک‌های پاورقی">
                  <RouterLink to="/search" class="hover:text-primary transition-colors">
                    جستجو و کشف
                  </RouterLink>
                  <RouterLink to="/recommendations" class="hover:text-primary transition-colors">
                    پیشنهادها
                  </RouterLink>
                  <RouterLink to="/ai/mood-explorer" class="hover:text-primary transition-colors">
                    کاوشگر حال‌وهوا
                  </RouterLink>
                  <RouterLink to="/help" class="hover:text-primary transition-colors">
                    راهنما
                  </RouterLink>
                  <RouterLink to="/privacy" class="hover:text-primary transition-colors">
                    حریم خصوصی
                  </RouterLink>
                </nav>
              </div>
              <p class="text-tertiary/80 mt-4 text-[11px]">© 2026 MUSE — میوز. تمامی حقوق محفوظ است.</p>
            </footer>
          </div>
        </main>
      </div>

      <MusicRightPane
        @toggle-fullscreen="fullscreenOpen = !fullscreenOpen"
        @toggle-queue-overlay="showQueue = !showQueue"
      />

      <SearchOverlay v-model:visible="searchOpen" />
      <RadioMode
        v-model:visible="radioVisible"
        :seed-id="radioSeedId"
        :seed-label="radioSeedLabel"
      />
      <ReportIssueDialog />
      <WelcomeTourDialog />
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
import WelcomeTourDialog from '@/components/common/WelcomeTourDialog.vue'
import { MobileBottomNav, MusicAppHeader } from '@/components/layouts'
import { MusicSidebar, PlayerRegion, RadioMode, ReportIssueDialog, SearchOverlay } from '@/components/music'
import MusicRightPane from '@/components/music/layout/MusicRightPane.vue'
import {
  getMainTabKey,
  useMobileTabSwipe,
  useNotificationCount,
  useOnlineStatus,
  usePageMeta,
  useRTL,
} from '@/composables'
import { usePlayerStore } from '@/stores'

const route = useRoute()
const playerStore = usePlayerStore()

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

const mainRef = ref<HTMLElement | null>(null)
const swipeDisabled = computed(
  () => fullscreenOpen.value || searchOpen.value || radioVisible.value || showQueue.value,
)
const { dragStyle, transitionName } = useMobileTabSwipe({
  container: mainRef,
  disabled: swipeDisabled,
})

const tabScrollPositions = new Map<string, number>()

watch(
  () => route.path,
  (_nextPath, prevPath) => {
    const prevKey = prevPath ? getMainTabKey(prevPath) : null
    if (prevKey && mainRef.value) {
      tabScrollPositions.set(prevKey, mainRef.value.scrollTop)
    }
  },
  { flush: 'pre' },
)

function restoreTabScroll() {
  const key = getMainTabKey(route.path)
  if (!key || !mainRef.value) return
  const saved = tabScrollPositions.get(key)
  if (saved !== undefined) {
    mainRef.value.scrollTo({ behavior: 'auto', top: saved })
  }
}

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
      ? 'pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] md:pb-16'
      : 'pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] md:pb-28'
  }
  return 'pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-0'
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

@media (min-width: 768px) {
  .bento-center {
    border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
    box-shadow: var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
  }
}

.main-scroll-area {
  overscroll-behavior-x: contain;
}

.tab-slide-next-enter-active,
.tab-slide-prev-enter-active {
  transition:
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 200ms ease-out;
}

.tab-slide-next-leave-active,
.tab-slide-prev-leave-active {
  transition:
    transform 150ms cubic-bezier(0.4, 0, 1, 1),
    opacity 130ms ease-in;
}

.tab-slide-next-enter-from {
  opacity: 0;
  transform: translate3d(28px, 0, 0);
}
.tab-slide-next-leave-to {
  opacity: 0;
  transform: translate3d(-20px, 0, 0);
}

.tab-slide-prev-enter-from {
  opacity: 0;
  transform: translate3d(-28px, 0, 0);
}
.tab-slide-prev-leave-to {
  opacity: 0;
  transform: translate3d(20px, 0, 0);
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active,
  .tab-slide-next-enter-active,
  .tab-slide-next-leave-active,
  .tab-slide-prev-enter-active,
  .tab-slide-prev-leave-active {
    animation: none !important;
    transition: none !important;
  }
}
</style>
