import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { PlaybackTrack } from '@/services/api/player/types'

import { useAnonymousId } from '@/composables/useAnonymousId'
import { useRequest } from '@/composables/useRequest'
import { buildPlaybackTrack, mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useHistoryApi } from '@/services/api/history'
import { useLibraryApi } from '@/services/api/library'
import { clearPlaybackTrackCache, usePlayerApi } from '@/services/api/player/routes'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useVideoApi } from '@/services/api/video'
import {
  PlayerEngine,
  type RepeatMode,
  type ShuffleMode,
} from '@/services/player'
import { audioEngine } from '@/services/player/audio-engine'
import { queueManager } from '@/services/player/queue-manager'
import { useUserAuthStore } from '@/stores/user-auth'

const QUEUE_STORAGE_KEY = 'player-queue-track-ids'
const QUEUE_META_KEY = 'player-queue-metadata'
const SESSION_STORAGE_KEY = 'player-session-state'
const AUTOPLAY_STORAGE_KEY = 'player-autoplay-similar'

/** Serialisable subset of PlaybackTrack for cache fallback */
interface CachedTrackMeta {
  albumTitle?: null | string
  artistName: string
  coverUrl?: null | string
  durationSeconds?: null | number
  id: string
  streamUrl: string
  title: string
}

interface QueuePersistData {
  hydratedAt: number
  trackIds: string[]
}

interface SessionPersistData {
  currentIndex: number
  currentTime: number
  currentTrackId: null | string
  isPlaying: boolean
  repeatMode: RepeatMode
  shuffleMode: ShuffleMode
  updatedAt: number
}

