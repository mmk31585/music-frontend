import type { BrowserContext, Page, Route } from '@playwright/test'

export interface MockUser {
  id: string
  username: string
  displayName: string
  phone: string
  email: string
  role: 'listener' | 'creator' | 'admin'
  accessToken: string
  refreshToken: string
  sessionId: string
}

export interface MockTrack {
  id: string
  title: string
  artistId: string
  artistName: string
  albumId: string
  albumTitle: string
  durationSeconds: number
  genre: string
  coverUrl: string
  audioUrl: string
  isPublic: boolean
}

export interface MockPlaylist {
  id: string
  title: string
  description: string
  ownerId: string
  ownerName: string
  isPublic: boolean
  trackIds: string[]
  collaboratorIds: string[]
  createdAt: string
}

export interface MockParty {
  id: string
  title: string
  hostId: string
  hostName: string
  participantIds: string[]
  currentTrackId: string | null
  isPlaying: boolean
  positionSec: number
  status: 'active' | 'ended'
  inviteCode: string
}

export interface MockBackendState {
  users: Map<string, MockUser>
  tracks: MockTrack[]
  artists: Array<{ id: string; name: string; bio: string; avatar_url: string; follower_count: number }>
  albums: Array<{ id: string; title: string; artist_id: string; artist_name: string; cover_url: string; release_year: number }>
  playlists: Map<string, MockPlaylist>
  likes: Map<string, Set<string>> // userId -> Set<trackId>
  follows: Map<string, Set<string>> // userId -> Set<artistId|userId>
  parties: Map<string, MockParty>
  otpCodes: Map<string, { code: string; phone: string; expiresAt: number; attempts: number }>
  notifications: Map<string, Array<{ id: string; title: string; message: string; read: boolean; created_at: string }>>
  forceErrorRoutes: Map<string, { status: number; code?: string; message?: string }>
  apiCalls: Array<{ method: string; path: string; userId?: string; status: number; ts: number }>
}

export interface PageTelemetry {
  consoleErrors: string[]
  pageErrors: string[]
  failedRequests: Array<{ url: string; status: number; method: string }>
}

/** Generate a valid minimal 16-bit mono PCM WAV buffer (~2 seconds of soft 440Hz tone). */
export function createMinimalWavBuffer(durationSec = 2, sampleRate = 8000): Buffer {
  const numSamples = Math.floor(sampleRate * durationSec)
  const dataSize = numSamples * 2 // 16-bit mono
  const buffer = Buffer.alloc(44 + dataSize)

  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16) // PCM chunk size
  buffer.writeUInt16LE(1, 20) // PCM format
  buffer.writeUInt16LE(1, 22) // mono
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28) // byte rate
  buffer.writeUInt16LE(2, 32) // block align
  buffer.writeUInt16LE(16, 34) // bits per sample
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)

  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 4000)
    buffer.writeInt16LE(sample, 44 + i * 2)
  }

  return buffer
}

const WAV_BUFFER = createMinimalWavBuffer(3, 8000)

/** Simple 1x1 teal SVG cover data URI (zero external requests, zero CORS errors). */
export const MOCK_COVER_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0d0f14"/><stop offset="100%" stop-color="#14b8a6"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><circle cx="150" cy="150" r="64" fill="#2dd4bf" opacity="0.25"/></svg>',
  )

