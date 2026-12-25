import { expect, test } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

import { attachMockBackend, attachTelemetry, createMockState } from '../helpers/muse-mock-backend'

const SHOT_DIR = path.resolve(process.cwd(), 'test-results/quality-screenshots')

const VIEWPORTS = [
  { name: 'mobile-small', width: 360, height: 740 },
  { name: 'mobile-std', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'desktop-lg', width: 1440, height: 900 },
]

test.describe('Agents 7, 8, 9 — Visual, Accessibility & Responsive', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SHOT_DIR, { recursive: true })
  })

  for (const vp of VIEWPORTS) {
    test(`viewport ${vp.name} (${vp.width}x${vp.height}) has no horizontal overflow`, async ({ context, page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const state = createMockState()
      await attachMockBackend(context, state)
      const tel = attachTelemetry(page)

      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(1200)

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        accentVar: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
        dir: document.documentElement.dir,
        title: document.title,
      }))

      await page.screenshot({ path: path.join(SHOT_DIR, `home-${vp.name}.png`) })
      console.log(
        `[A7-A9] ${vp.name}: scrollW=${metrics.scrollWidth} clientW=${metrics.clientWidth} accent="${metrics.accentVar}" dir="${metrics.dir}" title="${metrics.title}"`,
      )

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 2)
      expect(metrics.accentVar.toLowerCase()).toBe('#2dd4bf')
      expect(tel.pageErrors).toEqual([])
    })
  }
})
