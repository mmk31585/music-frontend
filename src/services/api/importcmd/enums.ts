export enum ImportApiRoutes {
  ARTIST = '/admin/import/artist',
  BATCH = '/admin/import/batch',
  BATCH_PROGRESS = '/admin/import/batch/:batchId/progress',
  IMPORT = '/admin/import/import',
  PROGRESS = '/admin/import/:jobId/progress',
  SEARCH = '/admin/import/search',
  SPOTIFY_METADATA = '/admin/import/spotify-metadata',
}
