<template>
  <!-- DESKTOP & TABLET BAR (md+ so it replaces MobileBottomNav on tablets & desktop) -->
  <Transition name="player-bar-slide">
    <div
      v-if="showBar"
      ref="barRef"
      role="contentinfo"
      aria-label="Music player"
      class="fixed inset-x-3 bottom-2.5 z-50 hidden select-none md:block"
    >
    <div
      class="relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] shadow-[0_16px_48px_rgba(0,0,0,0.68)] backdrop-blur-2xl transition-transform duration-300 ease-out"
      :style="barBackgroundStyle"
      @contextmenu.prevent="openBarContextMenu"
    >
      <!-- Ambient blurred album artwork backdrop -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div v-if="coverUrl && !coverFailed" class="absolute inset-0 scale-110">
          <img
            :src="coverUrl"
            alt=""
            class="h-full w-full object-cover transition-opacity duration-300 ease-out"
            :class="collapsed ? 'opacity-[0.14]' : 'opacity-[0.22]'"
            style="filter: blur(56px) saturate(1.4)"
            @error="coverFailed = true"
          />
        </div>
        <div class="from-surface-1/92 via-surface-1/78 to-surface-1/65 absolute inset-0 bg-linear-to-t" />
      </div>

      <!-- Thin top progress strip (LTR) -->
      <div dir="ltr" class="bg-white/[0.08] relative z-10 h-[2.5px] w-full" aria-hidden="true">
        <div class="h-full rounded-e-full" :style="progressStyle" />
      </div>

      <!-- Optional subtle status strip for Radio only -->
      <div
        v-if="!collapsed && radio.isRadioActive.value && radio.radioSeedLabel.value"
        class="border-border-subtle bg-surface-2/60 relative z-10 flex items-center justify-center gap-2 border-b px-6 py-1"
      >
        <span
          class="bg-accent-subtle text-accent border-accent/30 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium"
        >
          <span class="bg-accent h-1.5 w-1.5 animate-pulse rounded-full" aria-hidden="true" />
          <span>رادیو</span>
          <span class="opacity-80">· <bdi>{{ radio.radioSeedLabel.value }}</bdi></span>
        </span>
      </div>

      <!-- ── MINI COLLAPSED BAR ── -->
      <div v-if="collapsed" class="relative z-10 flex h-14 items-center gap-3 px-4 xl:px-6">
        <button
          type="button"
          aria-label="باز کردن پخش‌کننده تمام‌صفحه"
          class="muse-pressable focus-visible:ring-accent/60 relative shrink-0 rounded-xl focus-visible:ring-2 focus-visible:outline-none"
          @click="$emit('toggle-fullscreen')"
        >
          <div
            class="border-border-default h-10 w-10 overflow-hidden rounded-xl border shadow-lg transition-transform duration-300"
            :class="isPlaying ? 'muse-cover-live' : ''"
          >
            <img
              v-if="coverUrl && !coverFailed"
              :src="coverUrl"
              :alt="title"
              class="h-full w-full object-cover"
              loading="lazy"
              @error="coverFailed = true"
            />
            <div
              v-else
              class="from-accent/25 via-accent/10 to-surface-2 flex h-full w-full items-center justify-center bg-linear-to-br"
            >
              <Music class="text-tertiary h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <span
            v-if="isPlaying"
            class="absolute -end-1 -bottom-1 flex h-4 items-end gap-[1.5px] rounded-full bg-black/75 px-1 pb-[2px] backdrop-blur-xs"
            aria-hidden="true"
          >
            <span class="muse-eq-bar" :style="{ background: progressColor }" />
            <span class="muse-eq-bar" :style="{ background: progressColor }" />
            <span class="muse-eq-bar" :style="{ background: progressColor }" />
          </span>
        </button>

        <button
          type="button"
          aria-label="باز کردن پخش‌کننده تمام‌صفحه"
          class="focus-visible:ring-accent/60 min-w-0 flex-1 rounded text-start focus-visible:ring-2 focus-visible:outline-none"
          @click="$emit('toggle-fullscreen')"
        >
          <p class="text-primary truncate text-sm leading-tight font-semibold">
            <bdi>{{ title }}</bdi>
          </p>
          <p class="text-secondary truncate text-xs leading-tight">
            <bdi>{{ artistName }}</bdi>
          </p>
        </button>

        <div class="flex shrink-0 items-center gap-1.5">
          <GuestPlayGate action="play" @proceed="togglePlayPause" #default="{ proceed }">
            <button
              type="button"
              class="focus-visible:ring-accent/60 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:opacity-40"
              :style="playBtnStyle"
              :disabled="!currentTrack || isLoadingTrack"
              :aria-label="playAriaLabel"
              :aria-busy="isLoadingTrack || isBuffering"
              @click="isPlaying ? togglePlayPause() : proceed()"
            >
              <Loader2
                v-if="isLoadingTrack || isBuffering"
                class="animate-spin-slow h-4 w-4"
                aria-hidden="true"
              />
              <Pause v-else-if="isPlaying" class="h-4 w-4" aria-hidden="true" />
              <Play v-else class="h-4 w-4 translate-x-px" aria-hidden="true" />
            </button>
          </GuestPlayGate>

          <button
            type="button"
            class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/50 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
            aria-label="باز کردن نوار پخش"
            title="باز کردن نوار پخش"
            @click="toggleCollapsed"
          >
            <ChevronUp class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- ── FULL EXPANDED BAR ── -->
      <Transition name="expand">
        <div v-if="!collapsed" class="overflow-visible">
          <div
            class="relative z-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-2.5 lg:gap-3 lg:px-4 xl:gap-6 xl:px-6"
          >
            <!-- Start Section: Track Info -->
            <div class="min-w-0">
              <TrackInfo
                :title="title"
                :artist-name="artistName"
                :artist-id="currentTrackMeta?.artistId"
                :artists="currentTrackMeta?.artists"
                :cover-url="coverUrl || undefined"
                :has-track="!!currentTrack"
                :is-playing="isPlaying"
                :liked="liked"
                :progress-color="progressColor"
                @open-fullscreen="$emit('toggle-fullscreen')"
                @toggle-like="toggleLike"
                @add-to-playlist="showAddToPlaylist = true"
                @navigate-artist="$emit('navigate-artist', $event)"
              />
            </div>

            <!-- Center Section: Playback Controls -->
            <div class="flex w-[min(42vw,24rem)] min-w-56 justify-center lg:w-[min(42vw,34rem)] lg:min-w-80">
              <PlaybackControls
                :current-track="displayTrack"
                :is-playing="displayIsPlaying"
                :is-buffering="isRemoteMode ? false : isBuffering"
                :is-loading-track="isRemoteMode ? false : isLoadingTrack"
                :has-next="isRemoteMode ? true : hasNext"
                :has-previous="isRemoteMode ? true : hasPrevious"
                :shuffle-mode="displayShuffleMode"
                :repeat-mode="displayRepeatMode"
                :progress-color="progressColor"
                :current-time="displayCurrentTime"
                :duration="displayDuration"
                :progress-percent="displayProgressPercent"
                :toggle-play-pause="handleTogglePlayPause"
                :play-next="handlePlayNext"
                :play-previous="handlePlayPrevious"
                :set-shuffle-mode="handleSetShuffleMode"
                :set-repeat-mode="handleSetRepeatMode"
                @seek="handleSeekPercent"
              />
            </div>

            <!-- End Section: Queue / Lyrics / Volume / Device / Collapse / More -->
            <div class="flex min-w-0 items-center justify-end gap-0.5 xl:gap-1">
              <QueuePreview
                :current-track="currentTrack"
                :next-track="nextTrack"
                :upcoming-count="upcomingCount"
                :shuffle-mode="shuffleMode"
                :is-playing="isPlaying"
                @play-next="playNext"
                @open-queue="$emit('toggle-queue')"
              />

              <button
                type="button"
                class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
                :disabled="!currentTrack"
                aria-label="نمایش متن آهنگ"
                title="متن آهنگ"
                @click="$emit('toggle-lyrics')"
              >
                <FileText class="h-4 w-4" aria-hidden="true" />
              </button>

              <div class="bg-border-default mx-1 hidden h-5 w-px xl:block" aria-hidden="true" />

              <div class="hidden lg:flex">
                <VolumeControl
                  :volume="displayVolume"
                  :muted="displayMuted"
                  :progress-color="progressColor"
                  @volume="onVolume"
                  @mute="handleToggleMute"
                />
              </div>

              <!-- Connect to device button with tiny active device name under icon -->
              <button
                type="button"
                class="hover:bg-surface-active focus-visible:ring-accent/60 relative flex min-w-9 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl px-1.5 py-1 transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95"
                :class="hasRemoteDevice ? 'text-accent' : deviceStore.hasOtherDevices ? 'text-primary' : 'text-secondary hover:text-primary'"
                aria-label="دستگاه‌های متصل"
                :title="hasRemoteDevice ? remoteDeviceName : deviceStore.hasOtherDevices ? `${deviceStore.otherDevices.length} دستگاه آنلاین دیگر` : 'دستگاه‌های متصل'"
                @click="showDevicePicker = true"
              >
                <MonitorSpeaker class="h-4 w-4" aria-hidden="true" />
                <span
                  v-if="!hasRemoteDevice && deviceStore.hasOtherDevices"
                  class="bg-accent ring-surface-1 absolute top-1 end-1 h-2 w-2 rounded-full ring-2"
                  aria-hidden="true"
                />
                <span
                  v-if="hasRemoteDevice && remoteDeviceName"
                  class="mt-0.5 max-w-[68px] truncate text-[9px] leading-none font-semibold"
                >
                  {{ remoteDeviceName }}
                </span>
              </button>

              <button
                type="button"
                class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95"
                aria-label="جمع کردن نوار پخش"
                title="جمع کردن نوار پخش"
                @click="toggleCollapsed"
              >
                <ChevronDown class="h-4 w-4" aria-hidden="true" />
              </button>

              <div class="relative shrink-0">
                <button
                  ref="overflowAnchorEl"
                  type="button"
                  class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
                  :disabled="!currentTrack"
                  aria-label="گزینه‌های بیشتر"
                  :aria-expanded="showOverflow"
                  aria-haspopup="menu"
                  title="گزینه‌های بیشتر"
                  @click.stop="toggleOverflowFromButton"
                >
                  <MoreHorizontal class="h-4 w-4" aria-hidden="true" />
                </button>
                <ContextMenu
                  v-model:visible="showOverflow"
                  :sections="overflowSections"
                  :header="overflowHeader"
                  :accent-color="progressColor"
                  :anchor-el="overflowPosition ? null : overflowAnchorEl"
                  :position="overflowPosition"
                  aria-label="گزینه‌های آهنگ"
                  @close="showOverflow = false"
                />
              </div>
            </div>
          </div>

          <!-- Playback Error -->
          <Transition name="expand">
            <div
              v-if="playbackError && !isPlaying"
              role="alert"
              class="relative z-10 flex items-center justify-center gap-2 border-t border-red-500/20 bg-red-950/75 px-5 py-1.5 text-xs text-red-300"
            >
              <AlertCircle class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{{ playbackError }}</span>
            </div>
          </Transition>
        </div>
      </Transition>
    </div>
    </div>
  </Transition>

  <!-- MOBILE BAR (md:hidden, floats cleanly above MobileBottomNav) -->
  <MobilePlayer
    v-if="showBar && displayTrack"
    :current-track="displayTrack"
    :is-playing="displayIsPlaying"
    :is-buffering="isRemoteMode ? false : isBuffering"
    :is-loading-track="isRemoteMode ? false : isLoadingTrack"
    :has-next="isRemoteMode ? true : hasNext"
    :playback-error="playbackError"
    :cover-url="coverUrl"
    :progress-color="progressColor"
    :progress-percent="displayProgressPercent"
    :title="title"
    :artist-name="artistName"
    :device-name="hasRemoteDevice ? remoteDeviceName : ''"
    :toggle-play-pause="handleTogglePlayPause"
    @open-fullscreen="$emit('toggle-fullscreen')"
    @play-next="handlePlayNext"
  />

  <!-- Dialogs -->
  <AddToPlaylistDialog
    :visible="showAddToPlaylist"
    :track-id="currentTrack?.id || ''"
    :track-title="currentTrack?.title"
    @update:visible="showAddToPlaylist = $event"
  />

  <DevicePicker v-model:visible="showDevicePicker" />
