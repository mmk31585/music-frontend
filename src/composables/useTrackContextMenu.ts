import { computed, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import type { ContextMenuHeader, ContextMenuSection } from '@/types/context-menu'

import { usePlayer } from '@/composables/player'
import { useTrackLike } from '@/composables/player/useTrackLike'
import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { useReportDialog } from '@/composables/useReportDialog'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type PlaybackTrack } from '@/services/api/player'
import { queueManager } from '@/services/player/queue-manager'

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
  const trackIdRef = computed(() => (trackRef.value ? String(trackRef.value.id) : undefined))
  const { liked, toggleLike: toggleTrackLike } = useTrackLike(trackIdRef)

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
    const currentId = player.currentTrack.value?.id
    if (player.queue.value.length > 0 && currentId) {
      queueManager.playNext(pt)
      player.updateQueue(queueManager.all())
    } else if (player.queue.value.length > 0) {
      const items = [...player.queue.value]
      items.splice(1, 0, pt)
      player.updateQueue(items)
    } else {
      player.updateQueue([pt])
    }
    toast.success(`«${pt.title}» به عنوان آهنگ بعدی پخش می‌شود`)
  }

  function addToQueue() {
    const t = trackRef.value
    if (!t) return
    const pt = toPlaybackTrack(t)
    player.updateQueue([...player.queue.value, pt])
    toast.success(`«${pt.title}» به صف پخش اضافه شد`)
  }

  function toggleLike() {
    if (!trackRef.value) return
    void toggleTrackLike()
    options?.onClose?.()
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
        toast.success(`لینک «${resolveTitle(t)}» کپی شد`)
      })
      .catch(() => {
        toast.error('کپی کردن لینک انجام نشد')
      })
  }

  function shareTrack() {
    const t = trackRef.value
    if (!t) return
    const { openShareStudio } = useSocialShare()
    openShareStudio({
      artistName: resolveArtistName(t),
      coverUrl: resolveCoverUrl(t),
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

  function reportTrack() {
    const t = trackRef.value
    if (!t) return
    const { openContentReport } = useReportDialog()
    openContentReport({
      entityId: String(t.id),
      entityTitle: resolveTitle(t),
      entityType: 'track',
    })
    options?.onClose?.()
  }

  // ── sections (reactive) ───────────────────────────────────────

  const sections = computed<ContextMenuSection[]>(() => {
    const t = trackRef.value
    if (!t) return []

    const trackId = String(t.id)
    const isPlaying = player.currentTrack.value?.id === trackId && player.isPlaying.value
    const hasArtist = resolveArtistId(t) !== null
    const hasAlbum = resolveAlbumId(t) !== null
    const queueCount = options?.queue?.value?.length ?? player.queue.value.length

    return [
      // ── Playback ─────────────────────────────────────────
      {
        id: 'playback',
        items: [
          {
            action: playNow,
            icon: isPlaying ? 'Pause' : 'Play',
            id: 'play-now',
            label: isPlaying ? 'توقف پخش' : 'پخش',
          },
          {
            action: playNext,
            icon: 'SkipForward',
            id: 'play-next',
            label: 'پخش بعدی',
          },
          {
            action: addToQueue,
            badge: queueCount > 0 ? `${queueCount} آهنگ` : undefined,
            icon: 'ListMusic',
            id: 'add-to-queue',
            label: 'افزودن به صف پخش',
          },
          ...(options?.openRadio
            ? [
                {
                  action: startRadio,
                  icon: 'Radio',
                  id: 'start-radio',
                  label: 'شروع رادیو آهنگ',
                },
              ]
            : []),
        ],
        label: 'پخش',
      },

      // ── Library ──────────────────────────────────────────
      {
        id: 'library',
        items: [
          {
            action: toggleLike,
            checked: liked.value,
            icon: 'Heart',
            id: 'toggle-like',
            label: liked.value ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها',
          },
          ...(options?.openAddToPlaylist
            ? [
                {
                  action: options.openAddToPlaylist,
                  icon: 'PlusCircle',
                  id: 'add-to-playlist',
                  label: 'افزودن به پلی‌لیست',
                },
              ]
            : []),
        ],
        label: 'کتابخانه',
      },

      // ── Go To ────────────────────────────────────────────
      {
        id: 'navigate',
        items: [
          {
            action: goToTrack,
            icon: 'Music2',
            id: 'go-to-track',
            label: 'صفحه آهنگ',
          },
          ...(hasArtist
            ? [
                {
                  action: goToArtist,
                  icon: 'UserRound',
                  id: 'go-to-artist',
                  label: 'صفحه هنرمند',
                },
              ]
            : []),
          ...(hasAlbum
            ? [
                {
                  action: goToAlbum,
                  icon: 'Disc3',
                  id: 'go-to-album',
                  label: 'صفحه آلبوم',
                },
              ]
            : []),
        ],
        label: 'مشاهده',
      },

      // ── Share ────────────────────────────────────────────
      {
        id: 'share',
        items: [
          {
            action: copyLink,
            icon: 'Link2',
            id: 'copy-link',
            label: 'کپی لینک آهنگ',
            shortcut: 'Ctrl+C',
          },
          {
            action: shareTrack,
            icon: 'Share2',
            id: 'share',
            label: 'ساخت کارت و اشتراک‌گذاری',
          },
        ],
        label: 'اشتراک‌گذاری',
      },

      // ── Feedback / Report ────────────────────────────────
      {
        id: 'report',
        items: [
          {
            action: reportTrack,
            icon: 'Flag',
            id: 'report-issue',
            label: 'گزارش مشکل',
          },
        ],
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
      isLiked: liked.value,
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
      reportTrack,
      shareTrack,
      startRadio,
      toggleLike,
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
    'هنرمند ناشناس'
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
  return t.title || 'بدون عنوان'
}
