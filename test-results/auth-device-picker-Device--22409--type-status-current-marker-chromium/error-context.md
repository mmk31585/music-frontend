# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth/device-picker.spec.ts >> Device picker + remote control >> Desktop context >> lists devices with name, type, status, current marker
- Location: tests/e2e/auth/device-picker.spec.ts:114:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Chrome Desktop')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Chrome Desktop') with timeout 5000ms
  - waiting for locator('text=Chrome Desktop')

```

```yaml
- text: Navigated to Page Not Found
- link "Skip to main content":
  - /url: "#main-content"
- banner:
  - heading "Home" [level=1]
  - link "برگشت به صفحه اصلی":
    - /url: /
    - img
  - button "جستجوی mélodi، هنرمند، آلبوم... Ctrl+K"
  - link "ورود به سیستم":
    - /url: /auth/login
  - link "ثبت‌نام در میوز":
    - /url: /auth/register
- main:
  - heading "۴۰۴" [level=2]
  - heading "صفحه مورد نظر یافت نشد" [level=4]
  - paragraph: صفحه‌ای که به دنبال آن هستید وجود ندارد یا منتقل شده است.
  - link "رفتن به خانه":
    - /url: /
  - button "بازگشت"
- complementary:
  - button "Hide now playing panel":
    - img
  - img
  - heading "Now Playing" [level=2]
  - img
  - paragraph: No track playing
  - paragraph: Select a track to start listening
  - button "Show Queue →":
    - img
    - text: Show Queue →
- contentinfo "Music player":
  - button "Open fullscreen player"
  - paragraph: Unknown Track
  - button "Add to playlist"
  - paragraph: Unknown Artist
  - group "Playback controls":
    - group "Playback controls":
      - button "Shuffle off" [disabled]
      - button "Previous track" [disabled]
      - button "Play" [disabled]
      - button "Next track" [disabled]
      - button "Repeat off" [disabled]
    - text: 0:00
    - slider "Seek playback progress" [disabled]: "0"
    - text: 0:00
  - button "Queue — 0 upcoming" [disabled]
  - button "Toggle lyrics" [disabled]
  - button "Mute"
  - slider "Volume": "0.85"
  - button "انتخاب دستگاه"
  - button "Collapse player"
  - button "More options" [disabled]
- dialog:
  - heading "انتخاب دستگاه" [level=3]
  - button "بستن"
  - text: قطع اتصال هیچ دستگاهی پیدا نشد
  - button "تجدید"
```

# Test source

```ts
  128 |           isCurrent: true,
  129 |         },
  130 |         {
  131 |           id: 'dev-phone',
  132 |           deviceId: 'd-phone',
  133 |           deviceName: 'Safari iPhone',
  134 |           deviceType: 'phone',
  135 |           online: true,
  136 |           lastUsedAt: new Date(Date.now() - 3600000).toISOString(),
  137 |           isCurrent: false,
  138 |         },
  139 |         {
  140 |           id: 'dev-tablet',
  141 |           deviceId: 'd-tablet',
  142 |           deviceName: 'iPad',
  143 |           deviceType: 'tablet',
  144 |           online: false,
  145 |           lastUsedAt: new Date(Date.now() - 86400000).toISOString(),
  146 |           isCurrent: false,
  147 |         },
  148 |       ]
  149 | 
  150 |       await loginViaOTP(page)
  151 | 
  152 |       // Wait for page to fully settle after login
  153 |       await page.waitForURL('/')
  154 |       await page.waitForTimeout(2000)
  155 | 
  156 |       // Navigate to now-playing where player bar is expanded
  157 |       await page.goto('/now-playing')
  158 |       await page.waitForURL('/now-playing')
  159 |       await page.waitForTimeout(1000)
  160 | 
  161 |       // Set up device API routes before any device fetch
  162 |       await page.route('**/api/v1/auth/devices', async (route: any) => {
  163 |         if (route.request().method() === 'GET') {
  164 |           await route.fulfill({
  165 |             status: 200,
  166 |             contentType: 'application/json',
  167 |             body: JSON.stringify({ success: true, data: devices }),
  168 |           })
  169 |         } else {
  170 |           await route.fulfill({
  171 |             status: 200,
  172 |             contentType: 'application/json',
  173 |             body: JSON.stringify({ success: true, revoked: 1 }),
  174 |           })
  175 |         }
  176 |       })
  177 | 
  178 |       await page.route('**/api/v1/auth/devices/revoke', async (route: any) => {
  179 |         await route.fulfill({
  180 |           status: 200,
  181 |           contentType: 'application/json',
  182 |           body: JSON.stringify({ success: true }),
  183 |         })
  184 |       })
  185 | 
  186 |       await page.route('**/api/v1/auth/devices/revoke-all', async (route: any) => {
  187 |         await route.fulfill({
  188 |           status: 200,
  189 |           contentType: 'application/json',
  190 |           body: JSON.stringify({ success: true, revoked: 1 }),
  191 |         })
  192 |       })
  193 | 
  194 |       await page.route('**/api/v1/ws/ticket', async (route: any) => {
  195 |         await route.fulfill({
  196 |           status: 200,
  197 |           contentType: 'application/json',
  198 |           body: JSON.stringify({ ticket: 'fake-ticket', expiresIn: 3600 }),
  199 |         })
  200 |       })
  201 | 
  202 |       // Open player bar device picker
  203 |       const btn = page.locator('button[aria-label="انتخاب دستگاه"]')
  204 |       await btn.waitFor({ state: 'visible' })
  205 |       await btn.click({ force: true })
  206 | 
  207 |       // Wait for dialog to open
  208 |       await page.waitForTimeout(1000)
  209 | 
  210 |       // Capture console errors
  211 |       const consoleErrors: string[] = []
  212 |       page.on('console', (msg) => {
  213 |         if (msg.type() === 'error' || msg.type() === 'warning') {
  214 |           consoleErrors.push(`${msg.type()}: ${msg.text()}`)
  215 |         }
  216 |       })
  217 |       page.on('pageerror', (err) => consoleErrors.push(`Page error: ${err.message}`))
  218 | 
  219 |       if (consoleErrors.length > 0) {
  220 |         console.log('Console errors:', consoleErrors)
  221 |       }
  222 | 
  223 |       // Wait for dialog to open
  224 |       await page.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 5000 })
  225 | 
  226 |       // Give Vue a moment to populate the device list
  227 |       await page.waitForTimeout(500)
