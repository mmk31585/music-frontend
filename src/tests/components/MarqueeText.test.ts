import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import MarqueeText, { computeMarqueeMetrics } from '@/components/common/MarqueeText.vue'
import { detectTextDirection, isPersianText } from '@/utils/persian'

describe('detectTextDirection & isPersianText', () => {
  it('detects Persian/Arabic RTL titles correctly', () => {
    expect(detectTextDirection('شب‌های تهران')).toBe('rtl')
    expect(detectTextDirection('123 - خلیج فارس')).toBe('rtl')
    expect(isPersianText('شب‌های تهران')).toBe(true)
  })

  it('detects English/Latin LTR titles correctly', () => {
    expect(detectTextDirection('Blinding Lights')).toBe('ltr')
    expect(detectTextDirection('01. Midnight City (feat. Tehran)')).toBe('ltr')
    expect(isPersianText('Blinding Lights')).toBe(false)
  })

  it('falls back cleanly for empty or symbol-only strings', () => {
    expect(detectTextDirection('')).toBe('rtl')
    expect(detectTextDirection('', 'ltr')).toBe('ltr')
    expect(detectTextDirection('2026 — 12')).toBe('rtl')
    expect(isPersianText('')).toBe(false)
  })
})

describe('computeMarqueeMetrics', () => {
  it('returns non-overflowing metrics when text fits inside container', () => {
    expect(computeMarqueeMetrics(200, 180, 'rtl')).toEqual({
      distancePx: 0,
      durationMs: 0,
      overflowPx: 0,
      overflows: false,
    })
    expect(computeMarqueeMetrics(200, 201, 'ltr').overflows).toBe(false)
  })

  it('computes positive distance for RTL overflow and negative for LTR overflow', () => {
    const rtl = computeMarqueeMetrics(150, 290, 'rtl', 35, 1800)
    expect(rtl.overflows).toBe(true)
    expect(rtl.overflowPx).toBe(140)
    expect(rtl.distancePx).toBe(140)
    expect(rtl.durationMs).toBeGreaterThanOrEqual(8000)

    const ltr = computeMarqueeMetrics(150, 290, 'ltr', 35, 1800)
    expect(ltr.overflows).toBe(true)
    expect(ltr.overflowPx).toBe(140)
    expect(ltr.distancePx).toBe(-140)
    expect(ltr.durationMs).toBe(rtl.durationMs)
  })

  it('clamps duration to reasonable upper bound for very long titles', () => {
    const metrics = computeMarqueeMetrics(120, 2600, 'ltr', 20, 2000)
    expect(metrics.durationMs).toBeLessThanOrEqual(26000)
  })
})

describe('MarqueeText component', () => {
  it('sets dir automatically and wraps text in <bdi> without duplicating text', () => {
    const wrapperFa = mount(MarqueeText, {
      props: { text: 'یه آهنگ خیلی طولانی فارسی' },
    })
    expect(wrapperFa.attributes('dir')).toBe('rtl')
    expect(wrapperFa.find('bdi').text()).toBe('یه آهنگ خیلی طولانی فارسی')
    expect(wrapperFa.classes()).not.toContain('is-overflowing')

    const wrapperEn = mount(MarqueeText, {
      props: { text: 'A Very Long English Track Title' },
    })
    expect(wrapperEn.attributes('dir')).toBe('ltr')
    expect(wrapperEn.find('bdi').text()).toBe('A Very Long English Track Title')
    expect(wrapperEn.findAll('bdi')).toHaveLength(1)
  })

  it('respects explicit dir prop override and static align', () => {
    const wrapper = mount(MarqueeText, {
      props: {
        align: 'center',
        dir: 'ltr',
        text: 'متن فارسی',
      },
    })
    expect(wrapper.attributes('dir')).toBe('ltr')
    expect(wrapper.classes()).toContain('is-centered')
  })
})
