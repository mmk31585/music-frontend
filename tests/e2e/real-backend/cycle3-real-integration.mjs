const BASE = 'http://127.0.0.1:18080/api/v1'
const TRACK_1 = '33333333-3333-3333-3333-333333333331'
const TRACK_2 = '33333333-3333-3333-3333-333333333332'

async function req(method, path, { token, body, headers = {} } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  if (body !== undefined) h['Content-Type'] = 'application/json'
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: h,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const ct = res.headers.get('content-type') || ''
  const data = ct.includes('application/json') ? await res.json().catch(() => null) : await res.text()
  return { status: res.status, headers: res.headers, data }
}

function log(section, label, info) {
  console.log(`[${section}] ${label}: ${typeof info === 'string' ? info : JSON.stringify(info)}`)
}

async function registerUser(phone, username, displayName) {
  const r1 = await req('POST', '/auth/otp/request', {
    body: { phone, device_id: `dev-${username}`, purpose: 'login' },
  })
  log('AUTH', `otp/request ${username}`, { status: r1.status, keys: r1.data ? Object.keys(r1.data) : null, dataKeys: r1.data?.data ? Object.keys(r1.data.data) : null })
  const requestId = r1.data?.data?.request_id || r1.data?.request_id
  const devCode = r1.data?.data?.dev_code || r1.data?.data?.code || r1.data?.dev_code
  if (!requestId || !devCode) {
    return { ok: false, raw: r1 }
  }

  // Test invalid OTP once on first user
  if (username === 'cycle3_host') {
    const bad = await req('POST', '/auth/otp/verify', {
      body: { request_id: requestId, code: '000000' },
    })
    log('AUTH', 'invalid_otp', { status: bad.status, code: bad.data?.code, message: bad.data?.message })
  }

  const r2 = await req('POST', '/auth/otp/verify', {
    body: { request_id: requestId, code: String(devCode) },
  })
  log('AUTH', `otp/verify ${username}`, { status: r2.status, dataKeys: r2.data?.data ? Object.keys(r2.data.data) : null })

  let accessToken = r2.data?.data?.access_token || r2.data?.data?.tokens?.access_token
  let refreshToken = r2.data?.data?.refresh_token || r2.data?.data?.tokens?.refresh_token
  const completionToken = r2.data?.data?.completion_token

  if (!accessToken && completionToken) {
    const r3 = await req('POST', '/auth/otp/complete', {
      body: { completion_token: completionToken, username, display_name: displayName },
    })
    log('AUTH', `otp/complete ${username}`, { status: r3.status, dataKeys: r3.data?.data ? Object.keys(r3.data.data) : null })
    accessToken = r3.data?.data?.access_token || r3.data?.data?.tokens?.access_token
    refreshToken = r3.data?.data?.refresh_token || r3.data?.data?.tokens?.refresh_token
  }

  return { ok: Boolean(accessToken), accessToken, refreshToken }
}

