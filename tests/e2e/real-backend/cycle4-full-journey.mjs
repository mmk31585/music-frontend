import fs from 'node:fs'

const BASE = 'http://127.0.0.1:18080/api/v1'
const WS_BASE = 'ws://127.0.0.1:18080/api/v1/ws'
const API_LOG = '/tmp/muse-cycle4/api.log'
const TRACK_1 = '33333333-3333-3333-3333-333333333331'
const TRACK_2 = '33333333-3333-3333-3333-333333333332'

function log(sec, label, val) {
  console.log(`[${sec}] ${label}: ${typeof val === 'string' ? val : JSON.stringify(val)}`)
}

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
  return { status: res.status, headers: res.headers, data }
}

function readOtpForRequestId(requestId) {
  const lines = fs.readFileSync(API_LOG, 'utf8').trim().split('\n')
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].includes(requestId) && lines[i].includes('dev otp code')) {
      const m = lines[i].match(/"code":\s*"(\d+)"/)
      if (m) return m[1]
    }
  }
  return null
}

async function registerUser(phone, username, displayName, testNegative = false) {
  const r1 = await req('POST', '/auth/otp/request', {
    body: { phone, device_id: `dev-${username}`, purpose: 'login' },
  })
  const requestId = r1.data?.data?.requestId
  if (!requestId) throw new Error(`otp/request failed for ${username}: ${JSON.stringify(r1)}`)

  await new Promise((r) => setTimeout(r, 150))
  const code = readOtpForRequestId(requestId)
  if (!code) throw new Error(`OTP code not found in api.log for ${requestId}`)

  let activeRequestId = requestId
  let activeCode = code
  if (testNegative) {
    const bad = await req('POST', '/auth/otp/verify', { body: { requestId: activeRequestId, code: '000000' } })
    log('AUTH', 'invalid_otp', { status: bad.status, code: bad.data?.code })
    const resend = await req('POST', '/auth/otp/resend', { body: { requestId: activeRequestId, deviceId: `dev-${username}` } })
    log('AUTH', 'resend_result', { status: resend.status, newRequestId: resend.data?.data?.requestId || null })
    if (resend.status === 200 && resend.data?.data?.requestId) {
      activeRequestId = resend.data.data.requestId
      await new Promise((r) => setTimeout(r, 150))
      const newCode = readOtpForRequestId(activeRequestId)
      if (newCode) activeCode = newCode
    }
  }

  const r2 = await req('POST', '/auth/otp/verify', { body: { requestId: activeRequestId, code: activeCode } })
  if (r2.status !== 200) throw new Error(`otp/verify failed: ${JSON.stringify(r2)}`)

  let accessToken = r2.data?.data?.access_token || r2.data?.data?.accessToken || r2.data?.data?.tokens?.accessToken
  let refreshToken = r2.data?.data?.refresh_token || r2.data?.data?.refreshToken || r2.data?.data?.tokens?.refreshToken
  const completionToken = r2.data?.data?.completion_token || r2.data?.data?.completionToken

  if (!accessToken && completionToken) {
    const r3 = await req('POST', '/auth/otp/complete', {
      body: { completionToken, username, displayName },
    })
    if (r3.status !== 200 && r3.status !== 201) throw new Error(`otp/complete failed: ${JSON.stringify(r3)}`)
    accessToken = r3.data?.data?.access_token || r3.data?.data?.accessToken || r3.data?.data?.tokens?.accessToken
    refreshToken = r3.data?.data?.refresh_token || r3.data?.data?.refreshToken || r3.data?.data?.tokens?.refreshToken
  }

  const me = await req('GET', '/auth/me', { token: accessToken })
  const userId = me.data?.data?.id || me.data?.data?.user?.id
  log('AUTH', `registered ${username}`, { verifyStatus: r2.status, meStatus: me.status, userId })
  return { username, phone, userId, accessToken, refreshToken }
}