</template>

<script setup lang="ts">
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  MonitorSpeaker,
  MoreHorizontal,
  Music,
  Pause,
  Play,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { Artist } from '@/services/api/catalog/artists'
import type { PlaybackTrack } from '@/services/api/player'
import type { ContextMenuHeader, ContextMenuSection } from '@/types/context-menu'

import ContextMenu from '@/components/common/ContextMenu.vue'
import GuestPlayGate from '@/components/common/GuestPlayGate.vue'
import DevicePicker from '@/components/music/player/DevicePicker.vue'
import { usePlayerControls, useTrackLike } from '@/composables/player'
import { useRadio } from '@/composables/recommendation/useRadio'
import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { usePlayerPiPController } from '@/composables/usePlayerPiPController'
import { setMediaSessionLiked } from '@/services/player/media-session'
import { useDeviceStore, usePlayerStore } from '@/stores'
import { computeSafeRemoteLagMs } from '@/stores/device'
import { getTextColor } from '@/utils/helpers'

import AddToPlaylistDialog from './AddToPlaylistDialog.vue'
import MobilePlayer from './MobilePlayer.vue'
import PlaybackControls from './PlaybackControls.vue'
import QueuePreview from './QueuePreview.vue'
import TrackInfo from './TrackInfo.vue'
import VolumeControl from './VolumeControl.vue'

