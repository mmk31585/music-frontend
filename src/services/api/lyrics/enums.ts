/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum LyricsApiRoutes {
  ADMIN_AI_STATUS = 'admin/lyrics/ai-status/:trackId',
  ADMIN_CREATE = 'admin/lyrics',

  ADMIN_DELETE = 'admin/lyrics/:id',
  ADMIN_FETCH_LRC = 'admin/lyrics/fetch/:trackId',
  ADMIN_FETCH_OR_GENERATE = 'admin/lyrics/fetch-or-generate/:trackId',
  ADMIN_REVIEW_AI = 'admin/lyrics/review',
  ADMIN_SYNC_AI = 'admin/lyrics/sync',
  ADMIN_UPDATE = 'admin/lyrics/:id',
  GET_TRACK_LYRICS = 'tracks/:trackId/lyrics',
  GET_TRACK_LYRICS_ALL = 'tracks/:trackId/lyrics/all',
}
