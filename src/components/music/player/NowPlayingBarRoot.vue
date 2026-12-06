<template>
  <!-- DESKTOP BAR -->
  <div
    ref="barRef"
    role="contentinfo"
    aria-label="Music player"
    class="fixed inset-x-0 bottom-0 z-50 hidden select-none md:block"
  >
      <div
        class="relative flex flex-col overflow-visible transition-transform duration-300 ease-out"
        :class="collapsed ? 'pb-0' : ''"
        :style="barBackgroundStyle"
      >
        <!-- Background with album art blur -->
        <div class="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <div v-if="coverUrl" class="absolute inset-0 scale-110" aria-hidden="true">
            <img
              :src="coverUrl"
              alt=""
              class="h-full w-full object-cover transition-opacity duration-300 ease-out"
              :class="collapsed ? 'opacity-[0.15]' : 'opacity-[0.35]'"
              style="filter: blur(60px) saturate(1.5)"
            />
          </div>
          <div
            class="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/50 to-transparent"
          />
        </div>

        <!-- ── MINI COLLAPSED BAR ── -->
        <div class="relative z-10 h-0.5 bg-white/5" 
        >
          <div class="h-full rounded-full transition-[width] duration-100" :style="progressStyle" />
        </div>

        <div v-if="collapsed" class="relative z-10 flex h-14 items-center gap-3 px-4">
          <button
            type="button"
            aria-label="Open fullscreen player"
            class="relative shrink-0"
            @click="$emit('toggle-fullscreen')"
          >
            <div class="h-10 w-10 overflow-hidden rounded-xl shadow-lg ring-1 ring-white/10">
              <img
                v-if="coverUrl"
                :src="coverUrl"
                :alt="title"
                class="h-full w-full object-cover"
                loading="lazy"
              />
              <div
                v-else
                class="from-spotify/30 to-aurora-purple/30 flex h-full w-full items-center justify-center bg-linear-to-br"
              >
                <Music class="h-5 w-5 text-slate-500" aria-hidden="true" />
              </div>
            </div>
          </button>

          <button
            type="button"
            aria-label="Open fullscreen player"
            class="min-w-0 flex-1 text-left"
            @click="$emit('toggle-fullscreen')"
          >
            <p class="truncate text-sm leading-tight font-bold text-white">{{ title }}</p>
            <p class="truncate text-xs leading-tight text-white/60">{{ artistName }}</p>
          </button>

          <div class="flex items-center gap-2">
            <GuestPlayGate action="play" @proceed="togglePlayPause" #default="{ proceed }">
              <button
                type="button"
                class="flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition-transform duration-200 hover:scale-110 active:scale-90 disabled:opacity-40"
                :style="{ background: progressColor }"
                :disabled="!currentTrack || isLoadingTrack || hasRemoteDevice"
                :aria-label="playAriaLabel"
                @click="isPlaying ? togglePlayPause() : proceed()"
              >
                <Loader
                  v-if="isLoadingTrack || isBuffering"
                  class="animate-spin-slow h-4 w-4 text-white"
                  aria-hidden="true"
                />
                <Pause v-else-if="isPlaying" class="h-4 w-4 text-white" aria-hidden="true" />
                <Play v-else class="ml-0.5 h-4 w-4 text-white" aria-hidden="true" />
              </button>
            </GuestPlayGate>

            <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-full text-white/40 transition-transform duration-200 hover:bg-white/10 hover:text-white"
              :aria-label="collapsed ? 'Expand player' : 'Collapse player'"
              @click="toggleCollapsed"
            >
              <ChevronUp v-if="collapsed" class="h-4 w-4" aria-hidden="true" />
              <ChevronDown v-else class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- ── FULL EXPANDED BAR ── -->
        <Transition name="expand">
          <div v-if="!collapsed" class="overflow-visible">
            <div class="relative z-10 flex items-center gap-4 px-6 pt-2">
              <!-- Track Info - Left Section (25%) -->
              <TrackInfo
                :title="title"
                :artist-name="artistName"
                :artist-id="((currentTrack as TrackWithMeta)?.artistId)"
                :artists="((currentTrack as TrackWithMeta)?.artists)"
                :cover-url="coverUrl || undefined"
                :is-playing="isPlaying"
                :liked="liked"
                :progress-color="progressColor"
                @open-fullscreen="$emit('toggle-fullscreen')"
                @toggle-like="toggleLike"
                @add-to-playlist="showAddToPlaylist = true"
                @navigate-artist="$emit('navigate-artist', $event)"
              />
              <div
                v-if="radio.isRadioActive.value && radio.radioSeedLabel.value"
                class="bg-accent/15 text-accent mt-1 flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px]"
              >
                <span class="bg-accent h-1.5 w-1.5 animate-pulse rounded-full" />
                <span class="font-semibold tracking-wider uppercase">Radio</span>
                <span class="text-accent/60">· {{ radio.radioSeedLabel.value }}</span>
              </div>

              <!-- Remote active indicator -->
              <div
                v-if="hasRemoteDevice"
                class="flex items-center justify-center w-full mb-2"
              >
                <span
                  class="flex items-center gap-2 rounded-full border border-spotify/30 bg-spotify/10 px-3 py-1 text-[11px] font-medium text-spotify"
                >
                  <span class="h-2.5 w-2.5 rounded-full bg-spotify animate-pulse" aria-hidden="true" />
                  {{ $t('device.remote.active', { name: remoteDeviceName }) }}
                </span>
              </div>

              <!-- Playback Controls - Center Section (50%, flex-1) -->
              <div class="flex flex-1 justify-center">
                <PlaybackControls
                  :current-track="currentTrack"
                  :is-playing="isPlaying"
                  :is-buffering="isBuffering"
                  :is-loading-track="isLoadingTrack"
                  :has-next="hasNext"
                  :has-previous="hasPrevious"
                  :shuffle-mode="shuffleMode"
                  :repeat-mode="repeatMode"
                  :progress-color="progressColor"
                  :current-time="currentTime"
                  :duration="duration"
                  :progress-percent="progressPercent"
                  :toggle-play-pause="togglePlayPause"
                  :play-next="playNext"
                  :play-previous="playPrevious"
                  :set-shuffle-mode="setShuffleMode"
                  :set-repeat-mode="setRepeatMode"
                  :disabled="hasRemoteDevice"
                  @seek="playerStore.seekPercent($event)"
                />
              </div>

              <!-- Right Side Actions - Right Section (25%) -->
              <div class="flex w-[25%] items-center justify-end gap-1">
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
                  class="focus-visible:ring-spotify/60 focus-visible:ring-offset-surface-base flex h-9 w-9 items-center justify-center rounded-full text-white/40 transition-transform duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
                  :disabled="!currentTrack"
                  aria-label="Toggle lyrics"
                  @click="$emit('toggle-lyrics')"
                >
                  <FileText class="h-4 w-4" aria-hidden="true" />
                </button>

                <div class="mx-1 h-6 w-px bg-white/10" />

                <VolumeControl
                  :volume="volume"
                  :muted="muted"
                  @volume="onVolume"
                  @mute="toggleMute"
                />

                <div class="mx-1 h-6 w-px bg-white/10" />

                <!-- Connect to device button -->
                <button
                  type="button"
                  class="focus-visible:ring-spotify/60 focus-visible:ring-offset-surface-base flex h-9 w-9 items-center justify-center rounded-full text-white/40 transition-transform duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
                  :aria-label="
                    hasRemoteDevice
                      ? $t('device.remote.controls')
                      : $t('device.picker.title')
                  "
                  @click="showDevicePicker = true"
                >
                  <span class="h-4 w-4" aria-hidden="true"></span>
                </button>

                <div class="mx-1 h-6 w-px bg-white/10" />

              

                <button
                  type="button"
                  class="focus-visible:ring-spotify/60 focus-visible:ring-offset-surface-base flex h-9 w-9 items-center justify-center rounded-full text-white/40 transition-transform duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
                  :aria-label="collapsed ? 'Expand player' : 'Collapse player'"
                  @click="toggleCollapsed"
                >
                  <ChevronUp v-if="collapsed" class="h-4 w-4" aria-hidden="true" />
                  <ChevronDown v-else class="h-4 w-4" aria-hidden="true" />
                </button>

                <div class="relative">
                  <button
                    type="button"
                    class="focus-visible:ring-spotify/60 focus-visible:ring-offset-surface-base flex h-9 w-9 items-center justify-center rounded-full text-white/40 transition-transform duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
                    :disabled="!currentTrack"
                    aria-label="More options"
                    @click.stop="showOverflow = !showOverflow"
                  >
                    <MoreHorizontal class="h-4 w-4" aria-hidden="true" />
                  </button>
                  <ContextMenu
                    v-model:visible="showOverflow"
                    :sections="overflowSections"
                    :header="overflowHeader"
                    :accent-color="progressColor"
                    :anchor-el="overflowAnchorEl"
                    @close="showOverflow = false"
                  />
                </div>
              </div>
            </div>

            <!-- Playback Error -->
            <div
              v-if="playbackError"
              class="relative z-10 flex items-center justify-center gap-2 bg-red-500/10 px-5 py-1.5 text-xs text-red-400"
            >
              <AlertCircle class="h-3 w-3" aria-hidden="true" />
              <span>{{ playbackError }}</span>
            </div>
          </div>
        </Transition>
      </div>
    </div>

  <!-- MOBILE BAR -->
  <MobilePlayer
    v-if="currentTrack"
    :current-track="currentTrack"
    :is-playing="isPlaying"
    :is-buffering="isBuffering"
    :is-loading-track="isLoadingTrack"
    :has-next="hasNext"
    :playback-error="playbackError"
    :cover-url="coverUrl"
    :title="title"
    :artist-name="artistName"
    :toggle-play-pause="togglePlayPause"
    @open-fullscreen="$emit('toggle-fullscreen')"
    @play-next="playNext"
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
  Loader,
  MoreHorizontal,
  Music,
  Pause,
  Play,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { Artist } from '@/services/api/catalog/artists'