export function createMockState(): MockBackendState {
  const userA: MockUser = {
    id: 'user-sara-1',
    username: 'sara',
    displayName: 'سارا محمدی',
    phone: '+989121112233',
    email: 'sara@muse.local',
    role: 'listener',
    accessToken: 'mock-access-sara',
    refreshToken: 'mock-refresh-sara',
    sessionId: 'sess-sara-1',
  }
  const userB: MockUser = {
    id: 'user-amir-2',
    username: 'amir',
    displayName: 'امیر رضایی',
    phone: '+989124445566',
    email: 'amir@muse.local',
    role: 'listener',
    accessToken: 'mock-access-amir',
    refreshToken: 'mock-refresh-amir',
    sessionId: 'sess-amir-2',
  }
  const userC: MockUser = {
    id: 'user-neda-3',
    username: 'neda',
    displayName: 'ندا کریمی',
    phone: '+989127778899',
    email: 'neda@muse.local',
    role: 'listener',
    accessToken: 'mock-access-neda',
    refreshToken: 'mock-refresh-neda',
    sessionId: 'sess-neda-3',
  }

  const artists = [
    {
      id: 'artist-1',
      name: 'محمدرضا شجریان',
      bio: 'استاد آواز سنتی ایران',
      avatar_url: MOCK_COVER_DATA_URI,
      follower_count: 1240,
    },
    {
      id: 'artist-2',
      name: 'همایون شجریان',
      bio: 'خواننده و نوازنده موسیقی ایرانی',
      avatar_url: MOCK_COVER_DATA_URI,
      follower_count: 980,
    },
    {
      id: 'artist-3',
      name: 'Midnight Tehran',
      bio: 'Persian ambient & electronic collective',
      avatar_url: MOCK_COVER_DATA_URI,
      follower_count: 420,
    },
  ]

  const albums = [
    {
      id: 'album-1',
      title: 'شب، سکوت، کویر',
      artist_id: 'artist-1',
      artist_name: 'محمدرضا شجریان',
      cover_url: MOCK_COVER_DATA_URI,
      release_year: 1998,
    },
    {
      id: 'album-2',
      title: 'Tehran After Dark',
      artist_id: 'artist-3',
      artist_name: 'Midnight Tehran',
      cover_url: MOCK_COVER_DATA_URI,
      release_year: 2026,
    },
  ]

  const tracks: MockTrack[] = [
    {
      id: 'track-1',
      title: 'بیداد',
      artistId: 'artist-1',
      artistName: 'محمدرضا شجریان',
      albumId: 'album-1',
      albumTitle: 'شب، سکوت، کویر',
      durationSeconds: 185,
      genre: 'سنتی',
      coverUrl: MOCK_COVER_DATA_URI,
      audioUrl: '/api/v1/player/tracks/track-1/stream',
      isPublic: true,
    },
    {
      id: 'track-2',
      title: 'چرا رفتی',
      artistId: 'artist-2',
      artistName: 'همایون شجریان',
      albumId: 'album-1',
      albumTitle: 'شب، سکوت، کویر',
      durationSeconds: 210,
      genre: 'سنتی',
      coverUrl: MOCK_COVER_DATA_URI,
      audioUrl: '/api/v1/player/tracks/track-2/stream',
      isPublic: true,
    },
    {
      id: 'track-3',
      title: 'Valiasr Rain',
      artistId: 'artist-3',
      artistName: 'Midnight Tehran',
      albumId: 'album-2',
      albumTitle: 'Tehran After Dark',
      durationSeconds: 162,
      genre: 'Ambient',
      coverUrl: MOCK_COVER_DATA_URI,
      audioUrl: '/api/v1/player/tracks/track-3/stream',
      isPublic: true,
    },
    {
      id: 'track-4',
      title: 'شب تهران (Night Mix)',
      artistId: 'artist-3',
      artistName: 'Midnight Tehran',
      albumId: 'album-2',
      albumTitle: 'Tehran After Dark',
      durationSeconds: 240,
      genre: 'Electronic',
      coverUrl: MOCK_COVER_DATA_URI,
      audioUrl: '/api/v1/player/tracks/track-4/stream',
      isPublic: true,
    },
  ]

  const playlists = new Map<string, MockPlaylist>([
    [
      'pl-1',
      {
        id: 'pl-1',
        title: 'شب‌های تهران',
        description: 'مجموعه آرام شبانه',
        ownerId: userA.id,
        ownerName: userA.displayName,
        isPublic: true,
        trackIds: ['track-1', 'track-3'],
        collaboratorIds: [],
        createdAt: new Date().toISOString(),
      },
    ],
  ])

  const likes = new Map<string, Set<string>>([[userA.id, new Set(['track-1'])]])
  const follows = new Map<string, Set<string>>()
  const parties = new Map<string, MockParty>()
  const notifications = new Map<string, Array<{ id: string; title: string; message: string; read: boolean; created_at: string }>>([
    [
      userA.id,
      [
        {
          id: 'notif-1',
          title: 'خوش آمدید به MUSE',
          message: 'حساب کاربری شما آماده است.',
          read: false,
          created_at: new Date().toISOString(),
        },
      ],
    ],
  ])

  return {
    users: new Map([
      [userA.id, userA],
      [userB.id, userB],
      [userC.id, userC],
    ]),
    tracks,
    artists,
    albums,
    playlists,
    likes,
    follows,
    parties,
    otpCodes: new Map(),
    notifications,
    forceErrorRoutes: new Map(),
    apiCalls: [],
  }
}