export const usePlayerStore = defineStore('player', () => {
  const playerApi = usePlayerApi()
  const tracksApi = useTracksApi()
  const recsApi = useRecommendationsApi()
  const libraryApi = useLibraryApi()
  const historyApi = useHistoryApi()

const currentTrack = ref<null | PlaybackTrack>(null)
const queue = ref<PlaybackTrack[]>([])

const isPlaying = ref(false)
const isBuffering = ref(false)
const isLoadingTrack = ref(false)

const currentTime = ref(0)
const duration = ref(0)

function readStoredVolume(): number {
  if (typeof localStorage === 'undefined') return 0.85
  try {
    const raw = localStorage.getItem('player-volume')
    if (raw === null) return 0.85
    const parsed = Number.parseFloat(raw)
    if (!Number.isFinite(parsed)) return 0.85
    return Math.min(1, Math.max(0, parsed))
  } catch {
    return 0.85
  }
}

function readStoredMuted(): boolean {
  if (typeof localStorage === 'undefined') return false
  try {
    return localStorage.getItem('player-muted') === 'true'
  } catch {
    return false
  }
}

const volume = ref(readStoredVolume())
const muted = ref(readStoredMuted())

const shuffleMode = ref<ShuffleMode>('off')
const repeatMode = ref<RepeatMode>('off')
const autoplayEnabled = ref<boolean>(
  typeof localStorage === 'undefined'
    ? true
    : localStorage.getItem(AUTOPLAY_STORAGE_KEY) !== 'false',
)
const autoplayTrackIds = ref<Set<string>>(new Set())
  const playbackRate = ref(1)
  const sleepTimerMinutes = ref(0)
  const crossfadeDuration = ref(0)
  type AudioQuality = 'auto' | 'high' | 'lossless' | 'low' | 'medium'
  const audioQuality = ref<AudioQuality>('auto')
  let sleepTimerId: null | ReturnType<typeof setTimeout> = null

  const error = ref<null | string>(null)

  // Consecutive-failure guard for the player error handler.
  // Defined at store top level so both initialize() (which sets up the
  // engine.on('error') listener) and resetFailureGuard() (called from
  // playTrack / toggleTrack / etc.) share the same closure scope.
  let consecutiveFailures = 0
  const maxConsecutiveFailures = 5
  let playbackStopped = false
  let userInitiatedPlayback = false
  let playRequestSeq = 0

  // Play tracking: reports plays to backend for gamification (XP, challenges, badges)
  const playSessionId = (() => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    // Fallback UUID v4 for environments without crypto.randomUUID
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })
  })()
  let lastReportedSessionId: null | string = null
  let playStartTime = 0
  let activeTrackPlaySessionId: null | string = null
  let qualifiedReportedForSession = false
  const { getOrCreate: getAnonymousId } = useAnonymousId()

  function newUuid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })
  }

  /** Report playback_started / qualified_play to POST /api/v1/analytics/events. */
  function emitHomePlaybackEvent(
    eventType: 'playback_started' | 'qualified_play',
    trackId: string,
    sessionUuid: string,
    listenedMs?: number,
  ) {
    if (!trackId || !sessionUuid) return
    useRequest(
      '/analytics/events',
      {
        data: {
          event_type: eventType === 'qualified_play' ? 'completion' : 'play',
          metadata: {
            anonymous_id: getAnonymousId(),
            listened_ms: listenedMs,
            play_session_id: sessionUuid,
            raw_event: eventType,
          },
          track_id: trackId,
        },
        method: 'POST',
      },
      { silent: true },
    ).catch(() => {})
  }

  /** Report a play/skip/replay to the backend (fire-and-forget). */
  function reportPlay(track: PlaybackTrack, durationSec: number, completed: boolean) {
    const auth = useUserAuthStore()
    if (!auth.isAuthenticated || auth.isGuest) return
    if (!track?.id) return
    // Respect private listening mode (exclude session from taste profile & history)
    try {
      if (localStorage.getItem('music-status-privacy') === 'private') return
    } catch {
      // ignore storage errors
    }
    // Ignore accidental <2s clicks unless explicitly completed
    if (!completed && durationSec < 2) return
    // Avoid duplicate completion report for the exact same play session, while still allowing replays
    const sessionKey = activeTrackPlaySessionId || track.id
    if (sessionKey === lastReportedSessionId && completed) return
    if (completed) lastReportedSessionId = sessionKey

    historyApi.recordPlay({
      completed,
      duration: Math.floor(durationSec),
      session_id: playSessionId,
      track_duration_ms: track.durationSeconds ? track.durationSeconds * 1000 : undefined,
      track_id: track.id,
    }).catch(() => {})
  }

  const progressPercent = computed(() => {
    if (!duration.value) return 0
    return Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100))
  })

  const _currentTrackIndex = computed(() => {
    if (!currentTrack.value) return -1
    return queue.value.findIndex((t) => t.id === currentTrack.value?.id)
  })

  const hasNext = computed(() => {
    if (shuffleMode.value !== 'off') return true
    if (_currentTrackIndex.value < 0) return false
    return _currentTrackIndex.value + 1 < queue.value.length
  })

  const hasPrevious = computed(() => {
    if (shuffleMode.value !== 'off') return true
    if (currentTime.value > 0) return true
    return _currentTrackIndex.value > 0
  })

  /**
   * The actual next track that will play, accounting for shuffle order.
   * - shuffle='off': next sequential track
   * - shuffle='queue': next index from the internal shuffleOrder
   * - shuffle='catalog'|'similar': null (unpredictable API fetch)
   *
   * Accesses store refs as explicit deps so Vue re-evaluates when
   * shuffle mode, queue, or current track changes — engine's internal
   * state is non-reactive so the computed needs reactive anchors.
   */
  const nextUpTrack = computed<null | PlaybackTrack>(() => {
    if (!engine) return null
    // Reactive deps: re-evaluate when these store values change
    void shuffleMode.value
    void queue.value.length
    void currentTrack.value?.id
    void repeatMode.value
    return engine.peekNextTrack()
  })

  /**
   * Queue items in the order they will actually be played.
   * - 'queue' shuffle mode: ordered by internal shuffleOrder (remaining after current)
   * - 'catalog'/'similar'/off: returns the raw queue
   *
   * Always returns a new array reference so downstream watchers fire correctly.
   */
  const remainingShuffledQueue = computed<PlaybackTrack[]>(() => {
    void shuffleMode.value
    void queue.value.length
    void repeatMode.value
    if (!engine) return [...queue.value]
    return engine.getRemainingShuffledQueue()
  })

  let engine: null | PlayerEngine = null
  let initialized = false
  const unsubs: (() => void)[] = []

  // ── Music Status (Now Playing) ─────────────────────────────────────
  const videoApiRef = useVideoApi()
  let musicStatusTimer: null | ReturnType<typeof setTimeout> = null
  let pendingStatusTrackId: null | string = null
  let _beforeUnloadHandler: (() => void) | null = null
  let _pageHideHandler: (() => void) | null = null

  /**
   * Register the pagehide handler — must be called from a component's
   * onMounted (or from a composable used in a component) so it's properly
   * tied to the component lifecycle.
   *
   * Uses `pagehide` instead of `beforeunload` because `beforeunload`
   * prevents the browser's back/forward cache (bfcache), degrading
   * navigation performance. The `pagehide` event fires in all the same
   * scenarios but is bfcache-friendly.
   */
  function registerBeforeUnload() {
    if (_beforeUnloadHandler || typeof window === 'undefined') return
    _beforeUnloadHandler = () => {
      if (musicStatusTimer && pendingStatusTrackId) {
        clearTimeout(musicStatusTimer)
        try {
          const auth = useUserAuthStore()
          if (auth.isAuthenticated && !auth.isGuest) {
            const privacy = localStorage.getItem('music-status-privacy') || 'public'
            if (privacy !== 'private') {
              // Backend accepts PUT/DELETE on /users/me/music-status, not POST.
              // Use fetch with keepalive so the request fires on page unload.
              fetch('/api/v1/users/me/music-status', {
                keepalive: true,
                method: 'DELETE',
              }).catch(() => {})
            }
          }
        } catch {
          // Best-effort flush
        }
      }
    }
    window.addEventListener('pagehide', _beforeUnloadHandler)
  }

  function unregisterBeforeUnload() {
    if (_beforeUnloadHandler && typeof window !== 'undefined') {
      window.removeEventListener('pagehide', _beforeUnloadHandler)
      _beforeUnloadHandler = null
    }
  }

  async function updateMusicStatus(trackId?: string) {
    // Debounce: only send at most 1 update per 3 seconds
    if (musicStatusTimer) {
      clearTimeout(musicStatusTimer)
    }

    pendingStatusTrackId = trackId || null

    musicStatusTimer = setTimeout(async () => {
      musicStatusTimer = null
      pendingStatusTrackId = null

      try {
        const auth = useUserAuthStore()
        if (!auth.isAuthenticated || auth.isGuest) return

        // Check cached privacy setting
        const privacy = localStorage.getItem('music-status-privacy') || 'public'
        if (privacy === 'private') return

        if (trackId) {
          await videoApiRef.updateMusicStatus({ track_id: trackId })
        } else {
          await videoApiRef.clearMusicStatus()
        }
      } catch {
        // Silent fail — music status is best-effort
      }
    }, 3000)
  }

  /** @deprecated Use buildPlaybackTrack from @/factories/playbackTrack instead */
  function _mapItemToPlaybackTrack(item: {
    album_title?: null | string
    artist_name?: null | string
    audio_url?: null | string
    cover_url?: null | string
    duration_seconds?: null | number
    id: number | string
    title?: string
  }): PlaybackTrack {
    return buildPlaybackTrack(item)
  }

  function initialize() {
    if (initialized) return
    initialized = true

    engine = new PlayerEngine(undefined, undefined, undefined, {
      fetchRandomTracks: (limit: number, exclude?: string[]) =>
        tracksApi
          .getRandomTracks({
            exclude: exclude && exclude.length > 0 ? exclude.join(',') : undefined,
            limit,
          })
          .then((tracks) => mapToPlaybackTracks(tracks)),
      fetchSimilarTracks: (trackId: string, limit: number, exclude?: string[]) =>
        recsApi
          .getSimilar(trackId, {
            exclude: exclude && exclude.length > 0 ? exclude.join(',') : undefined,
            limit,
          })
          .then((res) => mapToPlaybackTracks(res.items || [])),
      fetchTrack: (id: string) => playerApi.getPlaybackTrack(id),
      onPlayHistory: (trackId: string, dur: number) => {
        const auth = useUserAuthStore()
        if (!auth.isAuthenticated || auth.isGuest) return
        libraryApi.addPlayHistory({ duration: dur, track_id: trackId }).catch(() => { /* silent fail */ })
      },
    })

    engine.setVolume(volume.value)
    engine.setAutoplay?.(autoplayEnabled.value)
    if (muted.value) engine.toggleMute()
    if (crossfadeDuration.value > 0) {
      engine.setCrossfadeDuration(crossfadeDuration.value)
    }

    // Only restore persisted queue/session for authenticated users.
    // Guests should not trigger speculative GET /player/tracks/:id calls
    // (which produce 404 noise for stale/deleted/private localStorage IDs).
    const auth = useUserAuthStore()
    if (auth.isAuthenticated && !auth.isGuest) {
      restorePersistedQueue().then(async (restored) => {
        if (restored.length > 0) {
          queue.value = restored
          engine?.updateQueue(restored)
        }

        // Try to auto-resume playback from saved session
        await restoreSession()
      })
    }

    // Clear music status on page unload so the user no longer shows as "online".
    registerBeforeUnload()

    // Persist session on page hide (covers refresh, tab switch, navigate away)
    if (typeof window !== 'undefined') {
      _pageHideHandler = () => {
        if (currentTrack.value) {
          persistSession()
          // Report current track play on page hide
          if (playStartTime > 0) {
            const playedSec = (Date.now() - playStartTime) / 1000
            reportPlay(currentTrack.value, playedSec, false)
          }
        }
      }
      window.addEventListener('pagehide', _pageHideHandler)
    }

    unsubs.push(
      engine.on('trackchange', (track) => {
        const previousTrack = currentTrack.value
        const previousPlayStart = playStartTime

        currentTrack.value = track ? { ...track } : null
        error.value = null
        playStartTime = track ? Date.now() : 0
        const sessionUuid = track?.id ? newUuid() : null
        activeTrackPlaySessionId = sessionUuid
        qualifiedReportedForSession = false
        updateMusicStatus(track?.id)

        // Defer analytics/play-history POSTs off the click-to-audio critical path
        // so they never contend for HTTP connection slots with the audio stream fetch.
        setTimeout(() => {
          if (previousTrack && previousPlayStart > 0) {
            const playedSec = (Date.now() - previousPlayStart) / 1000
            const durationSec = previousTrack.durationSeconds || 0
            const completed = durationSec > 0 && playedSec >= durationSec * 0.8
            reportPlay(previousTrack, playedSec, completed)
          }
          if (track?.id && sessionUuid) {
            emitHomePlaybackEvent('playback_started', track.id, sessionUuid)
          }
        }, 0)
      }),
    )

    unsubs.push(
      engine.on('playstate', (state) => {
        isPlaying.value = state === 'playing'
        if (state === 'playing') {
          error.value = null
          consecutiveFailures = 0
          isBuffering.value = false
          isLoadingTrack.value = false
        }
        // Start/stop periodic session persistence
        if (isPlaying.value) {
          startSessionPersist()
        } else {
          stopSessionPersist()
          // Save final state on pause/stop
          if (currentTrack.value) persistSession()
        }
      }),
    )

    unsubs.push(
      engine.on('timeupdate', (payload) => {
        currentTime.value = payload.currentTime
        duration.value = payload.duration
        if (
          payload.duration > 0 &&
          currentTrack.value &&
          (!currentTrack.value.durationSeconds || currentTrack.value.durationSeconds <= 0)
        ) {
          currentTrack.value.durationSeconds = Math.round(payload.duration)
        }

        if (
          currentTrack.value?.id &&
          activeTrackPlaySessionId &&
          !qualifiedReportedForSession &&
          payload.currentTime > 0
        ) {
          const thresholdSec = payload.duration > 0 ? Math.min(30, payload.duration * 0.5) : 30
          if (payload.currentTime >= thresholdSec) {
            qualifiedReportedForSession = true
            emitHomePlaybackEvent(
              'qualified_play',
              currentTrack.value.id,
              activeTrackPlaySessionId,
              Math.round(payload.currentTime * 1000),
            )
          }
        }
      }),
    )

    unsubs.push(
      engine.on('buffering', (buffering) => {
        isBuffering.value = buffering
      }),
    )

    unsubs.push(
      engine.on('queuechange', (q) => {
        queue.value = q
        persistQueue(q)
      }),
    )

    unsubs.push(
      engine.on('autoplaytrack', (trackId) => {
        const next = new Set(autoplayTrackIds.value)
        next.add(trackId)
        autoplayTrackIds.value = next
      }),
    )

    unsubs.push(
      engine.on('error', (msg) => {
        // Ignore errors after we've already stopped — stale audio-element
        // events (404 responses already in-flight) can keep firing.
        if (playbackStopped) return

        error.value = msg
        isBuffering.value = false
        isPlaying.value = false

        // Increment failure counter BEFORE any action so recursive
        // errors from next() don't bypass the guard.
        consecutiveFailures++

        if (consecutiveFailures >= maxConsecutiveFailures) {
          playbackStopped = true
          if (import.meta.env.DEV) {
            console.warn('[Player] Too many consecutive failures — stopping playback')
          }
          error.value = 'Playback unavailable — the media server may be offline'
          engine?.stop()
          return
        }

        // Skip to next track immediately — retrying a 404 (no audio file)
        // or unavailable stream never succeeds and causes a retry loop.
        if (import.meta.env.DEV) {
          console.warn(`[Player] Skipping track due to error: ${currentTrack.value?.title ?? msg}`)
        }
        engine?.next().catch(() => {})
      }),
    )

    // Volume/mute: listen for audio engine changes and sync to store + localStorage
    unsubs.push(
      audioEngine.on('volumechange', (payload) => {
        volume.value = payload.volume
        muted.value = payload.muted
        localStorage.setItem('player-volume', String(payload.volume))
        localStorage.setItem('player-muted', String(payload.muted))
      }),
    )
  }

  /** Extract error message from unknown error */
  function getErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error) return err.message || fallback
    if (typeof err === 'string') return err
    if (err && typeof err === 'object' && 'message' in err) return String((err as { message: unknown }).message) || fallback
    return fallback
  }

  // ── Queue persistence ──────────────────────────────────────────────
  /** Persist both track IDs (primary) and full metadata (cache fallback). */
  function persistQueue(tracks: PlaybackTrack[]) {
    try {
      const data: QueuePersistData = {
        hydratedAt: Date.now(),
        trackIds: tracks.map((t) => t.id),
      }
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(data))
      // Cache full metadata as fallback when API is unavailable
      const meta: CachedTrackMeta[] = tracks.map((t) => ({
        albumTitle: t.albumTitle,
        artistName: t.artistName,
        coverUrl: t.coverUrl,
        durationSeconds: t.durationSeconds,
        id: t.id,
        streamUrl: t.streamUrl,
        title: t.title,
      }))
      localStorage.setItem(QUEUE_META_KEY, JSON.stringify(meta))
    } catch {
      // Storage full or blocked — silently skip
    }
  }

  function isHttp404(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false
    const e = err as { response?: { status?: number }; status?: number }
    return e.status === 404 || e.response?.status === 404
  }

  function isExpiredPresignedCover(url: unknown): boolean {
    if (typeof url !== 'string' || !url) return false
    const lower = url.toLowerCase()
    return lower.includes('x-amz-expires=') || lower.includes('x-amz-signature=')
  }

  /** Try to restore a previously persisted queue, pruning deleted (404) tracks permanently. */
  async function restorePersistedQueue(): Promise<PlaybackTrack[]> {
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY)
      if (!raw) return []
      const data = JSON.parse(raw) as QueuePersistData
      if (!Array.isArray(data.trackIds) || data.trackIds.length === 0) return []

      // Fetch fresh track data (handle missing/deleted tracks gracefully)
      const results = await Promise.allSettled(
        data.trackIds.map((id) => playerApi.getPlaybackTrack(id)),
      )

      const restored: PlaybackTrack[] = []
      const cacheRaw = localStorage.getItem(QUEUE_META_KEY)
      let cache: CachedTrackMeta[] = []
      if (cacheRaw) {
        try { cache = JSON.parse(cacheRaw) as CachedTrackMeta[] } catch { /* ignore */ }
      }

      let prunedAny = false
      for (let i = 0; i < results.length; i++) {
        const result = results[i]!
        if (result.status === 'fulfilled' && result.value) {
          restored.push(result.value)
        } else if (result.status === 'rejected' && isHttp404(result.reason)) {
          // Track no longer exists — prune permanently so it stops causing 404s on refresh.
          prunedAny = true
        } else if (cache[i]) {
          // Transient/offline error — fall back to cached metadata, stripping dead presigned covers.
          const cached = cache[i]!
          restored.push({
            ...cached,
            coverUrl: isExpiredPresignedCover(cached.coverUrl) ? null : cached.coverUrl,
          } as PlaybackTrack)
        } else {
          prunedAny = true
        }
      }

      if (prunedAny) {
        const nextIds = restored.map((t) => t.id)
        const nextMeta: CachedTrackMeta[] = restored.map((t) => ({
          albumId: t.albumId ?? null,
          albumTitle: t.albumTitle ?? null,
          artistId: t.artistId ?? null,
          artistName: t.artistName,
          coverUrl: isExpiredPresignedCover(t.coverUrl) ? null : (t.coverUrl ?? null),
          durationSeconds: t.durationSeconds ?? 0,
          id: t.id,
          streamUrl: t.streamUrl,
          title: t.title,
        }))
        try {
          if (nextIds.length === 0) {
            localStorage.removeItem(QUEUE_STORAGE_KEY)
            localStorage.removeItem(QUEUE_META_KEY)
          } else {
            localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify({ ...data, trackIds: nextIds }))
            localStorage.setItem(QUEUE_META_KEY, JSON.stringify(nextMeta))
          }
        } catch { /* ignore */ }
      }

      return restored
    } catch {
      return []
    }
  }

  // ── Session persistence (current track, time, queue position, playback state) ──────
  function persistSession() {
    try {
      const data: SessionPersistData = {
        currentIndex: queue.value.findIndex((t) => t.id === currentTrack.value?.id),
        currentTime: currentTime.value,
        currentTrackId: currentTrack.value?.id ?? null,
        isPlaying: isPlaying.value,
        repeatMode: repeatMode.value,
        shuffleMode: shuffleMode.value,
        updatedAt: Date.now(),
      }
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Silently skip
    }
  }

  /** Save current playback position periodically (every 5s while playing). */
  let _sessionPersistTimer: null | ReturnType<typeof setInterval> = null
  function startSessionPersist() {
    stopSessionPersist()
    _sessionPersistTimer = setInterval(() => {
      if (isPlaying.value && currentTrack.value) {
        persistSession()
      }
    }, 5000)
  }
  function stopSessionPersist() {
    if (_sessionPersistTimer) {
      clearInterval(_sessionPersistTimer)
      _sessionPersistTimer = null
    }
  }

  /** Try to restore session state and auto-resume playback. */
  async function restoreSession(): Promise<boolean> {
    if (userInitiatedPlayback) return false
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY)
      if (!raw) return false
      const data = JSON.parse(raw) as SessionPersistData
      if (!data.currentTrackId) return false

      // Check freshness: if session is older than 1 hour, don't resume
      const age = Date.now() - data.updatedAt
      if (age > 3600_000) {
        localStorage.removeItem(SESSION_STORAGE_KEY)
        return false
      }

      // Restore mode preferences
      shuffleMode.value = data.shuffleMode || 'off'
      repeatMode.value = data.repeatMode || 'off'
      // Sync modes to the engine's internal state
      if (engine) {
        engine.setShuffleMode(shuffleMode.value)
        // Sync repeat mode: cycle engine to the correct mode
        while (engine.repeatModeValue !== repeatMode.value) {
          engine.toggleRepeat()
        }
      }

      // Restore track & saved progress (even when paused, so user can resume where they left off)
      try {
        const track = await playerApi.getPlaybackTrack(data.currentTrackId)
        if (!track || userInitiatedPlayback) return false

        // Preserve queue position when restoring within the existing queue
        const existingIdx = queue.value.findIndex((t) => t.id === data.currentTrackId)
        if (existingIdx >= 0) {
          // Track is already in the restored queue — seek to position within it
          currentTrack.value = track
          currentTime.value = data.currentTime
          if (engine) {
            // Move queue position to the correct index
            const q = queueManager.all()
            const idx = data.currentIndex >= 0 && data.currentIndex < q.length ? data.currentIndex : 0
            if (idx > 0) {
              queueManager.setQueue(q, idx)
              engine?.updateQueue(q)
            }
          }
        } else {
          // Track not in queue — create single-item queue
          queue.value = [track]
          engine?.updateQueue([track])
          currentTrack.value = track
          currentTime.value = data.currentTime
        }

        // Restore track & saved position in paused state (avoid blocked autoplay & click races).
        isPlaying.value = false
        return true
      } catch {
        return false
      }
    } catch {
      return false
    }
  }

  /** Reset all player state to defaults — used on logout / full teardown. */
  function $reset() {
    stop()
    clearSleepTimer()
    stopSessionPersist()
    // Clean up pagehide listener
    if (_pageHideHandler && typeof window !== 'undefined') {
      window.removeEventListener('pagehide', _pageHideHandler)
      _pageHideHandler = null
    }
    unregisterBeforeUnload()
    if (musicStatusTimer) {
      clearTimeout(musicStatusTimer)
      musicStatusTimer = null
    }
    pendingStatusTrackId = null
    unsubs.forEach((fn) => fn())
    unsubs.length = 0
    initialized = false
    userInitiatedPlayback = false
    engine?.destroy()
    engine = null

    currentTrack.value = null
    queue.value = []
    isPlaying.value = false
    isBuffering.value = false
    isLoadingTrack.value = false
    currentTime.value = 0
    duration.value = 0
    volume.value = 0.85
    muted.value = false
    shuffleMode.value = 'off'
    repeatMode.value = 'off'
    autoplayTrackIds.value = new Set()
    playbackRate.value = 1
    sleepTimerMinutes.value = 0
    crossfadeDuration.value = 0
    audioQuality.value = 'auto'
    error.value = null
    consecutiveFailures = 0
    playbackStopped = false
    clearPlaybackTrackCache()
  }

  /** Reset the consecutive-failure guard so new playback can start fresh. */
  function resetFailureGuard() {
    consecutiveFailures = 0
    playbackStopped = false
  }

  /** Manually retry the current track after a playback error. */
  async function retryCurrentTrack() {
    if (!engine || !currentTrack.value) return

    resetFailureGuard()
    error.value = null
    isLoadingTrack.value = true

    try {
      await engine.play(currentTrack.value)
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'Could not retry track')
    } finally {
      isLoadingTrack.value = false
    }
  }

  async function playTrack(track: PlaybackTrack) {
    userInitiatedPlayback = true
    const seq = ++playRequestSeq
    currentTime.value = 0
    initialize()
    if (!engine) return

    resetFailureGuard()
    error.value = null
    isLoadingTrack.value = true

    try {
      await engine.play(track)
    } catch (err: unknown) {
      if (seq === playRequestSeq) {
        error.value = getErrorMessage(err, 'Could not play track')
      }
    } finally {
      if (seq === playRequestSeq) {
        isLoadingTrack.value = false
      }
    }
  }

  async function playTrackById(id: string) {
    userInitiatedPlayback = true
    const seq = ++playRequestSeq
    currentTime.value = 0
    initialize()
    if (!engine) return

    resetFailureGuard()
    isLoadingTrack.value = true
    error.value = null

    try {
      await engine.playById(id)
    } catch (err: unknown) {
      if (seq === playRequestSeq) {
        error.value = getErrorMessage(err, 'Could not load track')
      }
    } finally {
      if (seq === playRequestSeq) {
        isLoadingTrack.value = false
      }
    }
  }

  async function setQueueAndPlay(tracks: PlaybackTrack[], startIndex = 0) {
    userInitiatedPlayback = true
    const seq = ++playRequestSeq
    currentTime.value = 0
    initialize()
    if (!engine) return
    if (!tracks.length) return

    resetFailureGuard()
    autoplayTrackIds.value = new Set()
    shuffleMode.value = engine.shuffleModeValue
    isLoadingTrack.value = true
    error.value = null

    try {
      await engine.setQueueAndPlay(tracks, startIndex)
    } finally {
      if (seq === playRequestSeq) {
        isLoadingTrack.value = false
      }
    }
  }

  /** Append tracks to the queue without replacing existing content. */
  async function appendQueueAndPlay(tracks: PlaybackTrack[], playIndex?: number) {
    userInitiatedPlayback = true
    const seq = ++playRequestSeq
    currentTime.value = 0
    initialize()
    if (!engine) return
    if (!tracks.length) return

    resetFailureGuard()
    autoplayTrackIds.value = new Set()
    shuffleMode.value = engine.shuffleModeValue
    isLoadingTrack.value = true
    error.value = null

    try {
      await engine.appendQueueAndPlay(tracks, playIndex)
    } finally {
      if (seq === playRequestSeq) {
        isLoadingTrack.value = false
      }
    }
  }

  async function toggleTrack(track: PlaybackTrack) {
    initialize()
    if (!engine) return

    if (currentTrack.value?.id === track.id) {
      if (isPlaying.value) {
        engine.pause()
        persistSession()
      } else {
        await engine.resume()
      }
      return
    }

    userInitiatedPlayback = true
    currentTime.value = 0
    resetFailureGuard()
    try {
      await engine.play(track)
    } catch (err: unknown) {
      const message = getErrorMessage(err, 'Could not play track')
      error.value = message
      isPlaying.value = false
      isBuffering.value = false
      currentTrack.value = null
      consecutiveFailures++
      if (consecutiveFailures >= maxConsecutiveFailures) {
        playbackStopped = true
        engine?.stop()
      }
    }
  }

  async function resume() {
    if (!engine) return

    error.value = null

    try {
      await engine.resume()
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'Could not resume playback')
    }
  }

  function pause() {
    engine?.pause()
  }

  function stop() {
    engine?.stop()
    currentTime.value = 0
  }

  function seek(seconds: number) {
    engine?.seek(seconds)
    currentTime.value = seconds
  }

  function seekPercent(percent: number) {
    if (!duration.value) return
    const safePercent = Math.max(0, Math.min(100, percent))
    seek((safePercent / 100) * duration.value)
  }

  function setVolume(value: number) {
    volume.value = value
    muted.value = false
    localStorage.setItem('player-volume', String(value))
    localStorage.setItem('player-muted', 'false')
    engine?.setVolume(value)
  }

  function toggleMute() {
    muted.value = !muted.value
    localStorage.setItem('player-muted', String(muted.value))
    engine?.toggleMute()
  }

  async function playNext() {
    initialize()
    if (!engine) return

    shuffleMode.value = engine.shuffleModeValue
    repeatMode.value = engine.repeatModeValue

    await engine.next()
  }

  async function playPrevious() {
    initialize()
    if (!engine) return

    shuffleMode.value = engine.shuffleModeValue
    repeatMode.value = engine.repeatModeValue

    await engine.previous()
  }

  function setShuffleMode(mode: ShuffleMode) {
    engine?.setShuffleMode(mode)
    shuffleMode.value = mode
  }

  function toggleShuffle() {
    engine?.toggleShuffle()
    if (engine) shuffleMode.value = engine.shuffleModeValue
  }

  function setRepeatMode(mode: RepeatMode) {
    if (engine) {
      let guard = 0
      while (engine.repeatModeValue !== mode && guard < 4) {
        engine.toggleRepeat()
        guard++
      }
    }
    repeatMode.value = mode
  }

  function toggleRepeat() {
    engine?.toggleRepeat()
    if (engine) repeatMode.value = engine.repeatModeValue
  }

  function setPlaybackRate(rate: number) {
    playbackRate.value = rate
    engine?.setPlaybackRate(rate)
  }

  function updateQueue(newQueue: PlaybackTrack[]) {
    queue.value = newQueue
    engine?.updateQueue(newQueue)
    if (engine) shuffleMode.value = engine.shuffleModeValue
  }

  function addToQueue(track: PlaybackTrack) {
    queueManager.addToQueue(track)
    queue.value = queueManager.all()
    engine?.updateQueue(queue.value)
  }

  function playNextInQueue(track: PlaybackTrack) {
    queueManager.playNext(track)
    queue.value = queueManager.all()
    engine?.updateQueue(queue.value)
  }

  function setAutoplayEnabled(enabled: boolean) {
    autoplayEnabled.value = enabled
    try {
      localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(enabled))
    } catch {
      // ignore storage errors
    }
    engine?.setAutoplay?.(enabled)
  }

  function setCrossfadeDuration(seconds: number) {
    crossfadeDuration.value = Math.max(0, seconds)
    engine?.setCrossfadeDuration(crossfadeDuration.value)
  }

  function setSleepTimer(minutes: number) {
    clearSleepTimer()
    sleepTimerMinutes.value = minutes
    sleepTimerId = setTimeout(() => {
      pause()
      sleepTimerMinutes.value = 0
    }, minutes * 60 * 1000)
  }

  function clearSleepTimer() {
    if (sleepTimerId !== null) {
      clearTimeout(sleepTimerId)
      sleepTimerId = null
    }
    sleepTimerMinutes.value = 0
  }

  return {
    $reset,
    addToQueue,

    appendQueueAndPlay,
    audioQuality,
    autoplayEnabled,
    autoplayTrackIds,
    clearSleepTimer,

    crossfadeDuration,
    currentTime,
    currentTrack,

    duration,
    error,

    hasNext,
    hasPrevious,
    initialize,
    isBuffering,
    isLoadingTrack,
    isPlaying,

    muted,

    nextUpTrack,
    pause,
    persistSession,
    playbackRate,

    playNext,
    playNextInQueue,
    playPrevious,
    playTrack,
    playTrackById,
    progressPercent,
    queue,
    registerBeforeUnload,
    remainingShuffledQueue,
    repeatMode,
    restorePersistedQueue,
    restoreSession,
    resume,
    retryCurrentTrack,
    seek,
    seekPercent,
    setAutoplayEnabled,
    setCrossfadeDuration,
    setPlaybackRate,
    setQueueAndPlay,
    setRepeatMode,
    setShuffleMode,
    setSleepTimer,
    setVolume,
    shuffleMode,
    sleepTimerMinutes,
    stop,
    toggleMute,
    toggleRepeat,
    toggleShuffle,
    toggleTrack,
    unregisterBeforeUnload,
    updateQueue,
    volume,
  }
})
