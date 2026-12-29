import type { DraftListItem } from '@/services/api/ingestion/types'

export type IngestionSortKey = 'newest' | 'oldest' | 'review_first' | 'status' | 'title'

export interface IngestionSortOption {
  label: string
  value: IngestionSortKey
}

export const INGESTION_SORT_OPTIONS: IngestionSortOption[] = [
  { label: 'آماده بررسی (اولویت)', value: 'review_first' },
  { label: 'جدیدترین', value: 'newest' },
  { label: 'قدیمی‌ترین', value: 'oldest' },
  { label: 'بر اساس وضعیت', value: 'status' },
  { label: 'عنوان (الفبا)', value: 'title' },
]

export const REVIEW_STATUS_PRIORITY: Record<string, number> = {
  accepted: 1,
  approved: 1,
  enriching: 3,
  enrichment_failed: 4,
  needs_review: 0,
  pending: 2,
  published: 6,
  refetching: 3,
  rejected: 5,
  review: 0,
}

export function isIngestionSortKey(value: unknown): value is IngestionSortKey {
  return (
    value === 'review_first' ||
    value === 'newest' ||
    value === 'oldest' ||
    value === 'status' ||
    value === 'title'
  )
}

export function isReviewableDraftStatus(status: string): boolean {
  return (
    status === 'pending' ||
    status === 'review' ||
    status === 'needs_review' ||
    status === 'enrichment_failed' ||
    status === 'accepted' ||
    status === 'approved'
  )
}

export function isReadyForReviewStatus(status: string): boolean {
  return (
    status === 'review' ||
    status === 'needs_review' ||
    status === 'accepted' ||
    status === 'approved'
  )
}

function createdTimeMs(draft: DraftListItem): number {
  const t = Date.parse(draft.createdAt)
  return Number.isFinite(t) ? t : 0
}

function statusRank(status: string): number {
  return REVIEW_STATUS_PRIORITY[status] ?? 99
}

export function sortIngestionDrafts(
  items: readonly DraftListItem[],
  sortBy: IngestionSortKey = 'review_first',
): DraftListItem[] {
  const copy = [...items]
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return createdTimeMs(b) - createdTimeMs(a)
      case 'oldest':
        return createdTimeMs(a) - createdTimeMs(b)
      case 'status': {
        const rankDiff = statusRank(a.status) - statusRank(b.status)
        if (rankDiff !== 0) return rankDiff
        return createdTimeMs(b) - createdTimeMs(a)
      }
      case 'title': {
        const titleA = (a.title || a.originalFilename || '').trim()
        const titleB = (b.title || b.originalFilename || '').trim()
        return titleA.localeCompare(titleB, 'fa')
      }
      case 'review_first':
      default: {
        const rankDiff = statusRank(a.status) - statusRank(b.status)
        if (rankDiff !== 0) return rankDiff
        return createdTimeMs(b) - createdTimeMs(a)
      }
    }
  })
  return copy
}

export function buildReviewQueueIds(
  items: readonly DraftListItem[],
  sortBy: IngestionSortKey = 'review_first',
): string[] {
  return sortIngestionDrafts(items, sortBy)
    .filter((d) => isReviewableDraftStatus(d.status))
    .map((d) => d.id)
}

export function getSelectedReviewableIds(
  items: readonly DraftListItem[],
  selectedIds: ReadonlySet<string>,
  sortBy: IngestionSortKey = 'review_first',
): string[] {
  if (selectedIds.size === 0) return []
  return buildReviewQueueIds(
    items.filter((d) => selectedIds.has(d.id)),
    sortBy,
  )
}

export function isMetadataOnlyDraft(
  draft: Pick<DraftListItem, 'fileSize' | 'format'>,
): boolean {
  return draft.format?.trim().toLowerCase() === 'spotify_metadata' || draft.fileSize <= 0
}

export function isSpotifyMetadataDraft(draft: {
  extractedMetadata?: null | { source?: string }
  format?: string
}): boolean {
  return (
    draft.format?.trim().toLowerCase() === 'spotify_metadata' ||
    draft.extractedMetadata?.source === 'spotify_metadata'
  )
}

export function pruneSelectedDraftIds(
  selectedIds: ReadonlySet<string>,
  visibleIds: readonly string[],
): Set<string> {
  if (selectedIds.size === 0) return new Set()
  const visibleSet = new Set(visibleIds)
  const next = new Set<string>()
  for (const id of selectedIds) {
    if (visibleSet.has(id)) next.add(id)
  }
  return next
}

/** Map frontend sort keys to the backend GET /admin/ingestion/drafts `sort` query param. */
export function toBackendIngestionSort(sortBy: IngestionSortKey): string | undefined {
  switch (sortBy) {
    case 'newest':
      return 'newest'
    case 'oldest':
      return 'oldest'
    case 'review_first':
      return 'review'
    case 'status':
      return 'status'
    case 'title':
      return undefined
  }
}

/**
 * Returns 0..3 index matching the 4-stage pipeline:
 * 0: آپلود (Upload)
 * 1: استخراج (Extract & Enrich)
 * 2: بررسی (Review)
 * 3: انتشار (Publish)
 */
export function pipelineStageForStatus(status: null | string | undefined): number {
  switch (status) {
    case 'accepted':
    case 'approved':
    case 'needs_review':
    case 'review':
      return 2
    case 'enriching':
    case 'enrichment_failed':
    case 'pending':
    case 'refetching':
      return 1
    case 'published':
      return 3
    case 'rejected':
      return 2
    default:
      return 0
  }
}
