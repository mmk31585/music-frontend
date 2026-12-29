import { describe, expect, it } from 'vitest'

import type { DraftListItem } from '@/services/api/ingestion/types'

import {
  buildReviewQueueIds,
  getSelectedReviewableIds,
  isIngestionSortKey,
  isMetadataOnlyDraft,
  isSpotifyMetadataDraft,
  pipelineStageForStatus,
  pruneSelectedDraftIds,
  sortIngestionDrafts,
  toBackendIngestionSort,
} from '@/utils/ingestionQueue'

function makeDraft(overrides: Partial<DraftListItem> & { id: string }): DraftListItem {
  return {
    createdAt: '2026-12-20T10:00:00Z',
    fileSize: 1024,
    format: 'mp3',
    originalFilename: `${overrides.id}.mp3`,
    status: 'pending',
    ...overrides,
  }
}

describe('ingestionQueue helpers', () => {
  const sample: DraftListItem[] = [
    makeDraft({ createdAt: '2026-12-25T10:00:00Z', id: 'published-1', status: 'published', title: 'Zzz' }),
    makeDraft({ createdAt: '2026-12-21T10:00:00Z', id: 'review-old', status: 'review', title: 'Bbb' }),
    makeDraft({ createdAt: '2026-12-24T10:00:00Z', id: 'pending-new', status: 'pending', title: 'Aaa' }),
    makeDraft({ createdAt: '2026-12-26T10:00:00Z', id: 'review-new', status: 'needs_review', title: 'Ccc' }),
    makeDraft({ createdAt: '2026-12-22T10:00:00Z', id: 'failed-1', status: 'enrichment_failed', title: 'Ddd' }),
    makeDraft({ createdAt: '2026-12-23T10:00:00Z', id: 'accepted-1', status: 'accepted', title: 'Eee' }),
  ]

  it('validates sort keys accurately', () => {
    expect(isIngestionSortKey('review_first')).toBe(true)
    expect(isIngestionSortKey('newest')).toBe(true)
    expect(isIngestionSortKey('oldest')).toBe(true)
    expect(isIngestionSortKey('status')).toBe(true)
    expect(isIngestionSortKey('title')).toBe(true)
    expect(isIngestionSortKey('bogus')).toBe(false)
    expect(isIngestionSortKey(undefined)).toBe(false)
  })

  it('sorts review_first with ready drafts first, then accepted, pending, failed, published', () => {
    const sorted = sortIngestionDrafts(sample, 'review_first')
    expect(sorted.map((d) => d.id)).toEqual([
      'review-new',
      'review-old',
      'accepted-1',
      'pending-new',
      'failed-1',
      'published-1',
    ])
  })

  it('sorts newest and oldest by createdAt', () => {
    expect(sortIngestionDrafts(sample, 'newest')[0]?.id).toBe('review-new')
    expect(sortIngestionDrafts(sample, 'oldest')[0]?.id).toBe('review-old')
  })

  it('sorts by title', () => {
    const sorted = sortIngestionDrafts(sample, 'title')
    expect(sorted[0]?.id).toBe('pending-new')
    expect(sorted[sorted.length - 1]?.id).toBe('published-1')
  })

  it('buildReviewQueueIds excludes published and preserves sorted order', () => {
    expect(buildReviewQueueIds(sample, 'review_first')).toEqual([
      'review-new',
      'review-old',
      'accepted-1',
      'pending-new',
      'failed-1',
    ])
  })

  it('maps draft status to pipeline stage index 0..3', () => {
    expect(pipelineStageForStatus(undefined)).toBe(0)
    expect(pipelineStageForStatus('pending')).toBe(1)
    expect(pipelineStageForStatus('enriching')).toBe(1)
    expect(pipelineStageForStatus('enrichment_failed')).toBe(1)
    expect(pipelineStageForStatus('review')).toBe(2)
    expect(pipelineStageForStatus('needs_review')).toBe(2)
    expect(pipelineStageForStatus('accepted')).toBe(2)
    expect(pipelineStageForStatus('published')).toBe(3)
  })

  it('maps frontend sort keys to backend sort query params', () => {
    expect(toBackendIngestionSort('review_first')).toBe('review')
    expect(toBackendIngestionSort('newest')).toBe('newest')
    expect(toBackendIngestionSort('oldest')).toBe('oldest')
    expect(toBackendIngestionSort('status')).toBe('status')
    expect(toBackendIngestionSort('title')).toBeUndefined()
  })

  it('detects metadata-only drafts from spotify_metadata format or zero fileSize', () => {
    expect(isMetadataOnlyDraft({ fileSize: 1024, format: 'mp3' })).toBe(false)
    expect(isMetadataOnlyDraft({ fileSize: 0, format: 'mp3' })).toBe(true)
    expect(isMetadataOnlyDraft({ fileSize: 100, format: 'spotify_metadata' })).toBe(true)
    expect(isMetadataOnlyDraft({ fileSize: 0, format: 'SPOTIFY_METADATA' })).toBe(true)
  })

  it('detects spotify metadata drafts from format or extractedMetadata.source', () => {
    expect(isSpotifyMetadataDraft({ format: 'mp3' })).toBe(false)
    expect(isSpotifyMetadataDraft({ format: 'spotify_metadata' })).toBe(true)
    expect(
      isSpotifyMetadataDraft({
        extractedMetadata: { source: 'spotify_metadata' },
        format: 'unknown',
      }),
    ).toBe(true)
  })

  it('prunes selected draft ids to currently visible rows', () => {
    const selected = new Set(['a', 'b', 'c'])
    const pruned = pruneSelectedDraftIds(selected, ['b', 'd'])
    expect(Array.from(pruned)).toEqual(['b'])
    expect(Array.from(pruneSelectedDraftIds(selected, ['x', 'y']))).toEqual([])
  })

  it('returns only selected reviewable ids in sorted queue order', () => {
    const selected = new Set(['pending-new', 'published-1', 'review-new'])
    expect(getSelectedReviewableIds(sample, selected, 'review_first')).toEqual([
      'review-new',
      'pending-new',
    ])
  })
})
