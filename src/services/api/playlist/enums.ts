export enum PlaylistApiRoutes {
  ADD_TRACK = '/playlists/:playlistId/tracks',

  CREATE = '/playlists',

  DELETE = '/playlists/:playlistId/delete',
  GET = '/playlists/:playlistId',
  LIST_COLLABORATORS = '/playlists/:playlistId/collaborators',
  LIST_MY = '/playlists/me',
  LIST_PUBLIC = '/playlists/public',
  REMOVE_TRACK = '/playlists/:playlistId/tracks/:trackId',
  REORDER_TRACKS = '/playlists/:playlistId/tracks/reorder',
  SET_COLLABORATIVE = '/playlists/:playlistId/collaborative',
}