type TrackWithMeta = PlaybackTrack & {
  albumId?: string
  artistId?: string
  artists?: Artist[]
}

const toast = useAppToast()
const router = useRouter()
const { openShareStudio } = useSocialShare()

defineEmits<{
  'navigate-artist': [artistId: string]
  'toggle-fullscreen': []
  'toggle-lyrics': []
  'toggle-mobile-sheet': []
  'toggle-queue': []
}>()

function readCollapsedState(): boolean {
  try {
    return localStorage.getItem('player-bar-collapsed') === 'true'
  } catch {
    return false
  }
}

const barRef = ref<HTMLElement | null>(null)
const overflowAnchorEl = ref<HTMLElement | null>(null)
const overflowPosition = ref<undefined | { x: number; y: number }>(undefined)
const showOverflow = ref(false)

function openBarContextMenu(e: MouseEvent) {
  if (!currentTrack.value) return
  overflowPosition.value = { x: e.clientX, y: e.clientY }
  showOverflow.value = true
}

function toggleOverflowFromButton() {
  overflowPosition.value = undefined
  showOverflow.value = !showOverflow.value
}
const showAddToPlaylist = ref(false)
const collapsed = ref(readCollapsedState())
const coverFailed = ref(false)

// Device picker state (Pinia auto-unwraps refs on the store instance)
const deviceStore = useDeviceStore()
const showDevicePicker = ref(false)
// Only display remote device label when another device is actively playing or Web has no local track
const remoteDeviceName = computed(() => deviceStore.remoteActiveDevice?.deviceName ?? '')
const remoteSnap = computed(() => deviceStore.remotePlaybackState)
const hasRemoteTrack = computed(
  () =>
    Boolean(remoteSnap.value?.trackId) &&
    Boolean(deviceStore.remoteActiveDevice) &&
    remoteSnap.value?.activeDeviceId !== deviceStore.currentDeviceId,
)
const isRemoteMode = computed(
  () =>
    hasRemoteTrack.value &&
    (Boolean(remoteSnap.value?.isPlaying) || !currentTrack.value) &&
    !isPlaying.value,
)
const hasRemoteDevice = isRemoteMode
const showBar = computed(() => Boolean(currentTrack.value || isRemoteMode.value))

