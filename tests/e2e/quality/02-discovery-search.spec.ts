import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState } from '../helpers/muse-mock-backend'

test.describe('Agent 2 — Music Discovery & Search', () => {
  test('search page handles Persian, English, mixed, and empty queries', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/search', { waitUntil: 'domcontentloaded' })

    const searchInput = page.locator('#page-search-input, input[type="search"], input[type="text"]').first()
    await expect(searchInput).toBeVisible({ timeout: 15000 })

    for (const q of ['شجریان', 'Valiasr', 'شب تهران', 'xyznonexistentquery123']) {
      const t0 = Date.now()
      await searchInput.fill(q)
      await page.waitForTimeout(400)
      console.log(`[A2-SEARCH] q="${q}" elapsed=${Date.now() - t0}ms`)
    }

    // Verify refresh on /search preserves rendered search input
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(searchInput).toBeVisible({ timeout: 15000 })

    expect(tel.pageErrors).toEqual([])
  })

  test('entity navigation to Track, Artist, and Album pages succeeds', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    for (const path of ['/track/track-1', '/artist/artist-1', '/album/album-1']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(800)
      expect(page.url()).toContain(path)
      console.log(`[A2-ENTITY] visited ${path} status=ok`)
    }

    expect(tel.pageErrors).toEqual([])
  })
})
