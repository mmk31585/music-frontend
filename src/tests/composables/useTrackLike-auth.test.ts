import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const getLikedTracksMock = vi.fn()
const likeTrackMock = vi.fn()
const unlikeTrackMock = vi.fn()

vi.mock('@/services/api/library', () => ({
  useLibraryApi: () => ({
    getLikedTracks: getLikedTracksMock,
    likeTrack: likeTrackMock,
    unlikeTrack: unlikeTrackMock,
  }),
}))

vi.mock('primevue/usetoast', () => ({
  useToast: () => ({ add: vi.fn() }),
}))

describe('useTrackLike auth reset behavior', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('fetches liked tracks when authenticated and resets on logout', async () => {
    const { useUserAuthStore } = await import('@/stores/user-auth')
    const auth = useUserAuthStore()
    auth.setSession({
      access_token: 'tok-1',
      refresh_token: 'ref-1',
      user: { id: 'u1', role: 'listener', username: 'user1' },
    })

    getLikedTracksMock.mockResolvedValue([{ track_id: 'track-1' }])

    const { useTrackLike } = await import('@/composables/player/useTrackLike')
    const trackIdRef = ref<string | undefined>('track-1')
    const { liked } = useTrackLike(trackIdRef)

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(getLikedTracksMock).toHaveBeenCalledTimes(1)
    expect(liked.value).toBe(true)

    // Simulate logout -> cache should reset
    auth.$reset()
    await nextTick()
    expect(liked.value).toBe(false)

    // Simulate re-login -> should refetch for the new session
    getLikedTracksMock.mockResolvedValue([{ track_id: 'track-2' }])
    auth.setSession({
      access_token: 'tok-2',
      refresh_token: 'ref-2',
      user: { id: 'u2', role: 'listener', username: 'user2' },
    })
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(getLikedTracksMock).toHaveBeenCalledTimes(2)
    trackIdRef.value = 'track-2'
    await nextTick()
    expect(liked.value).toBe(true)
  })
})
