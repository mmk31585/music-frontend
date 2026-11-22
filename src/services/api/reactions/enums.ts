export enum ReactionsApiRoutes {
  BULK_COUNTS = '/reactions/bulk-counts',
  COUNTS = '/reactions/:targetType/:targetId/counts',
  LIKED_ALBUMS = '/reactions/albums',
  LIKED_TRACKS = '/reactions/tracks',
  REACT = '/reactions',
  REMOVE = '/reactions/:targetType/:targetId',
  USER_REACTION = '/reactions/:targetType/:targetId/mine',
}