import type { PlaybackTrack } from '@/services/api/player'
import type { ContextMenuHeader, ContextMenuSection } from '@/types/context-menu'

import ContextMenu from '@/components/common/ContextMenu.vue'
import GuestPlayGate from '@/components/common/GuestPlayGate.vue'
import DevicePicker from '@/components/music/player/DevicePicker.vue'
import { usePlayerControls, useTrackLike } from '@/composables/player'
import { useRadio } from '@/composables/recommendation/useRadio'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { usePlayerPiPController } from '@/composables/usePlayerPiPController'
import { useDeviceStore, usePlayerStore } from '@/stores'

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

const _emit = defineEmits<{
  'navigate-artist': [artistId: string]
  'toggle-fullscreen': []
  'toggle-lyrics': []
  'toggle-mobile-sheet': []
  'toggle-queue': []
}>()

// State
const showOverflow = ref(false)
const showAddToPlaylist = ref(false)
const collapsed = ref(localStorage.getItem('player-bar-collapsed') === 'true')
const showShuffleMenu = ref(false)
const shuffleBtnRef = ref<HTMLElement | null>(null)
const shuffleItemRefs = ref<HTMLElement[]>([])
const showRepeatMenu = ref(false)
const repeatBtnRef = ref<HTMLElement | null>(null)
const repeatItemRefs = ref<HTMLElement[]>([])
const showQueuePreview = ref(false)
const queueBtnRef = ref<HTMLElement | null>(null)

