import type { PlaybackTrack } from '@/services/api/player'

let currentCoverProbeSeq = 0
let lastAndroidTitle = 'MUSE'
let lastAndroidArtist = 'در حال پخش'

interface MuseAndroidMediaBridge {
  clear?: () => void
  update?: (title: string, artist: string, isPlaying: boolean) => void
}

function getAndroidMediaBridge(): MuseAndroidMediaBridge | null {
  if (typeof window === 'undefined') return null
  return (window as unknown as { MuseAndroidMedia?: MuseAndroidMediaBridge }).MuseAndroidMedia ?? null
}

function syncAndroidNotification(title: string, artist: string, isPlaying: boolean) {
  const bridge = getAndroidMediaBridge()
  if (!bridge?.update) return
  try {
    bridge.update(title, artist, isPlaying)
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
    try {
      getAndroidMediaBridge()?.clear?.()
    } catch {
      // Ignore native bridge errors
    }
  } else {
    syncAndroidNotification(lastAndroidTitle, lastAndroidArtist, state === 'playing')
  }
}

export function updateMediaSessionPositionState(
  duration: number,
  position: number,
  playbackRate = 1,
) {
  if (
    typeof navigator === 'undefined' ||
    !('mediaSession' in navigator) ||
    typeof navigator.mediaSession.setPositionState !== 'function'
  ) {
    return
  }
  if (!Number.isFinite(duration) || duration <= 0) return
  const clampedPos = Math.max(0, Math.min(Number.isFinite(position) ? position : 0, duration))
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

function resolveArtworkUrl(url?: null | string): string {
  if (!url) return ''
  try {
    if (typeof window === 'undefined') return url
    const parsed = new URL(url, window.location.origin)
    // Rewrite localhost backend upload URLs to the active frontend origin so
    // mobile devices on LAN (e.g. 192.168.x.x:3000) fetch via the /uploads proxy
    // instead of hitting localhost on the phone.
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
  // Omit type when unknown so Chromium/Safari sniff the actual Content-Type header.
  return undefined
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
  lastAndroidTitle = track.title || 'MUSE'
  lastAndroidArtist = track.artistName || 'MUSE'

  // Register global action bridge for native Android MediaPlaybackService notification buttons.
  if (typeof window !== 'undefined') {
    ;(window as unknown as { __MUSE_MEDIA_ACTION__?: (action: string) => void }).__MUSE_MEDIA_ACTION__ = (
      action: string,
    ) => {
      switch (action) {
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
      }
    }
  }

  syncAndroidNotification(lastAndroidTitle, lastAndroidArtist, true)

  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return

  const absoluteCover = resolveArtworkUrl(track.coverUrl)
  const mimeType = absoluteCover ? inferImageMimeType(absoluteCover) : undefined
  const fallbackArtwork = getFallbackArtwork()

  // Set cover artwork immediately (include sizes only for known raster icon fallbacks;
  // let mobile browsers fetch the real cover without wrong MIME rejection).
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

  // Probe the cover URL asynchronously: if it returns 403/404 or fails to load on mobile,
  // swap MediaMetadata artwork cleanly to the MUSE app icon instead of a blank box.
  const seq = ++currentCoverProbeSeq
  if (absoluteCover && typeof Image !== 'undefined') {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onerror = () => {
      if (seq !== currentCoverProbeSeq) return
      applyMetadata(track, fallbackArtwork)
    }
    img.src = absoluteCover
  }

  // Register core music controls.
  // Intentionally clear seekbackward/seekforward so mobile lock screens (Android Chrome / iOS)
  // consistently render previous/next track buttons and the seek bar (seekto) instead of
  // replacing skip controls with ±10s buttons.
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
