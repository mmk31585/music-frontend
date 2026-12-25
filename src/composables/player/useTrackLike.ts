import { useToast } from 'primevue/usetoast'
import { ref, watch } from 'vue'

import { useLibraryApi } from '@/services/api/library'
import { useHomeStore } from '@/stores/home'
import { useUserAuthStore } from '@/stores/user-auth'

const GUEST_FREE_ACTION_KEY = 'guest_free_action_used'

function isGuestFreeActionUsed(): boolean {
  return localStorage.getItem(GUEST_FREE_ACTION_KEY) === 'true'
}

function markGuestFreeActionUsed(): void {
  localStorage.setItem(GUEST_FREE_ACTION_KEY, 'true')
}

/**
 * Singleton set of liked track IDs shared across all instances.
 * Only the first caller fetches from the API; subsequent instances
 * read the cached set and stay in sync.
 */
let _fetched = false
const _likedTrackIds = ref<Set<string>>(new Set())

/** Track ID pending undo from an unlike action (consumed by App.vue undo toast). */
export const pendingUnlikeTrackId = ref<null | string>(null)

/**
 * Manages the liked state for a track, syncing with the backend library API.
 * Pass a reactive trackId ref to automatically check liked status on change.
 *
 * All instances share the same liked-track cache, so liking a track in one
 * component immediately reflects in all others.
 */
export function useTrackLike(trackIdRef: import('vue').Ref<string | undefined>) {
  const libraryApi = useLibraryApi()
  const auth = useUserAuthStore()
  const homeStore = useHomeStore()

  const liked = ref(false)
  const loading = ref(false)

  // Fetch all liked track IDs once — singleton across all callers
  if (!_fetched && auth.isAuthenticated) {
    _fetched = true
    void fetchLikedTracks()
  }

  watch(
    () => auth.isAuthenticated,
    (isAuth) => {
      if (!isAuth) {
        _fetched = false
        _likedTrackIds.value = new Set()
        liked.value = false
      } else if (!_fetched) {
        _fetched = true
        void fetchLikedTracks()
      }
    },
  )

  async function fetchLikedTracks() {
    if (!auth.isAuthenticated) return
    try {
      const tracks = await libraryApi.getLikedTracks()
      _likedTrackIds.value = new Set((tracks || []).map((t: any) => String(t.track_id)))
      checkLiked(trackIdRef.value)
    } catch {
      _fetched = false
    }
  }

  // Check if current track is liked
  function checkLiked(trackId: string | undefined) {
    if (!trackId) {
      liked.value = false
      return
    }
    liked.value = _likedTrackIds.value.has(trackId)
  }

  // Watch track changes
  watch(trackIdRef, (id) => checkLiked(id), { immediate: true })

  // Reset the singleton cache on logout/login so a different user's liked
  // tracks don't leak into the session (T-10).
  watch(
    () => auth.isAuthenticated,
    (isAuthenticated) => {
      if (!isAuthenticated) {
        _fetched = false
        _likedTrackIds.value = new Set()
      }
    },
  )

  const toast = useToast()

  async function toggleLike() {
    const trackId = trackIdRef.value
    if (!trackId) return

    if (!auth.isAuthenticated) {
      if (isGuestFreeActionUsed()) {
        toast.add({
          life: 4000,
          severity: 'info',
          summary: 'Sign up to keep using this feature',
        })
        return
      }
      markGuestFreeActionUsed()
      // Local-only like/unlike without API call
      if (liked.value) {
        _likedTrackIds.value.delete(trackId)
        liked.value = false
      } else {
        _likedTrackIds.value.add(trackId)
        liked.value = true
      }
      return
    }

    loading.value = true
    try {
      if (liked.value) {
        await libraryApi.unlikeTrack(trackId)
        _likedTrackIds.value.delete(trackId)
        liked.value = false
        pendingUnlikeTrackId.value = trackId
        homeStore.invalidatePersonalized()
        toast.add({
          group: 'undo',
          life: 6000,
          severity: 'success',
          summary: 'Track removed from library',
        })
      } else {
        await libraryApi.likeTrack({ track_id: trackId })
        _likedTrackIds.value.add(trackId)
        liked.value = true
        homeStore.invalidatePersonalized()
      }
    } catch {
      // revert on failure
      liked.value = !liked.value
    } finally {
      loading.value = false
    }
  }

  return {
    fetchLikedTracks,
    liked,
    loading,
    toggleLike,
  }
}