// Device picker state
const deviceStore = useDeviceStore()
const showDevicePicker = ref(false)
const remoteDeviceName = computed(() => {
  const d = deviceStore.remoteActiveDevice?.value
  return d?.deviceName ?? ''
})
const hasRemoteDevice = computed(() => !!deviceStore.remoteActiveDevice?.value)

// Menu focus management
watch(showShuffleMenu, async (v) => {
  if (v) {
    await nextTick()
    shuffleItemRefs.value[0]?.focus()
  }
})
watch(showRepeatMenu, async (v) => {
  if (v) {
    await nextTick()
    repeatItemRefs.value[0]?.focus()
  }
})

function setRepeatMode(mode: 'all' | 'off' | 'one') {
  usePlayerStore().repeatMode = mode
  showRepeatMenu.value = false
}

function setShuffleMode(mode: 'catalog' | 'off' | 'queue' | 'similar') {
  pc.setShuffleMode(mode)
  showShuffleMenu.value = false
}

// Player controls
const pc = usePlayerControls()
const pip = usePlayerPiPController()

const {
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
  shuffleMode,
  volume,
} = pc

const togglePlayPause = () => pc.togglePlayPause()
const toggleMute = () => pc.toggleMute()

const trackId = computed(() => currentTrack.value?.id)
const { liked, toggleLike } = useTrackLike(trackId)

