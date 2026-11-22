export const Permissions = {
  ARCHIVE: 'archive',
  BAN: 'ban',
  CHANGE_PASSWORD: 'change_password',
  CHANGE_STATUS: 'change_status',
  CREATE: 'create',
  DELETE: 'delete',
  DOWNLOAD: 'download',
  END: 'end',
  EXPORT: 'export',
  FINALIZE: 'finalize',
  IMPORT: 'import',
  PERMANENT_DELETE: 'permanent_delete',
  PRINT: 'print',
  PUBLISH: 'publish',
  READ: 'read',
  READ_HISTORY: 'read_history',
  READ_LIST: 'read_list',
  READ_ONE: 'read_one',
  REPLY: 'reply',
  RESTORE: 'restore',
  START: 'start',
  UPDATE: 'update',
  UPLOAD: 'upload',
  VERIFY: 'verify',
  WATCH: 'watch', // Can user follow any happened interaction
}

export const PermissionPlaces = {}
export enum AuthApiRoutes {
  ADMIN_USER = '/admin/users/:id',
  ADMIN_USERS = '/admin/users',
  LOGIN = '/auth/login',
  LOGOUT = '/auth/logout',
  ME = '/auth/me',
  REFRESH = '/auth/refresh',
  REGISTER = '/auth/register',
}
