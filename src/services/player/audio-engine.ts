export type AudioQuality = 'auto' | 'high' | 'lossless' | 'low' | 'medium'

export type VolumeChangePayload = {
  muted: boolean
  volume: number
}

type AudioEngineEventMap = {
  canplay: void
  durationchange: {
    duration: number
  }
  ended: void
  error: Error
  loadedmetadata: void
  pause: void
  play: void
  playing: void
  timeupdate: {
    currentTime: number
    duration: number
  }
  volumechange: VolumeChangePayload
  waiting: void
}
type AudioEngineEventName = keyof AudioEngineEventMap

type AudioEngineListener<K extends AudioEngineEventName> = (payload: AudioEngineEventMap[K]) => void

type NativeEventName =
  | 'canplay'
  | 'canplaythrough'
  | 'durationchange'
  | 'ended'
  | 'error'
  | 'loadedmetadata'
  | 'pause'
  | 'play'
  | 'playing'
  | 'stalled'
  | 'volumechange'
  | 'waiting'

class AudioEngine {
  get currentTime() {
    return this.audio.currentTime || 0
  }
  get duration() {
    return Number.isFinite(this.audio.duration) ? this.audio.duration : 0
  }
  get element() {
    return this.audio
  }
  get paused() {
    return this.audio.paused
  }
  get src() {
    return this.audio.src
  }
  get usesCors() {
    return this.corsEnabled
  }
  private analyser: AnalyserNode | null = null
  private animationFrameId: null | number = null
  private audio: HTMLAudioElement
  private audioContext: AudioContext | null = null
  private corsEnabled = false
  private crossfadeDuration = 0
  private disposed = false
  private fadeTimer: null | ReturnType<typeof setTimeout> = null

  private gainNode: GainNode | null = null

  private lastProgressEmit = 0

  private listeners: { [K in AudioEngineEventName]?: Set<AudioEngineListener<K>> } = {} as {
    [K in AudioEngineEventName]?: Set<AudioEngineListener<K>>
  }

  private nativeHandlers = new Map<NativeEventName, EventListener>()

  private sourceNode: MediaElementAudioSourceNode | null = null

  constructor() {
    this.audio = new Audio()
    this.audio.preload = 'auto'
    // Do NOT force crossOrigin='anonymous' by default: presigned S3/R2/Arvan URLs
    // without CORS headers fail the first request and trigger a slow retry round-trip.
    // CORS is only opted into when a Web Audio AnalyserNode consumer explicitly requests it.

    this.bindNativeEvents()
  }

