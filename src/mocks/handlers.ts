import { http, HttpResponse, delay } from 'msw'

const MOCK_USER = {
  id: 'u1',
  email: 'test@example.com',
  username: 'testuser',
  role: 'listener',
  avatar_url: null,
  created_at: '2024-01-01T00:00:00Z',
}

const MOCK_TRACKS = [
  {
    id: '1',
    title: 'Shur-e Eshgh',
    artist_name: 'Mohsen Namjoo',
    album_title: 'Toranj',
    cover_url: '/covers/toranj.jpg',
    duration_seconds: 245,
    stream_url: '/api/v1/public/media/audio/1',
    genre: 'Fusion',
    release_date: '2023-01-15',
    play_count: 15420,
    is_liked: false,
    is_private: false,
  },
  {
    id: '2',
    title: 'Gole Sangam',
    artist_name: 'Googoosh',
    album_title: 'Do Panjereh',
    cover_url: '/covers/do-panjereh.jpg',
    duration_seconds: 198,
    stream_url: '/api/v1/public/media/audio/2',
    genre: 'Pop',
    release_date: '1975-03-20',
    play_count: 89340,
    is_liked: true,
    is_private: false,
  },
  {
    id: '3',
    title: 'Bia Berim Ba Ham',
    artist_name: 'Ebi',
    album_title: 'Khalij',
    cover_url: '/covers/khalij.jpg',
    duration_seconds: 312,
    stream_url: '/api/v1/public/media/audio/3',
    genre: 'Pop',
    release_date: '1990-06-10',
    play_count: 45670,
    is_liked: false,
    is_private: false,
  },
  {
    id: '4',
    title: 'Dastgah-e Shur',
    artist_name: 'Mohammad Reza Shajarian',
    album_title: 'Dastgah-e Shur',
    cover_url: '/covers/dastgah-shur.jpg',
    duration_seconds: 420,
    stream_url: '/api/v1/public/media/audio/4',
    genre: 'Classical Persian',
    release_date: '2005-11-22',
    play_count: 23450,
    is_liked: false,
    is_private: false,
  },
  {
    id: '5',
    title: 'Ey Iran',
    artist_name: 'Various Artists',
    album_title: 'National Anthems',
    cover_url: '/covers/ey-iran.jpg',
    duration_seconds: 180,
    stream_url: '/api/v1/public/media/audio/5',
    genre: 'Patriotic',
    release_date: '1980-01-01',
    play_count: 123450,
    is_liked: true,
    is_private: false,
  },
]

const MOCK_ALBUMS = [
  {
    id: '1',
    title: 'Toranj',
    artist_name: 'Mohsen Namjoo',
    cover_url: '/covers/toranj.jpg',
    release_date: '2023-01-15',
    track_count: 12,
    genre: 'Fusion',
    tracks: MOCK_TRACKS.slice(0, 1),
  },
  {
    id: '2',
    title: 'Do Panjereh',
    artist_name: 'Googoosh',
    cover_url: '/covers/do-panjereh.jpg',
    release_date: '1975-03-20',
    track_count: 10,
    genre: 'Pop',
    tracks: MOCK_TRACKS.slice(1, 2),
  },
  {
    id: '3',
    title: 'Khalij',
    artist_name: 'Ebi',
    cover_url: '/covers/khalij.jpg',
    release_date: '1990-06-10',
    track_count: 8,
    genre: 'Pop',
    tracks: MOCK_TRACKS.slice(2, 3),
  },
]

