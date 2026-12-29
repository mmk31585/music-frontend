import { describe, expect, it, vi } from 'vitest'

import type { DraftListItem } from '@/services/api/ingestion/types'

import {
  batchFileKey,
  DEFAULT_INGESTION_PAGE_SIZE,
  findCatalogDuplicate,
  findDraftDuplicate,
  formatMB,
  formatSpeedMBps,
  getRetryDelayMs,
  INGESTION_PAGE_SIZE_OPTIONS,
  INGESTION_PAGE_SIZE_STORAGE_KEY,
  isCancelUploadError,
  isDuplicateUploadError,
  isRetryableUploadError,
  isValidIngestionPageSize,
  normalizeMatchText,
  parseArtistTitleFromFilename,
  parsePageQuery,
  persistIngestionPageSize,
  readPersistedIngestionPageSize,
  type StorageLike,
} from '@/utils/ingestionUpload'

function makeMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

function makeDraft(overrides: Partial<DraftListItem> & { id: string }): DraftListItem {
  return {
    createdAt: '2026-12-20T10:00:00Z',
    fileSize: 4096,
    format: 'mp3',
    originalFilename: `${overrides.id}.mp3`,
    status: 'review',
    ...overrides,
  }
}

describe('ingestionUpload pagination persistence', () => {
  it('supports 10, 20, 50, 100 and defaults to 50', () => {
    expect(INGESTION_PAGE_SIZE_OPTIONS).toEqual([10, 20, 50, 100])
    expect(DEFAULT_INGESTION_PAGE_SIZE).toBe(50)
    expect(isValidIngestionPageSize(10)).toBe(true)
    expect(isValidIngestionPageSize(20)).toBe(true)
    expect(isValidIngestionPageSize(50)).toBe(true)
    expect(isValidIngestionPageSize(100)).toBe(true)
    expect(isValidIngestionPageSize(7)).toBe(false)
    expect(isValidIngestionPageSize(250)).toBe(false)
  })

  it('persists and reads valid page size from storage', () => {
    const storage = makeMemoryStorage()
    expect(readPersistedIngestionPageSize(storage)).toBe(50)

    persistIngestionPageSize(100, storage)
    expect(storage.getItem(INGESTION_PAGE_SIZE_STORAGE_KEY)).toBe('100')
    expect(readPersistedIngestionPageSize(storage)).toBe(100)

    persistIngestionPageSize(20, storage)
    expect(readPersistedIngestionPageSize(storage)).toBe(20)
  })

  it('falls back safely on invalid values or storage errors', () => {
    const corrupt = makeMemoryStorage({ [INGESTION_PAGE_SIZE_STORAGE_KEY]: 'not-a-number' })
    expect(readPersistedIngestionPageSize(corrupt)).toBe(50)

    const unsupported = makeMemoryStorage({ [INGESTION_PAGE_SIZE_STORAGE_KEY]: '999' })
    expect(readPersistedIngestionPageSize(unsupported)).toBe(50)

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readPersistedIngestionPageSize(throwingStorage)).toBe(50)
    expect(persistIngestionPageSize(20, throwingStorage)).toBe(20)
    expect(persistIngestionPageSize(15, throwingStorage)).toBe(50)
  })

  it('parses URL page query safely', () => {
    expect(parsePageQuery('3')).toBe(3)
    expect(parsePageQuery('0')).toBe(1)
    expect(parsePageQuery('-2')).toBe(1)
    expect(parsePageQuery('abc')).toBe(1)
    expect(parsePageQuery(undefined)).toBe(1)
    expect(parsePageQuery(['4', '2'])).toBe(4)
  })
})