async function openWS(token) {
  const t0 = performance.now()
  const tk = await req('POST', '/ws/ticket', { token })
  const ticket = tk.data?.ticket
  if (!ticket) throw new Error(`ticket failed: ${JSON.stringify(tk)}`)
  const events = []
  const ws = new WebSocket(`${WS_BASE}?ticket=${encodeURIComponent(ticket)}`)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('ws open timeout')), 5000)
    ws.addEventListener('open', () => { clearTimeout(timer); resolve() })
    ws.addEventListener('error', (e) => { clearTimeout(timer); reject(e) })
  })
  ws.addEventListener('message', (ev) => {
    events.push({ ts: Date.now(), raw: String(ev.data).slice(0, 300) })
  })
  const connectMs = Math.round(performance.now() - t0)
  return { ws, ticket, connectMs, events }
}

async function main() {
  // ── PHASE 1: Real Authentication ──
  const userA = await registerUser('+989120000101', 'c4_owner', 'Cycle4 Owner', true)
  const userB = await registerUser('+989120000102', 'c4_collab', 'Cycle4 Collab')
  const userC = await registerUser('+989120000103', 'c4_outsider', 'Cycle4 Outsider')

  // Refresh rotation & reuse rejection on userC
  const ref1 = await req('POST', '/auth/refresh', { body: { refresh_token: userC.refreshToken } })
  const newAccessC = ref1.data?.data?.access_token || ref1.data?.data?.accessToken || ref1.data?.data?.tokens?.accessToken
  const refReuse = await req('POST', '/auth/refresh', { body: { refresh_token: userC.refreshToken } })
  log('AUTH', 'refresh_lifecycle', { rotateStatus: ref1.status, hasNewAccess: Boolean(newAccessC), reuseStatus: refReuse.status })

  // Logout & post-logout denial on a temp refresh check (keep userC usable via re-login if needed; test logout at end)
  fs.writeFileSync('/tmp/muse-cycle4/tokens.json', JSON.stringify({
    userA: { userId: userA.userId, accessToken: userA.accessToken, refreshToken: userA.refreshToken },
    userB: { userId: userB.userId, accessToken: userB.accessToken, refreshToken: userB.refreshToken },
    userC: { userId: userC.userId, accessToken: newAccessC || userC.accessToken },
  }))

  // ── PHASE 2: Real Playlist & Collaboration ──
  const plCreate = await req('POST', '/playlists', {
    token: userA.accessToken,
    body: { title: 'Cycle4 Private Mix', description: 'Initial', is_public: false },
  })
  const plId = plCreate.data?.data?.id || plCreate.data?.id
  log('PLAYLIST', 'create', { status: plCreate.status, plId })

  const plEdit = await req('PUT', `/playlists/${plId}`, {
    token: userA.accessToken,
    body: { title: 'Cycle4 Collab Mix', description: 'Updated' },
  })
  log('PLAYLIST', 'edit', { status: plEdit.status })

  const add1 = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_1 } })
  const addDup = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_1 } })
  const add2 = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_2 } })
  log('PLAYLIST', 'tracks_add', { add1: add1.status, addDup: addDup.status, add2: add2.status })

  const setCollab = await req('PUT', `/playlists/${plId}/collaborative`, {
    token: userA.accessToken,
    body: { is_collaborative: true },
  })
  log('PLAYLIST', 'set_collaborative', { status: setCollab.status })

  const inviteB = await req('POST', `/playlists/${plId}/invitations`, {
    token: userA.accessToken,
    body: { invitee_id: userB.userId, role: 'editor' },
  })
  const invId = inviteB.data?.data?.id || inviteB.data?.id
  log('PLAYLIST', 'invite_B', { status: inviteB.status, invId })

  if (invId) {
    const acceptB = await req('POST', `/playlists/invitations/${invId}/accept`, { token: userB.accessToken })
    log('PLAYLIST', 'accept_B', { status: acceptB.status })
  }

  // Non-member C unauthorized attempts
  const cRead = await req('GET', `/playlists/${plId}`, { token: newAccessC || userC.accessToken })
  const cAdd = await req('POST', `/playlists/${plId}/tracks`, { token: newAccessC || userC.accessToken, body: { track_id: TRACK_1 } })
  const cDel = await req('DELETE', `/playlists/${plId}`, { token: newAccessC || userC.accessToken })
  log('PLAYLIST', 'non_member_C', { read: cRead.status, add: cAdd.status, del: cDel.status })

  // Simultaneous adds by A and B
  const [concA, concB] = await Promise.all([
    req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_2 } }),
    req('POST', `/playlists/${plId}/tracks`, { token: userB.accessToken, body: { track_id: TRACK_2 } }),
  ])
  log('PLAYLIST', 'concurrent_adds', { concA: concA.status, concB: concB.status })

  // Remove collaborator B and verify B blocked
  const remB = await req('DELETE', `/playlists/${plId}/members/${userB.userId}`, { token: userA.accessToken })
  const bAfterRem = await req('POST', `/playlists/${plId}/tracks`, { token: userB.accessToken, body: { track_id: TRACK_1 } })
  log('PLAYLIST', 'revoke_B', { removeStatus: remB.status, bWriteAfterRemove: bAfterRem.status })

  // ── PHASE 3: Real Listening Party & Real WebSockets ──
  const wsA = await openWS(userA.accessToken)
  const wsB = await openWS(userB.accessToken)
  const wsC = await openWS(newAccessC || userC.accessToken)
  log('WS', 'connect_latency_ms', { A: wsA.connectMs, B: wsB.connectMs, C: wsC.connectMs })

  // Single-use ticket reuse check
  const reuseRes = await fetch(`http://127.0.0.1:18080/api/v1/ws?ticket=${encodeURIComponent(wsA.ticket)}`)
  log('WS', 'ticket_reuse_rejected', { status: reuseRes.status })

  const partyRes = await req('POST', '/social/parties', {
    token: userA.accessToken,
    body: { title: 'Cycle4 Real Party', track_id: TRACK_1 },
  })
  const partyId = partyRes.data?.data?.id || partyRes.data?.id
  log('PARTY', 'create', { status: partyRes.status, partyId })

  if (partyId) {
    const jB = await req('POST', `/social/parties/${partyId}/join`, { token: userB.accessToken })
    const jC = await req('POST', `/social/parties/${partyId}/join`, { token: newAccessC || userC.accessToken })
    const tSend = Date.now()
    const hostUpd = await req('PUT', `/social/parties/${partyId}/status`, {
      token: userA.accessToken,
      body: { status: 'active', track_id: TRACK_2 },
    })
    const bNonHost = await req('PUT', `/social/parties/${partyId}/status`, {
      token: userB.accessToken,
      body: { status: 'ended' },
    })
    await new Promise((r) => setTimeout(r, 400))

    // Disconnect & reconnect User B
    wsB.ws.close()
    const wsB2 = await openWS(userB.accessToken)
    const recovered = await req('GET', `/social/parties/${partyId}`, { token: userB.accessToken })
    wsB2.ws.close()

    const hostEnd = await req('PUT', `/social/parties/${partyId}/status`, {
      token: userA.accessToken,
      body: { status: 'ended' },
    })
    log('PARTY', 'lifecycle', {
      joinB: jB.status,
      joinC: jC.status,
      hostUpdate: hostUpd.status,
      nonHostEnd: bNonHost.status,
      reconnectMs: wsB2.connectMs,
      recoveredStatus: recovered.status,
      hostEnd: hostEnd.status,
      eventsA: wsA.events.length,
      eventsB: wsB.events.length,
      eventsC: wsC.events.length,
      sampleEventB: wsB.events.slice(-1)[0]?.raw || null,
      propagationNote: wsB.events.length > 1 ? `deltaMs=${wsB.events[wsB.events.length - 1].ts - tSend}` : 'only welcome frame received',
    })
  }

  wsA.ws.close()
  wsC.ws.close()

  // Post-logout enforcement on userC
  const outC = await req('POST', '/auth/logout', { token: newAccessC || userC.accessToken })
  const afterOutC = await req('GET', '/auth/me', { token: newAccessC || userC.accessToken })
  log('AUTH', 'logout_enforcement', { logoutStatus: outC.status, meAfterLogoutStatus: afterOutC.status })
}

main().catch((e) => {
  console.error('CYCLE4_ERR:', e)
  process.exit(1)
})