const displayTrack = computed<null | PlaybackTrack>(() => {
  if (isRemoteMode.value && remoteSnap.value?.trackId) {
    return {
      artistName: remoteSnap.value.artist || 'هنرمند ناشناس',
      coverUrl: remoteSnap.value.coverUrl || undefined,
      durationSeconds: Math.round((remoteSnap.value.durationMs || 0) / 1000),
      id: remoteSnap.value.trackId,
      streamUrl: '',
      title: remoteSnap.value.title || 'در حال پخش',
    }
  }
  return currentTrack.value
})
const displayIsPlaying = computed(() =>
  isRemoteMode.value ? Boolean(remoteSnap.value?.isPlaying) : isPlaying.value,
)
const remoteElapsedSec = ref(0)
let remoteAnchorPosMs = 0
let remoteAnchorAtMs = 0
let remoteSeekLockUntilMs = 0
let lastRemoteTrackId: null | string = null
let remoteTickTimer: null | ReturnType<typeof setInterval> = null

function stopRemoteTicker() {
  if (remoteTickTimer) {
    clearInterval(remoteTickTimer)
    remoteTickTimer = null
  }
}

function updateRemoteElapsedFromAnchor(playing: boolean, durSec: number) {
  const driftMs = playing ? Math.max(0, Date.now() - remoteAnchorAtMs) : 0
  const nextSec = (remoteAnchorPosMs + driftMs) / 1000
  remoteElapsedSec.value = durSec > 0 ? Math.min(durSec, nextSec) : nextSec
}

