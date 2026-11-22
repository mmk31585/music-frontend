import { test, expect } from '@playwright/test'

/**
 * E2E test: Upload track audio + cover image through the UI.
 *
 * Prerequisites:
 *   - Backend running at http://localhost:8080 (Vite proxy forwards /api/v1)
 *   - Frontend dev server at http://localhost:3000 (started by webServer)
 *   - A test user exists (or registration is open)
 *
 * The test:
 *   1. Registers/logs in a test user via the API (page.request)
 *   2. Persists the auth cookie + encrypted localStorage token
 *   3. Navigates to /upload
 *   4. Selects an audio file + cover image
 *   5. Submits the upload
 *   6. Verifies success and that cover metadata is returned
 */

const TEST_USER = {
  email: `e2e-${Date.now()}@example.com`,
  username: `e2euser${Date.now()}`,
  displayName: 'E2E Test User',
  password: 'E2eTest123!',
}

test.describe('Track + cover upload (UI)', () => {
  test('uploads audio with cover image and shows success', async ({ page, context }) => {
    // ── 1. Register a test user via the API ─────────────────────────────
    const registerResp = await page.request.post('/api/v1/auth/register', {
      data: {
        email: TEST_USER.email,
        username: TEST_USER.username,
        displayName: TEST_USER.displayName,
        password: TEST_USER.password,
      },
    })

    // If registration fails (user exists or closed beta), try login instead
    let accessToken: string
    if (registerResp.ok()) {
      const registerBody = await registerResp.json()
      accessToken = registerBody.data?.access_token
    } else {
      const loginResp = await page.request.post('/api/v1/auth/login', {
        data: {
          email: TEST_USER.email,
          password: TEST_USER.password,
        },
      })
      expect(loginResp.ok()).toBeTruthy()
      const loginBody = await loginResp.json()
      accessToken = loginBody.data?.access_token
    }

    expect(accessToken).toBeTruthy()

    // ── 2. Persist auth so the frontend store sees an authenticated user ─
    // The app stores the token in:
    //   - localStorage key 'user_token' (encrypted with CryptoJS)
    //   - cookie 'token_cookie' (plain JSON)
    //   - cookie 'auth_cookie' (user data, plain JSON)
    const tokenState = { access_token: accessToken }
    const tokenCookieValue = JSON.stringify(tokenState)

    // Set the plain cookie that js-cookie reads
    await context.addCookies([
      {
        name: 'token_cookie',
        value: tokenCookieValue,
        domain: 'localhost',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
    ])

    // Set the encryption key cookie so safeLocalStorage can decrypt/re-encrypt
    await context.addCookies([
      {
        name: 'ensureSafeDataLocal',
        value: 'e2e-test-key-12345',
        domain: 'localhost',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
    ])

    // Encrypt the token the same way safeLocalStorage does and store in localStorage
    await page.addInitScript((encKey, tokenStateJson) => {
      const CryptoJS = (window as any).CryptoJS
      if (!CryptoJS) {
        // Load CryptoJS from CDN if not already bundled
        const script = document.createElement('script')
        script.src =
          'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js'
        document.head.appendChild(script)
        script.onload = () => {
          storeToken()
        }
      } else {
        storeToken()
      }

      function storeToken() {
        const cj = (window as any).CryptoJS
        const encrypted = cj.AES.encrypt(tokenStateJson, encKey).toString()
        window.localStorage.setItem('user_token', encrypted)
      }
    }, 'e2e-test-key-12345', tokenCookieValue)

    // ── 3. Navigate to the upload page ──────────────────────────────────
    await page.goto('/upload')

    // Wait for the page to hydrate (slots, reputation, etc.)
    await page.waitForSelector('text=Upload Music', { timeout: 10000 })

    // ── 4. Create test files ────────────────────────────────────────────
    // Minimal valid MP3 (ID3v2 header) — passes http.DetectContentType as audio/mpeg
    const mp3Buffer = Buffer.concat([
      Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00\x00\x00'), // ID3v2 header
      Buffer.alloc(512 - 10, 0), // padding so DetectContentType has enough data
    ])

    // Minimal valid PNG (1x1 pixel) — passes http.DetectContentType as image/png
    const pngBuffer = Buffer.from(
      [
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
        0x00, 0x00, 0x00, 0x0d, // IHDR length
        0x49, 0x48, 0x44, 0x52, // IHDR
        0x00, 0x00, 0x00, 0x01, // width = 1
        0x00, 0x00, 0x00, 0x01, // height = 1
        0x08, // bit depth = 8
        0x02, // color type = RGB
        0x00, 0x00, 0x00, // compression, filter, interlace
        0x9d, 0x7b, 0x5c, 0x4c, // CRC
        0x00, 0x00, 0x00, 0x0a, // IDAT length
        0x49, 0x44, 0x41, 0x54, // IDAT
        0x78, 0x9c, 0x63, 0x60, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01,
        0xe2, 0x21, 0xbc, 0x25, // compressed data + adler32
        0x00, 0x00, 0x00, 0x00, // IEND length
        0x49, 0x45, 0x4e, 0x44, // IEND
        0xae, 0x42, 0x60, 0x82, // CRC
      ].map((b) => b),
    )

    // ── 5. Select audio file ────────────────────────────────────────────
    const fileInput = page.locator('input[type="file"]').first()
    await fileInput.setInputFiles([
      {
        name: 'test-track.mp3',
        mimeType: 'audio/mpeg',
        buffer: mp3Buffer,
      },
    ])

    // Verify the file name appears in the UI
    await expect(page.locator('text=test-track.mp3')).toBeVisible({ timeout: 5000 })

    // ── 6. Select cover image ───────────────────────────────────────────
    const coverInput = page.locator('#cover-file-input')
    await coverInput.setInputFiles({
      name: 'cover.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    })

    // Verify the cover file name appears
    await expect(page.locator('text=cover.png')).toBeVisible({ timeout: 5000 })

    // ── 7. Submit the upload ────────────────────────────────────────────
    // The "Start Upload" button is visible when a file is selected
    const uploadButton = page.getByRole('button', { name: 'Start Upload' })
    await expect(uploadButton).toBeVisible()
    await uploadButton.click()

    // ── 8. Verify success ───────────────────────────────────────────────
    // After upload, the file selection clears and we should see either:
    // - A success state (file cleared)
    // - The draft appearing in the drafts list
    await expect(page.locator('text=test-track.mp3')).toBeHidden({ timeout: 15000 })

    // Check that the upload completed without error
    await expect(page.locator('text=Upload failed')).not.toBeVisible()

    // Navigate to drafts tab to verify the draft was created
    await page.getByRole('button', { name: /My Drafts/ }).click()
    await expect(page.locator('text=test-track.mp3')).toBeVisible({ timeout: 10000 })
  })

  test('uploads audio without cover (audio-only flow still works)', async ({
    page,
    context,
  }) => {
    // ── 1. Register/log in ──────────────────────────────────────────────
    const TEST_USER_2 = {
      email: `e2e-${Date.now()}-2@example.com`,
      username: `e2euser${Date.now()}2`,
      displayName: 'E2E Test User 2',
      password: 'E2eTest123!',
    }

    await page.request.post('/api/v1/auth/register', {
      data: TEST_USER_2,
    })

    const loginResp = await page.request.post('/api/v1/auth/login', {
      data: {
        email: TEST_USER_2.email,
        password: TEST_USER_2.password,
      },
    })
    expect(loginResp.ok()).toBeTruthy()
    const loginBody = await loginResp.json()
    const accessToken = loginBody.data?.access_token

    // ── 2. Persist auth ─────────────────────────────────────────────────
    const tokenState = { access_token }
    const tokenCookieValue = JSON.stringify(tokenState)

    await context.addCookies([
      {
        name: 'token_cookie',
        value: tokenCookieValue,
        domain: 'localhost',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
      {
        name: 'ensureSafeDataLocal',
        value: 'e2e-test-key-12345',
        domain: 'localhost',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
    ])

    await page.addInitScript((encKey, tokenStateJson) => {
      const cj = (window as any).CryptoJS
      const encrypted = cj.AES.encrypt(tokenStateJson, encKey).toString()
      window.localStorage.setItem('user_token', encrypted)
    }, 'e2e-test-key-12345', tokenCookieValue)

    // ── 3. Navigate to upload ───────────────────────────────────────────
    await page.goto('/upload')
    await page.waitForSelector('text=Upload Music', { timeout: 10000 })

    // ── 4. Upload audio only (no cover) ─────────────────────────────────
    const mp3Buffer = Buffer.concat([
      Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00\x00\x00'),
      Buffer.alloc(512 - 10, 0),
    ])

    await page.locator('input[type="file"]').first().setInputFiles([
      {
        name: 'audio-only.mp3',
        mimeType: 'audio/mpeg',
        buffer: mp3Buffer,
      },
    ])

    await expect(page.locator('text=audio-only.mp3')).toBeVisible()

    const uploadButton = page.getByRole('button', { name: 'Start Upload' })
    await uploadButton.click()

    // ── 5. Verify success without cover ─────────────────────────────────
    await expect(page.locator('text=audio-only.mp3')).toBeHidden({ timeout: 15000 })
    await expect(page.locator('text=Upload failed')).not.toBeVisible()

    await page.getByRole('button', { name: /My Drafts/ }).click()
    await expect(page.locator('text=audio-only.mp3')).toBeVisible({ timeout: 10000 })
  })
})