// Queue next-up preview
const playerStore = usePlayerStore()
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
  const idx = currentTrackIndex.value
  if (idx < 0) return queueTracks.value.length
  if (shuffleMode.value === 'catalog' || shuffleMode.value === 'similar') {
    return queueTracks.value.length - idx - 1
  }
  return Math.max(0, queueTracks.value.length - idx - 1)
})

// Album colors
const coverUrl = computed(() => currentTrack.value?.coverUrl || null)
const { palette } = useAlbumColors(coverUrl)

const progressColor = computed(() => {
  return coverUrl.value && palette.value.vibrant ? palette.value.vibrant : 'var(--p-500)'
})

const progressGlow = computed(() => {
  const c = progressColor.value
  return `0 0 8px ${c}66, 0 0 20px ${c}33`
})

const progressStyle = computed(() => ({
  background: progressColor.value,
  boxShadow: progressGlow.value,
  transition: 'width 100ms linear, background 0.5s ease, box-shadow 0.3s ease',
  width: `${progressPercent.value}%`,
}))

const title = computed(() => currentTrack.value?.title || 'Unknown Track')
const artistName = computed(() => currentTrack.value?.artistName || 'Unknown Artist')

const barBackgroundStyle = computed(() => {
  return {
    backdropFilter: 'blur(32px)',
    background: 'var(--s-950)',
    WebkitBackdropFilter: 'blur(32px)',
  }
})

const playAriaLabel = computed(() => {
  if (isLoadingTrack.value || isBuffering.value) return 'Loading'
  return isPlaying.value ? 'Pause' : 'Play'
})

function handleTogglePiP() {
  pip.toggle().catch(() => {
    // PiP not supported or user denied — silently fail
  })
}

function toggleCollapsed() {
  collapsed.value = !collapsed.value
  localStorage.setItem('player-bar-collapsed', String(collapsed.value))
  window.dispatchEvent(new CustomEvent('playerbar-collapse', { detail: collapsed.value }))
}

// ── Overflow menu sections ───────────────────────────────────────

const overflowAnchorEl = ref<HTMLElement | null>(null)

const { audioQuality, clearSleepTimer, crossfadeDuration, setSleepTimer, sleepTimerMinutes } = pc

const qualityOptions = ['auto', 'low', 'medium', 'high', 'lossless'] as const
type AudioQuality = (typeof qualityOptions)[number]

const qualityLabel = computed(() => {
  const q = audioQuality.value
  if (q === 'lossless') return 'Lossless'
  if (q === 'high') return 'High'
  if (q === 'medium') return 'Medium'
  if (q === 'low') return 'Low'
  return 'Auto'
})

