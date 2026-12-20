<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useKeyboardShortcuts } from '@/composables/player'
import ShareStudioDialog from '@/features/sharing/ShareStudioDialog.vue'

import FullscreenPlayer from './FullscreenPlayer.vue'
import KeyboardShortcuts from './KeyboardShortcuts.vue'
import MobileBottomSheet from './MobileBottomSheet.vue'
import NowPlayingBar from './NowPlayingBar.vue'
import QueuePanel from './QueuePanel.vue'

const router = useRouter()

const showQueue = defineModel<boolean>('showQueue', { default: false })
const fullscreenOpen = defineModel<boolean>('fullscreenOpen', { default: false })
const mobileSheetOpen = ref(false)
const showShortcuts = ref(false)
const playerInitialTab = ref<'lyrics' | 'now-playing' | 'queue'>('now-playing')

function onNavigateArtist(artistId: string) {
  if (!artistId) return
  void router.push(`/artist/${artistId}`)
}

function onToggleFullscreen() {
  if (!fullscreenOpen.value) {
    playerInitialTab.value = 'now-playing'
  }
  fullscreenOpen.value = !fullscreenOpen.value
}

function onToggleLyrics() {
  playerInitialTab.value = 'lyrics'
  fullscreenOpen.value = true
}

// Wire global keyboard shortcuts to actual player actions
useKeyboardShortcuts({
  onToggleFullscreen,
  onToggleLyrics,
  onToggleMobileSheet: () => {
    mobileSheetOpen.value = !mobileSheetOpen.value
  },
  onToggleQueue: () => {
    showQueue.value = !showQueue.value
  },
  onToggleShortcuts: () => {
    showShortcuts.value = !showShortcuts.value
  },
})
</script>

<template>
  <NowPlayingBar
    @toggle-fullscreen="onToggleFullscreen"
    @toggle-queue="showQueue = !showQueue"
    @toggle-lyrics="onToggleLyrics"
    @toggle-mobile-sheet="mobileSheetOpen = !mobileSheetOpen"
    @navigate-artist="onNavigateArtist"
  />
  <FullscreenPlayer
    v-model:visible="fullscreenOpen"
    :initial-tab="playerInitialTab"
  />
  <QueuePanel v-model:visible="showQueue" />
  <ShareStudioDialog />
  <MobileBottomSheet
    v-model:visible="mobileSheetOpen"
    @open-fullscreen="
      () => {
        playerInitialTab = 'now-playing'
        fullscreenOpen = true
      }
    "
  />
  <KeyboardShortcuts v-model:visible="showShortcuts" />
</template>
