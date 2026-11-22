/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum SocialApiRoutes {
  CLUB = '/social/clubs/:id',

  CLUB_BROWSE = '/social/clubs/browse',
  CLUB_DETAIL = '/social/clubs/:id/detail',
  CLUB_DISCUSSION = '/social/discussions/:id',
  CLUB_DISCUSSION_REPLIES = '/social/discussions/:id/replies',
  CLUB_DISCUSSION_REPLY_DELETE = '/social/discussions/:id/replies/:replyId',

  // Club Discussions (Phase 6)
  CLUB_DISCUSSIONS = '/social/clubs/:clubId/discussions',
  CLUB_JOIN = '/social/clubs/:id/join',
  CLUB_LAUNCH_PARTY = '/social/clubs/:id/launch-party',
  CLUB_LEAVE = '/social/clubs/:id/leave',
  CLUB_MEMBERS = '/social/clubs/:id/members',

  CLUB_POSTS = '/social/clubs/:id/posts',
  // Music Clubs (Phase 5)
  CLUBS = '/social/clubs',
  DISCUSSION_REPLIES = '/social/discussions/:id/replies',
  // Discussions
  DISCUSSIONS = '/social/discussions',
  FEED = '/social/feed',
  FOLLOW = '/social/follow/:userId',

  FOLLOWERS = '/social/followers/:userId',
  FOLLOWING = '/social/following/:userId',
  IS_FOLLOWING = '/social/is-following/:userId',
  // Listening Parties
  PARTIES = '/social/parties',
  PARTY = '/social/parties/:id',
  PARTY_JOIN = '/social/parties/:id/join',
  PARTY_LEAVE = '/social/parties/:id/leave',
  PARTY_STATUS = '/social/parties/:id/status',
  // Track Ratings
  RATINGS = '/social/ratings',

  ROOM = '/social/rooms/:id',
  ROOM_JOIN = '/social/rooms/:id/join',

  ROOM_LEAVE = '/social/rooms/:id/leave',
  ROOM_PARTICIPANTS = '/social/rooms/:id/participants',
  ROOM_QUEUE = '/social/rooms/:id/queue',
  // Live Rooms
  ROOMS = '/social/rooms',

  TRACK_RATINGS = '/social/ratings/:trackId',
  UNFOLLOW = '/social/unfollow/:userId',
}