export function trackDto(t: MockTrack) {
  return {
    id: t.id,
    title: t.title,
    artist_id: t.artistId,
    artist_name: t.artistName,
    artist: { id: t.artistId, name: t.artistName },
    album_id: t.albumId,
    album_title: t.albumTitle,
    album: { id: t.albumId, title: t.albumTitle },
    duration_seconds: t.durationSeconds,
    duration_ms: t.durationSeconds * 1000,
    genre: t.genre,
    cover_url: t.coverUrl,
    cover_small: t.coverUrl,
    cover_medium: t.coverUrl,
    cover_large: t.coverUrl,
    cover: { small: t.coverUrl, medium: t.coverUrl, large: t.coverUrl },
    audio_url: t.audioUrl,
    stream_url: t.audioUrl,
    is_public: t.isPublic,
    playable: true,
    published_at: new Date().toISOString(),
  }
}

function normalizePersian(input: string): string {
  return input
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function userFromAuthHeader(state: MockBackendState, authHeader: string | undefined): MockUser | null {
  if (!authHeader?.startsWith('Bearer ')) return null
  const token = authHeader.slice(7).trim()
  for (const u of state.users.values()) {
    if (u.accessToken === token) return u
  }
  return null
}

export function attachTelemetry(page: Page): PageTelemetry {
  const telemetry: PageTelemetry = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
  }
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      telemetry.consoleErrors.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    telemetry.pageErrors.push(err.message)
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().includes('/api/')) {
      telemetry.failedRequests.push({
        url: res.url(),
        status: res.status(),
        method: res.request().method(),
      })
    }
  })
  return telemetry
}

