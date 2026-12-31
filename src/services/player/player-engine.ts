import type { PlaybackTrack } from '@/services/api/player'

import {
  hasOfflineTrackSync,
  resolveOfflineAudioUrl,
  warmOfflineTrackIndex,
} from '@/services/offline/downloadManager'
import { isFreshPresignedUrl, isPresignedUrl } from '@/utils/coverFallback'

import { AudioEngine, audioEngine } from './audio-engine'
import {
  setMediaSessionPlaybackState,
  updateMediaSession,
  updateMediaSessionPositionState,
} from './media-session'
import { PreloadManager, preloadManager } from './preload-manager'
import { QueueManager, queueManager } from './queue-manager'

export interface PlayerEngineProviders {
  fetchRandomTracks?: (limit: number, exclude?: string[]) => Promise<PlaybackTrack[]>
  fetchSimilarTracks?: (trackId: string, limit: number, exclude?: string[]) => Promise<PlaybackTrack[]>
  fetchTrack?: (id: string) => Promise<PlaybackTrack>
  onPlayHistory?: (trackId: string, duration: number) => void
}
export interface PlayerEngineTimeupdate {
  currentTime: number
  duration: number
}

export type RepeatMode = 'all' | 'off' | 'one'

export type ShuffleMode = 'catalog' | 'off' | 'queue' | 'similar'

type EventName = keyof EventPayloads

type EventPayloads = {
  autoplaytrack: string
  buffering: boolean
  error: string
  playstate: 'paused' | 'playing' | 'stopped'
  queuechange: PlaybackTrack[]
  timeupdate: PlayerEngineTimeupdate
  trackchange: null | PlaybackTrack
}
type Listener<K extends EventName> = (payload: EventPayloads[K]) => void

export class PlayerEngine {
  get autoplayValue(): boolean {
    return this.autoplayEnabled
  }
  get currentTime(): number {
    return this.audio.currentTime
  }
  get currentTrack(): null | PlaybackTrack {
    return this._currentTrack
  }
  get duration(): number {
    return this.audio.duration
  }
  get isPlaying(): boolean {
    return !this.audio.paused
  }

  get muted(): boolean {
    return this.audio.element.muted
  }
  get queueAll(): PlaybackTrack[] {
    return this.queue.all()
  }
  get repeatModeValue(): RepeatMode {
    return this.repeatMode
  }
  get shuffleModeValue(): ShuffleMode {
    return this.shuffleMode
  }
  get volume(): number {
    return this.audio.element.volume
  }

  private _currentTrack: null | PlaybackTrack = null

  private audio: AudioEngine
  private autoplayEnabled = true
  private crossfadeDuration = 0

  private listeners = new Map<EventName, Set<Listener<any>>>()

  private playGen = 0

  private preload: PreloadManager

  private preloadTimer: null | ReturnType<typeof setTimeout> = null

  private providers: PlayerEngineProviders

  private queue: QueueManager

  private catalogBuffer: PlaybackTrack[] = []

  private playHistory: PlaybackTrack[] = []

  private recentlyPlayedIds: string[] = this.loadPlayedBag()

  private repeatMode: RepeatMode = 'off'

  private shuffleMode: ShuffleMode = 'off'

  private shuffleOrder: number[] = []

  private shufflePosition = -1

  private unsubs: (() => void)[] = []

  constructor(
    audio?: AudioEngine,
    queue?: QueueManager,
    preload?: PreloadManager,
    providers?: PlayerEngineProviders,
  ) {
    this.audio = audio ?? audioEngine
    this.queue = queue ?? queueManager
    this.preload = preload ?? preloadManager
    this.providers = providers ?? {}

    this.bindAudioEvents()
  }

  /**
   * Append tracks to the end of the existing queue and optionally play a specific track.
   * If no track is currently playing, starts playing the first appended track.
   * Does NOT replace the existing queue.
   */
  async appendQueueAndPlay(tracks: PlaybackTrack[], playIndex?: number) {
    if (!tracks.length) return

    // Add all tracks to the end of the queue
    for (const track of tracks) {
      this.queue.addToQueue(track)
    }
    this.emit('queuechange', this.queue.all())

    if (this.shuffleMode === 'queue') {
      if (this.shuffleOrder.length === 0) {
        this.buildShuffleOrder()
      } else {
        const startIdx = this.queue.all().length - tracks.length
        const newIndices = tracks.map((_, i) => startIdx + i)
        for (let i = newIndices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[newIndices[i], newIndices[j]] = [newIndices[j]!, newIndices[i]!]
        }
        const before = this.shuffleOrder.slice(0, this.shufflePosition + 1)
        const after = [...this.shuffleOrder.slice(this.shufflePosition + 1), ...newIndices]
        this.shuffleOrder = [...before, ...after]
      }
    }

    // If nothing is playing, start from the first appended track
    if (!this._currentTrack) {
      const startIdx = playIndex ?? 0
      const track = tracks[startIdx] ?? tracks[0]
      if (track) {
        await this.doPlay(track)
      }
    }
  }

