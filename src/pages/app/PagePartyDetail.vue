<template>
  <div dir="rtl" class="mx-auto max-w-4xl space-y-4 px-3.5 pt-4 pb-28 sm:space-y-5 sm:px-6 sm:pt-6 lg:px-8">
    <!-- ── Compact Top Bar ── -->
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        class="text-secondary hover:text-primary hover:bg-surface-2 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition"
        aria-label="بازگشت به Partyها"
        @click="goBack"
      >
        <ArrowRight class="h-4 w-4" aria-hidden="true" />
        <span>بازگشت</span>
      </button>

      <div v-if="party" class="flex items-center gap-2">
        <button
          type="button"
          class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition"
          @click="copyInviteLink"
        >
          <Check v-if="copied" class="text-spotify h-3.5 w-3.5" aria-hidden="true" />
          <Link2 v-else class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ copied ? 'کپی شد' : 'دعوت دوستان' }}</span>
        </button>

        <button
          v-if="!isHost"
          type="button"
          class="min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-bold transition"
          :class="
            isParticipant
              ? 'border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20'
              : 'bg-spotify hover:bg-spotify-hover text-black'
          "
          @click="isParticipant ? handleLeave() : handleJoin()"
        >
          {{ isParticipant ? 'خروج' : 'پیوستن' }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-4">
      <SkeletonLoader variant="card" />
      <SkeletonLoader variant="card" class="h-44" />
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="surface-card rounded-2xl border border-[var(--border-subtle)] p-10 text-center"
    >
      <p class="text-secondary text-sm">{{ error }}</p>
    </div>

    <template v-else-if="party">
      <!-- ── Compact Party Header ── -->
      <section class="surface-card rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5">
        <div class="flex items-center gap-3.5">
          <div
            class="bg-spotify/15 text-spotify flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14"
          >
            <Radio class="h-6 w-6" aria-hidden="true" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-primary truncate text-lg font-black sm:text-2xl">{{ party.title }}</h1>
              <span
                class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                :class="statusClass"
              >
                <span
                  v-if="party.status === 'active'"
                  class="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-pulse"
                  aria-hidden="true"
                />
                {{ statusLabel }}
              </span>
            </div>
            <div class="text-tertiary mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
              <span class="inline-flex items-center gap-1 tabular-nums">
                <Users class="h-3.5 w-3.5" aria-hidden="true" />
                {{ (party.participant_count || 0).toLocaleString('fa-IR') }} شنونده
              </span>
              <span>میزبان: {{ userName(party.host_id) }}</span>
            </div>
          </div>
        </div>
        <p v-if="party.description" class="text-secondary mt-2.5 line-clamp-2 text-xs leading-relaxed">
          {{ party.description }}
        </p>
      </section>

      <!-- ── Now Playing Hero ── -->
      <RoomNowPlayingHero
        :now-playing="queueState?.now_playing ?? null"
        :is-loading="(!queueState && !party?.current_track_id) || isTrackTransitioning"
        :is-playing="isPlayingTrack"
        @toggle-play="handleTogglePlay"
      />

      <!-- ── Compact Control Bar (Host gets Play/Pause, Skip, End) ── -->
      <div
        v-if="isHost"
        class="surface-card flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] p-2.5 sm:p-3"
      >
        <div class="flex flex-1 items-center gap-2">
          <button
            type="button"
            class="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition sm:flex-none sm:px-4"
            :class="
              party.status === 'active'
                ? 'bg-amber-500/15 text-amber-500 hover:bg-amber-500/25'
                : 'bg-spotify hover:bg-spotify-hover text-black'
            "
            @click="updateStatus(party.status === 'active' ? 'paused' : 'active')"
          >
            <Pause v-if="party.status === 'active'" class="h-4 w-4" aria-hidden="true" />
            <Play v-else class="h-4 w-4" aria-hidden="true" />
            <span>{{ party.status === 'active' ? 'توقف' : 'ادامه پخش' }}</span>
          </button>

          <button
            type="button"
            :disabled="!nowPlayingTrackId || isTrackTransitioning"
            class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:px-4"
            @click="skipTrack"
          >
            <SkipForward class="h-4 w-4" aria-hidden="true" />
            <span>بعدی</span>
          </button>
        </div>

        <button
          type="button"
          class="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-500/12 px-3.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/22"
          @click="updateStatus('ended')"
        >
          <Square class="h-3.5 w-3.5" aria-hidden="true" />
          <span>پایان</span>
        </button>
      </div>

      <!-- Playback error banner -->
      <div
        v-if="playerStore.error"
        role="alert"
        class="flex items-center justify-between gap-3 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-2.5"
      >
        <div class="flex min-w-0 items-center gap-2 text-xs text-red-400">
          <AlertCircle class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ playerStore.error }}</span>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-300 transition hover:bg-red-500/30"
          @click="retryPlayback"
        >
          <RefreshCw class="h-3 w-3" aria-hidden="true" />
          <span>تلاش دوباره</span>
        </button>
      </div>

      <!-- ── Shared Queue & Voting ── -->
      <RoomQueueList
        :candidates="queueState?.candidates ?? []"
        @vote="handleVote"
        @unvote="handleUnvote"
        @suggest-clicked="showTrackPicker = true"
      />

      <!-- Track picker -->
      <TrackPickerDialog
        :visible="showTrackPicker"
        title="انتخاب آهنگ برای Party"
        @update:visible="showTrackPicker = false"
        @select="handleSuggest"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  ArrowRight,
  Check,
  Link2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  SkipForward,
  Square,
  Users,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Track } from '@/services/api/catalog/tracks'
