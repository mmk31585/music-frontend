import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState, seedAuthSession } from '../helpers/muse-mock-backend'

test.describe('Agent 4 — Library & Playlists', () => {
  test('authenticated user can access Library and Playlist detail page', async ({ context, page }) => {
    const state = createMockState()
    await seedAuthSession(context, state.users.get('user-sara-1')!)
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/library', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1200)
    expect(page.url()).toContain('/library')

    await page.goto('/playlist/pl-1', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    expect(page.url()).toContain('/playlist/pl-1')

    expect(tel.pageErrors).toEqual([])
    console.log(`[A4-LIB] library & playlist rendered, failedApi=${tel.failedRequests.length}`)
  })
})
