import { describe, expect, it } from 'vitest'

import type { FeaturedListItem } from '@/services/api/featured'

import {
  computeFeaturedStatus,
  featuredStatusLabel,
  featuredStatusVariant,
  runeCount,
  toTehranLocal,
  toUtcIso,
} from '@/composables/admin/useAdminFeatured'

function makeFeaturedItem(overrides: Partial<FeaturedListItem> = {}): FeaturedListItem {
  return {
    end_at: null,
    featured_id: '00000000-0000-0000-0000-000000000001',
    is_expired: false,
    is_live: false,
    priority: 0,
    start_at: null,
    status: 'published',
    ...overrides,
  }
}

describe('computeFeaturedStatus', () => {
  it('returns disabled for disabled items', () => {
    expect(computeFeaturedStatus(makeFeaturedItem({ status: 'disabled' }))).toBe('disabled')
  })

  it('returns draft for draft items', () => {
    expect(computeFeaturedStatus(makeFeaturedItem({ status: 'draft' }))).toBe('draft')
  })

  it('returns expired when end_at is in the past', () => {
    const past = new Date(Date.now() - 100000).toISOString()
    expect(computeFeaturedStatus(makeFeaturedItem({ end_at: past, status: 'published' }))).toBe(
      'expired',
    )
  })

  it('returns scheduled when start_at is in the future', () => {
    const future = new Date(Date.now() + 100000).toISOString()
    expect(
      computeFeaturedStatus(makeFeaturedItem({ start_at: future, status: 'published' })),
    ).toBe('scheduled')
  })

  it('returns published when live (start <= now < end)', () => {
    const past = new Date(Date.now() - 100000).toISOString()
    const future = new Date(Date.now() + 100000).toISOString()
    expect(
      computeFeaturedStatus(
        makeFeaturedItem({ end_at: future, start_at: past, status: 'published' }),
      ),
    ).toBe('published')
  })
})

describe('featuredStatusLabel', () => {
  it('returns Persian labels', () => {
    expect(featuredStatusLabel('draft')).toBe('پیش‌نویس')
    expect(featuredStatusLabel('published')).toBe('فعال')
    expect(featuredStatusLabel('scheduled')).toBe('برنامه‌ریزی شده')
    expect(featuredStatusLabel('expired')).toBe('منقضی شده')
    expect(featuredStatusLabel('disabled')).toBe('غیرفعال')
  })
})

describe('featuredStatusVariant', () => {
  it('returns color variants', () => {
    expect(featuredStatusVariant('published')).toBe('success')
    expect(featuredStatusVariant('draft')).toBe('info')
    expect(featuredStatusVariant('scheduled')).toBe('warning')
    expect(featuredStatusVariant('expired')).toBe('secondary')
    expect(featuredStatusVariant('disabled')).toBe('danger')
  })
})

describe('runeCount', () => {
  it('counts characters correctly', () => {
    expect(runeCount('')).toBe(0)
    expect(runeCount('abc')).toBe(3)
    expect(runeCount('سلام')).toBe(4)
    expect(runeCount('hello world')).toBe(11)
  })
})

describe('toTehranLocal / toUtcIso', () => {
  it('converts UTC to Tehran local', () => {
    const utc = '2026-01-15T10:30:00.000Z'
    const local = toTehranLocal(utc)
    expect(local).toBeTruthy()
    // Verify local has +3:30 offset from UTC (10:30 + 3:30 = 14:00)
    expect(local).toBe('2026-01-15T14:00')
  })

  it('converts Tehran local back to UTC', () => {
    const local = '2026-01-15T14:00'
    const utc = toUtcIso(local)
    expect(utc).toBeTruthy()
    // Verify the result is a valid ISO UTC string
    expect(utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  })

  it('returns null for invalid input', () => {
    expect(toTehranLocal(null)).toBeNull()
    expect(toTehranLocal(undefined)).toBeNull()
    expect(toTehranLocal('not-a-date')).toBeNull()
    expect(toUtcIso(null)).toBeNull()
    expect(toUtcIso('not-a-date')).toBeNull()
  })
})
