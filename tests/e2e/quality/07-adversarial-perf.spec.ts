import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState, seedAuthSession } from '../helpers/muse-mock-backend'

test.describe('Agents 10 & 11 — Adversarial, Edge Cases & Performance', () => {
  test('invalid route renders 404 gracefully without page crash', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/this-route-does-not-exist-xyz', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(800)

    expect(tel.pageErrors).toEqual([])
    console.log(`[A10-404] rendered invalid route, consoleErrors=${tel.consoleErrors.length}`)
  })

  test('non-admin hitting /admin/users is blocked cleanly without page crash', async ({ context, page }) => {
    const state = createMockState()
    await seedAuthSession(context, state.users.get('user-sara-1')!)
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/admin/users', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)

    expect(new URL(page.url()).pathname).not.toContain('/admin/users')
    expect(tel.pageErrors).toEqual([])
    console.log(`[A10-ADMIN] redirected to ${page.url()}`)
  })
})
