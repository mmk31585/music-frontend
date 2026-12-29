/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum CreatorApiRoutes {
  AUDIENCE = '/creator/audience',
  CONTENT = '/creator/content',
  DAILY_STATS = '/creator/daily',

  DELETE_ALBUM = '/creator/albums/:albumId',

  DELETE_TRACK = '/creator/tracks/:trackId',

  EARNINGS = '/creator/earnings',
  IS_CREATOR = '/creator/check',
  OVERVIEW = '/creator/overview',

  PAYOUT_METHODS = '/creator/earnings/methods',

  PAYOUTS = '/creator/earnings/payouts',
  REFRESH = '/creator/refresh',
  TRACK_STATS = '/creator/tracks',
  UPDATE_ALBUM = '/creator/albums/:albumId',
  UPDATE_TRACK = '/creator/tracks/:trackId',
}
