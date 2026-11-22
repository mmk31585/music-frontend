export enum ContributionApiRoutes {
  ADMIN_LIST = '/admin/contributions',
  APPLY = '/admin/contributions/:id/apply',
  BY_TARGET = '/content/:targetType/:targetId/contributions',
  CREATE = '/contributions',
  GET_BY_ID = '/contributions/:id',
  HISTORY = '/contributions/:id/history',
  LEADERBOARD = '/contributions/leaderboard',
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
  LIST_MY = '/contributions',
  LIST_PENDING = '/contributions/pending',
  REVIEW = '/contributions/:id/review',
  VERSIONS = '/content/:targetType/:targetId/versions',
}