export async function seedAuthSession(context: BrowserContext, user: MockUser) {
  await context.addCookies([
    {
      name: 'ensureSafeDataLocal',
      value: 'e2e-quality-key',
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ])
  await context.addInitScript((u) => {
    try {
      localStorage.setItem('auth_status', JSON.stringify('authenticated'))
      localStorage.setItem(
        'user_auth',
        JSON.stringify({
          id: u.id,
          username: u.username,
          display_name: u.displayName,
          email: u.email,
          phone: u.phone,
          role: u.role,
          is_active: true,
        }),
      )
      localStorage.setItem(
        'user_token',
        JSON.stringify({
          access_token: u.accessToken,
          refresh_token: u.refreshToken,
        }),
      )
    } catch {
      // ignore storage errors
    }
  }, user)
}

function fulfillJson(route: Route, status: number, body: unknown, headers: Record<string, string> = {}) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

export async function attachMockBackend(context: BrowserContext, state: MockBackendState) {
  await context.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const method = req.method()
    const urlObj = new URL(req.url())
    const path = urlObj.pathname.replace(/^\/api\/v1/, '')
    const currentUser = userFromAuthHeader(state, req.headers()['authorization'])

    const forced = state.forceErrorRoutes.get(`${method} ${path}`) || state.forceErrorRoutes.get(path)
    if (forced) {
      state.apiCalls.push({ method, path, userId: currentUser?.id, status: forced.status, ts: Date.now() })
      return fulfillJson(route, forced.status, {
        success: false,
        code: forced.code || 'ERROR',
        message: forced.message || 'Simulated error',
      })
    }

    const ok = (data: unknown, message = 'ok', status = 200) => {
      state.apiCalls.push({ method, path, userId: currentUser?.id, status, ts: Date.now() })
      return fulfillJson(route, status, { success: true, message, data })
    }

    const fail = (status: number, code: string, message: string) => {
      state.apiCalls.push({ method, path, userId: currentUser?.id, status, ts: Date.now() })
      return fulfillJson(route, status, { success: false, code, message })
    }

    // ── Health & Features ──
    if (path === '/health' || path === '/health/live' || path === '/health/ready') {
      return ok({ status: 'ok' })
    }
    if (path === '/features') {
      return ok({
        analytics: true,
        recommendation: true,
        search: true,
        social: true,
        reactions: true,
        creator: false,
        moderation: false,
        ai: false,
        contribution: false,
        gamification: false,
        tips: false,
        subscription: false,
        notification: true,
        redesignedPlayer: false,
      })
    }
    if (path === '/maintenance') {
      return ok({ enabled: false, active: false })
    }

    // ── Auth & OTP ──
    if (path === '/auth/otp/request' && method === 'POST') {
      const body = (req.postDataJSON?.() || {}) as { phone?: string }
      const phone = String(body.phone || '').trim()
      if (!/^(0|\+98|98)?9\d{9}$/.test(phone.replace(/\s|-/g, ''))) {
        return fail(400, 'INVALID_PHONE', 'شماره موبایل معتبر نیست')
      }
      const requestId = `req-${Date.now()}`
      state.otpCodes.set(requestId, { code: '123456', phone, expiresAt: Date.now() + 120_000, attempts: 0 })
      state.apiCalls.push({ method, path, status: 200, ts: Date.now() })
      return fulfillJson(
        route,
        200,
        {
          success: true,
          message: 'کد تایید ارسال شد',
          data: { requestId, expiresIn: 120, resendAfter: 5 },
        },
        { 'x-dev-code': '123456' },
      )
    }
    if (path === '/auth/otp/resend' && method === 'POST') {
      const requestId = `req-${Date.now()}`
      state.otpCodes.set(requestId, { code: '123456', phone: '+989121112233', expiresAt: Date.now() + 120_000, attempts: 0 })
      return ok({ requestId, expiresIn: 120, resendAfter: 5 }, 'کد جدید ارسال شد')
    }
    if (path === '/auth/otp/verify' && method === 'POST') {
      const body = (req.postDataJSON?.() || {}) as { requestId?: string; code?: string }
      const rec = body.requestId ? state.otpCodes.get(body.requestId) : undefined
      if (!rec) return fail(404, 'OTP_NOT_FOUND', 'درخواست کد یافت نشد')
      if (rec.expiresAt < Date.now()) return fail(400, 'OTP_EXPIRED', 'کد منقضی شده است')
      if (body.code !== rec.code) {
        rec.attempts++
        return fail(400, 'OTP_INVALID', 'کد وارد شده اشتباه است')
      }
      const existing = [...state.users.values()].find((u) => u.phone === rec.phone)
      if (!existing) {
        return ok({
          isNewUser: true,
          completionToken: `comp-${Date.now()}`,
          phone: rec.phone,
        })
      }
      return ok({
        isNewUser: false,
        user: {
          id: existing.id,
          username: existing.username,
          display_name: existing.displayName,
          email: existing.email,
          phone: existing.phone,
          role: existing.role,
          is_active: true,
        },
        sessionId: existing.sessionId,
        access_token: existing.accessToken,
        refresh_token: existing.refreshToken,
        token_type: 'Bearer',
        expires_in: 900,
      })
    }
    if (path === '/auth/otp/complete' && method === 'POST') {
      const body = (req.postDataJSON?.() || {}) as { username?: string }
      const newUser: MockUser = {
        id: `user-${Date.now()}`,
        username: body.username || 'newuser',
        displayName: body.username || 'کاربر جدید',
        phone: '+989120001122',
        email: 'new@muse.local',
        role: 'listener',
        accessToken: `mock-access-${Date.now()}`,
        refreshToken: `mock-refresh-${Date.now()}`,
        sessionId: `sess-${Date.now()}`,
      }
      state.users.set(newUser.id, newUser)
      return ok({
        user: {
          id: newUser.id,
          username: newUser.username,
          display_name: newUser.displayName,
          email: newUser.email,
          phone: newUser.phone,
          role: newUser.role,
          is_active: true,
        },
        access_token: newUser.accessToken,
        refresh_token: newUser.refreshToken,
        token_type: 'Bearer',
        expires_in: 900,
      })
    }
    if (path === '/auth/me') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      return ok({
        user: {
          id: currentUser.id,
          username: currentUser.username,
          display_name: currentUser.displayName,
          email: currentUser.email,
          phone: currentUser.phone,
          role: currentUser.role,
          is_active: true,
        },
      })
    }
    if (path === '/auth/logout' && method === 'POST') {
      return ok(null, 'logged out')
    }
    if (path === '/permissions/me') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      return ok({
        role: currentUser.role,
        permissions: currentUser.role === 'admin' ? ['upload_track', 'review_uploads', 'manage_users'] : [],
      })
    }

    // ── Home & Discovery ──
    if (path.startsWith('/home') || path === '/tracks/featured' || path === '/tracks/new-releases' || path === '/tracks/popular') {
      const items = state.tracks.map(trackDto)
      return ok({ items, next_cursor: null, total: items.length })
    }
    if (path === '/tracks/lookup' && method === 'POST') {
      const body = (req.postDataJSON?.() || {}) as { ids?: string[] }
      const ids = Array.isArray(body.ids) ? body.ids : []
      const results = ids.map((id) => {
        const found = state.tracks.find((t) => t.id === id)
        return found ? { id, status: 'ok', track: trackDto(found) } : { id, status: 'not_found' }
      })
      return ok({ results })
    }

    // ── Search ──
    if (path === '/search' || path === '/catalog/search') {
      const q = normalizePersian(urlObj.searchParams.get('q') || '')
      const tracks = q
        ? state.tracks.filter((t) =>
            normalizePersian(`${t.title} ${t.artistName} ${t.albumTitle} ${t.genre}`).includes(q),
          )
        : state.tracks
      const artists = q
        ? state.artists.filter((a) => normalizePersian(a.name).includes(q))
        : state.artists
      const albums = q
        ? state.albums.filter((a) => normalizePersian(`${a.title} ${a.artist_name}`).includes(q))
        : state.albums
      return ok({
        tracks: tracks.map(trackDto),
        artists,
        albums,
        playlists: [...state.playlists.values()].filter((p) => p.isPublic),
        items: tracks.map(trackDto),
        total: tracks.length,
      })
    }

    // ── Player & Audio Stream (real WAV + HTTP 206 Range!) ──
    const streamMatch = path.match(/^\/player\/tracks\/([^/]+)\/stream$/)
    if (streamMatch) {
      const id = streamMatch[1]!
      const track = state.tracks.find((t) => t.id === id)
      if (!track) return fail(404, 'NOT_FOUND', 'track not found')
      state.apiCalls.push({ method, path, userId: currentUser?.id, status: 200, ts: Date.now() })

      const range = req.headers()['range']
      const total = WAV_BUFFER.length
      if (range) {
        const m = /bytes=(\d+)-(\d*)/.exec(range)
        const start = m ? Number(m[1]) : 0
        const end = m && m[2] ? Math.min(Number(m[2]), total - 1) : total - 1
        const chunk = WAV_BUFFER.subarray(start, end + 1)
        return route.fulfill({
          status: 206,
          contentType: 'audio/wav',
          headers: {
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Content-Length': String(chunk.length),
            'Access-Control-Allow-Origin': '*',
          },
          body: chunk,
        })
      }
      return route.fulfill({
        status: 200,
        contentType: 'audio/wav',
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(total),
          'Access-Control-Allow-Origin': '*',
        },
        body: WAV_BUFFER,
      })
    }

    const playerTrackMatch = path.match(/^\/player\/tracks\/([^/]+)$/)
    if (playerTrackMatch) {
      const id = playerTrackMatch[1]!
      const track = state.tracks.find((t) => t.id === id)
      if (!track) return fail(404, 'NOT_FOUND', 'track not found')
      return ok(trackDto(track))
    }

    // ── Catalog Entities ──
    const trackDetailMatch = path.match(/^\/(?:catalog\/)?tracks\/([^/]+)$/)
    if (trackDetailMatch && method === 'GET') {
      const id = trackDetailMatch[1]!
      const track = state.tracks.find((t) => t.id === id)
      if (!track) return fail(404, 'NOT_FOUND', 'track not found')
      return ok(trackDto(track))
    }
    const artistMatch = path.match(/^\/catalog\/artists\/([^/]+)$/)
    if (artistMatch) {
      const artist = state.artists.find((a) => a.id === artistMatch[1])
      if (!artist) return fail(404, 'NOT_FOUND', 'artist not found')
      return ok(artist)
    }
    const albumMatch = path.match(/^\/catalog\/albums\/([^/]+)$/)
    if (albumMatch) {
      const album = state.albums.find((a) => a.id === albumMatch[1])
      if (!album) return fail(404, 'NOT_FOUND', 'album not found')
      return ok({
        ...album,
        tracks: state.tracks.filter((t) => t.albumId === album.id).map(trackDto),
      })
    }
    if (path === '/catalog/genres') {
      return ok([
        { id: 'g-1', name: 'سنتی' },
        { id: 'g-2', name: 'پاپ' },
        { id: 'g-3', name: 'Ambient' },
        { id: 'g-4', name: 'Electronic' },
      ])
    }

    // ── Library & Likes ──
    if (path === '/library/tracks' || path === '/library/liked') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const likedIds = state.likes.get(currentUser.id) || new Set()
      const items = state.tracks.filter((t) => likedIds.has(t.id)).map(trackDto)
      return ok({ items, total: items.length, page: 1, limit: 20 })
    }
    const likeMatch = path.match(/^\/library\/tracks\/([^/]+)\/like$/)
    if (likeMatch) {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const set = state.likes.get(currentUser.id) || new Set<string>()
      if (method === 'POST') set.add(likeMatch[1]!)
      if (method === 'DELETE') set.delete(likeMatch[1]!)
      state.likes.set(currentUser.id, set)
      return ok({ liked: method === 'POST' })
    }

    // ── Playlists (shared stateful across multi-user contexts!) ──
    if ((path === '/playlists' || path === '/playlist') && method === 'GET') {
      const items = [...state.playlists.values()].filter(
        (p) => p.isPublic || p.ownerId === currentUser?.id || p.collaboratorIds.includes(currentUser?.id || ''),
      )
      return ok({ items, total: items.length, page: 1, limit: 20 })
    }
    if ((path === '/playlists' || path === '/playlist') && method === 'POST') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const body = (req.postDataJSON?.() || {}) as { title?: string; description?: string; is_public?: boolean }
      const id = `pl-${Date.now()}-${Math.floor(Math.random() * 1000)}`
      const pl: MockPlaylist = {
        id,
        title: body.title || 'پلی‌لیست جدید',
        description: body.description || '',
        ownerId: currentUser.id,
        ownerName: currentUser.displayName,
        isPublic: body.is_public ?? true,
        trackIds: [],
        collaboratorIds: [],
        createdAt: new Date().toISOString(),
      }
      state.playlists.set(id, pl)
      return ok(pl, 'playlist created', 201)
    }
    const plDetail = path.match(/^\/playlists?\/([^/]+)$/)
    if (plDetail) {
      const pl = state.playlists.get(plDetail[1]!)
      if (!pl) return fail(404, 'NOT_FOUND', 'playlist not found')
      if (method === 'GET') {
        if (!pl.isPublic && pl.ownerId !== currentUser?.id && !pl.collaboratorIds.includes(currentUser?.id || '')) {
          return fail(403, 'FORBIDDEN', 'private playlist')
        }
        return ok({
          ...pl,
          tracks: pl.trackIds.map((tid) => state.tracks.find((t) => t.id === tid)).filter(Boolean).map((t) => trackDto(t!)),
        })
      }
      if (method === 'PATCH' || method === 'PUT') {
        if (pl.ownerId !== currentUser?.id) return fail(403, 'FORBIDDEN', 'not owner')
        const body = (req.postDataJSON?.() || {}) as { title?: string; description?: string }
        if (body.title) pl.title = body.title
        if (body.description !== undefined) pl.description = body.description
        return ok(pl)
      }
      if (method === 'DELETE') {
        if (pl.ownerId !== currentUser?.id) return fail(403, 'FORBIDDEN', 'not owner')
        state.playlists.delete(pl.id)
        return ok(null, 'deleted')
      }
    }

    const plTracks = path.match(/^\/playlists?\/([^/]+)\/tracks$/)
    if (plTracks && method === 'POST') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const pl = state.playlists.get(plTracks[1]!)
      if (!pl) return fail(404, 'NOT_FOUND', 'playlist not found')
      if (pl.ownerId !== currentUser.id && !pl.collaboratorIds.includes(currentUser.id)) {
        return fail(403, 'FORBIDDEN', 'not owner or collaborator')
      }
      const body = (req.postDataJSON?.() || {}) as { track_id?: string }
      if (!body.track_id) return fail(400, 'BAD_REQUEST', 'track_id required')
      if (pl.trackIds.includes(body.track_id)) {
        return fail(409, 'CONFLICT', 'track already in playlist')
      }
      pl.trackIds.push(body.track_id)
      return ok(pl, 'track added', 201)
    }

    // ── Social / Follow ──
    const followMatch = path.match(/^\/(?:artists|users)\/([^/]+)\/follow$/)
    if (followMatch) {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const set = state.follows.get(currentUser.id) || new Set<string>()
      if (method === 'POST') set.add(followMatch[1]!)
      if (method === 'DELETE') set.delete(followMatch[1]!)
      state.follows.set(currentUser.id, set)
      return ok({ following: method === 'POST' })
    }

    // ── Listening Parties (shared across independent contexts!) ──
    if (path === '/social/parties' && method === 'POST') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const body = (req.postDataJSON?.() || {}) as { title?: string }
      const id = `party-${Date.now()}`
      const party: MockParty = {
        id,
        title: body.title || 'مهمانی شبانه',
        hostId: currentUser.id,
        hostName: currentUser.displayName,
        participantIds: [currentUser.id],
        currentTrackId: 'track-1',
        isPlaying: true,
        positionSec: 0,
        status: 'active',
        inviteCode: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      }
      state.parties.set(id, party)
      return ok(party, 'party created', 201)
    }
    const partyMatch = path.match(/^\/social\/parties\/([^/]+)$/)
    if (partyMatch) {
      const party = state.parties.get(partyMatch[1]!)
      if (!party) return fail(404, 'NOT_FOUND', 'party not found')
      return ok(party)
    }

    // ── Notifications, Analytics, Lyrics, Default Safe Fallback ──
    if (path === '/notifications') {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      const items = state.notifications.get(currentUser.id) || []
      return ok({ items, unread_count: items.filter((n) => !n.read).length })
    }
    if (path.startsWith('/lyrics')) {
      return ok(null)
    }
    if (path === '/analytics/events' || path === '/history/record' || path === '/recommendations') {
      return ok({ items: state.tracks.map(trackDto) })
    }
    if (path.startsWith('/admin/')) {
      if (!currentUser) return fail(401, 'UNAUTHORIZED', 'unauthorized')
      if (currentUser.role !== 'admin') return fail(403, 'FORBIDDEN', 'insufficient permissions')
      return ok({ items: [], total: 0 })
    }

    // Generic safe empty success for secondary non-MVP endpoints
    return ok({ items: [], total: 0 })
  })
}
