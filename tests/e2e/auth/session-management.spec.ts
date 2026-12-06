import { test, expect } from '@playwright/test'

/**
 * E2E test: Session management (Connected Devices) — Settings → devices page.
 *
 * Scenarios:
 *   A. List sessions with device info, masked IP, Persian relative time, current marker.
 *   B. Revoke one device → removed from list (optimistic).
 *   C. Two browser contexts: revoke device B from A → B gets bounced to login
 *      with Persian message on next request.
 */

const CRYPTOJS_CDN =
  'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js'

function setSafeStorageCookie(context) {
  return context.addCookies([
    {
      name: 'ensureSafeDataLocal',
      value: 'e2e-sessions-test-key',
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ])
}

/**
 * Load CryptoJS into the page so safeLocalStorage can encrypt/decrypt tokens
 * when the OTP flow calls setSession.
 */
async function loadCryptoJs(page) {
  await page.addInitScript((url) => {
    const script = document.createElement('script')
    script.src = url
    document.head.appendChild(script)
  }, CRYPTOJS_CDN)
}

/**
 * Log in via the phone + OTP flow (fake SMS dev mode).
 */
async function loginViaOTP(page, devCode = '123456') {
  let requestId = ''

  await page.route('**/api/v1/auth/otp/request', async (route) => {
    requestId = 'req-' + Date.now()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'x-dev-code': devCode },
      body: JSON.stringify({
        success: true,
        message: 'کد تایید ارسال شد',
        data: { requestId, expiresIn: 120, resendAfter: 60 },
      }),
    })
  })

  await page.route('**/api/v1/auth/otp/verify', async (route) => {
    const body = (await route.request().postDataJSON()) as { code?: string }
    if (body.code === devCode) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'تأیید با موفقیت انجام شد',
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
    } else {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          code: 'OTP_INVALID',
          message: 'کد تایید نامconsidered است',
          remainingAttempts: 4,
        }),
      })
    }
  })

  await page.goto('/auth/phone-login')
  await expect(page.locator('input#otp-phone')).toBeVisible()

  await page.fill('input#otp-phone', '09123456789')
  await page.click('button:has-text("ارسال کد تایید")')

  await expect(page.locator('[data-otp-box="1"]')).toBeVisible()

  for (let i = 1; i <= 6; i++) {
    await page.fill(`[data-otp-box="${i}"]`, devCode[i - 1])
  }

  // Should redirect to home after successful verify
  await expect(page).toHaveURL('/', { timeout: 10000 })
}