import type { ListeningParty } from '@/services/api/social'

import { SkeletonLoader } from '@/components/common'
import { RoomNowPlayingHero, RoomQueueList, TrackPickerDialog } from '@/components/social'
import { useRoomQueueSocket } from '@/composables/social/useRoomQueueSocket'
import { useAppToast } from '@/composables/useAppToast'
import { useSocialApi } from '@/services/api/social'
import { useUserApi } from '@/services/api/users'
import { audioEngine } from '@/services/player'
import { useUserAuthStore } from '@/stores'
import { usePlayerStore } from '@/stores/player'

const router = useRouter()
const route = useRoute()
const api = useSocialApi()
const playerStore = usePlayerStore()
const auth = useUserAuthStore()
const toast = useAppToast()

const partyId = String(route.params.id)

const loading = ref(true)
const error = ref('')
const party = ref<ListeningParty | null>(null)
const userNames = ref<Record<string, string>>({})
const isParticipant = ref(false)
const showTrackPicker = ref(false)
const isTrackTransitioning = ref(false)
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const roomQueue = useRoomQueueSocket(partyId)
const { lastParticipantEvent, partyPosition, partyStatus, playbackContext, queueState } = roomQueue

const nowPlayingTrackId = computed(() => queueState.value?.now_playing?.track?.id ?? null)

const isPlayingTrack = computed(() => {
  return playerStore.isPlaying && playerStore.currentTrack?.id === nowPlayingTrackId.value
})

const isHost = computed(() => Boolean(party.value?.host_id && party.value.host_id === auth.user?.id))

const statusClass = computed(() => {
  switch (party.value?.status) {
    case 'active':
      return 'bg-emerald-500/15 text-emerald-400'
    case 'ended':
      return 'bg-surface-3 text-tertiary'
    case 'paused':
      return 'bg-amber-500/15 text-amber-400'
    default:
      return 'bg-surface-3 text-secondary'
  }
})

const statusLabel = computed(() => {
  switch (party.value?.status) {
    case 'active':
      return 'زنده'
    case 'ended':
      return 'پایان‌یافته'
    case 'paused':
      return 'متوقف'
    default:
      return 'در انتظار'
  }
})

async function copyInviteLink() {
  const url = `${window.location.origin}/social/parties/${partyId}`
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    toast.success('لینک دعوت کپی شد')
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    toast.error('کپی لینک انجام نشد')
  }
}

async function handleTogglePlay() {
  const trackId = nowPlayingTrackId.value ?? party.value?.current_track_id ?? null
  if (!trackId) {
    showTrackPicker.value = true
    return
  }

  playerStore.error = null
  if (isPlayingTrack.value) {
    playerStore.pause()
  } else if (playerStore.currentTrack?.id === trackId) {
    playerStore.resume()
  } else {
    await playNowPlayingTrack(trackId)
  }
}

async function playNowPlayingTrack(trackId: string) {
  if (playerStore.currentTrack?.id === trackId && playerStore.isPlaying) return
  isTrackTransitioning.value = true
  try {
    await playerStore.playTrackById(trackId)
  } finally {
    isTrackTransitioning.value = false
  }
}

async function retryPlayback() {
  const trackId = nowPlayingTrackId.value ?? party.value?.current_track_id ?? null
  if (!trackId) return
  playerStore.error = null
  await playNowPlayingTrack(trackId)
}

async function skipTrack() {
  const trackId = nowPlayingTrackId.value
  if (!trackId || !isHost.value) return
  try {
    await roomQueue.reportEnded(trackId)
  } catch {
    toast.error('رفتن به آهنگ بعدی انجام نشد')
  }
}

watch(
  () => queueState.value?.now_playing?.track?.id,
  (newTrackId, oldTrackId) => {
    if (newTrackId && newTrackId !== oldTrackId && (isParticipant.value || isHost.value)) {
      void playNowPlayingTrack(newTrackId)
    }
  },
)

watch(
  () => playerStore.isLoadingTrack,
  (isLoading) => {
    if (!isLoading) {
      setTimeout(() => {
        isTrackTransitioning.value = false
      }, 0)
    }
  },
)

watch(
  [() => queueState.value, () => party.value],
  ([qs, p]) => {
    if (qs && p?.current_track_id && !qs.now_playing) {
      void roomQueue.suggest(p.current_track_id).catch(() => {})
    }
  },
  { once: true },
)

