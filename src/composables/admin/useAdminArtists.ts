import { ref } from 'vue'

import { fetchAllPages } from '@/composables/admin/useAdminListPagination'

import {
  type Artist,
  type ArtistCreatePayload,
  type ArtistUpdatePayload,
  useArtistsApi,
} from '@/services/api/catalog/artists'

export type ArtistFormPayload = ArtistCreatePayload & ArtistUpdatePayload

export function useAdminArtists() {
  const { adminCreateArtist, adminDeleteArtist, adminGetArtists, adminUpdateArtist } =
    useArtistsApi()

  const artists = ref<Artist[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const deleting = ref(false)
  const error = ref<any>(null)

  async function fetchArtists() {
    loading.value = true
    error.value = null

    try {
      const response = await fetchAllPages((params) => adminGetArtists({ params }))
      artists.value = response
      return response
    } catch (err) {
      error.value = err
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createArtist(payload: ArtistFormPayload) {
    saving.value = true
    error.value = null

    try {
      const created = await adminCreateArtist(payload)
      artists.value = [created, ...artists.value]
      return created
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function updateArtist(id: number | string, payload: ArtistFormPayload) {
    saving.value = true
    error.value = null

    try {
      const updated = await adminUpdateArtist(id, payload)
      artists.value = artists.value.map((artist) =>
        String(artist.id) === String(id) ? updated : artist,
      )
      return updated
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function deleteArtist(id: number | string) {
    deleting.value = true
    error.value = null

    try {
      await adminDeleteArtist(id)
      artists.value = artists.value.filter((artist) => String(artist.id) !== String(id))
    } catch (err) {
      error.value = err
      throw err
    } finally {
      deleting.value = false
    }
  }

  function setArtists(value: Artist[]) {
    artists.value = value
  }

  function resetArtists() {
    artists.value = []
    error.value = null
  }

  return {
    artists,
    createArtist,
    deleteArtist,
    deleting,
    error,

    fetchArtists,
    loading,
    resetArtists,
    saving,

    setArtists,
    updateArtist,
  }
}
