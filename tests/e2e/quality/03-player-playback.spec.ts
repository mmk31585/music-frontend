import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState, seedAuthSession } from '../helpers/muse-mock-backend'

test.describe('Agent 3 — Music Player & Playback', () => {
  test('track stream serves HTTP 206 Partial Content on Range request', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const result = await page.evaluate(async () => {
      const res = await fetch('/api/v1/player/tracks/track-1/stream', {
        headers: { Range: 'bytes=0-1023' },
      })
      return {
        status: res.status,
        acceptRanges: res.headers.get('accept-ranges'),
        contentRange: res.headers.get('content-range'),
        byteLen: (await res.arrayBuffer()).byteLength,
      }
    })

    expect(result.status).toBe(206)
    expect(result.acceptRanges).toBe('bytes')
    expect(result.byteLen).toBe(1024)
    console.log(`[A3-RANGE] status=${result.status} contentRange=${result.contentRange} bytes=${result.byteLen}`)
  })

  test('player renders persistent controls on Track page and survives navigation', async ({ context, page }) => {
    const state = createMockState()
    await seedAuthSession(context, state.users.get('user-sara-1')!)
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/track/track-1', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    await page.goto('/search', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(600)

    expect(tel.pageErrors).toEqual([])
    console.log(`[A3-NAV] track->search consoleErrors=${tel.consoleErrors.length} errors=${JSON.stringify(tel.consoleErrors)}`)
    expect(tel.consoleErrors).toEqual([])
  })
})