test.describe('Session management (connected devices)', () => {
  test('lists sessions with device info, masked IP, current marker', async ({
    page,
  }) => {
    await setSafeStorageCookie(page.context())
    await loadCryptoJs(page)
    await loginViaOTP(page)

    await page.route('**/api/v1/sessions', async (route) => {
      const method = route.request().method()
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'sessions retrieved',
            data: [
              {
                id: 'sess-current',
                deviceName: 'Chrome Desktop',
                platform: 'Windows',
                ip: '1.2.3.4',
                lastUsedAt: new Date(Date.now() - 60_000).toISOString(),
                createdAt: new Date(Date.now() - 3_600_000).toISOString(),
                isCurrent: true,
              },
              {
                id: 'sess-mobile',
                deviceName: 'Safari Mobile',
                platform: 'iOS',
                ip: '5.6.7.8',
                lastUsedAt: new Date(Date.now() - 3_600_000).toISOString(),
                createdAt: new Date(Date.now() - 86_400_000).toISOString(),
                isCurrent: false,
              },
            ],
          }),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'revoked', revoked: 1 }),
        })
      }
    })

    await page.goto('/settings')
    // Open the connected-devices tab
    await page.click('text=دستگاه‌های متصل', { timeout: 5000 })

    // Device rows visible
    await expect(page.locator('text=Chrome Desktop')).toBeVisible()
    await expect(page.locator('text=Safari Mobile')).toBeVisible()

    // Masked IP
    await expect(page.locator('text=1.*.*.*')).toBeVisible()
    await expect(page.locator('text=5.*.*.*')).toBeVisible()

    // Current device marker
    await expect(page.locator('text=در حال استفاده')).toBeVisible()

    // Jalali date
    await expect(page.locator(/\d{4}\/\d{2}\/\d{2}/)).toBeVisible()
  })

  test('revoke single device removes it from list', async ({ page }) => {
    await setSafeStorageCookie(page.context())
    await loadCryptoJs(page)
    await loginViaOTP(page)

    await page.route('**/api/v1/sessions', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'sessions retrieved',
          data: [
            {
              id: 'sess-current',
              deviceName: 'Chrome Desktop',
              platform: 'Windows',
              ip: '1.2.3.4',
              isCurrent: true,
              createdAt: new Date().toISOString(),
            },
            {
              id: 'sess-mobile',
              deviceName: 'Safari Mobile',
              platform: 'iOS',
              ip: '5.6.7.8',
              isCurrent: false,
              createdAt: new Date().toISOString(),
            },
          ],
        }),
      })
    })

    await page.route('**/api/v1/sessions/sess-mobile', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'session revoked' }),
      })
    })

    await page.goto('/settings')
    // Open the connected-devices tab
    await page.click('text=دستگاه‌های متصل', { timeout: 5000 })

    // Open revoke confirm for mobile device
    await page.click('text=لغو', { timeout: 5000 })

    // Confirm dialog
    await page.click('text=لغو', { timeout: 5000 })

    // Mobile device should be gone
    await expect(page.locator('text=Safari Mobile')).not.toBeVisible()
    await expect(page.locator('text=Chrome Desktop')).toBeVisible()
  })

  test('two contexts: revoke B from A, B bounced to login with Persian message', async ({
    browser,
  }) => {
    // Context A - logged in, can revoke
    const contextA = await browser.newContext()
    await setSafeStorageCookie(contextA)
    const pageA = await contextA.newPage()
    await loadCryptoJs(pageA)
    await loginViaOTP(pageA)

    // Context B - logged in, different device
    const contextB = await browser.newContext()
    await setSafeStorageCookie(contextB)
    const pageB = await contextB.newPage()
    await loadCryptoJs(pageB)
    await loginViaOTP(pageB, '654321')

    // Mock sessions for context A
    await pageA.route('**/api/v1/sessions', async (route) => {
      const method = route.request().method()
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'sessions retrieved',
            data: [
              {
                id: 'sess-a',
                deviceName: 'Chrome A',
                platform: 'Windows',
                ip: '1.2.3.4',
                isCurrent: true,
                createdAt: new Date().toISOString(),
              },
              {
                id: 'sess-b',
                deviceName: 'Chrome B',
                platform: 'macOS',
                ip: '5.6.7.8',
                isCurrent: false,
                createdAt: new Date().toISOString(),
              },
            ],
          }),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'revoked' }),
        })
      }
    })

    // Mock 403 for context B's next request (session revoked server-side)
    await pageB.route('**/api/v1/**', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          code: 'SESSION_REVOKED',
          message: 'جلسه شما از جای دیگری لغو شد.',
        }),
      })
    })

    await pageA.goto('/settings')
    // Open the connected-devices tab
    await pageA.click('text=دستگاه‌های متصل', { timeout: 5000 })
    await expect(pageA.locator('text=Chrome B')).toBeVisible()

    // Revoke device B from context A
    await pageA.click('text=لغو', { timeout: 5000 })
    await pageA.click('text=لغو', { timeout: 5000 })

    // Context B makes a request → 403 → redirected to login with Persian message
    await pageB.goto('/library')
    await expect(pageB).toHaveURL(/.*\/login.*/)
    await expect(pageB.locator('text=جلسه شما از جای دیگری لغو شد')).toBeVisible()

    await contextA.close()
    await contextB.close()
  })
})