async function fetchUserName(userId: string) {
  if (!userId || userNames.value[userId]) return
  try {
    const profile = (await useUserApi().getPublicUserProfile(userId)) as Record<string, unknown>
    userNames.value[userId] = String(profile.full_name || profile.username || 'کاربر میوز')
  } catch {
    userNames.value[userId] = 'کاربر میوز'
  }
}

async function handleSuggest(track: Track) {
  showTrackPicker.value = false
  try {
    await roomQueue.suggest(String(track.id))
    toast.success('آهنگ به صف Party اضافه شد')
  } catch (err: any) {
    toast.apiError(err, 'افزودن آهنگ به صف انجام نشد')
  }
}

async function handleUnvote(candidateId: string) {
  try {
    await roomQueue.unvote(candidateId)
  } catch {
    toast.error('حذف رأی انجام نشد')
  }
}

async function handleVote(candidateId: string) {
  try {
    await roomQueue.vote(candidateId)
  } catch {
    toast.error('ثبت رأی انجام نشد')
  }
}

async function loadParty() {
  try {
    const partyData = await api.getParty(partyId)
    party.value = partyData
    await fetchUserName(partyData.host_id)
    // Host is automatically an active participant so controls & WS sync work immediately.
    isParticipant.value = Boolean(auth.user?.id && partyData.host_id === auth.user.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'بارگذاری Party انجام نشد'
  } finally {
    loading.value = false
  }
}

async function updateStatus(status: string, trackId?: string) {
  try {
    await api.updatePartyStatus(partyId, status, trackId)
    if (party.value) party.value.status = status as ListeningParty['status']
    if (status === 'active') {
      const id = nowPlayingTrackId.value ?? party.value?.current_track_id
      if (id) void playNowPlayingTrack(id)
    } else if (status === 'paused' && isPlayingTrack.value) {
      playerStore.pause()
    }
  } catch {
    toast.error('تغییر وضعیت Party انجام نشد')
  }
}

function userName(userId: string): string {
  return userNames.value[userId] || 'کاربر میوز'
}

watch(partyStatus, (status) => {
  if (!status || (!isParticipant.value && !isHost.value)) return
  if (party.value) party.value.status = status as ListeningParty['status']
  if (status === 'active' && nowPlayingTrackId.value) {
    void playNowPlayingTrack(nowPlayingTrackId.value)
  } else if (status === 'paused' && isPlayingTrack.value) {
    playerStore.pause()
  } else if (status === 'ended') {
    if (isPlayingTrack.value) playerStore.pause()
    toast.info('این Party توسط میزبان پایان یافت')
  }
})

// Sync non-host participants to host position when drift exceeds 2.5 seconds.
watch(partyPosition, (pos) => {
  if (!pos || isHost.value || !isParticipant.value) return
  if (pos.track_id && playerStore.currentTrack?.id !== pos.track_id) {
    void playNowPlayingTrack(pos.track_id)
    return
  }
  if (typeof pos.position_ms === 'number' && pos.position_ms >= 0) {
    const targetSec = pos.position_ms / 1000
    const drift = Math.abs((playerStore.currentTime || 0) - targetSec)
    if (drift > 2.5) {
      playerStore.seek(targetSec)
    }
  }
  if (pos.paused === true && playerStore.isPlaying) {
    playerStore.pause()
  } else if (pos.paused === false && !playerStore.isPlaying && pos.track_id) {
    void playerStore.resume()
  }
})

// Keep participant count live when users join/leave.
watch(lastParticipantEvent, (evt) => {
  if (!evt || !party.value) return
  if (evt.type === 'joined') {
    party.value.participant_count = (party.value.participant_count || 0) + 1
  } else if (evt.type === 'left') {
    party.value.participant_count = Math.max(0, (party.value.participant_count || 0) - 1)
  }
})

function goBack() {
  void router.push({ name: 'social' })
}

async function handleJoin() {
  try {
    await api.joinParty(partyId)
    isParticipant.value = true
    toast.success('به Party پیوستید')
  } catch {
    // User may already be joined on the server; allow participation smoothly.
    isParticipant.value = true
  }
}

async function handleLeave() {
  try {
    await api.leaveParty(partyId)
    isParticipant.value = false
    playbackContext.value = null
    toast.success('از Party خارج شدید')
  } catch {
    toast.error('خروج از Party انجام نشد')
  }
}

let unsubscribeEnded: (() => void) | null = null

onMounted(() => {
  void loadParty()
  playbackContext.value = { roomId: partyId, type: 'room' }
  unsubscribeEnded = audioEngine.on('ended', () => {
    if (nowPlayingTrackId.value) {
      void roomQueue.reportEnded(nowPlayingTrackId.value)
    }
  })
})

onUnmounted(() => {
  clearTimeout(copyTimer)
  playbackContext.value = null
  if (unsubscribeEnded) {
    unsubscribeEnded()
    unsubscribeEnded = null
  }
})
</script>
