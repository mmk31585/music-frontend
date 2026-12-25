import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'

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

  const liked = computed(() => {
    const id = trackIdRef.value
    if (!id) return false
    return _likedTrackIds.value.has(String(id))
  })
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
      } else if (!_fetched) {
        _fetched = true
        void fetchLikedTracks()
      }
    },
  )

  async function fetchLikedTracks() {
    if (!auth.isAuthenticated) return
    try {
      const tracks = await libraryApi.getLikedTracks({ limit: 100 })
      const ids = (tracks || [])
        .map((t: Record<string, unknown>) => t.track_id ?? t.id)
        .filter((v): v is number | string => v != null && String(v).length > 0)
        .map(String)
      _likedTrackIds.value = new Set(ids)
    } catch {
      _fetched = false
    }
  }

  const toast = useToast()

  async function toggleLike() {
    const rawId = trackIdRef.value
    if (!rawId || loading.value) return
    const trackId = String(rawId)
    const wasLiked = _likedTrackIds.value.has(trackId)

    const setLikedLocally = (next: boolean) => {
      const updated = new Set(_likedTrackIds.value)
      if (next) updated.add(trackId)
      else updated.delete(trackId)
      _likedTrackIds.value = updated
    }

    if (!auth.isAuthenticated) {
      if (isGuestFreeActionUsed()) {
        toast.add({
          life: 4000,
          severity: 'info',
          summary: 'برای ادامه این قابلیت وارد حساب شوید',
        })
        return
      }
      markGuestFreeActionUsed()
      setLikedLocally(!wasLiked)
      return
    }

    // Optimistic update across all mounted players/cards
    setLikedLocally(!wasLiked)
    loading.value = true
    try {
      if (wasLiked) {
        await libraryApi.unlikeTrack(trackId)
        pendingUnlikeTrackId.value = trackId
        homeStore.invalidatePersonalized()
        toast.add({
          group: 'undo',
          life: 6000,
          severity: 'success',
          summary: 'آهنگ از کتابخانه حذف شد',
        })
      } else {
        await libraryApi.likeTrack({ track_id: trackId })
        homeStore.invalidatePersonalized()
      }
    } catch {
      // Revert to previous confirmed state on failure
      setLikedLocally(wasLiked)
      toast.add({
        life: 3500,
        severity: 'error',
        summary: 'خطا در به‌روزرسانی علاقه‌مندی‌ها',
      })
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
