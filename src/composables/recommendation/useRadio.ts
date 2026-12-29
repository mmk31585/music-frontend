import { ref, watch } from 'vue'

import type { PlaybackTrack } from '@/services/api/player'

import { usePlayer } from '@/composables/player'
import { useAppToast } from '@/composables/useAppToast'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type RadioSession, useRadioApi } from '@/services/api/recommendation/radio'

const REFILL_THRESHOLD = 3
const BATCH_SIZE = 10

const currentSession = ref<null | RadioSession>(null)
const isRadioActive = ref(false)
const isLoadingBatch = ref(false)
const hasMore = ref(true)
const radioError = ref('')
const radioSeedLabel = ref('')
const radioSeedType = ref<'album' | 'artist' | 'genre' | 'track'>('track')

let refillWatcherInitialized = false

export function useRadio() {
  const player = usePlayer()
  const radioApi = useRadioApi()
  const toast = useAppToast()

  if (!refillWatcherInitialized) {
    refillWatcherInitialized = true
    // Watch remaining tracks after the current track rather than total queue length,
    // because advancing playback does not shrink queue.value.length.
    watch(
      () => {
        const q = player.queue.value
        const currentId = player.currentTrack.value?.id
        if (!q.length) return 0
        const idx = currentId ? q.findIndex((t) => t.id === currentId) : -1
        return idx >= 0 ? q.length - 1 - idx : q.length
      },
      (remaining) => {
        if (isRadioActive.value && hasMore.value && remaining <= REFILL_THRESHOLD && !isLoadingBatch.value) {
          fetchNextBatch()
        }
      },
    )
  }

  function mapToPlaybackTrack(t: any): PlaybackTrack | null {
    if (!t || typeof t !== 'object') return null
    const id = String(t.id ?? t.track_id ?? t.track?.id ?? t.track?.track_id ?? '').trim()
    if (!id) return null
    const nested = t.track && typeof t.track === 'object' ? t.track : {}
    return buildPlaybackTrack({
      ...nested,
      ...t,
      id,
    })
  }

  function mapTracks(rawList: unknown): PlaybackTrack[] {
    if (!Array.isArray(rawList)) return []
    const mapped: PlaybackTrack[] = []
    for (const item of rawList) {
      const pt = mapToPlaybackTrack(item)
      if (pt) mapped.push(pt)
    }
    return mapped
  }

  function mergeUniqueTracks(existing: PlaybackTrack[], incoming: PlaybackTrack[]): PlaybackTrack[] {
    const seen = new Set(existing.map((t) => t.id))
    const merged = [...existing]
    for (const track of incoming) {
      if (track.id && !seen.has(track.id)) {
        seen.add(track.id)
        merged.push(track)
      }
    }
    return merged
  }

  async function startFromTrack(trackId: string, trackName?: string) {
    try {
      isLoadingBatch.value = true
      radioError.value = ''
      hasMore.value = true
      const result = await radioApi.startRadio(trackId)
      currentSession.value = { seed_track_id: trackId, session_id: result.session_id }
      isRadioActive.value = true
      radioSeedLabel.value = trackName || ''
      radioSeedType.value = 'track'
      const tracks: PlaybackTrack[] = mapTracks(result.tracks)
      hasMore.value = tracks.length > 0

      const current = player.currentTrack.value
      if (tracks.length > 0) {
        if (current && current.id === trackId) {
          player.updateQueue(mergeUniqueTracks([current], tracks))
        } else {
          player.setQueueAndPlay(tracks, 0)
        }
      } else {
        radioError.value = 'آهنگ مشابهی برای این رادیو پیدا نشد.'
      }
    } catch (err: any) {
      const msg = err?.message || 'خطا در شروع رادیو'
      radioError.value = msg
      toast.error(msg)
    } finally {
      isLoadingBatch.value = false
    }
  }

  async function fetchNextBatch() {
    if (!currentSession.value || isLoadingBatch.value || !hasMore.value) return
    isLoadingBatch.value = true
    radioError.value = ''
    try {
      const result = await radioApi.getNextRadioBatch(currentSession.value.session_id, BATCH_SIZE)
      const incoming: PlaybackTrack[] = mapTracks(result.tracks)
      hasMore.value = Boolean(result.has_more) && incoming.length > 0
      if (incoming.length > 0) {
        const merged = mergeUniqueTracks(player.queue.value, incoming)
        if (merged.length > player.queue.value.length) {
          player.updateQueue(merged)
        } else {
          hasMore.value = false
        }
      }
    } catch {
      radioError.value = 'دریافت آهنگ‌های بعدی رادیو ناموفق بود.'
    } finally {
      isLoadingBatch.value = false
    }
  }

  async function endRadio() {
    const session = currentSession.value
    currentSession.value = null
    isRadioActive.value = false
    hasMore.value = true
    radioError.value = ''
    radioSeedLabel.value = ''
    radioSeedType.value = 'track'
    if (session) {
      try {
        await radioApi.endRadio(session.session_id)
      } catch {
        // silent
      }
    }
  }

  return {
    currentSession,
    endRadio,
    fetchNextBatch,
    hasMore,
    isLoadingBatch,
    isRadioActive,
    radioError,
    radioSeedLabel,
    radioSeedType,
    startFromTrack,
  }
}
