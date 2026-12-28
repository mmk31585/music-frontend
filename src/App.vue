<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import PwaInstallPrompt from '@/components/common/pwa/PwaInstallPrompt.vue'
import PwaUpdateToast from '@/components/common/pwa/PwaUpdateToast.vue'
import { ThemeProvider } from '@/components/layouts'
import PageProgressBar from '@/components/widgets/page-progressbar/PageProgressBar.vue'
import { registerRouter, registerToast } from '@/composables'
import { pendingPlaylistRemoveData } from '@/composables/catalog/usePlaylistDetail'
import { useDevicePlaybackSync } from '@/composables/player/useDevicePlaybackSync'
import { pendingUnlikeTrackId } from '@/composables/player/useTrackLike'
import { useFeatureFlags } from '@/composables/useFeatureFlags'
import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { useMaintenanceStore, usePlayerStore, useUserAuthStore } from '@/stores'
import { useDeviceStore } from '@/stores/device'

const route = useRoute()
const maintenanceStore = useMaintenanceStore()
const authStore = useUserAuthStore()
const deviceStore = useDeviceStore()
const playerStore = usePlayerStore()
const toast = useToast()

// Automatically register this device (Android, iOS, Desktop, Web) whenever authenticated
watch(
  () => authStore.isAuthenticated,
  (isAuth) => {
    if (isAuth) {
      void deviceStore.ensureRegistered()
    } else {
      deviceStore.cleanup()
    }
  },
  { immediate: true },
)

const trackAnnouncement = ref('')
watch(
  () => playerStore.currentTrack?.title,
  (title, oldTitle) => {
    if (title && title !== oldTitle) {
      const artist = playerStore.currentTrack?.artistName ?? ''
      trackAnnouncement.value = `Now playing: ${title} by ${artist}`
    }
  },
)

const layout = computed(() => {
  return route?.meta?.layout ?? 'layout-empty'
})

registerToast(useToast())
registerRouter(useRouter())
useDevicePlaybackSync()

watch(
  () => authStore.restoreError,
  (hasError) => {
    if (hasError) {
      toast.add({
        detail: 'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.',
        life: 5000,
        severity: 'warn',
        summary: 'انقضای نشست کاربری',
      })
    }
  },
)

const libraryApi = useLibraryApi()
const undoToast = useToast()
async function undoPlaylistRemove() {
  const data = pendingPlaylistRemoveData.value
  if (!data) return
  pendingPlaylistRemoveData.value = null
  try {
    const api = usePlaylistsApi()
    await api.addTrack(data.playlistId, { track_id: data.trackId })
    undoToast.add({
      life: 3000,
      severity: 'success',
      summary: `Track re-added to ${data.playlistName}`,
    })
  } catch {
    undoToast.add({ life: 3000, severity: 'error', summary: 'بازگردانی انجام نشد' })
  }
}

async function undoUnlike() {
  const trackId = pendingUnlikeTrackId.value
  if (!trackId) return
  pendingUnlikeTrackId.value = null
  try {
    await libraryApi.likeTrack({ track_id: trackId })
    const { syncLikedTrackState } = await import('@/composables/player/useTrackLike')
    syncLikedTrackState(String(trackId), true)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('library-updated', { detail: { liked: true, trackId: String(trackId) } }))
    }
    undoToast.add({ life: 3000, severity: 'success', summary: 'آهنگ به کتابخانه بازگردانده شد' })
  } catch {
    undoToast.add({ life: 3000, severity: 'error', summary: 'بازگردانی انجام نشد' })
  }
}

onMounted(() => {
  maintenanceStore.checkStatus()
  useFeatureFlags().init()
})
</script>

<template>
  <PageProgressBar />
  <Toast />
  <Toast group="undo">
    <template #message="{ message }">
      <div class="flex items-center gap-3 px-2 py-1">
        <span class="text-primary text-sm font-medium">{{ message.summary }}</span>
        <button
          type="button"
          class="bg-surface-active text-primary hover:bg-surface-hover rounded-full px-3 py-1 text-xs font-bold transition"
          @click="undoUnlike"
        >
          Undo
        </button>
      </div>
    </template>
  </Toast>
  <Toast group="playlist-undo">
    <template #message="{ message }">
      <div class="flex items-center gap-3 px-2 py-1">
        <span class="text-primary text-sm font-medium">{{ message.summary }}</span>
        <button
          type="button"
          class="bg-surface-active text-primary hover:bg-surface-hover rounded-full px-3 py-1 text-xs font-bold transition"
          @click="undoPlaylistRemove"
        >
          Undo
        </button>
      </div>
    </template>
  </Toast>

  <div id="route-announcer" aria-live="polite" aria-atomic="true" class="sr-only" />

  <div aria-live="polite" aria-atomic="true" class="sr-only">{{ trackAnnouncement }}</div>

  <ThemeProvider>
    <PwaInstallPrompt />
    <PwaUpdateToast />

    <component :is="layout">
      <router-view />
    </component>
  </ThemeProvider>
</template>