describe('ingestionUpload duplicate detection', () => {
  it('normalizes Persian/Arabic characters, digits, and ZWNJ', () => {
    expect(normalizeMatchText('سیاوش قميشي - بغض')).toBe(normalizeMatchText('سیاوش قمیشی - بغض'))
    expect(normalizeMatchText('مي‌روم')).toBe(normalizeMatchText('میروم'))
    expect(normalizeMatchText('Track ۱۲')).toBe('track 12')
  })

  it('parses artist and title from filename', () => {
    expect(parseArtistTitleFromFilename('01 - Shadmehr - Taghdir.mp3')).toEqual({
      artist: 'Shadmehr',
      title: 'Taghdir',
    })
    expect(parseArtistTitleFromFilename('سیاوش قمیشی – جزیره.flac')).toEqual({
      artist: 'سیاوش قمیشی',
      title: 'جزیره',
    })
    expect(parseArtistTitleFromFilename('single_track_name.m4a')).toEqual({
      artist: '',
      title: 'single track name',
    })
  })

  it('generates consistent in-batch keys ignoring extension casing and Arabic variants', () => {
    expect(batchFileKey({ name: 'قميشي.MP3', size: 1234 })).toBe(
      batchFileKey({ name: 'قمیشی.mp3', size: 1234 }),
    )
    expect(batchFileKey({ name: 'track.mp3', size: 100 })).not.toBe(
      batchFileKey({ name: 'track.mp3', size: 101 }),
    )
  })

  it('matches draft duplicates by exact SHA-256 hash as hard duplicate', () => {
    const drafts = [makeDraft({ fileHash: 'abc123def456', id: 'd-1', title: 'Taghdir' })]
    const match = findDraftDuplicate({ name: 'renamed-copy.mp3', size: 9999 }, 'ABC123DEF456', drafts)
    expect(match).toEqual({
      existingId: 'd-1',
      existingStatus: 'review',
      existingTitle: 'Taghdir',
      hard: true,
      kind: 'draft',
      reason: 'از قبل موجود است',
    })
  })

  it('matches draft duplicates by filename + size or normalized artist + title as soft duplicate', () => {
    const drafts = [
      makeDraft({
        artist: 'شادمهر عقیلی',
        fileSize: 5555,
        id: 'd-2',
        originalFilename: 'different.mp3',
        title: 'تقدیر',
      }),
    ]
    const byMeta = findDraftDuplicate({ name: 'شادمهر - تقدیر.mp3', size: 8888 }, null, drafts)
    expect(byMeta?.kind).toBe('draft')
    expect(byMeta?.hard).toBe(false)
    expect(byMeta?.existingId).toBe('d-2')

    const byFile = findDraftDuplicate({ name: 'different.mp3', size: 5555 }, null, drafts)
    expect(byFile?.existingId).toBe('d-2')
  })

  it('matches published catalog track duplicates by normalized title and artist', () => {
    const match = findCatalogDuplicate(
      { artist: 'Shadmehr', title: 'Taghdir' },
      [{ artistName: 'Shadmehr Aghili', id: 'track-9', title: 'Taghdir' }],
    )
    expect(match).toEqual({
      existingId: 'track-9',
      existingTitle: 'Taghdir',
      hard: false,
      kind: 'catalog',
      reason: 'از قبل موجود است',
    })

    const noMatch = findCatalogDuplicate(
      { artist: 'Another Artist', title: 'Taghdir' },
      [{ artistName: 'Shadmehr Aghili', id: 'track-9', title: 'Taghdir' }],
    )
    expect(noMatch).toBeNull()
  })
})

describe('ingestionUpload error classification & formatting', () => {
  it('detects duplicate errors across HTTP 409, CONFLICT code, and messages', () => {
    expect(isDuplicateUploadError({ response: { status: 409 } })).toBe(true)
    expect(isDuplicateUploadError({ data: { code: 'CONFLICT' } })).toBe(true)
    expect(isDuplicateUploadError({ message: 'this file already exists in the catalog' })).toBe(true)
    expect(isDuplicateUploadError({ message: 'این فایل تکراری است' })).toBe(true)
    expect(isDuplicateUploadError({ message: 'internal server error', response: { status: 500 } })).toBe(
      false,
    )
  })

  it('detects canceled and retryable upload errors accurately', () => {
    const ctrl = new AbortController()
    expect(isCancelUploadError({ code: 'ERR_CANCELED' })).toBe(true)
    expect(isCancelUploadError({ name: 'AbortError' })).toBe(true)
    expect(isCancelUploadError({ message: 'canceled' })).toBe(true)
    ctrl.abort()
    expect(isCancelUploadError(new Error('network'), ctrl.signal)).toBe(true)

    expect(isRetryableUploadError({ response: { status: 429 } })).toBe(true)
    expect(isRetryableUploadError({ response: { status: 503 } })).toBe(true)
    expect(isRetryableUploadError({ code: 'ERR_NETWORK' })).toBe(true)
    expect(isRetryableUploadError({ response: { status: 400 } })).toBe(false)
  })

  it('respects Retry-After header when computing retry delay', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(getRetryDelayMs({ response: { headers: { 'retry-after': '4' } } }, 1)).toBe(4000)
    expect(getRetryDelayMs({}, 1)).toBe(1500)
    expect(getRetryDelayMs({}, 2)).toBe(3000)
    vi.restoreAllMocks()
  })

  it('formats MB and upload speed with Persian digits', () => {
    expect(formatMB(5 * 1024 * 1024)).toBe('۵.۰')
    expect(formatSpeedMBps(2.5 * 1024 * 1024)).toBe('۲.۵ مگ/ثانیه')
    expect(formatSpeedMBps(512 * 1024)).toBe('۵۱۲ ک‌با/ثانیه')
    expect(formatSpeedMBps(0)).toBe('')
  })
})
