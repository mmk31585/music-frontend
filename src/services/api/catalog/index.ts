export * from './albums'
export * from './artists'
// Re-export all modules
export * from './common'
export * from './genres'
export * from './search'
export * from './tracks'

import { useAlbumsApi } from './albums'
// Combined composable for backward compatibility
// You can use this during migration, then gradually switch to individual composables
import { useArtistsApi } from './artists'
import { useGenresApi } from './genres'
import { useSearchApi } from './search'
import { useTracksApi } from './tracks'

/**
 * @deprecated Use individual API composables instead:
 * - useArtistsApi()
 * - useAlbumsApi()
 * - useGenresApi()
 * - useTracksApi()
 * - useSearchApi()
 */
export const useCatalogApi = () => {
  const artists = useArtistsApi()
  const albums = useAlbumsApi()
  const genres = useGenresApi()
  const tracks = useTracksApi()
  const search = useSearchApi()

  return {
    adminCreateAlbum: albums.adminCreateAlbum,
    adminCreateArtist: artists.adminCreateArtist,
    adminCreateGenre: genres.adminCreateGenre,
    adminCreateTrack: tracks.adminCreateTrack,
    adminDeleteAlbum: albums.adminDeleteAlbum,
    adminDeleteArtist: artists.adminDeleteArtist,

    adminDeleteGenre: genres.adminDeleteGenre,
    adminDeleteTrack: tracks.adminDeleteTrack,
    adminEnrichAllTracks: tracks.adminEnrichAllTracks,
    adminEnrichTrack: tracks.adminEnrichTrack,
    adminGetAlbums: albums.adminGetAlbums,

    adminGetArtists: artists.adminGetArtists,
    adminGetGenres: genres.adminGetGenres,
    adminGetTracks: tracks.adminGetTracks,
    adminUpdateAlbum: albums.adminUpdateAlbum,
    adminUpdateArtist: artists.adminUpdateArtist,

    adminUpdateGenre: genres.adminUpdateGenre,
    adminUpdateTrack: tracks.adminUpdateTrack,
    adminUploadTrackAudio: tracks.adminUploadTrackAudio,
    adminUploadTrackCover: tracks.adminUploadTrackCover,
    // Albums
    getAlbums: albums.getAlbums,
    // Artists
    getArtists: artists.getArtists,
    // Genres
    getGenres: genres.getGenres,
    getRandomTracks: tracks.getRandomTracks,
    getTrack: tracks.getTrack,
    // Tracks
    getTracks: tracks.getTracks,
    searchArtists: artists.searchArtists,

    // Search
    searchCatalog: search.searchCatalog,
  }
}
