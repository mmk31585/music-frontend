import fs from 'node:fs'

const BASE = 'http://127.0.0.1:18080/api/v1'
const WS_BASE = 'ws://127.0.0.1:18080/api/v1/ws'
const API_LOG = '/tmp/muse-cycle5/api.log'
const TRACK_1 = '33333333-3333-3333-3333-333333333331'
const TRACK_2 = '33333333-3333-3333-3333-333333333332'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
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

async function registerUser(phone, username, displayName) {
  const r1 = await req('POST', '/auth/otp/request', { body: { phone, device_id: `dev-${username}`, purpose: 'login' } })
  const requestId = r1.data?.data?.requestId
  await sleep(120)
  const code = readOtp(requestId)
  const r2 = await req('POST', '/auth/otp/verify', { body: { requestId, code } })
  let accessToken = r2.data?.data?.accessToken || r2.data?.data?.access_token
  let refreshToken = r2.data?.data?.refreshToken || r2.data?.data?.refresh_token
  const completionToken = r2.data?.data?.completionToken || r2.data?.data?.completion_token
  if (!accessToken && completionToken) {
    const r3 = await req('POST', '/auth/otp/complete', { body: { completionToken, username, displayName } })
    accessToken = r3.data?.data?.accessToken || r3.data?.data?.access_token
    refreshToken = r3.data?.data?.refreshToken || r3.data?.data?.refresh_token
  }
  const me = await req('GET', '/auth/me', { token: accessToken })
  return { username, userId: me.data?.data?.id || me.data?.data?.user?.id, accessToken, refreshToken }
}

async function openSubscribedWS(token, channel) {
  const t0 = performance.now()
  const tk = await req('POST', '/ws/ticket', { token })
  const ticket = tk.data?.ticket
  const events = []
  const ws = new WebSocket(`${WS_BASE}?ticket=${encodeURIComponent(ticket)}`)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('ws open timeout')), 5000)
    ws.addEventListener('open', () => { clearTimeout(timer); resolve() })
    ws.addEventListener('error', (e) => { clearTimeout(timer); reject(e) })
  })
  ws.addEventListener('message', (ev) => {
    try {
      const parsed = JSON.parse(String(ev.data))
      events.push({ ...parsed, recvAt: performance.now() })
    } catch {
      events.push({ type: 'raw', raw: String(ev.data), recvAt: performance.now() })
    }
  })
  const connectMs = Number((performance.now() - t0).toFixed(2))
  if (channel) {
    ws.send(JSON.stringify({ type: 'subscribe', payload: channel }))
    await sleep(60)
  }
  return { ws, ticket, connectMs, events }
}

function percentile(arr, p) {
  if (!arr.length) return null
  const s = [...arr].sort((a, b) => a - b)
  const idx = Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)
  return Number(s[idx].toFixed(2))
}