const MOCK_ARTISTS = [
  {
    id: '1',
    name: 'Mohsen Namjoo',
    bio: 'Iranian singer-songwriter and setar player',
    avatar_url: '/artists/namjoo.jpg',
    genres: ['Fusion', 'Alternative'],
    monthly_listeners: 125000,
    top_tracks: MOCK_TRACKS.slice(0, 1),
    albums: MOCK_ALBUMS.slice(0, 1),
  },
  {
    id: '2',
    name: 'Googoosh',
    bio: 'Legendary Iranian singer and actress',
    avatar_url: '/artists/googoosh.jpg',
    genres: ['Pop', 'Traditional'],
    monthly_listeners: 890000,
    top_tracks: MOCK_TRACKS.slice(1, 2),
    albums: MOCK_ALBUMS.slice(1, 2),
  },
  {
    id: '3',
    name: 'Ebi',
    bio: 'Iconic Iranian pop singer',
    avatar_url: '/artists/ebi.jpg',
    genres: ['Pop'],
    monthly_listeners: 567000,
    top_tracks: MOCK_TRACKS.slice(2, 3),
    albums: MOCK_ALBUMS.slice(2, 3),
  },
  {
    id: '4',
    name: 'Mohammad Reza Shajarian',
    bio: 'Master of Persian classical music',
    avatar_url: '/artists/shajarian.jpg',
    genres: ['Classical Persian', 'Traditional'],
    monthly_listeners: 345000,
    top_tracks: MOCK_TRACKS.slice(3, 4),
    albums: [],
  },
]

const MOCK_GENRES = [
  { id: '1', name: 'Pop', slug: 'pop', track_count: 15420, description: 'Persian pop music' },
  { id: '2', name: 'Fusion', slug: 'fusion', track_count: 8930, description: 'Fusion of Persian and Western styles' },
  { id: '3', name: 'Classical Persian', slug: 'classical-persian', track_count: 5670, description: 'Traditional Persian classical music (Dastgah)' },
  { id: '4', name: 'Traditional', slug: 'traditional', track_count: 4320, description: 'Folk and traditional Persian music' },
  { id: '5', name: 'Rock', slug: 'rock', track_count: 3210, description: 'Persian rock and alternative' },
  { id: '6', name: 'Hip Hop', slug: 'hip-hop', track_count: 2100, description: 'Persian hip hop and rap' },
  { id: '7', name: 'Electronic', slug: 'electronic', track_count: 1890, description: 'Electronic and ambient Persian music' },
  { id: '8', name: 'Patriotic', slug: 'patriotic', track_count: 980, description: 'National and patriotic songs' },
]

const MOCK_PLAYLISTS = [
  {
    id: '1',
    title: 'Persian Classics',
    description: 'Timeless Persian masterpieces',
    cover_url: '/covers/persian-classics.jpg',
    track_count: 25,
    duration_seconds: 4500,
    is_public: true,
    owner: MOCK_USER,
    tracks: MOCK_TRACKS,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-20T10:00:00Z',
  },
  {
    id: '2',
    title: 'Modern Fusion',
    description: 'Contemporary Persian fusion',
    cover_url: '/covers/modern-fusion.jpg',
    track_count: 18,
    duration_seconds: 3200,
    is_public: true,
    owner: MOCK_USER,
    tracks: MOCK_TRACKS.slice(0, 2),
    created_at: '2024-02-01T10:00:00Z',
    updated_at: '2024-02-10T10:00:00Z',
  },
  {
    id: '3',
    title: 'Workout Mix',
    description: 'High energy Persian tracks',
    cover_url: '/covers/workout.jpg',
    track_count: 30,
    duration_seconds: 5400,
    is_public: false,
    owner: MOCK_USER,
    tracks: MOCK_TRACKS.slice(1, 4),
    created_at: '2024-03-01T10:00:00Z',
    updated_at: '2024-03-05T10:00:00Z',
  },
]

const MOCK_LIKED_TRACKS = MOCK_TRACKS.filter((t) => t.is_liked)
const MOCK_FOLLOWED_ARTISTS = MOCK_ARTISTS.slice(1, 3)
const MOCK_LIKED_ALBUMS = MOCK_ALBUMS.slice(1, 2)

const MOCK_HISTORY = [
  { id: 'h1', track: MOCK_TRACKS[0], played_at: '2024-12-01T10:30:00Z', progress_seconds: 245, completed: true },
  { id: 'h2', track: MOCK_TRACKS[1], played_at: '2024-12-01T09:15:00Z', progress_seconds: 198, completed: true },
  { id: 'h3', track: MOCK_TRACKS[2], played_at: '2024-11-30T20:00:00Z', progress_seconds: 150, completed: false },
  { id: 'h4', track: MOCK_TRACKS[3], played_at: '2024-11-30T18:45:00Z', progress_seconds: 420, completed: true },
]

