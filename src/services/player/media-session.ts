import type { PlaybackTrack } from '@/services/api/player'

import { updateDesktopWindowTitle } from '@/services/desktop/tauri-bridge'

let currentCoverProbeSeq = 0
let lastProbedCoverUrl = ''
let lastMetadataTrackKey = ''
let lastAndroidTitle = 'MUSE'
let lastAndroidArtist = 'در حال پخش'
let lastAndroidAlbum = ''
let lastAndroidCover = ''
let lastDurationMs = 0
let lastPositionMs = 0
let lastSentPositionMs = -1
let lastSentDurationMs = -1
let lastIsPlaying = false

interface MuseAndroidMediaBridge {
  clear?: () => void
  setLiked?: (liked: boolean) => void
  update?: (
    title: string,
    artist: string,
    album: string,
    coverUrl: string,
    durationMs: number,
    positionMs: number,
    isPlaying: boolean,
  ) => void
  updatePosition?: (durationMs: number, positionMs: number, isPlaying: boolean) => void
}

export function setMediaSessionLiked(liked: boolean) {
  try {
    getAndroidMediaBridge()?.setLiked?.(liked)
  } catch {
    // Ignore native bridge errors outside Android shell
  }
}

export function setMediaSessionPlaybackState(state: MediaSessionPlaybackState) {
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = state
    } catch {
      // Ignore unsupported browsers
    }
  }
  if (state === 'none') {
    lastIsPlaying = false
    try {
      getAndroidMediaBridge()?.clear?.()
    } catch {
      // Ignore native bridge errors
    }
  } else {
    syncAndroidNotification(state === 'playing')
  }
}

export function updateMediaSession(
  track: PlaybackTrack,
  handlers: {
    next?: () => void
    pause: () => void
    play: () => void
    previous?: () => void
    seek?: (time: number) => void
    seekBy?: (deltaSeconds: number) => void
  },
) {
  const absoluteCover = resolveArtworkUrl(track.coverUrl)

  lastAndroidTitle = track.title || 'MUSE'
  lastAndroidArtist = track.artistName || 'MUSE'
  lastAndroidAlbum = track.albumTitle || ''
  lastAndroidCover = absoluteCover
  if (typeof track.durationSeconds === 'number' && Number.isFinite(track.durationSeconds)) {
    lastDurationMs = Math.max(0, Math.round(track.durationSeconds * 1000))
  }
  lastPositionMs = 0

  // Update native desktop window title when running inside Tauri 2
  updateDesktopWindowTitle(track.title, track.artistName)

  // Register global action bridge for native Android MediaSession & Linux Tauri tray buttons.
  if (typeof window !== 'undefined') {
    ;(
      window as unknown as { __MUSE_MEDIA_ACTION__?: (action: string, seekMs?: number) => void }
    ).__MUSE_MEDIA_ACTION__ = (action: string, seekMs?: number) => {
      switch (action) {
        case 'like':
          window.dispatchEvent(new CustomEvent('muse:media-like'))
          break
        case 'next':
          handlers.next?.()
          break
        case 'pause':
          handlers.pause()
          break
        case 'play':
          handlers.play()
          break
        case 'previous':
          handlers.previous?.()
          break
        case 'seek':
          if (typeof seekMs === 'number' && seekMs >= 0) {
            handlers.seek?.(seekMs / 1000)
          }
          break
        case 'toggle':
          if (lastIsPlaying) handlers.pause()
          else handlers.play()
          break
      }
    }
  }

  syncAndroidNotification(lastIsPlaying)

  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return

  const trackKey = `${track.id}|${track.title || ''}|${track.artistName || ''}|${absoluteCover}`
  if (trackKey === lastMetadataTrackKey && navigator.mediaSession.metadata) {
    safeSetActionHandler('play', handlers.play)
    safeSetActionHandler('pause', handlers.pause)
    safeSetActionHandler('stop', handlers.pause)
    safeSetActionHandler('previoustrack', handlers.previous ?? null)
    safeSetActionHandler('nexttrack', handlers.next ?? null)
    safeSetActionHandler('seekbackward', null)
    safeSetActionHandler('seekforward', null)
    safeSetActionHandler(
      'seekto',
      handlers.seek
        ? (details) => {
            if (typeof details.seekTime === 'number') {
              handlers.seek?.(details.seekTime)
            }
          }
        : null,
    )
    return
  }
  lastMetadataTrackKey = trackKey

  const mimeType = absoluteCover ? inferImageMimeType(absoluteCover) : undefined
  const fallbackArtwork = getFallbackArtwork()

  const initialArtwork: MediaImage[] = absoluteCover
    ? [
        {
          src: absoluteCover,
          ...(mimeType ? { type: mimeType } : {}),
        },
        ...fallbackArtwork,
      ]
    : fallbackArtwork

  applyMetadata(track, initialArtwork)

  if (absoluteCover && absoluteCover !== lastProbedCoverUrl && typeof Image !== 'undefined') {
    lastProbedCoverUrl = absoluteCover
    const seq = ++currentCoverProbeSeq
    // Defer artwork probe off the click-to-audio critical path so it never
    // competes for connection slots/bandwidth with the audio first-byte fetch.
    setTimeout(() => {
      if (seq !== currentCoverProbeSeq) return
      // Do NOT set crossOrigin='anonymous' here: Media Session artwork does not
      // require canvas pixel access, and forcing CORS triggers console errors on
      // presigned S3/R2/Arvan URLs that omit CORS headers.
      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      img.onerror = () => {
        if (seq !== currentCoverProbeSeq) return
        lastProbedCoverUrl = ''
        applyMetadata(track, fallbackArtwork)
      }
      img.src = absoluteCover
    }, 0)
  }

  safeSetActionHandler('play', handlers.play)
  safeSetActionHandler('pause', handlers.pause)
  safeSetActionHandler('stop', handlers.pause)
  safeSetActionHandler('previoustrack', handlers.previous ?? null)
  safeSetActionHandler('nexttrack', handlers.next ?? null)
  safeSetActionHandler('seekbackward', null)
  safeSetActionHandler('seekforward', null)

  safeSetActionHandler(
    'seekto',
    handlers.seek
      ? (details) => {
          if (typeof details.seekTime === 'number') {
            handlers.seek?.(details.seekTime)
          }
        }
      : null,
  )
}

