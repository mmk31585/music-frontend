import { test, expect } from '@playwright/test'

/**
 * E2E test: Device picker + remote control (T-16).
 *
 * Uses the OTP login flow (verified working) then tests device picker.
 */

const CRYPTOJS_CDN =
  'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js'

function setSafeStorageCookie(context: any) {
  return context.addCookies([
    {
      name: 'ensureSafeDataLocal',
      value: 'e2e-device-test-key',
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ])
}

async function loadCryptoJs(page: any) {
  await page.addInitScript((url: string) => {
    const script = document.createElement('script')
    script.src = url
    document.head.appendChild(script)
  }, CRYPTOJS_CDN)
}

/**
 * Authenticate via phone + OTP flow (fake SMS dev mode).
 */
async function loginViaOTP(page: any, devCode = '123456') {
  await page.route('**/api/v1/auth/otp/request', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'x-dev-code': devCode },
      body: JSON.stringify({
        success: true,
        data: { requestId: 'req-1', expiresIn: 120, resendAfter: 60 },
      }),
    })
  })

  await page.route('**/api/v1/auth/otp/verify', async (route: any) => {
    const body = (await route.request().postDataJSON()) as { code?: string }
    if (body.code === devCode) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            user: {
              id: 'u-1',
              email: 'user@example.com',
              username: 'testuser',
              role: 'user',
              phone: '09123456789',
            },
            isNewUser: false,
            sessionId: 'sess-1',
            access_token: 'fake-access-token',
            refresh_token: 'fake-refresh-token',
            token_type: 'Bearer',
            expires_in: 900,
          },
        }),
      })
    }
  })

  await page.route('**/api/v1/auth/me', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          user: {
            id: 'u-1',
            email: 'user@example.com',
            username: 'testuser',
            role: 'user',
            phone: '09123456789',
          },
        },
      }),
    })
  })

  await page.goto('/auth/phone-login')
  await expect(page.locator('input#otp-phone')).toBeVisible()

  await page.fill('input#otp-phone', '09123456789')
  await page.click('button:has-text("ارسال کد تایید")')

  await expect(page.locator('[data-otp-box="1"]')).toBeVisible()

  for (let i = 1; i <= 6; i++) {
    await page.fill(`[data-otp-box="${i}"]`, devCode[i - 1])
  }

  await expect(page).toHaveURL('/', { timeout: 10000 })
}

