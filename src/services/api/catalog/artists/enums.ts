/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum ArtistApiRoutes {
  ADMIN_CREATE = '/admin/catalog/artist',
  ADMIN_DELETE = '/admin/catalog/artist/:artistId',
  ADMIN_ENRICH = '/admin/catalog/artist/:artistId/enrich',
  ADMIN_ENRICH_ALL = '/admin/catalog/artist/enrich-all',
  // Admin routes (same URLs, different HTTP methods)
  ADMIN_LIST = '/admin/catalog/artist',
  ADMIN_REPLACE_RELATED = '/admin/catalog/artist/:artistId/related',
  ADMIN_REPLACE_TOP_TRACKS = '/admin/catalog/artist/:artistId/top-tracks',
  ADMIN_UPDATE = '/admin/catalog/artist/:artistId',
  ALBUMS = '/catalog/artists/:artistId/albums',
  APPEARS_ON = '/catalog/artists/:artistId/appears-on',

  GET = '/catalog/artists/:artistId',
  // Public routes
  LIST = '/catalog/artists',
  OVERVIEW = '/catalog/artists/:artistId/overview',
  RELATED = '/catalog/artists/:artistId/related',
  SINGLES = '/catalog/artists/:artistId/singles',
  TOP_TRACKS = '/catalog/artists/:artistId/top-tracks',
  TRACKS = '/catalog/artists/:artistId/tracks',
}