export function updateMediaSessionPositionState(
  duration: number,
  position: number,
  playbackRate = 1,
) {
  if (!Number.isFinite(duration) || duration <= 0) return
  const clampedPos = Math.max(0, Math.min(Number.isFinite(position) ? position : 0, duration))

  lastDurationMs = Math.round(duration * 1000)
  lastPositionMs = Math.round(clampedPos * 1000)

  // Throttle JS -> Java bridge IPC to once per >= 1000ms (or duration change)
  if (
    lastDurationMs !== lastSentDurationMs ||
    Math.abs(lastPositionMs - lastSentPositionMs) >= 1000
  ) {
    lastSentDurationMs = lastDurationMs
    lastSentPositionMs = lastPositionMs
    try {
      getAndroidMediaBridge()?.updatePosition?.(lastDurationMs, lastPositionMs, lastIsPlaying)
    } catch {
      // Ignore native bridge errors
    }
  }

  if (
    typeof navigator === 'undefined' ||
    !('mediaSession' in navigator) ||
    typeof navigator.mediaSession.setPositionState !== 'function'
  ) {
    return
  }
  try {
    navigator.mediaSession.setPositionState({
      duration,
      playbackRate: Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1,
      position: clampedPos,
    })
  } catch {
    // Some browsers throw if duration/position are temporarily out of range
  }
}

function applyMetadata(track: PlaybackTrack, artwork: MediaImage[]) {
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      album: track.albumTitle || '',
      artist: track.artistName || 'MUSE',
      artwork,
      title: track.title || 'MUSE',
    })
  } catch {
    // Ignore MediaMetadata errors
  }
}

function getAndroidMediaBridge(): MuseAndroidMediaBridge | null {
  if (typeof window === 'undefined') return null
  return (window as unknown as { MuseAndroidMedia?: MuseAndroidMediaBridge }).MuseAndroidMedia ?? null
}

function getFallbackArtwork(): MediaImage[] {
  if (typeof window === 'undefined') return []
  return [
    {
      sizes: '192x192',
      src: `${window.location.origin}/icons/icon-192.png`,
      type: 'image/png',
    },
    {
      sizes: '512x512',
      src: `${window.location.origin}/icons/icon-512.png`,
      type: 'image/png',
    },
  ]
}

function inferImageMimeType(url: string): string | undefined {
  const clean = url.split('?')[0]?.toLowerCase() ?? ''
  if (clean.endsWith('.png')) return 'image/png'
  if (clean.endsWith('.webp')) return 'image/webp'
  if (clean.endsWith('.avif')) return 'image/avif'
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg'
  return undefined
}

function resolveArtworkUrl(url?: null | string): string {
  if (!url) return ''
  try {
    if (typeof window === 'undefined') return url
    const parsed = new URL(url, window.location.origin)
    if (
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      parsed.pathname.startsWith('/uploads/')
    ) {
      return `${window.location.origin}${parsed.pathname}${parsed.search}`
    }
    return parsed.href
  } catch {
    return url
  }
}

function safeSetActionHandler(
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null,
) {
  try {
    navigator.mediaSession.setActionHandler(action, handler)
  } catch {
    // Unsupported MediaSessionAction in this browser
  }
}

function syncAndroidNotification(isPlaying: boolean) {
  lastIsPlaying = isPlaying
  const bridge = getAndroidMediaBridge()
  if (!bridge?.update) return
  try {
    bridge.update(
      lastAndroidTitle,
      lastAndroidArtist,
      lastAndroidAlbum,
      lastAndroidCover,
      lastDurationMs,
      lastPositionMs,
      isPlaying,
    )
  } catch {
    // Ignore native bridge errors outside Android shell
  }
}