  destroy() {
    if (this.preloadTimer) {
      clearTimeout(this.preloadTimer)
      this.preloadTimer = null
    }
    this.unsubs.forEach((fn) => fn())
    this.unsubs = []
    this.listeners.clear()
    this.audio.stop()
  }

  getAnalyserNode() {
    return this.audio.getAnalyserNode()
  }

  /**
   * Returns the remaining queue items in the playback order they'll be played.
   * For 'queue' shuffle mode, this orders items by the internal shuffle order
   * starting from the current position (excluding the currently playing track).
   * For other modes ('off', 'catalog', 'similar'), returns the raw queue.
   *
   * Always returns a **new array** for proper Vue reactivity.
   */
  getRemainingShuffledQueue(): PlaybackTrack[] {
    if (this.shuffleMode !== 'queue') return [...this.queue.all()]
    const q = this.queue.all()
    // Start from current position + 1 (skip the playing track)
    const remaining = this.shuffleOrder.slice(Math.max(0, this.shufflePosition + 1))
    return remaining.map((i) => q[i]).filter(Boolean) as PlaybackTrack[]
  }

  async next() {
    if (this.shuffleMode === 'queue') {
      await this.nextShuffleQueue()
      return
    }

    if (this.shuffleMode === 'catalog') {
      await this.nextCatalog()
      return
    }

    if (this.shuffleMode === 'similar') {
      await this.nextSimilar()
      return
    }

    await this.nextSequential()
  }

  on<K extends EventName>(event: K, listener: Listener<K>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(listener)
    return () => {
      this.listeners.get(event)?.delete(listener)
    }
  }

  pause() {
    this.audio.pause()
  }

  /**
   * Peek at the next track that will play, without advancing.
   * Respects shuffle mode: 'queue' → peek into shuffleOrder,
   * 'catalog'/'similar' → null (can't predict API call).
   */
  peekNextTrack(): null | PlaybackTrack {
    if (this.shuffleMode === 'queue') {
      return this.peekShuffleQueue()
    }
    // catalog/similar fetch from an API — we can't predict
    if (this.shuffleMode === 'catalog' || this.shuffleMode === 'similar') {
      return null
    }
    return this.queue.getNext()
  }

  async play(track: PlaybackTrack) {
    const gen = ++this.playGen
    await this.doPlay(track, gen)
  }

  async playById(id: string) {
    if (!this.providers.fetchTrack) {
      const msg = 'Cannot fetch track: no provider configured'
      console.error('[player-engine] playById error', msg)
      this.emit('error', msg)
      return
    }

    const gen = ++this.playGen

    this.emit('buffering', true)

    try {
      const track = await this.providers.fetchTrack(id)
      if (gen !== this.playGen) return
      await this.doPlay(track, gen)
    } catch (err: any) {
      if (gen !== this.playGen) return
      const message = err instanceof Error ? err.message : String(err)
      console.error('[player-engine] playById error', { error: message, id })
      this.emit('error', message || 'Could not load track')
    } finally {
      if (gen === this.playGen) {
        this.emit('buffering', false)
      }
    }
  }

  async previous() {
    if (this.audio.currentTime > 4) {
      this.audio.seek(0)
      return
    }

    if (this.shuffleMode === 'queue') {
      await this.prevShuffleQueue()
      return
    }

    if (this.shuffleMode === 'catalog') {
      await this.prevCatalog()
      return
    }

    if (this.shuffleMode === 'similar') {
      await this.prevSimilar()
      return
    }

    await this.prevSequential()
  }

  async resume() {
    try {
      await this.audio.play()
    } catch {
      if (this.currentTrack) {
        await this.doPlay(this.currentTrack)
      }
    }
  }

  seek(seconds: number) {
    this.audio.seek(seconds)
  }

