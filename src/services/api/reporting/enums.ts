export enum ReportingApiRoutes {
  ADMIN_REPORT_BY_ID = '/admin/reports/:id',
  ADMIN_REPORT_STATUS = '/admin/reports/:id/status',
  ADMIN_REPORTS = '/admin/reports',
  CONTENT_REPORT = '/reports/content',
  FEEDBACK = '/feedback',
  MY_REPORT_BY_ID = '/me/reports/:id',
  MY_REPORTS = '/me/reports',
}

export const CONTENT_REPORT_CATEGORIES = [
  'WRONG_AUDIO',
  'INCORRECT_METADATA',
  'INAPPROPRIATE_CONTENT',
] as const

export const METADATA_FIELDS = [
  'title',
  'artist',
  'album',
  'release_date',
  'cover',
  'genre',
  'credits',
  'other',
] as const

export const FEEDBACK_CATEGORIES = [
  'BUG',
  'FEATURE_REQUEST',
  'UX_FEEDBACK',
  'PERFORMANCE',
  'GENERAL',
] as const

export const FEEDBACK_AREAS = [
  'PLAYER',
  'SEARCH',
  'BROWSE',
  'HOME',
  'LIBRARY',
  'ACCOUNT',
  'OTHER',
] as const

export const REPORT_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'NEEDS_MORE_INFO',
  'ACCEPTED',
  'REJECTED',
  'RESOLVED',
  'CLOSED',
] as const

export const ADMIN_SETTABLE_REPORT_STATUSES = [
  'UNDER_REVIEW',
  'NEEDS_MORE_INFO',
  'ACCEPTED',
  'REJECTED',
  'RESOLVED',
  'CLOSED',
] as const
