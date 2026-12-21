import {
  CONTENT_REPORT_CATEGORIES,
  FEEDBACK_AREAS,
  FEEDBACK_CATEGORIES,
  METADATA_FIELDS,
  REPORT_STATUSES,
} from './enums'

export type ContentReportCategory = (typeof CONTENT_REPORT_CATEGORIES)[number]
export type FeedbackArea = (typeof FEEDBACK_AREAS)[number]
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]
export type MetadataField = (typeof METADATA_FIELDS)[number]
export type ReportEntityType = 'album' | 'artist' | 'playlist' | 'track'
export type ReportKind = 'content' | 'feedback'
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export interface SubmitContentReportPayload {
  category: ContentReportCategory
  description: string
  entity_id?: string
  entity_title?: string
  entity_type?: ReportEntityType
  metadata_field?: MetadataField
  suggested_value?: string
}

export interface SubmitFeedbackPayload {
  area: FeedbackArea
  category: FeedbackCategory
  description: string
  subject: string
}

export interface ReportHistoryEntry {
  actor_name?: null | string
  actor_role?: null | string
  created_at: string
  from_status?: null | string
  id?: string
  internal_note?: null | string
  public_note?: null | string
  to_status: string
}

export interface ReportItem {
  area?: null | string
  category: string
  created_at: string
  description: string
  entity_id?: null | string
  entity_title?: null | string
  entity_type?: null | string
  history?: ReportHistoryEntry[]
  id: string
  internal_note?: null | string
  kind: ReportKind | string
  metadata_field?: null | string
  public_note?: null | string
  reporter_id?: null | string
  reporter_name?: null | string
  reporter_phone?: null | string
  status: ReportStatus | string
  subject?: null | string
  suggested_value?: null | string
  timeline?: ReportHistoryEntry[]
  tracking_code: string
  updated_at?: null | string
}

export interface ReportListParams {
  area?: string
  category?: string
  kind?: string
  limit?: number
  page?: number
  q?: string
  status?: string
}

export interface ReportListResponse {
  items: ReportItem[]
  limit?: number
  page: number
  total: number
}

export interface UpdateReportStatusPayload {
  internal_note?: string
  public_note?: string
  status: Exclude<ReportStatus, 'SUBMITTED'> | string
}

export interface ReportSubmitResult {
  id: string
  status?: string
  tracking_code: string
}

// ── Persian Labels & Option Lists ──────────────────────────────────────────

export const CONTENT_REPORT_CATEGORY_OPTIONS: Array<{
  description: string
  label: string
  value: ContentReportCategory
}> = [
  {
    description: 'فایل صوتی اشتباه، خراب یا متعلق به اثر دیگری است.',
    label: 'فایل صوتی اشتباه',
    value: 'WRONG_AUDIO',
  },
  {
    description: 'نام آهنگ، هنرمند، آلبوم، کاور، تاریخ انتشار یا ژانر نادرست است.',
    label: 'اطلاعات نادرست',
    value: 'INCORRECT_METADATA',
  },
  {
    description: 'محتوا نامناسب، توهین‌آمیز یا دارای نقض قوانین است.',
    label: 'محتوای نامناسب',
    value: 'INAPPROPRIATE_CONTENT',
  },
]

export const METADATA_FIELD_OPTIONS: Array<{ label: string; value: MetadataField }> = [
  { label: 'عنوان اثر', value: 'title' },
  { label: 'نام هنرمند', value: 'artist' },
  { label: 'نام آلبوم', value: 'album' },
  { label: 'تاریخ انتشار', value: 'release_date' },
  { label: 'تصویر کاور', value: 'cover' },
  { label: 'ژانر / سبک', value: 'genre' },
  { label: 'عوامل و سازندگان', value: 'credits' },
  { label: 'سایر موارد', value: 'other' },
]

export const FEEDBACK_CATEGORY_OPTIONS: Array<{ label: string; value: FeedbackCategory }> = [
  { label: 'گزارش خطا / باگ', value: 'BUG' },
  { label: 'پیشنهاد قابلیت جدید', value: 'FEATURE_REQUEST' },
  { label: 'بازخورد تجربه کاربری', value: 'UX_FEEDBACK' },
  { label: 'سرعت و عملکرد', value: 'PERFORMANCE' },
  { label: 'عمومی', value: 'GENERAL' },
]

export const FEEDBACK_AREA_OPTIONS: Array<{ label: string; value: FeedbackArea }> = [
  { label: 'پخش‌کننده (Player)', value: 'PLAYER' },
  { label: 'جستجو', value: 'SEARCH' },
  { label: 'مرور و دسته‌بندی', value: 'BROWSE' },
  { label: 'صفحه خانه', value: 'HOME' },
  { label: 'کتابخانه', value: 'LIBRARY' },
  { label: 'حساب کاربری', value: 'ACCOUNT' },
  { label: 'سایر بخش‌ها', value: 'OTHER' },
]

export const REPORT_STATUS_META: Record<
  string,
  { badgeClass: string; label: string }
> = {
  ACCEPTED: {
    badgeClass: 'bg-success-subtle text-success border border-success/25',
    label: 'پذیرفته‌شده',
  },
  CLOSED: {
    badgeClass: 'bg-surface-hover text-secondary border border-border-subtle',
    label: 'بسته‌شده',
  },
  NEEDS_MORE_INFO: {
    badgeClass: 'bg-warning-subtle text-warning border border-warning/25',
    label: 'نیاز به اطلاعات بیشتر',
  },
  OPEN: {
    badgeClass: 'bg-info-subtle text-info border border-info/25',
    label: 'ثبت‌شده',
  },
  REJECTED: {
    badgeClass: 'bg-danger-subtle text-danger border border-danger/25',
    label: 'رد‌شده',
  },
  RESOLVED: {
    badgeClass: 'bg-success-subtle text-success border border-success/25',
    label: 'برطرف‌شده',
  },
  SUBMITTED: {
    badgeClass: 'bg-info-subtle text-info border border-info/25',
    label: 'ثبت‌شده',
  },
  UNDER_REVIEW: {
    badgeClass: 'bg-warning-subtle text-warning border border-warning/25',
    label: 'در حال بررسی',
  },
}

export const REPORT_ENTITY_LABELS: Record<string, string> = {
  album: 'آلبوم',
  artist: 'هنرمند',
  playlist: 'پلی‌لیست',
  track: 'آهنگ',
}

export function getReportCategoryLabel(category?: null | string): string {
  if (!category) return '—'
  const c = CONTENT_REPORT_CATEGORY_OPTIONS.find((x) => x.value === category)
  if (c) return c.label
  const f = FEEDBACK_CATEGORY_OPTIONS.find((x) => x.value === category)
  if (f) return f.label
  return category
}

export function getFeedbackAreaLabel(area?: null | string): string {
  if (!area) return '—'
  return FEEDBACK_AREA_OPTIONS.find((x) => x.value === area)?.label ?? area
}

export function getMetadataFieldLabel(field?: null | string): string {
  if (!field) return '—'
  return METADATA_FIELD_OPTIONS.find((x) => x.value === field)?.label ?? field
}

export function getReportStatusMeta(status?: null | string) {
  if (!status) {
    return {
      badgeClass: 'bg-surface-hover text-secondary border border-border-subtle',
      label: 'نامشخص',
    }
  }
  return (
    REPORT_STATUS_META[status.toUpperCase()] ?? {
      badgeClass: 'bg-surface-hover text-secondary border border-border-subtle',
      label: status,
    }
  )
}
