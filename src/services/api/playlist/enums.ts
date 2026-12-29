/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum PlaylistApiRoutes {
  ACTIVITIES = '/playlists/:playlistId/activities',
  ADD_TRACK = '/playlists/:playlistId/tracks',

  CREATE = '/playlists',

  DELETE = '/playlists/:id',
  GET = '/playlists/:playlistId',
  INVITATION_ACCEPT = '/playlists/invitations/:invitationId/accept',
  INVITATION_DECLINE = '/playlists/invitations/:invitationId/decline',
  INVITATIONS_ME = '/playlists/invitations/me',
  INVITE_MEMBER = '/playlists/:playlistId/invitations',
  LEAVE = '/playlists/:playlistId/members/me',
  LIST_COLLABORATORS = '/playlists/:playlistId/collaborators',
  LIST_MY = '/playlists/me',
  LIST_PUBLIC = '/playlists',
  MEMBER_REMOVE = '/playlists/:playlistId/members/:userId',
  MEMBER_ROLE = MEMBER_REMOVE,
  MEMBERS = '/playlists/:playlistId/members',
  REMOVE_TRACK = '/playlists/:playlistId/tracks/:trackId',
  REORDER_TRACKS = '/playlists/:playlistId/tracks/reorder',
  REVOKE_INVITATION = '/playlists/:playlistId/invitations/:invitationId',
  SET_COLLABORATIVE = '/playlists/:playlistId/collaborative',
  TRANSFER_OWNERSHIP = '/playlists/:playlistId/transfer-ownership',
}
