import { computed, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import type { ContextMenuHeader, ContextMenuSection } from '@/types/context-menu'

import { usePlayer } from '@/composables/player'
import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type PlaybackTrack } from '@/services/api/player'

/**
 * Generic track shape accepted by the context menu composable.
 * Covers all the field variants used across the codebase.
 */
export interface TrackContextItem {
  album?: null | {
    cover_url?: null | string
    coverUrl?: null | string
    id?: number | string
    title?: null | string
  }
  album_id?: null | number | string
  album_title?: null | string
  albumTitle?: null | string
  artist?: null | { id?: number | string; name?: null | string }
  artist_id?: null | number | string
  artist_name?: null | string
  artistName?: null | string
  artists?: null | { id?: number | string; name?: null | string }[]
  cover?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  duration?: null | number
  duration_seconds?: null | number
  durationSeconds?: null | number
  id: number | string
  title?: null | string
}

interface UseTrackContextMenuOptions {
  /** Callback fired when the menu is closed. */
  onClose?: () => void
  /** Callback to open the add-to-playlist picker. */
  openAddToPlaylist?: () => void
  /** Callback to open radio mode from the menu. */
  openRadio?: (trackId: string, seedLabel?: string) => void
  /** If provided, used for "Add to queue" badge count. */
  queue?: Ref<TrackContextItem[]>
}

// ── Helpers ──────────────────────────────────────────────────────

/**
 * Builds context menu sections and header for a track.
 *
 * Usage:
 * ```vue
 * <script setup>
 * import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
 * const { sections, header, accentColor } = useTrackContextMenu(trackRef, {
 *   openRadio: (id, label) => openRadio(id, label),
 * })
 * </script>
 *
 * <template>
 *   <ContextMenu v-model:visible="menuVisible" :sections="sections" :header="header" :accent-color="accentColor" />
 * </template>
 * ```
 */
