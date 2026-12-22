import type { PlaybackTrack } from '@/services/api/player'

export function setMediaSessionPlaybackState(state: MediaSessionPlaybackState) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.playbackState = state
  } catch {
    // Ignore unsupported browsers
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

function inferImageMimeType(url: string): string {
  const clean = url.split('?')[0]?.toLowerCase() ?? ''
  if (clean.endsWith('.png')) return 'image/png'
  if (clean.endsWith('.webp')) return 'image/webp'
  if (clean.endsWith('.avif')) return 'image/avif'
  return 'image/jpeg'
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
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return

  const absoluteCover = resolveArtworkUrl(track.coverUrl)
  const mimeType = absoluteCover ? inferImageMimeType(absoluteCover) : 'image/jpeg'
  const artworkSizes = ['96x96', '128x128', '192x192', '256x256', '384x384', '512x512']

  const artwork: MediaImage[] = absoluteCover
    ? artworkSizes.map((sizes) => ({
        sizes,
        src: absoluteCover,
        type: mimeType,
      }))
    : getFallbackArtwork()

  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      album: track.albumTitle || '',
      artist: track.artistName || '',
      artwork,
      title: track.title || 'MUSE',
    })
  } catch {
    // Ignore MediaMetadata errors
  }

  safeSetActionHandler('play', handlers.play)
  safeSetActionHandler('pause', handlers.pause)
  safeSetActionHandler('stop', handlers.pause)
  safeSetActionHandler('nexttrack', handlers.next ?? null)
  safeSetActionHandler('previoustrack', handlers.previous ?? null)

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

  safeSetActionHandler(
    'seekbackward',
    handlers.seekBy
      ? (details) => {
          handlers.seekBy?.(-(details.seekOffset ?? 10))
        }
      : null,
  )

  safeSetActionHandler(
    'seekforward',
    handlers.seekBy
      ? (details) => {
          handlers.seekBy?.(details.seekOffset ?? 10)
        }
      : null,
  )
}
