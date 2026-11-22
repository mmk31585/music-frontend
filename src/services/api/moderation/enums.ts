export enum ModerationApiRoutes {
  ACTIONS = '/moderation/actions',
  BULK = '/moderation/bulk',
  BY_STATUS = '/moderation/status/:status',
  FLAG = '/moderation/flag',
  FLAGS = '/moderation/flags',
  PENDING = '/moderation/pending',
  REPORT = '/moderation/report',
  REPORT_DETAIL = '/moderation/reports/:id',
  RESOLVE = '/moderation/resolve/:id',
  STATS = '/moderation/stats',
}
