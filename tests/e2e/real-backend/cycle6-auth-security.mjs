import crypto from 'node:crypto'
import fs from 'node:fs'

const BASE = 'http://127.0.0.1:18080/api/v1'
const API_LOG = '/tmp/muse-cycle6/api.log'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const h = (tok) => (tok ? crypto.createHash('sha256').update(tok).digest('hex').slice(0, 12) : 'none')
const log = (sec, label, val) => console.log(`[${sec}] ${label}: ${typeof val === 'string' ? val : JSON.stringify(val)}`)

async function req(method, path, { token, body } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const ct = res.headers.get('content-type') || ''
  const data = ct.includes('application/json') ? await res.json().catch(() => null) : await res.text()
  return { status: res.status, data }
}

function readOtp(requestId) {
  const lines = fs.readFileSync(API_LOG, 'utf8').trim().split('\n')
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].includes(requestId) && lines[i].includes('dev otp code')) {
      const m = lines[i].match(/"code":\s*"(\d+)"/)
      if (m) return m[1]
    }
  }
  return null
}

async function loginOTP(phone, username) {
  const r1 = await req('POST', '/auth/otp/request', { body: { phone, device_id: `dev-${username}-${Date.now()}`, purpose: 'login' } })
  const requestId = r1.data?.data?.requestId
  await sleep(120)
  const code = readOtp(requestId)
  const r2 = await req('POST', '/auth/otp/verify', { body: { requestId, code } })
  let accessToken = r2.data?.data?.accessToken || r2.data?.data?.access_token
  let refreshToken = r2.data?.data?.refreshToken || r2.data?.data?.refresh_token
  const completionToken = r2.data?.data?.completionToken || r2.data?.data?.completion_token
  if (!accessToken && completionToken) {
    const r3 = await req('POST', '/auth/otp/complete', { body: { completionToken, username, displayName: username } })
    accessToken = r3.data?.data?.accessToken || r3.data?.data?.access_token
    refreshToken = r3.data?.data?.refreshToken || r3.data?.data?.refresh_token
  }
  return { accessToken, refreshToken }
}

async function main() {
  for (let i = 0; i < 20; i++) {
    try { const r = await fetch(`${BASE}/health`); if (r.ok) break } catch {}
    await sleep(250)
  }

  // 1. Login Session 1 (R0)
  const s1 = await loginOTP('+989120000301', 'c6_sec_user')
  const r0 = s1.refreshToken

  // 2. Valid rotation: R0 -> R1
  const rot1 = await req('POST', '/auth/refresh', { body: { refreshToken: r0 } })
  const r1 = rot1.data?.data?.refreshToken || rot1.data?.data?.refresh_token
  log('ROTATE', 'R0_to_R1', { status: rot1.status, r0_hash: h(r0), r1_hash: h(r1), distinct: h(r0) !== h(r1) })

  // 3. Immediate reuse within 2s grace window (R0 -> should return cached R1!)
  const grace = await req('POST', '/auth/refresh', { body: { refreshToken: r0 } })
  const rGrace = grace.data?.data?.refreshToken || grace.data?.data?.refresh_token
  log('GRACE', 'reuse_within_2s', { status: grace.status, returned_hash: h(rGrace), matches_R1: h(rGrace) === h(r1) })

  // 4. Concurrent refresh race on R1
  const [c1, c2] = await Promise.all([
    req('POST', '/auth/refresh', { body: { refreshToken: r1 } }),
    req('POST', '/auth/refresh', { body: { refreshToken: r1 } }),
  ])
  const r2a = c1.data?.data?.refreshToken || c1.data?.data?.refresh_token
  const r2b = c2.data?.data?.refreshToken || c2.data?.data?.refresh_token
  const a2 = c1.data?.data?.accessToken || c1.data?.data?.access_token
  log('CONC', 'parallel_refresh_R1', { s1: c1.status, s2: c2.status, h2a: h(r2a), h2b: h(r2b), identical: h(r2a) === h(r2b) })

  // 5. Beyond-grace replay of R1 (> 2s) -> must return 401 AND revoke family (R2 + A2)!
  await sleep(2500)
  const replay = await req('POST', '/auth/refresh', { body: { refreshToken: r1 } })
  const afterR2 = await req('POST', '/auth/refresh', { body: { refreshToken: r2a } })
  const afterA2 = await req('GET', '/auth/me', { token: a2 })
  log('REPLAY', 'beyond_grace_revocation', {
    replayStatus: replay.status,
    successorRefreshAfterRevoke: afterR2.status,
    successorAccessAfterRevoke: afterA2.status,
  })

  // 6. Multi-session isolation: Session A & Session B
  const sessA = await loginOTP('+989120000302', 'c6_multi')
  const sessB = await loginOTP('+989120000302', 'c6_multi')
  const outA = await req('POST', '/auth/logout', { token: sessA.accessToken, body: { refreshToken: sessA.refreshToken } })
  const meA = await req('GET', '/auth/me', { token: sessA.accessToken })
  const meB = await req('GET', '/auth/me', { token: sessB.accessToken })
  const replayA = await req('POST', '/auth/refresh', { body: { refreshToken: sessA.refreshToken } })
  log('MULTI', 'session_isolation', { logoutA: outA.status, meA_after: meA.status, meB_after: meB.status, replayA: replayA.status })
}

main().catch((e) => {
  console.error('CYCLE6_ERR:', e)
  process.exit(1)
})
