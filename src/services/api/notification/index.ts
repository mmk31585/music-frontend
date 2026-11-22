export { NotificationApiRoutes } from './enums'
export type * from './routes'
export {
  getNotificationsLegacy as getNotifications,
  markAllReadLegacy as markAllRead,
  markReadLegacy as markRead,
  NotificationType,
  useNotificationApi,
} from './routes'
