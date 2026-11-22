export interface AppRouteMeta {
  breadcrumb?: BreadcrumbItem
  guestOnly?: boolean
  layout?: string
  noNeedRouteWaiting?: boolean
  requiresAuth?: boolean
  requiresRole?: string
  title?: string
  titleAppearance?: boolean
}

export interface BreadcrumbItem {
  link?: (() => string) | string
  name: string
  params?: string[]
}