> 228 |       await expect(page.locator('text=Chrome Desktop'), { timeout: 5000 }).toBeVisible()
      |                                                                            ^ Error: expect(locator).toBeVisible() failed
  229 |       await expect(page.locator('text=Safari iPhone'), { timeout: 5000 }).toBeVisible()
  230 |       await expect(page.locator('text=iPad'), { timeout: 5000 }).toBeVisible()
  231 | 
  232 |       // Current device marker
  233 |       await expect(page.locator('text=در حال استفاده')).toBeVisible()
  234 | 
  235 |       // Offline device
  236 |       await expect(page.locator('text=آفلاین')).toBeVisible()
  237 | 
  238 |       // Device type labels visible in RTL
  239 |       await expect(page.locator('text=وب')).toBeVisible()
  240 |       await expect(page.locator('text=گوشی')).toBeVisible()
  241 |     })
  242 | 
  243 |     test('transfer playback to another device', async ({ page }) => {
  244 |       await setSafeStorageCookie(page.context())
  245 |       await loadCryptoJs(page)
  246 | 
  247 |       const devices = [
  248 |         {
  249 |           id: 'dev-current',
  250 |           deviceId: 'd-desktop',
  251 |           deviceName: 'Chrome Desktop',
  252 |           deviceType: 'web',
  253 |           online: true,
  254 |           isCurrent: true,
  255 |         },
  256 |         {
  257 |           id: 'dev-phone',
  258 |           deviceId: 'd-phone',
  259 |           deviceName: 'Safari iPhone',
  260 |           deviceType: 'phone',
  261 |           online: true,
  262 |           isCurrent: false,
  263 |         },
  264 |       ]
  265 | 
  266 |       await loginViaOTP(page)
  267 | 
  268 |       // Wait for page and player bar to settle after login
  269 |       await page.waitForURL('/')
  270 |       await page.waitForSelector('button[aria-label="انتخاب دستگاه"]', {
  271 |         state: 'visible',
  272 |       })
  273 | 
  274 |       // Set up device API routes before any device fetch
  275 |       await page.route('**/api/v1/auth/devices', async (route: any) => {
  276 |         await route.fulfill({
  277 |           status: 200,
  278 |           contentType: 'application/json',
  279 |           body: JSON.stringify({ success: true, data: devices }),
  280 |         })
  281 |       })
  282 | 
  283 |       await page.route('**/api/v1/auth/devices/revoke', async (route: any) => {
  284 |         await route.fulfill({
  285 |           status: 200,
  286 |           contentType: 'application/json',
  287 |           body: JSON.stringify({ success: true }),
  288 |         })
  289 |       })
  290 | 
  291 |       // Open device picker using JS click
  292 |       await page.evaluate(() => {
  293 |         const btn = document.querySelector(
  294 |           'button[aria-label="انتخاب دستگاه"]'
  295 |         )
  296 |         if (btn) {
  297 |           btn.click()
  298 |         }
  299 |       })
  300 | 
  301 |       // Wait for dialog to open and device list to render
  302 |       await page.waitForSelector('text=Safari iPhone', { state: 'visible', timeout: 5000 })
  303 | 
  304 |       // Select phone device
  305 |       await page.click('text=Safari iPhone')
  306 | 
  307 |       // Dialog should close
  308 |       await expect(page.locator('text=Safari iPhone')).not.toBeVisible()
  309 | 
  310 |       // Transfer success toast
  311 |       await expect(
  312 |         page.locator('text=پخش به دستگاه هدف منتقل شد')
  313 |       ).toBeVisible()
  314 |     })
  315 | 
  316 |     test('revoke device removes it from list', async ({ page }) => {
  317 |       await setSafeStorageCookie(page.context())
  318 |       await loadCryptoJs(page)
  319 | 
  320 |       const devices = [
  321 |         {
  322 |           id: 'dev-current',
  323 |           deviceId: 'd-desktop',
  324 |           deviceName: 'Chrome Desktop',
  325 |           deviceType: 'web',
  326 |           online: true,
  327 |           isCurrent: true,
  328 |         },
```