async function main() {
  // Wait for API ready
  for (let i = 0; i < 20; i++) {
    try { const h = await fetch(`${BASE}/health`); if (h.ok) break } catch {}
    await sleep(250)
  }

  // ── 1. Real Auth (3 users) + Refresh Rotation + Reuse + Logout ──
  const userA = await registerUser('+989120000201', 'c5_host', 'Cycle5 Host')
  const userB = await registerUser('+989120000202', 'c5_userb', 'Cycle5 UserB')
  const userC = await registerUser('+989120000203', 'c5_userc', 'Cycle5 UserC')
  log('AUTH', 'registered', { A: userA.userId, B: userB.userId, C: userC.userId })

  const ref1 = await req('POST', '/auth/refresh', { body: { refreshToken: userC.refreshToken } })
  const newAccessC = ref1.data?.data?.accessToken || ref1.data?.data?.access_token
  const newRefreshC = ref1.data?.data?.refreshToken || ref1.data?.data?.refresh_token
  const refReuse = await req('POST', '/auth/refresh', { body: { refreshToken: userC.refreshToken } })
  log('AUTH', 'refresh_rotation', { rotateStatus: ref1.status, hasNewAccess: Boolean(newAccessC), reuseStatus: refReuse.status })

  // ── 2. Real 3-User Collaborative Playlist CRUD ──
  const pl = await req('POST', '/playlists', {
    token: userA.accessToken,
    body: { name: 'Cycle5 Private Mix', description: 'Initial', is_public: false },
  })
  const plId = pl.data?.data?.id || pl.data?.id
  const plEdit = await req('PUT', `/playlists/${plId}`, {
    token: userA.accessToken,
    body: { name: 'Cycle5 Collab Mix', description: 'Updated', is_public: false },
  })
  const add1 = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_1 } })
  const addDup = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_1 } })
  const add2 = await req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_2 } })
  const collab = await req('PUT', `/playlists/${plId}/collaborative`, { token: userA.accessToken, body: { collaborative: true } })
  const cRead = await req('GET', `/playlists/${plId}`, { token: newAccessC || userC.accessToken })
  const cAdd = await req('POST', `/playlists/${plId}/tracks`, { token: newAccessC || userC.accessToken, body: { track_id: TRACK_1 } })
  const cDel = await req('DELETE', `/playlists/${plId}`, { token: newAccessC || userC.accessToken })
  log('PLAYLIST', 'real_crud', {
    create: pl.status, edit: plEdit.status, add1: add1.status, addDup: addDup.status, add2: add2.status,
    setCollab: collab.status, outsiderRead: cRead.status, outsiderAdd: cAdd.status, outsiderDel: cDel.status,
  })

  // ── 3. Real Listening Party Authorization (C4-BUG-001) + Real WS Delivery (C4-GAP-001) ──
  const party = await req('POST', '/social/parties', {
    token: userA.accessToken,
    body: { title: 'Cycle5 Real Sync Party', track_id: TRACK_1 },
  })
  const partyId = party.data?.data?.id || party.data?.id
  const channel = `party:${partyId}`

  const wsA = await openSubscribedWS(userA.accessToken, channel)
  const wsB = await openSubscribedWS(userB.accessToken, channel)
  const wsC = await openSubscribedWS(newAccessC || userC.accessToken, channel)
  log('WS', 'connect_ms', { A: wsA.connectMs, B: wsB.connectMs, C: wsC.connectMs })

  // Single-use ticket reuse
  const reuseRes = await fetch(`http://127.0.0.1:18080/api/v1/ws?ticket=${encodeURIComponent(wsA.ticket)}`)
  log('WS', 'ticket_reuse', { status: reuseRes.status })

  // Join B & C
  const jB = await req('POST', `/social/parties/${partyId}/join`, { token: userB.accessToken })
  const jC = await req('POST', `/social/parties/${partyId}/join`, { token: newAccessC || userC.accessToken })
  await sleep(100)

  // Authorization matrix (C4-BUG-001)
  const bNonHost = await req('PUT', `/social/parties/${partyId}/status`, { token: userB.accessToken, body: { status: 'ended' } })
  const unauthStatus = await req('PUT', `/social/parties/${partyId}/status`, { body: { status: 'ended' } })
  const missingParty = await req('PUT', `/social/parties/00000000-0000-0000-0000-000000000000/status`, { token: userA.accessToken, body: { status: 'paused' } })
  const badStatus = await req('PUT', `/social/parties/${partyId}/status`, { token: userA.accessToken, body: { status: 'bogus_state' } })
  const badUuid = await req('PUT', `/social/parties/not-a-uuid/status`, { token: userA.accessToken, body: { status: 'paused' } })
  log('AUTHZ', 'party_status_matrix', {
    participant403: bNonHost.status,
    unauth401: unauthStatus.status,
    missing404: missingParty.status,
    badStatus400: badStatus.status,
    badUuid400: badUuid.status,
  })

  // Host status + track change -> verify real WS delivery
  const tPause = performance.now()
  const hostPause = await req('PUT', `/social/parties/${partyId}/status`, { token: userA.accessToken, body: { status: 'paused' } })
  const hostTrack = await req('PUT', `/social/parties/${partyId}/status`, { token: userA.accessToken, body: { status: 'active', track_id: TRACK_2 } })
  await sleep(150)

  // Disconnect B, update while offline, reconnect B & recover
  wsB.ws.close()
  await sleep(50)
  await req('PUT', `/social/parties/${partyId}/status`, { token: userA.accessToken, body: { status: 'paused' } })
  const wsB2 = await openSubscribedWS(userB.accessToken, channel)
  const recovered = await req('GET', `/social/parties/${partyId}`, { token: userB.accessToken })

  // C leaves -> A ends party
  const leaveC = await req('POST', `/social/parties/${partyId}/leave`, { token: newAccessC || userC.accessToken })
  const hostEnd = await req('PUT', `/social/parties/${partyId}/status`, { token: userA.accessToken, body: { status: 'ended' } })
  await sleep(150)

  log('EVENTS', 'received_types', {
    joinB: jB.status, joinC: jC.status, hostPause: hostPause.status, hostTrack: hostTrack.status,
    leaveC: leaveC.status, hostEnd: hostEnd.status,
    reconnectMs: wsB2.connectMs, recoveredStatus: recovered.data?.data?.status,
    typesA: wsA.events.map((e) => e.type),
    typesB_before_dc: wsB.events.map((e) => e.type),
    typesB_after_rc: wsB2.events.map((e) => e.type),
    typesC: wsC.events.map((e) => e.type),
  })

  // ── 4. Realtime Latency Benchmark (3 clients x 10 updates = 30 deliveries) ──
  const p2 = await req('POST', '/social/parties', { token: userA.accessToken, body: { title: 'Perf Party', track_id: TRACK_1 } })
  const p2Id = p2.data?.data?.id || p2.data?.id
  const ch2 = `party:${p2Id}`
  const perfClients = await Promise.all([
    openSubscribedWS(userA.accessToken, ch2),
    openSubscribedWS(userB.accessToken, ch2),
    openSubscribedWS(newAccessC || userC.accessToken, ch2),
  ])
  const latencies = []
  for (let i = 0; i < 10; i++) {
    const startCounts = perfClients.map((c) => c.events.length)
    const t0 = performance.now()
    await req('PUT', `/social/parties/${p2Id}/status`, {
      token: userA.accessToken,
      body: { status: i % 2 === 0 ? 'paused' : 'active' },
    })
    await sleep(40)
    for (let k = 0; k < perfClients.length; k++) {
      const ev = perfClients[k].events.slice(startCounts[k]).find((e) => e.type === 'party.status_changed')
      if (ev) latencies.push(ev.recvAt - t0)
    }
  }
  log('PERF', 'ws_propagation', {
    samples: latencies.length,
    expected: 30,
    p50_ms: percentile(latencies, 50),
    p95_ms: percentile(latencies, 95),
    p99_ms: percentile(latencies, 99),
  })

  for (const c of perfClients) c.ws.close()
  wsA.ws.close(); wsB2.ws.close(); wsC.ws.close()

  // Cleanup delete playlist & logout C
  const plDel = await req('DELETE', `/playlists/${plId}`, { token: userA.accessToken })
  const outC = await req('POST', '/auth/logout', { token: newAccessC || userC.accessToken, body: { refreshToken: newRefreshC } })
  const meAfterOut = await req('GET', '/auth/me', { token: newAccessC || userC.accessToken })
  log('CLEANUP', 'final', { plDel: plDel.status, logoutStatus: outC.status, meAfterLogoutStatus: meAfterOut.status })
}

main().catch((e) => {
  console.error('CYCLE5_ERR:', e)
  process.exit(1)
})