function paginate<T>(items: T[], page = 1, limit = 20) {
  const start = (page - 1) * limit
  const end = start + limit
  return {
    items: items.slice(start, end),
    total: items.length,
    page,
    limit,
    total_pages: Math.ceil(items.length / limit),
  }
}

function requireAuth(request: Request) {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    return HttpResponse.json(
      { success: false, code: 'UNAUTHORIZED', message: 'Authorization header required' },
      { status: 401 }
    )
  }
  return null
}

// In dev mode the SMS is not actually delivered; the issued code is stored
// here so the verify handler can check it (fake SMS dev mode).
const otpCodes = new Map<string, { attempts: number; code: string; expiresAt: number }>()

export const handlers = [
  // ────────────────── AUTH ──────────────────
  http.post('/api/v1/auth/login', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string }
    if (!body.email || !body.password) {
      return HttpResponse.json(
        { success: false, code: 'VALIDATION_ERROR', message: 'Email and password required' },
        { status: 400 }
      )
    }
    if (body.email === 'fail@test.com') {
      return HttpResponse.json(
        { success: false, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
        { status: 401 }
      )
    }
    return HttpResponse.json({
      success: true,
      message: 'Login successful',
      data: {
        access_token: 'mock-access-token-' + Date.now(),
        refresh_token: 'mock-refresh-token-' + Date.now(),
        user: { ...MOCK_USER, email: body.email },
      },
    })
  }),

  http.post('/api/v1/auth/register', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    if (!body.email || !body.password || !body.username) {
      return HttpResponse.json(
        { success: false, code: 'VALIDATION_ERROR', message: 'Email, password, and username required' },
        { status: 400 }
      )
    }
    if (body.invite_code !== 'MUSE-BETA-2024') {
      return HttpResponse.json(
        { success: false, code: 'INVALID_INVITE_CODE', message: 'Invalid or expired invite code' },
        { status: 400 }
      )
    }
    return HttpResponse.json({
      success: true,
      message: 'Registration successful',
      data: {
        access_token: 'mock-access-token-' + Date.now(),
        refresh_token: 'mock-refresh-token-' + Date.now(),
        user: { id: 'u-new', ...body, role: 'listener', avatar_url: null, created_at: new Date().toISOString() },
      },
    })
  }),

  http.post('/api/v1/auth/refresh', async ({ request }) => {
    await delay(100)
    const body = (await request.json().catch(() => ({}))) as { refresh_token?: string }
    if (!body.refresh_token) {
      return HttpResponse.json(
        { success: false, code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token required' },
        { status: 401 }
      )
    }
    return HttpResponse.json({
      success: true,
      message: 'Token refreshed',
      data: {
        access_token: 'mock-access-token-refreshed-' + Date.now(),
        refresh_token: 'mock-refresh-token-refreshed-' + Date.now(),
      },
    })
  }),

  http.post('/api/v1/auth/logout', async ({ request: _request }) => {
    await delay(50)
    return HttpResponse.json({ success: true, message: 'Logged out' })
  }),

  http.get('/api/v1/auth/me', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      success: true,
      message: 'User profile',
      data: MOCK_USER,
    })
  }),

  http.post('/api/v1/auth/forgot-password', async ({ request: _request }) => {
    await delay(200)
    return HttpResponse.json({ success: true, message: 'If the email exists, a reset link has been sent' })
  }),

  // ────────────────── PHONE + OTP (fake SMS dev mode) ──────────────────
  // The issued code is echoed back in the response `x-dev-code` header.

  http.post('/api/v1/auth/otp/request', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { deviceId?: string; phone?: string }
    if (!body.phone) {
      return HttpResponse.json(
        { success: false, code: 'INVALID_PHONE', message: 'شماره تلفن نامعتبر است' },
        { status: 400 },
      )
    }
    // Simulate rate limiting for a known blocked number
    if (body.phone === '09000000000') {
      return HttpResponse.json(
        { success: false, code: 'RATE_LIMITED', message: 'بسیار تلاش کرده‌اید. لطفاً بعداً تلاش کنید' },
        { status: 429 },
      )
    }
    if (body.phone === '09000000001') {
      return HttpResponse.json(
        { success: false, code: 'SMS_TEMPORARILY_UNAVAILABLE', message: 'سرویس ارسال پیامک موقتاً در دسترس نیست' },
        { status: 503 },
      )
    }
    const code = '123456'
    const requestId = 'req-' + Date.now()
    otpCodes.set(requestId, {
      code,
      attempts: 0,
      expiresAt: Date.now() + 120 * 1000,
    })
    return HttpResponse.json(
      {
        success: true,
        message: 'کد تایید ارسال شد',
        data: { requestId, expiresIn: 120, resendAfter: 60 },
      },
      { headers: { 'x-dev-code': code } },
    )
  }),

  http.post('/api/v1/auth/otp/resend', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { requestId?: string }
    if (!body.requestId || !otpCodes.has(body.requestId)) {
      return HttpResponse.json(
        { success: false, code: 'OTP_NOT_FOUND', message: 'درخواست تایید یافت نشد' },
        { status: 404 },
      )
    }
    const entry = otpCodes.get(body.requestId)!
    const code = '654321'
    entry.code = code
    entry.attempts = 0
    entry.expiresAt = Date.now() + 120 * 1000
    return HttpResponse.json(
      {
        success: true,
        message: 'کد تایید دوباره ارسال شد',
        data: { requestId: body.requestId, expiresIn: 120, resendAfter: 60 },
      },
      { headers: { 'x-dev-code': code } },
    )
  }),

  http.post('/api/v1/auth/otp/verify', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { code?: string; requestId?: string }
    if (!body.requestId || !body.code) {
      return HttpResponse.json(
        { success: false, code: 'OTP_INVALID', message: 'کد تایید نامعتبر است' },
        { status: 400 },
      )
    }
    const entry = otpCodes.get(body.requestId)
    if (!entry) {
      return HttpResponse.json(
        { success: false, code: 'OTP_NOT_FOUND', message: 'درخواست تایید یافت نشد یا منقضی شده است' },
        { status: 410 },
      )
    }
    if (Date.now() > entry.expiresAt) {
      return HttpResponse.json(
        { success: false, code: 'OTP_EXPIRED', message: 'کد تایید منقضی شده است' },
        { status: 401 },
      )
    }
    entry.attempts += 1
    if (body.code !== entry.code) {
      if (entry.attempts >= 5) {
        return HttpResponse.json(
          { success: false, code: 'OTP_ATTEMPTS_EXCEEDED', message: 'تعداد تلاش‌ها به حدّ مجاز رسید', remainingAttempts: 0 },
          { status: 401 },
        )
      }
      return HttpResponse.json(
        {
          success: false,
          code: 'OTP_INVALID',
          message: 'کد تایید نامعتبر است',
          remainingAttempts: Math.max(0, 5 - entry.attempts),
        },
        { status: 400 },
      )
    }
    otpCodes.delete(body.requestId)
    return HttpResponse.json({
      success: true,
      message: 'تأیید با موفقیت انجام شد',
      data: {
        user: { ...MOCK_USER, phone: '09123456789' },
        isNewUser: false,
        sessionId: 'sess-' + Date.now(),
        access_token: 'mock-access-token-otp-' + Date.now(),
        refresh_token: 'mock-refresh-token-otp-' + Date.now(),
        token_type: 'Bearer',
        expires_in: 900,
      },
    })
  }),

  // ────────────────── CATALOG: TRACKS ──────────────────
  http.get('/api/v1/tracks', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const q = url.searchParams.get('q')
    const genre = url.searchParams.get('genre')
    const artist_id = url.searchParams.get('artist_id')
    const album_id = url.searchParams.get('album_id')

    let tracks = [...MOCK_TRACKS]
    if (q) tracks = tracks.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()) || t.artist_name.toLowerCase().includes(q.toLowerCase()))
    if (genre) tracks = tracks.filter((t) => t.genre.toLowerCase() === genre.toLowerCase())
    if (artist_id) tracks = tracks.filter((t) => t.id === artist_id) // simplified
    if (album_id) tracks = tracks.filter((t) => t.id === album_id) // simplified

    return HttpResponse.json({ success: true, message: 'Tracks retrieved', data: paginate(tracks, page, limit) })
  }),

  http.get('/api/v1/tracks/:id', async ({ params }) => {
    await delay(100)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Track retrieved', data: track })
  }),

  http.get('/api/v1/tracks/:id/lyrics', async ({ params }) => {
    await delay(150)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    return HttpResponse.json({
      success: true,
      message: 'Lyrics retrieved',
      data: {
        track_id: track.id,
        source: 'embedded',
        lines: [
          { time: 0, text: 'Shur-e eshgh, dard-e del' },
          { time: 5.2, text: 'Har chi ke goftam, kam ast' },
          { time: 12.8, text: 'To ke nisti, man tanhaam' },
          { time: 20.1, text: 'Shur-e eshgh, dard-e del' },
        ],
        synced: true,
      },
    })
  }),

  http.get('/api/v1/tracks/:id/similar', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({
      success: true,
      message: 'Similar tracks',
      data: MOCK_TRACKS.filter((t) => t.id !== params.id).slice(0, 5),
    })
  }),

  // ────────────────── CATALOG: ALBUMS ──────────────────
  http.get('/api/v1/albums', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const q = url.searchParams.get('q')
    const artist_id = url.searchParams.get('artist_id')

    let albums = [...MOCK_ALBUMS]
    if (q) albums = albums.filter((a) => a.title.toLowerCase().includes(q.toLowerCase()) || a.artist_name.toLowerCase().includes(q.toLowerCase()))
    if (artist_id) albums = albums.filter((a) => a.id === artist_id)

    return HttpResponse.json({ success: true, message: 'Albums retrieved', data: paginate(albums, page, limit) })
  }),

  http.get('/api/v1/albums/:id', async ({ params }) => {
    await delay(100)
    const album = MOCK_ALBUMS.find((a) => a.id === params.id)
    if (!album) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Album not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Album retrieved', data: album })
  }),

  http.get('/api/v1/albums/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const album = MOCK_ALBUMS.find((a) => a.id === params.id)
    if (!album) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Album not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Album tracks', data: paginate(album.tracks, page, limit) })
  }),

  // ────────────────── CATALOG: ARTISTS ──────────────────
  http.get('/api/v1/artists', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const q = url.searchParams.get('q')

    let artists = [...MOCK_ARTISTS]
    if (q) artists = artists.filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))

    return HttpResponse.json({ success: true, message: 'Artists retrieved', data: paginate(artists, page, limit) })
  }),

  http.get('/api/v1/artists/:id', async ({ params }) => {
    await delay(100)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Artist not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Artist retrieved', data: artist })
  }),

  http.get('/api/v1/artists/:id/top-tracks', async ({ params }) => {
    await delay(150)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Artist not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Artist top tracks', data: artist.top_tracks })
  }),

  http.get('/api/v1/artists/:id/albums', async ({ params }) => {
    await delay(150)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Artist not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Artist albums', data: artist.albums })
  }),

  http.get('/api/v1/artists/:id/related', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({
      success: true,
      message: 'Related artists',
      data: MOCK_ARTISTS.filter((a) => a.id !== params.id).slice(0, 5),
    })
  }),

  http.post('/api/v1/artists/:id/follow', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Artist followed', data: { followed: true } })
  }),

  http.delete('/api/v1/artists/:id/follow', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Artist unfollowed', data: { followed: false } })
  }),

  // ────────────────── CATALOG: GENRES ──────────────────
  http.get('/api/v1/genres', async ({ request: _request }) => {
    await delay(150)
    return HttpResponse.json({ success: true, message: 'Genres retrieved', data: MOCK_GENRES })
  }),

  http.get('/api/v1/genres/:id', async ({ params }) => {
    await delay(100)
    const genre = MOCK_GENRES.find((g) => g.id === params.id || g.slug === params.id)
    if (!genre) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Genre not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Genre retrieved', data: genre })
  }),

  http.get('/api/v1/genres/:id/tracks', async ({ params, request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const genre = MOCK_GENRES.find((g) => g.id === params.id || g.slug === params.id)
    if (!genre) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Genre not found' }, { status: 404 })
    }
    const tracks = MOCK_TRACKS.filter((t) => t.genre.toLowerCase() === genre.name.toLowerCase())
    return HttpResponse.json({ success: true, message: 'Genre tracks', data: paginate(tracks, page, limit) })
  }),

  // ────────────────── LIBRARY ──────────────────
  http.get('/api/v1/library/tracks/liked', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'Liked tracks', data: paginate(MOCK_LIKED_TRACKS, page, limit) })
  }),

  http.post('/api/v1/library/tracks/:id/like', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    track.is_liked = true
    return HttpResponse.json({ success: true, message: 'Track liked', data: { liked: true } })
  }),

  http.delete('/api/v1/library/tracks/:id/like', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    track.is_liked = false
    return HttpResponse.json({ success: true, message: 'Track unliked', data: { liked: false } })
  }),

  http.get('/api/v1/library/albums/liked', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'Liked albums', data: paginate(MOCK_LIKED_ALBUMS, page, limit) })
  }),

  http.post('/api/v1/library/albums/:id/like', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Album liked', data: { liked: true } })
  }),

  http.delete('/api/v1/library/albums/:id/like', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Album unliked', data: { liked: false } })
  }),

  http.get('/api/v1/library/artists/followed', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'Followed artists', data: paginate(MOCK_FOLLOWED_ARTISTS, page, limit) })
  }),

  http.get('/api/v1/library/history', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'Play history', data: paginate(MOCK_HISTORY, page, limit) })
  }),

  http.get('/api/v1/library/history/recent', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Recent history', data: MOCK_HISTORY.slice(0, 10) })
  }),

  http.post('/api/v1/library/history', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'History recorded', data: { recorded: true } })
  }),

  // ────────────────── PLAYLISTS ──────────────────
  http.get('/api/v1/playlists', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'Playlists retrieved', data: paginate(MOCK_PLAYLISTS, page, limit) })
  }),

  http.get('/api/v1/playlists/me', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ success: true, message: 'My playlists', data: paginate(MOCK_PLAYLISTS, page, limit) })
  }),

  http.get('/api/v1/playlists/public', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const publicPlaylists = MOCK_PLAYLISTS.filter((p) => p.is_public)
    return HttpResponse.json({ success: true, message: 'Public playlists', data: paginate(publicPlaylists, page, limit) })
  }),

  http.get('/api/v1/playlists/:id', async ({ params }) => {
    await delay(100)
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Playlist retrieved', data: playlist })
  }),

  http.post('/api/v1/playlists', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const body = (await request.json().catch(() => ({}))) as { description?: string; is_public?: boolean; title: string }
    const newPlaylist = {
      id: String(MOCK_PLAYLISTS.length + 1),
      description: body.description || '',
      title: body.title,
      cover_url: null,
      track_count: 0,
      duration_seconds: 0,
      is_public: body.is_public ?? true,
      owner: MOCK_USER,
      tracks: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    MOCK_PLAYLISTS.push(newPlaylist)
    return HttpResponse.json({ success: true, message: 'Playlist created', data: newPlaylist }, { status: 201 })
  }),

  http.patch('/api/v1/playlists/:id', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as Partial<typeof playlist>
    Object.assign(playlist, body, { updated_at: new Date().toISOString() })
    return HttpResponse.json({ success: true, message: 'Playlist updated', data: playlist })
  }),

  http.delete('/api/v1/playlists/:id', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const idx = MOCK_PLAYLISTS.findIndex((p) => p.id === params.id)
    if (idx === -1) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    MOCK_PLAYLISTS.splice(idx, 1)
    return HttpResponse.json({ success: true, message: 'Playlist deleted' })
  }),

  http.get('/api/v1/playlists/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    return HttpResponse.json({ success: true, message: 'Playlist tracks', data: paginate(playlist.tracks, page, limit) })
  }),

  http.post('/api/v1/playlists/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as { position?: number; track_id: string }
    const track = MOCK_TRACKS.find((t) => t.id === body.track_id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    if (body.position !== undefined) {
      playlist.tracks.splice(body.position, 0, track)
    } else {
      playlist.tracks.push(track)
    }
    playlist.track_count = playlist.tracks.length
    playlist.duration_seconds = playlist.tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0)
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ success: true, message: 'Track added to playlist', data: playlist })
  }),

  http.delete('/api/v1/playlists/:id/tracks/:trackId', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    const idx = playlist.tracks.findIndex((t) => t.id === params.trackId)
    if (idx === -1) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not in playlist' }, { status: 404 })
    }
    playlist.tracks.splice(idx, 1)
    playlist.track_count = playlist.tracks.length
    playlist.duration_seconds = playlist.tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0)
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ success: true, message: 'Track removed from playlist', data: playlist })
  }),

  http.patch('/api/v1/playlists/:id/tracks/reorder', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Playlist not found' }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as { new_position: number; track_id: string }
    const idx = playlist.tracks.findIndex((t) => t.id === body.track_id)
    if (idx === -1) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not in playlist' }, { status: 404 })
    }
    const [track] = playlist.tracks.splice(idx, 1)
    playlist.tracks.splice(body.new_position, 0, track)
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ success: true, message: 'Track reordered', data: playlist })
  }),

  // ────────────────── PLAYER ──────────────────
  http.get('/api/v1/player/tracks/:id', async ({ params, request: _request }) => {
    await delay(100)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    return HttpResponse.json({
      success: true,
      message: 'Playback info',
      data: {
        id: track.id,
        title: track.title,
        artist_name: track.artist_name,
        album_title: track.album_title,
        cover_url: track.cover_url,
        duration_seconds: track.duration_seconds,
        stream_url: track.stream_url,
      },
    })
  }),

  http.get('/api/v1/player/tracks/:id/stream', async ({ params, request: _request }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    // In redirect mode, return 302 to presigned URL
    return HttpResponse.json(
      { success: true, message: 'Stream URL', data: { stream_url: track.stream_url, expires_in: 3600 } },
      { status: 200 }
    )
  }),

  http.get('/api/v1/player/tracks/:id/cover', async ({ params }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ success: false, code: 'NOT_FOUND', message: 'Track not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Cover URL', data: { cover_url: track.cover_url } })
  }),

  // ────────────────── PUBLIC MEDIA ──────────────────
  http.get('/api/v1/public/media/audio/:trackID', async ({ params }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.trackID)
    if (!track) {
      return new HttpResponse(null, { status: 404 })
    }
    // Return mock audio (in real app this would be actual audio bytes)
    return new HttpResponse('mock audio content', {
      headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '12345' },
    })
  }),

  http.get('/api/v1/public/media/cover/:trackID', async ({ params }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.trackID)
    if (!track) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({ success: true, message: 'Cover', data: { cover_url: track.cover_url } })
  }),

  // ────────────────── SEARCH ──────────────────
  http.get('/api/v1/search', async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const q = url.searchParams.get('q') || ''
    const type = url.searchParams.get('type') || 'all'
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')

    if (!q) {
      return HttpResponse.json({ success: true, message: 'Search results', data: { tracks: [], albums: [], artists: [], playlists: [] } })
    }

    const filteredTracks = MOCK_TRACKS.filter(
      (t) => t.title.toLowerCase().includes(q.toLowerCase()) || t.artist_name.toLowerCase().includes(q.toLowerCase())
    )
    const filteredAlbums = MOCK_ALBUMS.filter(
      (a) => a.title.toLowerCase().includes(q.toLowerCase()) || a.artist_name.toLowerCase().includes(q.toLowerCase())
    )
    const filteredArtists = MOCK_ARTISTS.filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))
    const filteredPlaylists = MOCK_PLAYLISTS.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))

    const results: Record<string, unknown[]> = {
      tracks: type === 'all' || type === 'tracks' ? paginate(filteredTracks, page, limit).items : [],
      albums: type === 'all' || type === 'albums' ? paginate(filteredAlbums, page, limit).items : [],
      artists: type === 'all' || type === 'artists' ? paginate(filteredArtists, page, limit).items : [],
      playlists: type === 'all' || type === 'playlists' ? paginate(filteredPlaylists, page, limit).items : [],
    }

    return HttpResponse.json({ success: true, message: 'Search results', data: results })
  }),

  // ────────────────── RECOMMENDATIONS ──────────────────
  http.get('/api/v1/recommendations/for-you', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'For you recommendations', data: MOCK_TRACKS.slice(0, 10) })
  }),

  http.get('/api/v1/recommendations/popular', async () => {
    await delay(200)
    return HttpResponse.json({ success: true, message: 'Popular tracks', data: [...MOCK_TRACKS].sort((a, b) => b.play_count - a.play_count).slice(0, 10) })
  }),

  http.get('/api/v1/recommendations/recent', async () => {
    await delay(200)
    return HttpResponse.json({ success: true, message: 'Recent releases', data: [...MOCK_TRACKS].sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime()).slice(0, 10) })
  }),

  http.get('/api/v1/recommendations/best', async () => {
    await delay(200)
    return HttpResponse.json({ success: true, message: 'Best rated', data: MOCK_TRACKS.slice(0, 10) })
  }),

  http.get('/api/v1/recommendations/mood/:mood', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({ success: true, message: `Mood: ${params.mood}`, data: MOCK_TRACKS.slice(0, 10) })
  }),

  // ────────────────── UPLOADS ──────────────────
  http.post('/api/v1/uploads/preflight', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      success: true,
      message: 'Preflight OK',
      data: {
        upload_id: 'upload-' + Date.now(),
        audio_url: 'https://storage.example.com/presigned-audio-url',
        cover_url: 'https://storage.example.com/presigned-cover-url',
        expires_in: 3600,
      },
    })
  }),

  http.post('/api/v1/uploads/complete', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      success: true,
      message: 'Upload complete',
      data: { track_id: String(MOCK_TRACKS.length + 1), status: 'processing' },
    })
  }),

  http.post('/api/v1/uploads/discard', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Upload discarded' })
  }),

  http.get('/api/v1/uploads/slots', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Upload slots', data: { available: true, max: 5, used: MOCK_TRACKS.length } })
  }),

  http.get('/api/v1/uploads/drafts', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Drafts', data: [] })
  }),

  // ────────────────── SOCIAL ──────────────────
  http.get('/api/v1/social/clubs', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({
      success: true,
      message: 'Clubs',
      data: paginate(
        [
          { id: '1', name: 'Persian Classical Lovers', description: 'Dastgah enthusiasts', member_count: 1250, is_member: false },
          { id: '2', name: 'Googoosh Fans', description: 'Queen of Persian pop', member_count: 5600, is_member: true },
          { id: '3', name: 'Fusion Explorers', description: 'Modern Persian fusion', member_count: 890, is_member: false },
        ],
        page,
        limit
      ),
    })
  }),

  http.get('/api/v1/social/feed', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      success: true,
      message: 'Activity feed',
      data: [
        { id: '1', type: 'track_play', user: MOCK_USER, track: MOCK_TRACKS[0], created_at: '2024-12-01T10:00:00Z' },
        { id: '2', type: 'playlist_create', user: MOCK_USER, playlist: MOCK_PLAYLISTS[0], created_at: '2024-12-01T09:00:00Z' },
        { id: '3', type: 'artist_follow', user: MOCK_USER, artist: MOCK_ARTISTS[0], created_at: '2024-11-30T20:00:00Z' },
      ],
    })
  }),

  // ────────────────── HEALTH ──────────────────
  http.get('/api/v1/health', () => {
    return HttpResponse.json({ status: 'ok', timestamp: new Date().toISOString() })
  }),

  // ────────────────── NOTIFICATIONS ──────────────────
  http.get('/api/v1/notifications', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      success: true,
      message: 'Notifications',
      data: [
        { id: '1', type: 'new_follower', title: 'New follower', message: 'User started following you', read: false, created_at: '2024-12-01T10:00:00Z' },
        { id: '2', type: 'playlist_like', title: 'Playlist liked', message: 'Someone liked your playlist', read: true, created_at: '2024-11-30T20:00:00Z' },
      ],
    })
  }),

  http.patch('/api/v1/notifications/:id/read', async ({ params, request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'Notification marked read', data: { id: params.id, read: true } })
  }),

  // ────────────────── SETTINGS / USER ──────────────────
  http.get('/api/v1/users/me', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ success: true, message: 'User profile', data: MOCK_USER })
  }),

  http.patch('/api/v1/users/me', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const body = await request.json().catch(() => ({}))
    return HttpResponse.json({ success: true, message: 'Profile updated', data: { ...MOCK_USER, ...body } })
  }),
]