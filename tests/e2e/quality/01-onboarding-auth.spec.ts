import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState, seedAuthSession } from '../helpers/muse-mock-backend'

test.describe('Agent 1 — First-Time User & Onboarding', () => {
  test('guest landing on Home renders cleanly with zero 404 player calls', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    const t0 = Date.now()
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    const elapsed = Date.now() - t0

    const bodyText = await page.locator('body').innerText()
    expect(bodyText.length).toBeGreaterThan(0)
    expect(tel.pageErrors).toEqual([])
    expect(tel.failedRequests.filter((r) => r.status === 404 && r.url.includes('/player/tracks/'))).toEqual([])
    console.log(`[A1-LANDING] elapsed=${elapsed}ms consoleErrors=${tel.consoleErrors.length} failedApi=${tel.failedRequests.length}`)
  })

  test('auth page loads and accepts phone number input', async ({ context, page }) => {
    const state = createMockState()
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/auth', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)

    const phoneInput = page.locator('input[type="tel"], input[inputmode="tel"], input[type="text"]').first()
    await expect(phoneInput).toBeVisible()
    await phoneInput.fill('09121112233')

    expect(tel.pageErrors).toEqual([])
    console.log(`[A1-AUTH] phone input visible, consoleErrors=${tel.consoleErrors.length}`)
  })

  test('returning authenticated user lands on Home and persists session on reload', async ({ context, page }) => {
    const state = createMockState()
    const sara = state.users.get('user-sara-1')!
    await seedAuthSession(context, sara)
    await attachMockBackend(context, state)
    const tel = attachTelemetry(page)

    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1200)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)

    expect(page.url()).not.toContain('/auth')
    expect(tel.pageErrors).toEqual([])
    console.log(`[A1-RETURN] session persisted across reload, failedApi=${tel.failedRequests.length}`)
  })
})