watch(
  [
    () => remoteSnap.value?.positionMs,
    () => remoteSnap.value?.updatedAt,
    () => remoteSnap.value?.isPlaying,
    () => remoteSnap.value?.trackId,
    isRemoteMode,
  ],
  ([posMs, updatedAt, playing, id, remoteActive]) => {
    stopRemoteTicker()
    if (!remoteActive) {
      lastRemoteTrackId = null
      return
    }

    const durSec = (remoteSnap.value?.durationMs || 0) / 1000
    const now = Date.now()
    const isNewTrack = Boolean(id && id !== lastRemoteTrackId)
    lastRemoteTrackId = id ?? null
    // Respect recent local seek so a stale in-flight poll doesn't snap the bar backward.
    if (now >= remoteSeekLockUntilMs) {
      const serverLagMs = computeSafeRemoteLagMs(
        posMs || 0,
        updatedAt,
        Boolean(playing),
        isNewTrack,
      )
      remoteAnchorPosMs = Math.max(0, (posMs || 0) + serverLagMs)
      remoteAnchorAtMs = now
    }
    updateRemoteElapsedFromAnchor(Boolean(playing), durSec)

    if (playing) {
      remoteTickTimer = setInterval(() => {
        const d = (remoteSnap.value?.durationMs || 0) / 1000
        updateRemoteElapsedFromAnchor(true, d)
      }, 250)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  stopRemoteTicker()
})

const displayDuration = computed(() =>
  isRemoteMode.value ? (remoteSnap.value?.durationMs || 0) / 1000 : duration.value,
)
const displayCurrentTime = computed(() =>
  isRemoteMode.value ? remoteElapsedSec.value : currentTime.value,
)
const displayProgressPercent = computed(() => {
  if (isRemoteMode.value) {
    const dur = displayDuration.value
    if (!dur || dur <= 0) return 0
    return Math.min(100, Math.max(0, (displayCurrentTime.value / dur) * 100))
  }
  return progressPercent.value
})

function handleTogglePlayPause() {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    const nextPlaying = !remoteSnap.value.isPlaying
    deviceStore.sendRemoteCommand(nextPlaying ? 'RESUME' : 'PAUSE', {}, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, isPlaying: nextPlaying }
    return
  }
  togglePlayPause()
}

function handlePlayNext() {
  if (isRemoteMode.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('NEXT', {}, targetId)
    return
  }
  void playNext()
}

function handlePlayPrevious() {
  if (isRemoteMode.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('PREVIOUS', {}, targetId)
    return
  }
  void playPrevious()
}

const remoteVolumeFallback = ref(0.8)
const remoteMuted = ref(false)
const lastNonZeroRemoteVolume = ref(0.8)

const displayVolume = computed(() => {
  if (isRemoteMode.value) {
    if (remoteMuted.value) return 0
    const rv = remoteSnap.value?.volume
    return typeof rv === 'number' && Number.isFinite(rv)
      ? Math.min(1, Math.max(0, rv))
      : remoteVolumeFallback.value
  }
  return volume.value
})
const displayMuted = computed(() => (isRemoteMode.value ? remoteMuted.value || displayVolume.value <= 0 : muted.value))
const displayShuffleMode = computed(() =>
  isRemoteMode.value && remoteSnap.value?.shuffleMode ? remoteSnap.value.shuffleMode : shuffleMode.value,
)
const displayRepeatMode = computed(() => {
  if (isRemoteMode.value) {
    const rm = remoteSnap.value?.repeatMode
    if (rm === 'off' || rm === 'all' || rm === 'one') return rm
  }
  return repeatMode.value
})

function handleSetShuffleMode(mode: typeof shuffleMode.value) {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    deviceStore.sendRemoteCommand('SET_SHUFFLE', { shuffle: mode !== 'off', shuffleMode: mode }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, shuffle: mode !== 'off', shuffleMode: mode }
    return
  }
  setShuffleMode(mode)
}

function handleSetRepeatMode(mode: typeof repeatMode.value) {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    deviceStore.sendRemoteCommand('SET_REPEAT', { repeatMode: mode }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, repeatMode: mode }
    return
  }
  setRepeatMode(mode)
}

function handleToggleMute() {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    if (displayMuted.value) {
      const restore = lastNonZeroRemoteVolume.value > 0 ? lastNonZeroRemoteVolume.value : 0.8
      remoteMuted.value = false
      remoteVolumeFallback.value = restore
      deviceStore.sendRemoteCommand('SET_VOLUME', { volume: restore }, targetId)
      deviceStore.remotePlaybackState = { ...remoteSnap.value, volume: restore }
    } else {
      lastNonZeroRemoteVolume.value = displayVolume.value > 0 ? displayVolume.value : 0.8
      remoteMuted.value = true
      deviceStore.sendRemoteCommand('SET_VOLUME', { volume: 0 }, targetId)
      deviceStore.remotePlaybackState = { ...remoteSnap.value, volume: 0 }
    }
    return
  }
  toggleMute()
}