function cycleQuality() {
  const idx = qualityOptions.indexOf(audioQuality.value as AudioQuality)
  const nextIdx = (idx + 1) % qualityOptions.length
  audioQuality.value = qualityOptions[nextIdx]!
}

function cycleSleepTimer() {
  const current = sleepTimerMinutes.value
  if (current === 0) {
    setSleepTimer(15)
    return
  }
  if (current === 15) {
    setSleepTimer(30)
    return
  }
  if (current === 30) {
    setSleepTimer(60)
    return
  }
  clearSleepTimer()
}

const sleepLabel = computed(() => {
  const m = sleepTimerMinutes.value
  if (m <= 0) return 'Off'
  return `${m}m`
})

function copyTrackLink() {
  if (!currentTrack.value) return
  const url = `${window.location.origin}/track/${currentTrack.value.id}`
  navigator.clipboard
    ?.writeText(url)
    .then(() => {
      toast.success('Track link copied to clipboard')
    })
    .catch(() => {
      toast.error('Could not copy link')
    })
  showOverflow.value = false
}

function cycleCrossfade() {
  const current = crossfadeDuration.value
  const store = usePlayerStore()
  if (current === 0) {
    store.setCrossfadeDuration(3)
    return
  }
  if (current === 3) {
    store.setCrossfadeDuration(5)
    return
  }
  if (current === 5) {
    store.setCrossfadeDuration(8)
    return
  }
  if (current === 8) {
    store.setCrossfadeDuration(12)
    return
  }
  store.setCrossfadeDuration(0)
}

function goToAlbumFromOverflow() {
  const ct = currentTrack.value as TrackWithMeta
  if (ct?.albumId) {
    router.push(`/album/${ct.albumId}`)
  }
  showOverflow.value = false
}

function goToArtistFromOverflow() {
  const ct = currentTrack.value as TrackWithMeta
  if (ct?.artistId) {
    router.push(`/artist/${ct.artistId}`)
  }
  showOverflow.value = false
}

const overflowSections = computed<ContextMenuSection[]>(() => {
  if (!currentTrack.value) return []

  return [
    {
      id: 'playback',
      items: [
        {
          action: cycleQuality,
          badge: qualityLabel.value,
          icon: 'Settings2',
          id: 'audio-quality',
          label: 'Audio Quality',
          shortcut: 'Q',
        },
        {
          action: cycleSleepTimer,
          badge: sleepLabel.value,
          icon: 'Clock',
          id: 'sleep-timer',
          label: 'Sleep Timer',
        },
        {
          action: cycleCrossfade,
          badge: crossfadeDuration.value > 0 ? `${crossfadeDuration.value}s` : 'Off',
          icon: 'Sparkles',
          id: 'crossfade',
          label: 'Crossfade',
        },
        {
          action: handleTogglePiP,
          icon: 'Monitor',
          id: 'pip',
          label: 'Picture in Picture',
          shortcut: 'P',
        },
      ],
      label: 'PLAYBACK',
    },
    {
      id: 'library',
      items: [
        {
          action: toggleLike,
          checked: liked.value,
          icon: 'Heart',
          id: 'like',
          label: liked.value ? 'Saved to Library' : 'Save to Library',
          shortcut: 'S',
        },
        {
          action: () => {
            showAddToPlaylist.value = true
          },
          icon: 'PlusCircle',
          id: 'add-to-playlist',
          label: 'Add to Playlist',
          shortcut: 'A',
        },
      ],
      label: 'LIBRARY',
    },
    {
      id: 'navigate',
      items: [
        {
          action: goToAlbumFromOverflow,
          icon: 'Disc3',
          id: 'go-to-album',
          label: 'Go to Album',
        },
        {
          action: goToArtistFromOverflow,
          icon: 'UserRound',
          id: 'go-to-artist',
          label: 'Go to Artist',
        },
      ],
      label: 'GO TO',
    },
    {
      id: 'share',
      items: [
        {
          action: copyTrackLink,
          icon: 'Link2',
          id: 'copy-link',
          label: 'Copy Link',
          separator: true,
          shortcut: 'Ctrl+C',
        },
        {
          action: () => {
            if (!currentTrack.value) return
            const url = `${window.location.origin}/track/${currentTrack.value.id}`
            if (navigator.share) {
              navigator.share({ title: currentTrack.value.title, url }).catch(() => {})
            } else {
              copyTrackLink()
            }
            showOverflow.value = false
          },
          icon: 'Share2',
          id: 'share',
          label: 'Share Track',
        },
      ],
      label: 'SHARE',
    },
    {
      id: 'advanced',
      items: [
        {
          action: () => {
            showOverflow.value = false
          },
          hidden: true, // premium check
          icon: 'Download',
          id: 'download',
          label: 'Download',
          separator: true,
        },
        {
          action: () => {
            if (currentTrack.value?.id) router.push(`/track/${currentTrack.value.id}`)
            showOverflow.value = false
          },
          icon: 'Info',
          id: 'track-info',
          label: 'Track Information',
          shortcut: 'I',
        },
        {
          action: () => {
            toast.info('Issue reporting will be available in a future update')
            showOverflow.value = false
          },
          danger: true,
          icon: 'Flag',
          id: 'report',
          label: 'Report Issue',
        },
      ],
      label: 'ADVANCED',
    },
  ]
})