  /** Remove all native event listeners and custom listeners, then stop playback. */
  dispose() {
    if (this.disposed) return
    this.disposed = true

    this.stop()
    this.stopProgressLoop()
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer)
      this.fadeTimer = null
    }

    // Remove all native event listeners
    for (const [event, handler] of this.nativeHandlers) {
      this.audio.removeEventListener(event, handler)
    }
    this.nativeHandlers.clear()

    // Clear all custom listeners
    this.listeners = {} as { [K in AudioEngineEventName]?: Set<AudioEngineListener<K>> }

    // Clean up AudioContext
    if (this.audioContext) {
      this.audioContext.close().catch(() => {})
      this.audioContext = null
      this.analyser = null
      this.sourceNode = null
    }
  }

  /** Fade in from 0 to 1 over given duration. */
  async fadeIn(duration?: number) {
    const dur = duration ?? (this.crossfadeDuration || 0.3)
    // Reset gain to 0 before fading in
    if (this.gainNode) this.gainNode.gain.value = 0
    await this.fadeTo(1, dur)
  }

  /** Quick fade out (uses crossfadeDuration or 300ms default). */
  async fadeOut(duration?: number) {
    const dur = duration ?? (this.crossfadeDuration || 0.3)
    await this.fadeTo(0, dur)
  }

  /**
   * Fade the current audio from its current gain to target gain over `duration` seconds.
   * Only uses Web Audio GainNode when an AudioContext is already active so normal
   * playback never calls createMediaElementSource() (which silences non-CORS S3 streams).
   */
  fadeTo(targetGain: number, duration: number): Promise<void> {
    if (!this.gainNode || !this.audioContext || duration <= 0) {
      if (this.gainNode) this.gainNode.gain.value = targetGain
      return Promise.resolve()
    }

    return new Promise((resolve) => {
      const ctx = this.audioContext
      const gain = this.gainNode
      if (!ctx || !gain) {
        resolve()
        return
      }

      const currentTime = ctx.currentTime
      gain.gain.cancelScheduledValues(currentTime)
      gain.gain.setValueAtTime(gain.gain.value, currentTime)
      gain.gain.linearRampToValueAtTime(targetGain, currentTime + duration)

      // Cancel any previous pending fade timer before scheduling a new one.
      if (this.fadeTimer) {
        clearTimeout(this.fadeTimer)
        this.fadeTimer = null
      }
      this.fadeTimer = setTimeout(() => {
        this.fadeTimer = null
        resolve()
      }, duration * 1000)
    })
  }

  getAnalyserNode(): AnalyserNode | null {
    try {
      this.corsEnabled = true
      this.ensureAudioContext()
    } catch {
      return null
    }
    return this.analyser
  }

  async load(src: string, useCors = this.corsEnabled) {
    const resolvedSrc = this.resolveUrl(src)
    const currentHasCors = Boolean(this.audio.crossOrigin)
    if (this.audio.src === resolvedSrc && currentHasCors === useCors && !this.audio.error) {
      return
    }

    const sameSrc = this.audio.src === resolvedSrc
    this.audio.pause()
    if (useCors) {
      this.audio.crossOrigin = 'anonymous'
    } else {
      this.audio.removeAttribute('crossorigin')
    }
    this.audio.src = src
    // Setting a new `src` already triggers HTMLMediaElement resource selection;
    // only call load() explicitly when reloading the same URL (e.g. CORS toggle or error retry).
    if (sameSrc) {
      this.audio.load()
    }
  }

  on<K extends AudioEngineEventName>(event: K, listener: AudioEngineListener<K>) {
    const set = (this.listeners[event] ??= new Set() as any) as Set<AudioEngineListener<K>>
    set.add(listener)

    return () => {
      set.delete(listener)
    }
  }

  pause() {
    this.audio.pause()
  }

  async play(src?: string) {
    const targetSrc = src || this.audio.src
    if (src) {
      const resolvedSrc = this.resolveUrl(src)
      if (this.audio.src !== resolvedSrc || this.audio.error) {
        await this.load(src, this.corsEnabled)
      }
    }

    try {
      await this.audio.play()
      if (this.audio.readyState >= 3) {
        this.emit('canplay', undefined)
      }
    } catch (err) {
      const errName = err instanceof Error ? err.name : ''
      // Classic browser first-play failure: if CORS mode was explicitly enabled and
      // a track's S3/CDN redirect lacks CORS headers, retry once without crossOrigin.
      // Never trigger a CORS reload on AbortError (rapid track switch) or NotAllowedError (autoplay policy).
      if (
        targetSrc &&
        this.audio.crossOrigin &&
        errName !== 'AbortError' &&
        errName !== 'NotAllowedError'
      ) {
        try {
          await this.load(targetSrc, false)
          await this.audio.play()
          if (this.audio.readyState >= 3) {
            this.emit('canplay', undefined)
          }
          return
        } catch (retryErr) {
          err = retryErr
        }
      }

      const mediaError = this.audio.error
      if (mediaError) {
        console.error('[audio-engine] play failed', {
          errorCode: mediaError.code,
          errorMessage: mediaError.message,
          src: this.audio.src,
        })
      }
      // Emit error upstream instead of silently leaving playback stuck at 0:00.
      const errorObj =
        err instanceof Error
          ? err
          : new Error(mediaError?.message || 'خطا در پخش فایل صوتی')
      if (errorObj.name !== 'AbortError') {
        this.emit('error', errorObj)
      }
    }
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return

    this.audio.currentTime = Math.max(0, Math.min(seconds, this.duration || seconds))

    this.emit('timeupdate', {
      currentTime: this.currentTime,
      duration: this.duration,
    })
  }

  /** Set the crossfade duration in seconds (0 = disabled). */
  setCrossfadeDuration(seconds: number) {
    this.crossfadeDuration = Math.max(0, seconds)
  }

  setMuted(muted: boolean) {
    this.audio.muted = muted
  }

  setPlaybackRate(rate: number) {
    this.audio.playbackRate = rate
  }

  setVolume(volume: number) {
    this.audio.volume = Math.max(0, Math.min(1, volume))
  }

  stop() {
    this.audio.pause()
    this.audio.currentTime = 0
  }

  private bindNativeEvents() {
    const onPlay: EventListener = () => {
      this.startProgressLoop()
      this.emit('play', undefined)
    }
    this.nativeHandlers.set('play', onPlay)
    this.audio.addEventListener('play', onPlay)

    const onPause: EventListener = () => {
      this.stopProgressLoop()
      this.emit('pause', undefined)
    }
    this.nativeHandlers.set('pause', onPause)
    this.audio.addEventListener('pause', onPause)

    const onEnded: EventListener = () => {
      this.stopProgressLoop()
      this.emit('ended', undefined)
    }
    this.nativeHandlers.set('ended', onEnded)
    this.audio.addEventListener('ended', onEnded)

    const onWaiting: EventListener = () => {
      // Only surface buffering when the decoder is actually starved of future frames
      if (this.audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        this.emit('waiting', undefined)
      }
    }
    this.nativeHandlers.set('waiting', onWaiting)
    this.audio.addEventListener('waiting', onWaiting)

    const onStalled: EventListener = () => {
      // Browser fires 'stalled' on brief HTTP Range pauses even when plenty of audio is buffered.
      // Only flag buffering if we genuinely ran out of buffered data ahead.
      if (this.audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        this.emit('waiting', undefined)
      }
    }
    this.nativeHandlers.set('stalled', onStalled)
    this.audio.addEventListener('stalled', onStalled)

    const onPlaying: EventListener = () => {
      this.emit('playing', undefined)
    }
    this.nativeHandlers.set('playing', onPlaying)
    this.audio.addEventListener('playing', onPlaying)

    const onCanplay: EventListener = () => {
      this.emit('canplay', undefined)
    }
    this.nativeHandlers.set('canplay', onCanplay)
    this.audio.addEventListener('canplay', onCanplay)
    this.nativeHandlers.set('canplaythrough', onCanplay)
    this.audio.addEventListener('canplaythrough', onCanplay)

    const onLoadedmetadata: EventListener = () => {
      this.emit('loadedmetadata', undefined)
      this.emit('durationchange', {
        duration: this.duration,
      })
    }
    this.nativeHandlers.set('loadedmetadata', onLoadedmetadata)
    this.audio.addEventListener('loadedmetadata', onLoadedmetadata)

    const onDurationchange: EventListener = () => {
      this.emit('durationchange', {
        duration: this.duration,
      })
    }
    this.nativeHandlers.set('durationchange', onDurationchange)
    this.audio.addEventListener('durationchange', onDurationchange)

    const onVolumechange: EventListener = () => {
      this.emit('volumechange', {
        muted: this.audio.muted,
        volume: this.audio.volume,
      })
    }
    this.nativeHandlers.set('volumechange', onVolumechange)
    this.audio.addEventListener('volumechange', onVolumechange)

    const onError: EventListener = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        this.emit('error', new Error('اینترنت شما قطع است — اتصال را بررسی کنید'))
        return
      }
      const mediaError = this.audio.error
      let message = 'خطا در پخش صدا'
      if (mediaError) {
        switch (mediaError.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            message = 'پخش متوقف شد'
            break
          case MediaError.MEDIA_ERR_DECODE:
            message = 'فایل صوتی قابل رمزگشایی نیست'
            break
          case MediaError.MEDIA_ERR_NETWORK:
            message = 'خطای شبکه — اتصال اینترنت خود را بررسی کنید'
            break
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            message = 'فرمت صدا پشتیبانی نمی‌شود یا فایل در دسترس نیست'
            break
          default:
            break
        }
      }
      const error = new Error(message)
      this.emit('error', error)
    }
    this.nativeHandlers.set('error', onError)
    this.audio.addEventListener('error', onError)
  }

  private emit<K extends AudioEngineEventName>(event: K, payload: AudioEngineEventMap[K]) {
    ;(this.listeners[event] as Set<AudioEngineListener<K>> | undefined)?.forEach((listener) => {
      listener(payload)
    })
  }

  private ensureAudioContext() {
    if (this.audioContext) return
    this.audioContext = new (
      window.AudioContext ||
      (window as any as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    )()
    this.sourceNode = this.audioContext.createMediaElementSource(this.audio)
    this.analyser = this.audioContext.createAnalyser()
    this.analyser.fftSize = 256
    this.analyser.smoothingTimeConstant = 0.8
    this.gainNode = this.audioContext.createGain()
    this.gainNode.gain.value = 1
    this.sourceNode.connect(this.analyser)
    this.analyser.connect(this.gainNode)
    this.gainNode.connect(this.audioContext.destination)
  }

  private resolveUrl(src: string): string {
    if (typeof window === 'undefined') return src
    try {
      return new URL(src, window.location.href).href
    } catch {
      return src
    }
  }

  private startProgressLoop() {
    this.stopProgressLoop()

    // Use a 250ms timer instead of a continuous 60fps requestAnimationFrame loop
    // (cuts CPU/GPU wakeups by 15x on WebKitGTK/AppImage and mobile browsers).
    this.animationFrameId = window.setInterval(() => {
      const now = performance.now()
      if (now - this.lastProgressEmit >= 220) {
        this.lastProgressEmit = now
        this.emit('timeupdate', {
          currentTime: this.currentTime,
          duration: this.duration,
        })
      }
    }, 250)
  }

  private stopProgressLoop() {
    if (this.animationFrameId !== null) {
      window.clearInterval(this.animationFrameId)
      this.animationFrameId = null
    }
  }
}

export { AudioEngine }
export const audioEngine = new AudioEngine()
export type { AudioEngine as AudioEngineType }
