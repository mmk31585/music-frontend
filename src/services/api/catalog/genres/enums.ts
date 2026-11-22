/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum GenreApiRoutes {
  ADMIN_CREATE = '/admin/catalog/genres',
  ADMIN_DELETE = '/admin/catalog/genres/:genreId',

  // Admin routes (same URLs, different HTTP methods)
  ADMIN_LIST = '/admin/catalog/genres',
  ADMIN_UPDATE = '/admin/catalog/genres/:genreId',
  GET = '/catalog/genres/:genreId',
  // Public routes
  LIST = '/catalog/genres',
}
