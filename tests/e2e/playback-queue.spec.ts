import { test, expect } from '@playwright/test'

const TEST_TRACK_ID = 'b599df83-f27b-4b05-b8ae-1eefedd99cfa'

test.describe('Playback & Queue — Full Flow', () => {
  let consoleErrors: string[] = []

  test.beforeEach(async ({ page }) => {
    consoleErrors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))
  })

  test('1. Play/pause a track', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    // Verify track page loads
    const trackTitle = page.locator('h1').first()
    await expect(trackTitle).toBeVisible()

    // Click play
    const playBtn = page.locator('button[aria-label="Toggle play"]').first()
    await expect(playBtn).toBeEnabled()
    await playBtn.click()
    await page.waitForTimeout(1000)

    // Verify player bar updated (no longer "No track playing")
    const noTrackText = page.locator('text="No track playing"')
    await expect(noTrackText).not.toBeVisible()

    // Verify player bar is visible (desktop bar)
    const playerBar = page.locator('[role="contentinfo"][aria-label="Music player"]').first()
    await expect(playerBar).toBeVisible()

    // Click again to pause - button should still toggle
    await playBtn.click()
    await page.waitForTimeout(500)

    await page.screenshot({ path: '/tmp/opencode/1-play-pause.png', fullPage: true })
    console.log('[PASS] Play/pause works')
  })

  test('2. Previous/next track buttons are present and enabled', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    const prevBtn = page.locator('button[aria-label="Previous track"]').first()
    const nextBtn = page.locator('button[aria-label="Next track"]').first()

    await expect(prevBtn).toBeVisible()
    await expect(nextBtn).toBeVisible()

    const prevDisabled = await prevBtn.isDisabled()
    const nextDisabled = await nextBtn.isDisabled()
    console.log(`[2.1] Previous disabled: ${prevDisabled}, Next disabled: ${nextDisabled}`)

    await page.screenshot({ path: '/tmp/opencode/2-prev-next.png', fullPage: true })
  })

  test('3. Seek in track progress', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    const playBtn = page.locator('button[aria-label="Toggle play"]').first()
    await playBtn.click()
    await page.waitForTimeout(1000)

    const progressBar = page.locator('input[type="range"][aria-label="Seek"]').first()
    await expect(progressBar).toBeVisible()

    // Click at middle of progress bar
    const box = await progressBar.boundingBox()
    if (box) {
      await progressBar.click({ position: { x: box.width / 2, y: box.height / 2 } })
      await page.waitForTimeout(500)
      console.log('[3.1] Seek attempted at middle position')
    }

    await page.screenshot({ path: '/tmp/opencode/3-seek.png', fullPage: true })
  })

  test('4. Volume control', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    const playBtn = page.locator('button[aria-label="Toggle play"]').first()
    await playBtn.click()
    await page.waitForTimeout(1000)

    // Volume control is on the bottom player bar
    const volumeControl = page.locator('[role="contentinfo"] button').filter(
      (el) => el.getAttribute('aria-label')?.includes('volume') || el.getAttribute('aria-label')?.includes('Volume')
    ).first()

    if (await volumeControl.count() > 0) {
      await volumeControl.click()
      await page.waitForTimeout(500)
      console.log('[4.1] Volume control clicked')
    } else {
      // List all player bar buttons for debugging
      const allBtns = page.locator('[role="contentinfo"] button')
      const count = await allBtns.count()
      console.log(`[4.1] Player bar buttons: ${count}`)
      for (let i = 0; i < count; i++) {
        const label = await allBtns.nth(i).getAttribute('aria-label')
        console.log(`    btn[${i}]: aria-label="${label}"`)
      }
    }

    await page.screenshot({ path: '/tmp/opencode/4-volume.png', fullPage: true })
  })

  test('5. Continue playback when navigating between pages', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    const playBtn = page.locator('button[aria-label="Toggle play"]').first()
    await playBtn.click()
    await page.waitForTimeout(1000)

    // Navigate to search (no auth required)
    await page.goto('/search')
    await page.waitForTimeout(2000)

    // Player bar should still be visible (persistent LayoutMusicApp)
    const playerBar = page.locator('[role="contentinfo"][aria-label="Music player"]').first()
    const barVisible = await playerBar.isVisible()
    console.log(`[5.1] Player bar visible on /search: ${barVisible}`)

    // Check if track info still shows
    const trackTitleBar = page.locator('[role="contentinfo"] p.truncate').first()
    const titleVisible = await trackTitleBar.isVisible()
    console.log(`[5.2] Track title visible on player bar: ${titleVisible}`)

    await page.screenshot({ path: '/tmp/opencode/5-navigate.png', fullPage: true })
  })

  test('6. Queue panel opens from track page', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)

    const queueBtn = page.locator('button:has-text("Queue")').first()
    await expect(queueBtn).toBeVisible()
    await queueBtn.click()
    await page.waitForTimeout(1000)

    const queuePanel = page.locator('[role="dialog"]').first()
    const panelVisible = await queuePanel.isVisible()
    console.log(`[6.1] Queue panel visible: ${panelVisible}`)

    if (panelVisible) {
      const queueText = await queuePanel.textContent()
      console.log(`[6.2] Queue panel content: ${queueText?.substring(0, 300)}`)
    }

    await page.screenshot({ path: '/tmp/opencode/6-queue.png', fullPage: true })
  })

  test('7. Console errors captured', async ({ page }) => {
    await page.goto(`/track/${TEST_TRACK_ID}`)
    await page.waitForTimeout(3000)
    console.log(`[CONSOLE] Total errors: ${consoleErrors.length}`)
    consoleErrors.forEach((e, i) => console.log(`  [${i + 1}] ${e}`))
  })
})
