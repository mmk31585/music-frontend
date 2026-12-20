/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum TrackApiRoutes {
  ADMIN_CREATE = '/admin/catalog/tracks',
  ADMIN_DELETE = '/admin/catalog/tracks/:trackId',
  ADMIN_ENRICH = '/admin/catalog/tracks/:trackId/enrich',
  ADMIN_ENRICH_ALL = '/admin/catalog/tracks/enrich-all',
  // Admin routes (same URLs, different HTTP methods)
  ADMIN_LIST = '/admin/catalog/tracks',
  ADMIN_PUBLISH = '/admin/catalog/tracks/:trackId/publish',

  ADMIN_REPLACE_ARTISTS = '/admin/catalog/tracks/:trackId/artists',
  ADMIN_REPLACE_CREDITS = '/admin/catalog/tracks/:trackId/credits',
  ADMIN_UPDATE = '/admin/catalog/tracks/:trackId',
  ADMIN_UPLOAD = '/admin/media/upload',
  CREDITS = '/catalog/tracks/:trackId/credits',
  GET = '/catalog/tracks/:trackId',
  // Public routes
  LIST = '/catalog/tracks',
  LOOKUP = '/tracks/lookup',
  RANDOM = '/catalog/tracks/random',
  TRACK_ARTISTS = '/catalog/tracks/:trackId/artists',
}