const overflowHeader = computed<ContextMenuHeader | undefined>(() => {
  if (!currentTrack.value) return undefined
  return {
    artistId: (currentTrack.value as TrackWithMeta)?.artistId,
    artistName: currentTrack.value.artistName ?? 'Unknown Artist',
    coverUrl: currentTrack.value.coverUrl ?? undefined,
    duration: currentTrack.value.durationSeconds ?? undefined,
    title: currentTrack.value.title ?? 'Unknown Track',
  }
})

function onVolume(val: number | number[]) {
  pc.setVolume(typeof val === 'number' ? val : (val[0] ?? 0))
}

// Close popup menus on outside click
onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
})
onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})
function handleOutsideClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (showShuffleMenu.value && shuffleBtnRef.value && !shuffleBtnRef.value.contains(target)) {
    showShuffleMenu.value = false
  }
  if (showRepeatMenu.value && repeatBtnRef.value && !repeatBtnRef.value.contains(target)) {
    showRepeatMenu.value = false
  }
  if (showQueuePreview.value && queueBtnRef.value && !queueBtnRef.value.contains(target)) {
    showQueuePreview.value = false
  }
}

// ── Radio integration ──
const radio = useRadio()

// Overflow menu outside click — handled by ContextMenu component
</script>

<style scoped>
.bar-slide-enter-active {
  transition: transform 400ms cubic-bezier(0.19, 1, 0.22, 1);
}
.bar-slide-leave-active {
  transition: transform 300ms ease-in;
}
.bar-slide-enter-from,
.bar-slide-leave-to {
  transform: translateY(100%);
}

.expand-enter-active {
  transition:
    opacity 300ms ease,
    transform 300ms ease;
}
.expand-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}
.expand-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
.expand-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.animate-spin-slow {
  animation: spin-slow 1.5s linear infinite;
}
@keyframes spin-slow {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bar-slide-enter-active,
  .bar-slide-leave-active,
  .expand-enter-active,
  .expand-leave-active {
    transition: none;
  }
  .bar-slide-enter-from,
  .bar-slide-leave-to,
  .expand-enter-from,
  .expand-leave-to,
  .expand-enter-to,
  .expand-leave-from {
    opacity: 1;
    transform: none;
  }
  .animate-spin-slow {
    animation: none;
  }
}
</style>
