export enum LibraryApiRoutes {
  ALBUMS = '/library/albums',
  ARTISTS = '/library/artists',
  FOLLOW_ARTIST = '/library/artists/follow',

  HISTORY = '/library/history',
  LIKE_ALBUM = '/library/albums/like',
  LIKE_TRACK = '/library/tracks/like',

  RECENTLY_PLAYED = '/library/recently-played',
  TRACKS = '/library/tracks',
  UNFOLLOW_ARTIST = '/library/artists/:artistId/follow',

  UNLIKE_ALBUM = '/library/albums/:albumId/like',
  UNLIKE_TRACK = '/library/tracks/:trackId/like',
}