function handleSeekPercent(percent: number) {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    const durMs = remoteSnap.value.durationMs || 0
    if (!targetId || durMs <= 0) return
    const positionMs = Math.round((Math.min(100, Math.max(0, percent)) / 100) * durMs)
    const now = Date.now()
    remoteAnchorPosMs = positionMs
    remoteAnchorAtMs = now
    remoteSeekLockUntilMs = now + 2500
    remoteElapsedSec.value = positionMs / 1000
    deviceStore.sendRemoteCommand('SEEK', { positionMs }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, positionMs, updatedAt: now }
    return
  }
  playerStore.seekPercent(percent)
}

// Player controls
const pc = usePlayerControls()
const pip = usePlayerPiPController()
const playerStore = usePlayerStore()
const radio = useRadio()

const {
  clearSleepTimer,
  crossfadeDuration,
  currentTime,
  currentTrack,
  duration,
  error: playbackError,
  hasNext,
  hasPrevious,
  isBuffering,
  isLoadingTrack,
  isPlaying,
  muted,
  playNext,
  playPrevious,
  progressPercent,
  repeatMode,
  setRepeatMode,
  setShuffleMode,
  setSleepTimer,
  shuffleMode,
  sleepTimerMinutes,
  volume,
} = pc

const currentTrackMeta = computed(() => currentTrack.value as null | TrackWithMeta)
const togglePlayPause = () => pc.togglePlayPause()
const toggleMute = () => pc.toggleMute()

const trackId = computed(() => currentTrack.value?.id)
const { liked, toggleLike } = useTrackLike(trackId)

watch(
  liked,
  (isLiked) => {
    setMediaSessionLiked(isLiked)
  },
  { immediate: true },
)

function onNativeMediaLike() {
  void toggleLike()
}

let initialSyncTimer: null | ReturnType<typeof setInterval> = null

onMounted(() => {
  window.addEventListener('muse:media-like', onNativeMediaLike)
  if (deviceStore.isAuthenticated) {
    void deviceStore.ensureRegistered().then(() => deviceStore.syncNow())
  }
  initialSyncTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    if (deviceStore.isAuthenticated && !deviceStore.wsConnected) {
      void deviceStore.syncNow()
    }
  }, 3000)
})

onUnmounted(() => {
  window.removeEventListener('muse:media-like', onNativeMediaLike)
  if (initialSyncTimer) clearInterval(initialSyncTimer)
})

// Queue next-up preview
const queueTracks = computed(() => playerStore.queue as PlaybackTrack[])
const currentTrackIndex = computed(() => {
  if (!currentTrack.value) return -1
  return queueTracks.value.findIndex((t) => t.id === currentTrack.value?.id)
})
const nextTrack = computed(() => {
  const engineNext = playerStore.nextUpTrack
  if (engineNext) return engineNext
  const idx = currentTrackIndex.value
  if (idx < 0) return queueTracks.value[0] ?? null
  return queueTracks.value[idx + 1] ?? null
})
const upcomingCount = computed(() => {
  const tracks = Array.isArray(queueTracks.value) ? queueTracks.value : []
  const idx = currentTrackIndex.value
  if (idx < 0) return tracks.length
  return Math.max(0, tracks.length - idx - 1)
})

// Album colors
const coverUrl = computed(() => displayTrack.value?.coverUrl || null)
watch(coverUrl, () => {
  coverFailed.value = false
})
const { palette } = useAlbumColors(coverUrl, computed(() => displayTrack.value?.id))

const progressColor = computed(() => {
  return coverUrl.value && palette.value.vibrant
    ? palette.value.vibrant
    : 'var(--c-primary, var(--p-500, #2dd4bf))'
})

const playBtnStyle = computed(() => {
  const bg = progressColor.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#ffffff'
  return {
    background: bg,
    color: fg,
  }
})

const progressStyle = computed(() => {
  const c = progressColor.value
  const pct = Math.min(100, Math.max(0, Number.isFinite(progressPercent.value) ? progressPercent.value : 0))
  return {
    background: c,
    boxShadow: `0 0 8px color-mix(in srgb, ${c} 45%, transparent), 0 0 18px color-mix(in srgb, ${c} 22%, transparent)`,
    transition: 'width 100ms linear, background 0.4s ease, box-shadow 0.3s ease',
    width: `${pct}%`,
  }
})

