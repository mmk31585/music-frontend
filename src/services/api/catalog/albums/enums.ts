/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum AlbumApiRoutes {
  ADMIN_CREATE = '/admin/catalog/albums',
  ADMIN_DELETE = '/admin/catalog/albums/:albumId',
  ADMIN_ENRICH = '/admin/catalog/albums/:albumId/enrich',
  ADMIN_ENRICH_ALL = '/admin/catalog/albums/enrich-all',
  // Admin routes (same URLs, different HTTP methods)
  ADMIN_LIST = '/admin/catalog/albums',

  ADMIN_REPLACE_ARTISTS = '/admin/catalog/albums/:albumId/artists',
  ADMIN_UPDATE = '/admin/catalog/albums/:albumId',
  ARTISTS = '/catalog/albums/:albumId/artists',
  GET = '/catalog/albums/:albumId',
  // Public routes
  LIST = '/catalog/albums',
  TRACKS = '/catalog/albums/:albumId/tracks',
}
