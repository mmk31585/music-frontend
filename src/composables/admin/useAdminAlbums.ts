import { ref } from 'vue'

import { fetchAllPages } from '@/composables/admin/useAdminListPagination'

import {
  type Album,
  type AlbumCreatePayload,
  type AlbumUpdatePayload,
  useAlbumsApi,
} from '@/services/api/catalog/albums'

export type AlbumFormPayload = AlbumCreatePayload & AlbumUpdatePayload

export function useAdminAlbums() {
  const { adminCreateAlbum, adminDeleteAlbum, adminGetAlbums, adminUpdateAlbum } = useAlbumsApi()

  const albums = ref<Album[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const deleting = ref(false)
  const error = ref<any>(null)

  async function fetchAlbums() {
    loading.value = true
    error.value = null

    try {
      const response = await fetchAllPages((params) => adminGetAlbums({ params }))
      albums.value = response
      return response
    } catch (err) {
      error.value = err
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createAlbum(payload: AlbumFormPayload) {
    saving.value = true
    error.value = null

    try {
      const created = await adminCreateAlbum(payload)
      albums.value = [created, ...albums.value]
      return created
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function updateAlbum(id: number | string, payload: AlbumFormPayload) {
    saving.value = true
    error.value = null

    try {
      const updated = await adminUpdateAlbum(id, payload)
      albums.value = albums.value.map((album) =>
        String(album.id) === String(id) ? updated : album,
      )
      return updated
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function deleteAlbum(id: number | string) {
    deleting.value = true
    error.value = null

    try {
      await adminDeleteAlbum(id)
      albums.value = albums.value.filter((album) => String(album.id) !== String(id))
    } catch (err) {
      error.value = err
      throw err
    } finally {
      deleting.value = false
    }
  }

  function setAlbums(value: Album[]) {
    albums.value = value
  }

  function resetAlbums() {
    albums.value = []
    error.value = null
  }

  return {
    albums,
    createAlbum,
    deleteAlbum,
    deleting,
    error,

    fetchAlbums,
    loading,
    resetAlbums,
    saving,

    setAlbums,
    updateAlbum,
  }
}
