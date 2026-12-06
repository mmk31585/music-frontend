import { test, expect } from '@playwright/test'

const CRYPTOJS_CDN =
  'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js'

test('simple OTP login', async ({ page }) => {
  await page.addInitScript((url: string) => {
    const script = document.createElement('script')
    script.src = url
    document.head.appendChild(script)
  }, CRYPTOJS_CDN)

  await page.context().addCookies([
    {
      name: 'ensureSafeDataLocal',
      value: 'e2e-test-key',
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ])

  await page.route('**/api/v1/auth/otp/request', async (route: any) => {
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

  await page.route('**/api/v1/auth/otp/verify', async (route: any) => {
    const body = (await route.request().postDataJSON()) as { code?: string }
    if (body.code === '123456') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            user: { id: 'u-1', email: 'user@example.com', username: 'testuser', role: 'user', phone: '09123456789' },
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
        data: { user: { id: 'u-1', email: 'user@example.com', username: 'testuser', role: 'user', phone: '09123456789' } },
      }),
    })
  })

  await page.goto('/auth/phone-login')
  await expect(page.locator('input#otp-phone')).toBeVisible()

  await page.fill('input#otp-phone', '09123456789')
  await page.click('button:has-text("ارسال کد تایید")')
  await expect(page.locator('[data-otp-box="1"]')).toBeVisible()
  
  for (let i = 1; i <= 6; i++) {
    await page.fill(`[data-otp-box="${i}"]`, '123456'[i - 1])
  }

  await expect(page).toHaveURL('/', { timeout: 10000 })
  console.log('SUCCESS: reached home page')
  console.log('URL:', page.url())
  
  // Check if player bar exists
  const playerBar = page.locator('[aria-label="Music player"]')
  console.log('Player bar count:', await playerBar.count())
  
  const expandBtn = page.locator('button[aria-label="Expand player"]')
  console.log('Expand button count:', await expandBtn.count())
  
  const deviceBtn = page.locator('button[aria-label="انتخاب دستگاه"]')
  console.log('Device button count:', await deviceBtn.count())
})