const title = computed(() => displayTrack.value?.title || 'آهنگی در حال پخش نیست')
const artistName = computed(() =>
  displayTrack.value ? displayTrack.value.artistName || 'هنرمند ناشناس' : 'یک آهنگ انتخاب کنید',
)

const barBackgroundStyle = computed(() => ({
  backdropFilter: 'blur(28px)',
  background: 'color-mix(in srgb, var(--surface-1, #08090c) 90%, transparent)',
  boxShadow: 'var(--shadow-player, 0 -8px 28px rgba(0, 0, 0, 0.28))',
  WebkitBackdropFilter: 'blur(28px)',
}))

const playAriaLabel = computed(() => {
  if (isLoadingTrack.value || isBuffering.value) return 'در حال بارگذاری'
  return isPlaying.value ? 'مکث' : 'پخش'
})

function cycleSleepTimer() {
  const current = sleepTimerMinutes.value
  if (current === 0) {
    setSleepTimer(15)
    toast.info('تایمر خواب روی ۱۵ دقیقه تنظیم شد')
    return
  }
  if (current === 15) {
    setSleepTimer(30)
    toast.info('تایمر خواب روی ۳۰ دقیقه تنظیم شد')
    return
  }
  if (current === 30) {
    setSleepTimer(60)
    toast.info('تایمر خواب روی ۶۰ دقیقه تنظیم شد')
    return
  }
  clearSleepTimer()
  toast.info('تایمر خواب خاموش شد')
}

function handleTogglePiP() {
  if (!pip.isSupported.value) {
    toast.info('مرورگر شما از پخش‌کننده شناور پشتیبانی نمی‌کند')
    return
  }
  pip.toggle().catch(() => {
    toast.error('باز کردن پخش‌کننده شناور انجام نشد')
  })
}

// ── Overflow menu ───────────────────────────────────────────────

function toggleCollapsed() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem('player-bar-collapsed', String(collapsed.value))
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('playerbar-collapse', { detail: collapsed.value }))
}

const sleepLabel = computed(() => {
  const m = sleepTimerMinutes.value
  if (m <= 0) return 'خاموش'
  return `${m} دقیقه`
})

function copyTrackLink() {
  if (!currentTrack.value) return
  const url = `${window.location.origin}/track/${currentTrack.value.id}`
  navigator.clipboard
    ?.writeText(url)
    .then(() => {
      toast.success('لینک آهنگ کپی شد')
    })
    .catch(() => {
      toast.error('کپی کردن لینک انجام نشد')
    })
  showOverflow.value = false
}

function cycleCrossfade() {
  const current = crossfadeDuration.value
  const next = current === 0 ? 3 : current === 3 ? 5 : current === 5 ? 8 : current === 8 ? 12 : 0
  playerStore.setCrossfadeDuration(next)
  toast.info(next > 0 ? `محو بین آهنگ‌ها روی ${next} ثانیه تنظیم شد` : 'محو بین آهنگ‌ها خاموش شد')
}

function goToAlbumFromOverflow() {
  const albumId = currentTrackMeta.value?.albumId
  if (albumId) {
    void router.push(`/album/${albumId}`)
  }
  showOverflow.value = false
}

function goToArtistFromOverflow() {
  const artistId = currentTrackMeta.value?.artistId
  if (artistId) {
    void router.push(`/artist/${artistId}`)
  }
  showOverflow.value = false
}