async function main() {
  // 1. Health check
  const health = await req('GET', '/health')
  log('HEALTH', 'GET /api/v1/health', { status: health.status, data: health.data })

  // 2. Real Media & Range 206 check
  const meta = await req('GET', `/player/tracks/${TRACK_1}`)
  log('MEDIA', 'metadata', { status: meta.status, title: meta.data?.data?.title || meta.data?.title })

  const fullStream = await fetch(`${BASE}/player/tracks/${TRACK_1}/stream`)
  const fullBuf = Buffer.from(await fullStream.arrayBuffer())
  log('MEDIA', 'full_stream', {
    status: fullStream.status,
    contentType: fullStream.headers.get('content-type'),
    acceptRanges: fullStream.headers.get('accept-ranges'),
    bytes: fullBuf.length,
    magic: fullBuf.subarray(0, 4).toString('ascii'),
  })

  const rangeStream = await fetch(`${BASE}/player/tracks/${TRACK_1}/stream`, {
    headers: { Range: 'bytes=0-1023' },
  })
  const rangeBuf = Buffer.from(await rangeStream.arrayBuffer())
  log('MEDIA', 'range_206', {
    status: rangeStream.status,
    contentRange: rangeStream.headers.get('content-range'),
    bytes: rangeBuf.length,
    magic: rangeBuf.subarray(0, 4).toString('ascii'),
  })

  const badRange = await fetch(`${BASE}/player/tracks/${TRACK_1}/stream`, {
    headers: { Range: 'bytes=999999-1000000' },
  })
  log('MEDIA', 'range_416', { status: badRange.status })

  const missingTrack = await req('GET', '/player/tracks/00000000-0000-0000-0000-000000000000')
  log('MEDIA', 'missing_track', { status: missingTrack.status })

  const unauthCover = await req('GET', `/player/tracks/${TRACK_1}/cover`)
  log('MEDIA', 'unauth_cover', { status: unauthCover.status })

  // 3. Real Auth & 3 independent users
  const host = await registerUser('+989120000001', 'cycle3_host', 'Cycle3 Host')
  const userA = await registerUser('+989120000002', 'cycle3_usera', 'Cycle3 UserA')
  const userB = await registerUser('+989120000003', 'cycle3_userb', 'Cycle3 UserB')

  if (!host.ok || !userA.ok || !userB.ok) {
    log('AUTH', 'OTP_FLOW_INCOMPLETE', { host: host.ok, userA: userA.ok, userB: userB.ok })
    process.exit(0)
  }

  // Refresh token rotation & reuse
  const ref1 = await req('POST', '/auth/refresh', { body: { refresh_token: userB.refreshToken } })
  log('AUTH', 'refresh_rotate', { status: ref1.status, rotated: Boolean(ref1.data?.data?.access_token) })
  const refReuse = await req('POST', '/auth/refresh', { body: { refresh_token: userB.refreshToken } })
  log('AUTH', 'refresh_reuse_rejected', { status: refReuse.status })

  // Logout & post-logout denial
  const logoutRes = await req('POST', '/auth/logout', { token: userB.accessToken })
  const afterLogout = await req('GET', '/library/tracks', { token: userB.accessToken })
  log('AUTH', 'logout_enforcement', { logoutStatus: logoutRes.status, afterLogoutStatus: afterLogout.status })

  // 4. Real Playlists & Library
  const plCreate = await req('POST', '/playlists', {
    token: host.accessToken,
    body: { title: 'Cycle3 Real Mix', is_public: true },
  })
  const plId = plCreate.data?.data?.id || plCreate.data?.id
  log('PLAYLIST', 'create', { status: plCreate.status, id: plId })

  if (plId) {
    const [add1, addDup, addNonOwner] = await Promise.all([
      req('POST', `/playlists/${plId}/tracks`, { token: host.accessToken, body: { track_id: TRACK_1 } }),
      req('POST', `/playlists/${plId}/tracks`, { token: host.accessToken, body: { track_id: TRACK_1 } }),
      req('POST', `/playlists/${plId}/tracks`, { token: userA.accessToken, body: { track_id: TRACK_2 } }),
    ])
    log('PLAYLIST', 'concurrent_add', { ownerAdd: add1.status, dupAdd: addDup.status, nonOwnerAdd: addNonOwner.status })

    const readByA = await req('GET', `/playlists/${plId}`, { token: userA.accessToken })
    const delByA = await req('DELETE', `/playlists/${plId}`, { token: userA.accessToken })
    log('PLAYLIST', 'cross_user', { readByA: readByA.status, delByA: delByA.status })

    const like1 = await req('POST', '/library/likes', { token: host.accessToken, body: { track_id: TRACK_1 } })
    log('LIBRARY', 'like', { status: like1.status })
  }

  // 5. Real Listening Party & WS Ticket
  const ticket1 = await req('POST', '/ws/ticket', { token: host.accessToken })
  const ticketVal = ticket1.data?.ticket
  log('REALTIME', 'ws_ticket', { status: ticket1.status, hasTicket: Boolean(ticketVal) })

  const party = await req('POST', '/social/parties', {
    token: host.accessToken,
    body: { title: 'Cycle3 Live Party', track_id: TRACK_1 },
  })
  const partyId = party.data?.data?.id || party.data?.id
  log('PARTY', 'create', { status: party.status, id: partyId })

  if (partyId) {
    const joinA = await req('POST', `/social/parties/${partyId}/join`, { token: userA.accessToken })
    const unauthStatus = await req('PUT', `/social/parties/${partyId}/status`, {
      token: userA.accessToken,
      body: { status: 'ended' },
    })
    const hostEnd = await req('PUT', `/social/parties/${partyId}/status`, {
      token: host.accessToken,
      body: { status: 'ended' },
    })
    log('PARTY', 'lifecycle', { joinA: joinA.status, unauthEnd: unauthStatus.status, hostEnd: hostEnd.status })
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