  setAutoplay(enabled: boolean) {
    this.autoplayEnabled = enabled
  }

  setCrossfadeDuration(seconds: number) {
    this.crossfadeDuration = Math.max(0, seconds)
    this.audio.setCrossfadeDuration(seconds)
  }

  setPlaybackRate(rate: number) {
    this.audio.setPlaybackRate(rate)
  }

  async setQueueAndPlay(tracks: PlaybackTrack[], startIndex = 0) {
    if (!tracks.length) return

    this.queue.setQueue(tracks, startIndex)
    this.emit('queuechange', this.queue.all())

    if (this.shuffleMode === 'queue') {
      this.buildShuffleOrder()
    }

    const track = tracks[startIndex]
    if (track) {
      await this.doPlay(track)
    }
  }

  setShuffleMode(mode: ShuffleMode) {
    this.shuffleMode = mode
    this.shuffleOrder = []
    this.shufflePosition = -1
    if (mode === 'queue') {
      this.buildShuffleOrder()
    }
    this.emit('queuechange', this.queue.all())
  }

  setVolume(value: number) {
    this.audio.setVolume(value)
  }

  stop() {
    this.audio.stop()
    this.setCurrentTrack(null)
    this.emit('playstate', 'stopped')
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.element.muted)
  }

  toggleRepeat() {
    if (this.repeatMode === 'off') this.repeatMode = 'all'
    else if (this.repeatMode === 'all') this.repeatMode = 'one'
    else this.repeatMode = 'off'
  }

  toggleShuffle() {
    const modes: ShuffleMode[] = ['off', 'queue', 'catalog', 'similar']
    const idx = modes.indexOf(this.shuffleMode)
    this.setShuffleMode(modes[(idx + 1) % modes.length]!)
  }

  updateQueue(newQueue: PlaybackTrack[]) {
    this.queue.replaceAll(newQueue)
    this.emit('queuechange', this.queue.all())
    if (this.shuffleMode === 'queue') {
      this.buildShuffleOrder()
    }
  }

  private bindAudioEvents() {
    this.unsubs.push(
      this.audio.on('play', () => {
        setMediaSessionPlaybackState('playing')
        if (this.currentTrack) {
          updateMediaSession(this.currentTrack, {
            next: () => this.next(),
            pause: () => this.pause(),
            play: () => this.resume(),
            previous: () => this.previous(),
            seek: (t) => this.seek(t),
          })
        }
        this.emit('playstate', 'playing')
      }),
    )

    this.unsubs.push(
      this.audio.on('pause', () => {
        setMediaSessionPlaybackState('paused')
        this.emit('playstate', 'paused')
      }),
    )

    this.unsubs.push(
      this.audio.on('waiting', () => {
        this.emit('buffering', true)
      }),
    )

    this.unsubs.push(
      this.audio.on('playing', () => {
        this.emit('buffering', false)
      }),
    )

    this.unsubs.push(
      this.audio.on('canplay', () => {
        this.emit('buffering', false)
      }),
    )

    let lastMediaSessionPosUpdate = 0
    this.unsubs.push(
      this.audio.on('timeupdate', (payload) => {
        this.emit('timeupdate', {
          currentTime: payload.currentTime,
          duration: payload.duration,
        })
        const now = Date.now()
        if (now - lastMediaSessionPosUpdate >= 1000) {
          lastMediaSessionPosUpdate = now
          updateMediaSessionPositionState(
            payload.duration,
            payload.currentTime,
            this.audio.element.playbackRate,
          )
        }
      }),
    )

    this.unsubs.push(
      this.audio.on('durationchange', (payload) => {
        if (payload.duration) {
          this.emit('timeupdate', {
            currentTime: this.audio.currentTime,
            duration: payload.duration,
          })
        }
      }),
    )

    this.unsubs.push(
      this.audio.on('ended', async () => {
        if (this.repeatMode === 'one') {
          this.audio.seek(0)
          await this.audio.play()
          return
        }
        await this.next()
      }),
    )

    this.unsubs.push(
      this.audio.on('error', async (err) => {
        const message = err.message || 'Playback failed'
        setMediaSessionPlaybackState('none')
        this.emit('error', message)
        this.emit('playstate', 'paused')
        // NOTE: Do NOT auto-advance the queue here. The store's error
        // handler owns the skip-or-stop decision so it can count consecutive
        // failures and halt playback when the backend is unreachable.
        // If we call next() here the store loses control and we get an
        // infinite retry loop when every track in the queue is broken.
      }),
    )
  }

  private buildShuffleOrder() {
    const q = this.queue.all()
    const currentId = this._currentTrack?.id
    const indices = q
      .map((_, i) => i)
      .filter((i) => !currentId || q[i]?.id !== currentId)
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[indices[i]!, indices[j]!] = [indices[j]!, indices[i]!]
    }
    this.shuffleOrder = indices
    this.shufflePosition = -1
  }

  private async doPlay(track: PlaybackTrack, gen = ++this.playGen) {
    if (gen !== this.playGen) return

    if (this.preloadTimer) {
      clearTimeout(this.preloadTimer)
      this.preloadTimer = null
    }

    this.emit('buffering', true)

    const shouldFade = this.crossfadeDuration > 0 && !this.audio.paused
    const fadeOutSec = this.crossfadeDuration
    const fadeInSec = this.crossfadeDuration

    this.setCurrentTrack({
      ...track,
      coverUrl: track.coverUrl ?? undefined,
    })

    this.recordPlayed(track.id)
    this.queue.setCurrent(track)
    this.emit('queuechange', this.queue.all())

    const mediaHandlers = {
      next: () => this.next(),
      pause: () => this.pause(),
      play: () => this.resume(),
      previous: () => this.previous(),
      seek: (t: number) => this.seek(t),
      seekBy: (delta: number) => this.seek(this.currentTime + delta),
    }

    updateMediaSession(track, mediaHandlers)

    // Fast-path offline check: never block online click-to-audio on a cold IndexedDB open.
    // Warm the key-only index in the background, and only await IDB synchronously when
    // the track is known to be downloaded or the device is offline.
    const offlineHit = hasOfflineTrackSync(track.id)
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false
    let offlineUrl: null | string = null
    if (offlineHit === true || (offlineHit === null && isOffline)) {
      offlineUrl = await resolveOfflineAudioUrl(track.id)
      if (gen !== this.playGen) return
    } else if (offlineHit === null) {
      void warmOfflineTrackIndex()
    }

    if (offlineUrl) {
      if (shouldFade) {
        await this.audio.fadeOut(fadeOutSec)
        if (gen !== this.playGen) return
      }
      await this.audio.play(offlineUrl)
      if (gen !== this.playGen) return
      this.emit('buffering', false)
      if (shouldFade) {
        void this.audio.fadeIn(fadeInSec)
      }
      this.providers.onPlayHistory?.(track.id, track.durationSeconds ?? 0)
      return
    }

    const rawStream = track.streamUrl?.trim() ?? ''
    const hasExpiredPresign = rawStream !== '' && isPresignedUrl(rawStream) && !isFreshPresignedUrl(rawStream)
    if (!rawStream || hasExpiredPresign) {
      if (this.providers.fetchTrack) {
        try {
          const fresh = await this.providers.fetchTrack(track.id)
          if (gen !== this.playGen) return
          if (fresh?.streamUrl && fresh.streamUrl.trim() !== '') {
            track = { ...track, ...fresh }
            this.setCurrentTrack({
              ...track,
              coverUrl: track.coverUrl ?? undefined,
            })
            updateMediaSession(track, mediaHandlers)
          }
        } catch {
          // Fall through to error check below
        }
      }
    }

    if (gen !== this.playGen) return

    if (!track.streamUrl || track.streamUrl.trim() === '') {
      const msg = 'فایل صوتی این آهنگ در دسترس نیست'
      console.error('[player-engine] doPlay error', msg)
      this.emit('buffering', false)
      this.emit('error', msg)
      throw new Error(msg)
    }

    // Only fade when crossfade is explicitly configured; default crossfade=0
    // starts the new stream immediately with zero dead-air blocking.
    if (shouldFade) {
      await this.audio.fadeOut(fadeOutSec)
      if (gen !== this.playGen) return
    }

    await this.audio.play(track.streamUrl)
    if (gen !== this.playGen) return

    this.emit('buffering', false)

    if (shouldFade) {
      void this.audio.fadeIn(fadeInSec)
    }

    this.providers.onPlayHistory?.(track.id, track.durationSeconds ?? 0)
    this.scheduleNextTrackPreload(gen)
  }

  private emit<K extends EventName>(event: K, payload: EventPayloads[K]) {
    this.listeners.get(event)?.forEach((listener) => {
      listener(payload)
    })
  }

  private async nextCatalog() {
    if (!this.providers.fetchRandomTracks) return
    const currentId = this._currentTrack?.id
    if (this._currentTrack) this.pushPlayHistory(this._currentTrack)

    try {
      // Remove any already-played/current track from the buffered bag.
      const recentSet = new Set(this.recentlyPlayedIds)
      this.catalogBuffer = this.catalogBuffer.filter(
        (t) => t.id !== currentId && !recentSet.has(t.id),
      )

      // Refill buffer with a full 30-track uniform batch when running low.
      if (this.catalogBuffer.length < 5) {
        const exclude = currentId
          ? [currentId, ...this.recentlyPlayedIds.filter((id) => id !== currentId)].slice(0, 250)
          : this.recentlyPlayedIds.slice(0, 250)
        const batch = (await this.providers.fetchRandomTracks(30, exclude)) || []
        const seen = new Set(this.catalogBuffer.map((t) => t.id))
        for (const t of batch) {
          if (t.id !== currentId && !seen.has(t.id)) {
            seen.add(t.id)
            this.catalogBuffer.push(t)
          }
        }
      }

      const pick = this.catalogBuffer.shift() ?? null
      if (pick) {
        this.queue.playNext(pick)
        await this.doPlay(pick)
        return
      }
    } catch {
      /* fall through to sequential */
    }
    await this.nextSequential()
  }

  private async nextSequential() {
    const nextTrack = this.queue.next()

    if (!nextTrack) {
      if (this.repeatMode === 'all') {
        this.queue.setQueue(this.queue.all(), 0)
        const firstTrack = this.queue.getCurrent()
        if (firstTrack) {
          await this.doPlay(firstTrack)
          return
        }
      }
      if (this.autoplayEnabled && this.providers.fetchSimilarTracks && this._currentTrack) {
        await this.nextSimilar(true)
        return
      }
      this.audio.stop()
      return
    }

    await this.doPlay(nextTrack)
  }

  private async nextShuffleQueue() {
    const q = this.queue.all()
    this.shufflePosition++

    const currentId = this._currentTrack?.id
    while (this.shufflePosition < this.shuffleOrder.length) {
      const nextRealIdx = this.shuffleOrder[this.shufflePosition]!
      const candidate = q[nextRealIdx]
      if (candidate && candidate.id !== currentId) break
      this.shufflePosition++
    }

    if (this.shufflePosition < this.shuffleOrder.length) {
      const nextRealIdx: number = this.shuffleOrder[this.shufflePosition]!
      const nextTrack = q[nextRealIdx]
      if (nextTrack) {
        await this.doPlay(nextTrack)
        return
      }
    }

    if (this.repeatMode === 'all') {
      this.buildShuffleOrder()
      if (this.shuffleOrder.length > 0) {
        this.shufflePosition = 0
        const nextRealIdx = this.shuffleOrder[0]!
        const nextTrack = q[nextRealIdx]
        if (nextTrack) {
          await this.doPlay(nextTrack)
          return
        }
      }
    }

    this.audio.stop()
  }

  private async nextSimilar(fromAutoplay = false) {
    if (!this.providers.fetchSimilarTracks || !this._currentTrack) {
      this.audio.stop()
      return
    }
    if (!fromAutoplay) this.pushPlayHistory(this._currentTrack)
    try {
      const exclude = [
        this._currentTrack.id,
        ...this.recentlyPlayedIds.filter((id) => id !== this._currentTrack!.id),
      ].slice(0, 200)
      const similar = await this.providers.fetchSimilarTracks(this._currentTrack.id, 20, exclude)
      const pick = this.pickUnplayedTrack(similar || [])
      if (pick) {
        if (fromAutoplay) {
          this.queue.addToQueue(pick)
          this.emit('autoplaytrack', pick.id)
        } else {
          this.queue.playNext(pick)
        }
        await this.doPlay(pick)
        return
      }
    } catch {
      /* fall through */
    }
    if (fromAutoplay) {
      this.audio.stop()
      return
    }
    await this.nextSequential()
  }

  private peekShuffleQueue(): null | PlaybackTrack {
    const q = this.queue.all()
    if (this.shuffleOrder.length === 0) return null

    let pos = this.shufflePosition + 1
    const currentId = this._currentTrack?.id

    while (pos < this.shuffleOrder.length) {
      const realIdx = this.shuffleOrder[pos]!
      const candidate = q[realIdx]
      if (candidate && candidate.id !== currentId) return candidate
      pos++
    }

    // Wrap around if repeat-all is on
    if (this.repeatMode === 'all' && this.shuffleOrder.length > 0) {
      pos = 0
      while (pos < this.shuffleOrder.length) {
        const realIdx = this.shuffleOrder[pos]!
        const candidate = q[realIdx]
        if (candidate && candidate.id !== currentId) return candidate
        pos++
      }
    }

    return null
  }

  private pickUnplayedTrack(candidates: PlaybackTrack[]): null | PlaybackTrack {
    if (!candidates.length) return null
    const currentId = this._currentTrack?.id
    const recentSet = new Set(this.recentlyPlayedIds)
    const fresh = candidates.filter((t) => t.id !== currentId && !recentSet.has(t.id))
    const pool =
      fresh.length > 0
        ? fresh
        : candidates.filter((t) => t.id !== currentId)
    const finalPool = pool.length > 0 ? pool : candidates
    return finalPool[Math.floor(Math.random() * finalPool.length)] ?? null
  }

  private pushPlayHistory(track: PlaybackTrack) {
    if (!track.id) return
    this.playHistory = [...this.playHistory.filter((t) => t.id !== track.id), track].slice(-50)
  }

  private async prevCatalog() {
    const prev = this.playHistory.pop()
    if (prev) {
      this.queue.setCurrent(prev)
      await this.doPlay(prev)
      return
    }
    this.audio.seek(0)
  }

  private async prevSequential() {
    const previousTrack = this.queue.previous()
    if (!previousTrack) {
      this.audio.seek(0)
      return
    }
    await this.doPlay(previousTrack)
  }

  private async prevShuffleQueue() {
    this.shufflePosition--
    if (this.shufflePosition < 0 && this.repeatMode === 'all') {
      this.shufflePosition = this.shuffleOrder.length - 1
    }
    if (this.shufflePosition >= 0) {
      const q = this.queue.all()
      const prevRealIdx = this.shuffleOrder[this.shufflePosition]!
      const prevTrack = q[prevRealIdx]
      if (prevTrack) {
        this.queue.setCurrent(prevTrack)
        await this.doPlay(prevTrack)
        return
      }
    }
    this.audio.seek(0)
  }

  private async prevSimilar() {
    const prev = this.playHistory.pop()
    if (prev) {
      this.queue.setCurrent(prev)
      await this.doPlay(prev)
      return
    }
    this.audio.seek(0)
  }

  private loadPlayedBag(): string[] {
    if (typeof localStorage === 'undefined') return []
    try {
      const raw = localStorage.getItem('muse-played-bag')
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 250) : []
    } catch {
      return []
    }
  }

  private recordPlayed(trackId: string) {
    this.recentlyPlayedIds = [
      trackId,
      ...this.recentlyPlayedIds.filter((id) => id !== trackId),
    ].slice(0, 250)
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('muse-played-bag', JSON.stringify(this.recentlyPlayedIds))
      } catch {
        /* ignore quota errors */
      }
    }
  }

  private scheduleNextTrackPreload(gen: number) {
    const saveData =
      typeof navigator !== 'undefined' &&
      Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)
    if (saveData) return

    const nextTrack = this.peekNextTrack()
    if (!nextTrack) return

    // Delay prefetch slightly so the active track gets full startup bandwidth
    // and rapid track-skipping never triggers a storm of unused preloads.
    this.preloadTimer = setTimeout(() => {
      this.preloadTimer = null
      if (gen !== this.playGen) return

      const candidate = nextTrack.streamUrl?.trim() ?? ''
      const candidateUsable =
        candidate !== '' && (!isPresignedUrl(candidate) || isFreshPresignedUrl(candidate))

      if (candidateUsable) {
        this.preload.preload(candidate, this.audio.usesCors)
        return
      }

      if (this.providers.fetchTrack) {
        this.providers
          .fetchTrack(nextTrack.id)
          .then((fresh) => {
            if (gen !== this.playGen) return
            if (fresh?.streamUrl && fresh.streamUrl.trim() !== '') {
              this.preload.preload(fresh.streamUrl, this.audio.usesCors)
            }
          })
          .catch(() => {
            // Prefetch is best-effort
          })
      }
    }, 150)
  }

  private setCurrentTrack(track: null | PlaybackTrack) {
    this._currentTrack = track
    this.emit('trackchange', track)
  }
}