const overflowSections = computed<ContextMenuSection[]>(() => {
  if (!currentTrack.value) return []

  const hasAlbum = Boolean(currentTrackMeta.value?.albumId)
  const hasArtist = Boolean(currentTrackMeta.value?.artistId)

  const sections: ContextMenuSection[] = [
    {
      id: 'playback',
      items: [
        {
          action: cycleSleepTimer,
          badge: sleepLabel.value,
          icon: 'Clock',
          id: 'sleep-timer',
          label: 'تایمر خواب',
        },
        {
          action: cycleCrossfade,
          badge: crossfadeDuration.value > 0 ? `${crossfadeDuration.value} ثانیه` : 'خاموش',
          icon: 'Sparkles',
          id: 'crossfade',
          label: 'محو بین آهنگ‌ها',
        },
        {
          action: handleTogglePiP,
          icon: 'Monitor',
          id: 'pip',
          label: 'پخش‌کننده شناور',
        },
        {
          action: () => {
            showDevicePicker.value = true
            showOverflow.value = false
          },
          hidden: true,
          icon: 'MonitorSpeaker',
          id: 'add-device',
          label: 'افزودن دستگاه جدید',
        },
      ],
      label: 'پخش',
    },
    {
      id: 'library',
      items: [
        {
          action: toggleLike,
          checked: liked.value,
          icon: 'Heart',
          id: 'like',
          label: liked.value ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها',
        },
        {
          action: () => {
            showAddToPlaylist.value = true
          },
          icon: 'PlusCircle',
          id: 'add-to-playlist',
          label: 'افزودن به پلی‌لیست',
        },
      ],
      label: 'کتابخانه',
    },
  ]

  if (hasAlbum || hasArtist) {
    sections.push({
      id: 'navigate',
      items: [
        {
          action: goToAlbumFromOverflow,
          hidden: !hasAlbum,
          icon: 'Disc3',
          id: 'go-to-album',
          label: 'رفتن به صفحه آلبوم',
        },
        {
          action: goToArtistFromOverflow,
          hidden: !hasArtist,
          icon: 'UserRound',
          id: 'go-to-artist',
          label: 'رفتن به صفحه هنرمند',
        },
      ],
      label: 'مشاهده',
    })
  }

  sections.push(
    {
      id: 'share',
      items: [
        {
          action: copyTrackLink,
          icon: 'Link2',
          id: 'copy-link',
          label: 'کپی لینک آهنگ',
          separator: true,
        },
        {
          action: () => {
            if (!currentTrack.value) return
            openShareStudio({
              artistName: currentTrack.value.artistName,
              coverUrl: currentTrack.value.coverUrl,
              id: currentTrack.value.id,
              title: currentTrack.value.title,
              type: 'track',
            })
            showOverflow.value = false
          },
          icon: 'Share2',
          id: 'share',
          label: 'ساخت کارت و اشتراک‌گذاری',
        },
      ],
      label: 'اشتراک‌گذاری',
    },
    {
      id: 'details',
      items: [
        {
          action: () => {
            if (currentTrack.value?.id) void router.push(`/track/${currentTrack.value.id}`)
            showOverflow.value = false
          },
          icon: 'Info',
          id: 'track-info',
          label: 'جزئیات آهنگ',
        },
      ],
      label: 'اطلاعات',
    },
  )

  return sections
})

const overflowHeader = computed<ContextMenuHeader | undefined>(() => {
  if (!currentTrack.value) return undefined
  return {
    artistId: currentTrackMeta.value?.artistId,
    artistName: currentTrack.value.artistName ?? 'هنرمند ناشناس',
    coverUrl: currentTrack.value.coverUrl ?? undefined,
    duration: currentTrack.value.durationSeconds ?? undefined,
    title: currentTrack.value.title ?? 'آهنگ ناشناس',
  }
})

function onVolume(val: number) {
  if (isRemoteMode.value && remoteSnap.value) {
    const clamped = Math.min(1, Math.max(0, val))
    remoteVolumeFallback.value = clamped
    if (clamped > 0) {
      remoteMuted.value = false
      lastNonZeroRemoteVolume.value = clamped
    } else {
      remoteMuted.value = true
    }
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) {
      deviceStore.sendRemoteCommand('SET_VOLUME', { volume: clamped }, targetId)
    }
    deviceStore.remotePlaybackState = { ...remoteSnap.value, volume: clamped }
    return
  }
  pc.setVolume(val)
}
</script>

<style scoped>
.player-bar-slide-enter-active {
  transition:
    transform 340ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 240ms ease;
}
.player-bar-slide-leave-active {
  transition:
    transform 220ms ease-in,
    opacity 180ms ease;
}
.player-bar-slide-enter-from,
.player-bar-slide-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

.expand-enter-active {
  transition:
    opacity 260ms ease,
    transform 260ms ease;
}
.expand-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}
.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.animate-spin-slow {
  animation: spin-slow 1.2s linear infinite;
}
@keyframes spin-slow {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .player-bar-slide-enter-active,
  .player-bar-slide-leave-active,
  .expand-enter-active,
  .expand-leave-active {
    transition: none;
  }
  .player-bar-slide-enter-from,
  .player-bar-slide-leave-to,
  .expand-enter-from,
  .expand-leave-to {
    opacity: 1;
    transform: none;
  }
  .animate-spin-slow {
    animation: none;
  }
}
</style>