test.describe('Device picker + remote control', () => {
  test.describe('Desktop context', () => {
    test('lists devices with name, type, status, current marker', async ({
      page,
    }) => {
      await setSafeStorageCookie(page.context())
      await loadCryptoJs(page)

      const devices = [
        {
          id: 'dev-current',
          deviceId: 'd-desktop',
          deviceName: 'Chrome Desktop',
          deviceType: 'web',
          online: true,
          lastUsedAt: new Date(Date.now() - 60000).toISOString(),
          isCurrent: true,
        },
        {
          id: 'dev-phone',
          deviceId: 'd-phone',
          deviceName: 'Safari iPhone',
          deviceType: 'phone',
          online: true,
          lastUsedAt: new Date(Date.now() - 3600000).toISOString(),
          isCurrent: false,
        },
        {
          id: 'dev-tablet',
          deviceId: 'd-tablet',
          deviceName: 'iPad',
          deviceType: 'tablet',
          online: false,
          lastUsedAt: new Date(Date.now() - 86400000).toISOString(),
          isCurrent: false,
        },
      ]

      await loginViaOTP(page)

      // Wait for page to fully settle after login
      await page.waitForURL('/')
      await page.waitForTimeout(2000)

      // Navigate to now-playing where player bar is expanded
      await page.goto('/now-playing')
      await page.waitForURL('/now-playing')
      await page.waitForTimeout(1000)

      // Set up device API routes before any device fetch
      await page.route('**/api/v1/auth/devices', async (route: any) => {
        if (route.request().method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true, data: devices }),
          })
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true, revoked: 1 }),
          })
        }
      })

      await page.route('**/api/v1/auth/devices/revoke', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        })
      })

      await page.route('**/api/v1/auth/devices/revoke-all', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, revoked: 1 }),
        })
      })

      await page.route('**/api/v1/ws/ticket', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ticket: 'fake-ticket', expiresIn: 3600 }),
        })
      })

      // Open player bar device picker
      const btn = page.locator('button[aria-label="انتخاب دستگاه"]')
      await btn.waitFor({ state: 'visible' })
      await btn.click({ force: true })

      // Wait for dialog to open
      await page.waitForTimeout(1000)

      // Capture console errors
      const consoleErrors: string[] = []
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') {
          consoleErrors.push(`${msg.type()}: ${msg.text()}`)
        }
      })
      page.on('pageerror', (err) => consoleErrors.push(`Page error: ${err.message}`))

      if (consoleErrors.length > 0) {
        console.log('Console errors:', consoleErrors)
      }

      // Wait for dialog to open
      await page.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 5000 })

      // Give Vue a moment to populate the device list
      await page.waitForTimeout(500)
      await expect(page.locator('text=Chrome Desktop'), { timeout: 5000 }).toBeVisible()
      await expect(page.locator('text=Safari iPhone'), { timeout: 5000 }).toBeVisible()
      await expect(page.locator('text=iPad'), { timeout: 5000 }).toBeVisible()

      // Current device marker
      await expect(page.locator('text=در حال استفاده')).toBeVisible()

      // Offline device
      await expect(page.locator('text=آفلاین')).toBeVisible()

      // Device type labels visible in RTL
      await expect(page.locator('text=وب')).toBeVisible()
      await expect(page.locator('text=گوشی')).toBeVisible()
    })

    test('transfer playback to another device', async ({ page }) => {
      await setSafeStorageCookie(page.context())
      await loadCryptoJs(page)

      const devices = [
        {
          id: 'dev-current',
          deviceId: 'd-desktop',
          deviceName: 'Chrome Desktop',
          deviceType: 'web',
          online: true,
          isCurrent: true,
        },
        {
          id: 'dev-phone',
          deviceId: 'd-phone',
          deviceName: 'Safari iPhone',
          deviceType: 'phone',
          online: true,
          isCurrent: false,
        },
      ]

      await loginViaOTP(page)

      // Wait for page and player bar to settle after login
      await page.waitForURL('/')
      await page.waitForSelector('button[aria-label="انتخاب دستگاه"]', {
        state: 'visible',
      })

      // Set up device API routes before any device fetch
      await page.route('**/api/v1/auth/devices', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: devices }),
        })
      })

      await page.route('**/api/v1/auth/devices/revoke', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        })
      })

      // Open device picker using JS click
      await page.evaluate(() => {
        const btn = document.querySelector(
          'button[aria-label="انتخاب دستگاه"]'
        )
        if (btn) {
          btn.click()
        }
      })

      // Wait for dialog to open and device list to render
      await page.waitForSelector('text=Safari iPhone', { state: 'visible', timeout: 5000 })

      // Select phone device
      await page.click('text=Safari iPhone')

      // Dialog should close
      await expect(page.locator('text=Safari iPhone')).not.toBeVisible()

      // Transfer success toast
      await expect(
        page.locator('text=پخش به دستگاه هدف منتقل شد')
      ).toBeVisible()
    })

    test('revoke device removes it from list', async ({ page }) => {
      await setSafeStorageCookie(page.context())
      await loadCryptoJs(page)

      const devices = [
        {
          id: 'dev-current',
          deviceId: 'd-desktop',
          deviceName: 'Chrome Desktop',
          deviceType: 'web',
          online: true,
          isCurrent: true,
        },
        {
          id: 'dev-phone',
          deviceId: 'd-phone',
          deviceName: 'Safari iPhone',
          deviceType: 'phone',
          online: true,
          isCurrent: false,
        },
      ]

      await loginViaOTP(page)

      // Wait for page and player bar to settle after login
      await page.waitForURL('/')
      await page.waitForSelector('button[aria-label="انتخاب دستگاه"]', {
        state: 'visible',
      })

      // Set up device API routes before any device fetch
      await page.route('**/api/v1/auth/devices', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: devices }),
        })
      })

      await page.route('**/api/v1/auth/devices/revoke', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        })
      })

      // Open device picker
      const btn = page.locator('button[aria-label="انتخاب دستگاه"]')
      await btn.waitFor({ state: 'visible' })
      await btn.click({ force: true })

      // Wait for dialog to open and device list to render
      await page.waitForTimeout(1000)

      // Device rows should be visible
      await expect(page.locator('text=Chrome Desktop')).toBeVisible()
      await expect(page.locator('text=Safari iPhone')).toBeVisible()

      // Revoke phone device - use class-based selector
      await page.click('button:has-text("لغو")', { timeout: 5000 })

      // Confirm dialog
      await page.click('button:has-text("لغو")', { timeout: 5000 })

      // Phone device should be gone
      await expect(page.locator('text=Safari iPhone')).not.toBeVisible()
      await expect(page.locator('text=Chrome Desktop')).toBeVisible()
    })
  })

  test.describe('Two contexts: transfer and remote control', () => {
    test('transfer from desktop to phone, desktop shows remote active', async ({
      browser,
    }) => {
      const devices = [
        {
          id: 'dev-desktop',
          deviceId: 'd-desktop',
          deviceName: 'Chrome Desktop',
          deviceType: 'web',
          online: true,
          isCurrent: true,
        },
        {
          id: 'dev-phone',
          deviceId: 'd-phone',
          deviceName: 'Safari iPhone',
          deviceType: 'phone',
          online: true,
          isCurrent: false,
        },
      ]

      // Context A: Desktop (larger viewport)
      const contextA = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      })
      await setSafeStorageCookie(contextA)
      const pageA = await contextA.newPage()
      await loadCryptoJs(pageA)

      // Auth via OTP for context A
      await pageA.route('**/api/v1/auth/otp/request', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'x-dev-code': '123456' },
          body: JSON.stringify({
            success: true,
            data: { requestId: 'req-1', expiresIn: 120, resendAfter: 60 },
          }),
        })
      })

      await pageA.route('**/api/v1/auth/otp/verify', async (route: any) => {
        const body = (await route.request().postDataJSON()) as { code?: string }
        if (body.code === '123456') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              data: {
                user: {
                  id: 'u-1',
                  email: 'user@example.com',
                  username: 'testuser',
                  role: 'user',
                  phone: '09123456789',
                },
                isNewUser: false,
                sessionId: 'sess-1',
                access_token: 'fake-access-token',
                refresh_token: 'fake-refresh-token',
                token_type: 'Bearer',
                expires_in: 900,
              },
            }),
          })
        }
      })

      await pageA.route('**/api/v1/auth/me', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u-1',
                email: 'user@example.com',
                username: 'testuser',
                role: 'user',
                phone: '09123456789',
              },
            },
          }),
        })
      })

      await pageA.route('**/devices', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: devices }),
        })
      })

      await pageA.route('**/devices/revoke', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        })
      })

      await pageA.route('**/ws/ticket', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ticket: 'fake-ticket', expiresIn: 3600 }),
        })
      })

      await pageA.goto('/auth/phone-login')
      await expect(pageA.locator('input#otp-phone')).toBeVisible()

      await pageA.fill('input#otp-phone', '09123456789')
      await pageA.click('button:has-text("ارسال کد تایید")')

      await expect(pageA.locator('[data-otp-box="1"]')).toBeVisible()

      for (let i = 1; i <= 6; i++) {
        await pageA.fill(`[data-otp-box="${i}"]`, '123456'[i - 1])
      }

      await expect(pageA).toHaveURL('/', { timeout: 10000 })

      // Context B: Phone (smaller viewport)
      const contextB = await browser.newContext({
        viewport: { width: 390, height: 844 },
      })
      await setSafeStorageCookie(contextB)
      const pageB = await contextB.newPage()
      await loadCryptoJs(pageB)

      // Auth via OTP for context B (different code)
      await pageB.route('**/api/v1/auth/otp/request', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'x-dev-code': '654321' },
          body: JSON.stringify({
            success: true,
            data: { requestId: 'req-2', expiresIn: 120, resendAfter: 60 },
          }),
        })
      })

      await pageB.route('**/api/v1/auth/otp/verify', async (route: any) => {
        const body = (await route.request().postDataJSON()) as { code?: string }
        if (body.code === '654321') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              data: {
                user: {
                  id: 'u-1',
                  email: 'user@example.com',
                  username: 'testuser',
                  role: 'user',
                  phone: '09123456789',
                },
                isNewUser: false,
                sessionId: 'sess-2',
                access_token: 'fake-access-token-2',
                refresh_token: 'fake-refresh-token-2',
                token_type: 'Bearer',
                expires_in: 900,
              },
            }),
          })
        }
      })

      await pageB.route('**/api/v1/auth/me', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u-1',
                email: 'user@example.com',
                username: 'testuser',
                role: 'user',
                phone: '09123456789',
              },
            },
          }),
        })
      })

      await pageB.route('**/devices', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: devices }),
        })
      })

      await pageB.route('**/devices/revoke', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        })
      })

      await pageB.route('**/ws/ticket', async (route: any) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ticket: 'fake-ticket-2', expiresIn: 3600 }),
        })
      })

      await pageB.goto('/auth/phone-login')
      await expect(pageB.locator('input#otp-phone')).toBeVisible()

      await pageB.fill('input#otp-phone', '09123456789')
      await pageB.click('button:has-text("ارسال کد تایید")')

      await expect(pageB.locator('[data-otp-box="1"]')).toBeVisible()

      for (let i = 1; i <= 6; i++) {
        await pageB.fill(`[data-otp-box="${i}"]`, '654321'[i - 1])
      }

      await expect(pageB).toHaveURL('/', { timeout: 10000 })

      // From desktop, open device picker using JS click
      await pageA.evaluate(() => {
        const btn = document.querySelector(
          'button[aria-label="انتخاب دستگاه"]'
        )
        if (btn) {
          btn.click()
        }
      })

      // Wait for dialog to open and device list to render
      await pageA.waitForSelector('text=Safari iPhone', { state: 'visible' })
      await pageA.click('text=Safari iPhone')

      // Wait for transfer to complete
      await pageA.waitForTimeout(1000)

      // Desktop should show remote active indicator
      await expect(
        pageA.locator('text=در حال پخش روی Safari iPhone')
      ).toBeVisible()

      // Desktop controls should be disabled (remote mode)
      const playBtn = pageA.locator(
        'button[aria-label="Play"], button[aria-label="Pause"]'
      ).first()
      await expect(playBtn).toBeDisabled()

      await contextA.close()
      await contextB.close()
    })
  })
})