export function useTrackContextMenu(
  trackRef: Ref<null | TrackContextItem | undefined>,
  options?: UseTrackContextMenuOptions,
) {
  const router = useRouter()
  const player = usePlayer()
  const toast = useAppToast()

  // ── playback track builder ────────────────────────────────────

  function toPlaybackTrack(t: TrackContextItem): PlaybackTrack {
    return buildPlaybackTrack({
      album_title: resolveAlbumTitle(t),
      artist_name: resolveArtistName(t),
      cover_url: resolveCoverUrl(t),
      duration_seconds: resolveDuration(t),
      id: String(t.id),
      title: resolveTitle(t),
    })
  }

  // ── album colors for dynamic accent ───────────────────────────

  const coverUrl = computed(() => (trackRef.value ? resolveCoverUrl(trackRef.value) : null))
  const { palette } = useAlbumColors(coverUrl)

  // ── individual actions ────────────────────────────────────────

  function playNow() {
    const t = trackRef.value
    if (!t) return
    player.toggleTrack(toPlaybackTrack(t))
    options?.onClose?.()
  }

  function playNext() {
    const t = trackRef.value
    if (!t) return
    const pt = toPlaybackTrack(t)
    if (player.queue.value.length > 0) {
      const items = [...player.queue.value]
      items.splice(0, 0, pt)
      player.updateQueue(items)
    } else {
      player.updateQueue([pt])
    }
    toast.success(`"${pt.title}" will play next`)
  }

  function addToQueue() {
    const t = trackRef.value
    if (!t) return
    const pt = toPlaybackTrack(t)
    player.updateQueue([...player.queue.value, pt])
    toast.success(`"${pt.title}" added to queue`)
  }

  function goToTrack() {
    const t = trackRef.value
    if (!t) return
    router.push(`/track/${t.id}`)
    options?.onClose?.()
  }

  function goToArtist() {
    const t = trackRef.value
    if (!t) return
    const artistId = resolveArtistId(t)
    if (artistId) router.push(`/artist/${artistId}`)
    options?.onClose?.()
  }

  function goToAlbum() {
    const t = trackRef.value
    if (!t) return
    const albumId = resolveAlbumId(t)
    if (albumId) router.push(`/album/${albumId}`)
    options?.onClose?.()
  }

  function copyLink() {
    const t = trackRef.value
    if (!t) return
    const url = `${window.location.origin}/track/${t.id}`
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        toast.success(`"${resolveTitle(t)}" link copied to clipboard`)
      })
      .catch(() => {
        toast.error('Could not copy link')
      })
  }

  function shareTrack() {
    const t = trackRef.value
    if (!t) return
    const { openShareStudio } = useSocialShare()
    openShareStudio({
      artistName: resolveArtistName(t),
      coverUrl: t.cover_url,
      id: t.id,
      title: resolveTitle(t),
      type: 'track',
    })
    options?.onClose?.()
  }

  function startRadio() {
    const t = trackRef.value
    if (!t) return
    options?.openRadio?.(String(t.id), `${resolveTitle(t)} • ${resolveArtistName(t)}`)
    options?.onClose?.()
  }

  function reportIssue() {
    toast.info('Issue reporting will be available in a future update')
    options?.onClose?.()
  }

  // ── sections (reactive) ───────────────────────────────────────

  const sections = computed<ContextMenuSection[]>(() => {
    const t = trackRef.value
    if (!t) return []

    const hasArtist = resolveArtistId(t) !== null
    const hasAlbum = resolveAlbumId(t) !== null
    const queueCount = options?.queue?.value?.length ?? 0

    return [
      // ── Playback ─────────────────────────────────────────
      {
        id: 'playback',
        items: [
          {
            action: playNow,
            icon: 'Play',
            id: 'play-now',
            label: 'Play Now',
          },
          {
            action: playNext,
            icon: 'SkipForward',
            id: 'play-next',
            label: 'Play Next',
          },
          {
            action: addToQueue,
            badge: queueCount > 0 ? `${queueCount} songs` : undefined,
            icon: 'ListMusic',
            id: 'add-to-queue',
            label: 'Add to Queue',
          },
          {
            action: startRadio,
            icon: 'Radio',
            id: 'start-radio',
            label: 'Start Radio',
            separator: true,
          },
        ],
        label: 'PLAYBACK',
      },

      // ── Library ──────────────────────────────────────────
      {
        id: 'library',
        items: [
          {
            action:
              options?.openAddToPlaylist ??
              (() => {
                toast.info('Playlist picker coming soon')
              }),
            icon: 'PlusCircle',
            id: 'add-to-playlist',
            label: 'Add to Playlist',
            separator: true,
          },
        ],
        label: 'LIBRARY',
      },

      // ── Go To ────────────────────────────────────────────
      {
        id: 'navigate',
        items: [
          {
            action: goToTrack,
            icon: 'Music2',
            id: 'go-to-track',
            label: 'Go to Track',
          },
          ...(hasArtist
            ? [
                {
                  action: goToArtist,
                  icon: 'UserRound',
                  id: 'go-to-artist',
                  label: 'Go to Artist',
                },
              ]
            : []),
          ...(hasAlbum
            ? [
                {
                  action: goToAlbum,
                  icon: 'Disc3',
                  id: 'go-to-album',
                  label: 'Go to Album',
                },
              ]
            : []),
        ],
        label: 'GO TO',
      },

      // ── Share ────────────────────────────────────────────
      {
        id: 'share',
        items: [
          {
            action: copyLink,
            icon: 'Link2',
            id: 'copy-link',
            label: 'Copy Link',
            separator: true,
            shortcut: 'Ctrl+C',
          },
          {
            action: shareTrack,
            icon: 'Share2',
            id: 'share',
            label: 'Share',
          },
        ],
        label: 'SHARE',
      },

      // ── Advanced ─────────────────────────────────────────
      {
        id: 'advanced',
        items: [
          {
            action: goToTrack,
            icon: 'Info',
            id: 'track-info',
            label: 'Track Info',
            separator: true,
            shortcut: 'I',
          },
          {
            action: reportIssue,
            danger: true,
            icon: 'Flag',
            id: 'report',
            label: 'Report',
          },
        ],
        label: 'ADVANCED',
      },
    ]
  })

  // ── header (reactive) ─────────────────────────────────────────

  const header = computed<ContextMenuHeader | undefined>(() => {
    const t = trackRef.value
    if (!t) return undefined

    const trackId = String(t.id)
    const isPlaying = player.currentTrack.value?.id === trackId && player.isPlaying.value

    return {
      albumId: resolveAlbumId(t) ?? undefined,
      albumName: resolveAlbumTitle(t) ?? undefined,
      artistId: resolveArtistId(t) ?? undefined,
      artistName: resolveArtistName(t),
      coverUrl: resolveCoverUrl(t) ?? undefined,
      duration: resolveDuration(t) ?? undefined,
      isPlaying,
      title: resolveTitle(t),
    }
  })

  return {
    /** Dynamic album accent color for hover/focus tints. */
    accentColor: computed(() => palette.value.vibrant),
    /** Individual actions callable outside the menu. */
    actions: {
      addToQueue,
      copyLink,
      goToAlbum,
      goToArtist,
      goToTrack,
      playNext,
      playNow,
      shareTrack,
      startRadio,
    },
    /** Premium track header for the menu. */
    header,
    /** Ordered sections of menu actions (reactive). */
    sections,
    /** Build a PlaybackTrack from the context item. */
    toPlaybackTrack,
  }
}

function resolveAlbumId(t: TrackContextItem): null | number | string {
  return t.album_id ?? t.album?.id ?? null
}

function resolveAlbumTitle(t: TrackContextItem): null | string {
  return t.albumTitle || t.album_title || t.album?.title || null
}

function resolveArtistId(t: TrackContextItem): null | number | string {
  return t.artist_id ?? t.artist?.id ?? t.artists?.[0]?.id ?? null
}

function resolveArtistName(t: TrackContextItem): string {
  return (
    t.artistName ||
    t.artist_name ||
    t.artist?.name ||
    (Array.isArray(t.artists) && t.artists[0]?.name) ||
    'Unknown artist'
  )
}

function resolveCoverUrl(t: TrackContextItem): null | string {
  return t.coverUrl || t.cover_url || t.cover || t.album?.coverUrl || t.album?.cover_url || null
}

function resolveDuration(t: TrackContextItem): null | number {
  return t.durationSeconds ?? t.duration_seconds ?? t.duration ?? null
}

// ── Composable ───────────────────────────────────────────────────

function resolveTitle(t: TrackContextItem): string {
  return t.title || 'Untitled'
}
