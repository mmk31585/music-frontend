import { delay, http, HttpResponse } from 'msw'

const MOCK_USER = {
  avatar_url: null,
  created_at: '2024-01-01T00:00:00Z',
  email: 'test@example.com',
  id: 'u1',
  role: 'listener',
  username: 'testuser',
}

const MOCK_TRACKS = [
  {
    album_title: 'Toranj',
    artist_name: 'Mohsen Namjoo',
    cover_url: '/covers/toranj.jpg',
    duration_seconds: 245,
    genre: 'Fusion',
    id: '1',
    is_liked: false,
    is_private: false,
    play_count: 15420,
    release_date: '2023-01-15',
    stream_url: '/api/v1/public/media/audio/1',
    title: 'Shur-e Eshgh',
  },
  {
    album_title: 'Do Panjereh',
    artist_name: 'Googoosh',
    cover_url: '/covers/do-panjereh.jpg',
    duration_seconds: 198,
    genre: 'Pop',
    id: '2',
    is_liked: true,
    is_private: false,
    play_count: 89340,
    release_date: '1975-03-20',
    stream_url: '/api/v1/public/media/audio/2',
    title: 'Gole Sangam',
  },
  {
    album_title: 'Khalij',
    artist_name: 'Ebi',
    cover_url: '/covers/khalij.jpg',
    duration_seconds: 312,
    genre: 'Pop',
    id: '3',
    is_liked: false,
    is_private: false,
    play_count: 45670,
    release_date: '1990-06-10',
    stream_url: '/api/v1/public/media/audio/3',
    title: 'Bia Berim Ba Ham',
  },
  {
    album_title: 'Dastgah-e Shur',
    artist_name: 'Mohammad Reza Shajarian',
    cover_url: '/covers/dastgah-shur.jpg',
    duration_seconds: 420,
    genre: 'Classical Persian',
    id: '4',
    is_liked: false,
    is_private: false,
    play_count: 23450,
    release_date: '2005-11-22',
    stream_url: '/api/v1/public/media/audio/4',
    title: 'Dastgah-e Shur',
  },
  {
    album_title: 'National Anthems',
    artist_name: 'Various Artists',
    cover_url: '/covers/ey-iran.jpg',
    duration_seconds: 180,
    genre: 'Patriotic',
    id: '5',
    is_liked: true,
    is_private: false,
    play_count: 123450,
    release_date: '1980-01-01',
    stream_url: '/api/v1/public/media/audio/5',
    title: 'Ey Iran',
  },
]

const MOCK_ALBUMS = [
  {
    artist_name: 'Mohsen Namjoo',
    cover_url: '/covers/toranj.jpg',
    genre: 'Fusion',
    id: '1',
    release_date: '2023-01-15',
    title: 'Toranj',
    track_count: 12,
    tracks: MOCK_TRACKS.slice(0, 1),
  },
  {
    artist_name: 'Googoosh',
    cover_url: '/covers/do-panjereh.jpg',
    genre: 'Pop',
    id: '2',
    release_date: '1975-03-20',
    title: 'Do Panjereh',
    track_count: 10,
    tracks: MOCK_TRACKS.slice(1, 2),
  },
  {
    artist_name: 'Ebi',
    cover_url: '/covers/khalij.jpg',
    genre: 'Pop',
    id: '3',
    release_date: '1990-06-10',
    title: 'Khalij',
    track_count: 8,
    tracks: MOCK_TRACKS.slice(2, 3),
  },
]

const MOCK_ARTISTS = [
  {
    albums: MOCK_ALBUMS.slice(0, 1),
    avatar_url: '/artists/namjoo.jpg',
    bio: 'Iranian singer-songwriter and setar player',
    genres: ['Fusion', 'Alternative'],
    id: '1',
    monthly_listeners: 125000,
    name: 'Mohsen Namjoo',
    top_tracks: MOCK_TRACKS.slice(0, 1),
  },
  {
    albums: MOCK_ALBUMS.slice(1, 2),
    avatar_url: '/artists/googoosh.jpg',
    bio: 'Legendary Iranian singer and actress',
    genres: ['Pop', 'Traditional'],
    id: '2',
    monthly_listeners: 890000,
    name: 'Googoosh',
    top_tracks: MOCK_TRACKS.slice(1, 2),
  },
  {
    albums: MOCK_ALBUMS.slice(2, 3),
    avatar_url: '/artists/ebi.jpg',
    bio: 'Iconic Iranian pop singer',
    genres: ['Pop'],
    id: '3',
    monthly_listeners: 567000,
    name: 'Ebi',
    top_tracks: MOCK_TRACKS.slice(2, 3),
  },
  {
    albums: [],
    avatar_url: '/artists/shajarian.jpg',
    bio: 'Master of Persian classical music',
    genres: ['Classical Persian', 'Traditional'],
    id: '4',
    monthly_listeners: 345000,
    name: 'Mohammad Reza Shajarian',
    top_tracks: MOCK_TRACKS.slice(3, 4),
  },
]

const MOCK_GENRES = [
  { description: 'Persian pop music', id: '1', name: 'Pop', slug: 'pop', track_count: 15420 },
  { description: 'Fusion of Persian and Western styles', id: '2', name: 'Fusion', slug: 'fusion', track_count: 8930 },
  { description: 'Traditional Persian classical music (Dastgah)', id: '3', name: 'Classical Persian', slug: 'classical-persian', track_count: 5670 },
  { description: 'Folk and traditional Persian music', id: '4', name: 'Traditional', slug: 'traditional', track_count: 4320 },
  { description: 'Persian rock and alternative', id: '5', name: 'Rock', slug: 'rock', track_count: 3210 },
  { description: 'Persian hip hop and rap', id: '6', name: 'Hip Hop', slug: 'hip-hop', track_count: 2100 },
  { description: 'Electronic and ambient Persian music', id: '7', name: 'Electronic', slug: 'electronic', track_count: 1890 },
  { description: 'National and patriotic songs', id: '8', name: 'Patriotic', slug: 'patriotic', track_count: 980 },
]

const MOCK_PLAYLISTS: Array<{
  cover_url: null | string
  created_at: string
  description: string
  duration_seconds: number
  id: string
  is_public: boolean
  owner: typeof MOCK_USER
  title: string
  track_count: number
  tracks: (typeof MOCK_TRACKS)[number][]
  updated_at: string
}> = [
  {
    cover_url: '/covers/persian-classics.jpg',
    created_at: '2024-01-15T10:00:00Z',
    description: 'Timeless Persian masterpieces',
    duration_seconds: 4500,
    id: '1',
    is_public: true,
    owner: MOCK_USER,
    title: 'Persian Classics',
    track_count: 25,
    tracks: MOCK_TRACKS,
    updated_at: '2024-01-20T10:00:00Z',
  },
  {
    cover_url: '/covers/modern-fusion.jpg',
    created_at: '2024-02-01T10:00:00Z',
    description: 'Contemporary Persian fusion',
    duration_seconds: 3200,
    id: '2',
    is_public: true,
    owner: MOCK_USER,
    title: 'Modern Fusion',
    track_count: 18,
    tracks: MOCK_TRACKS.slice(0, 2),
    updated_at: '2024-02-10T10:00:00Z',
  },
  {
    cover_url: '/covers/workout.jpg',
    created_at: '2024-03-01T10:00:00Z',
    description: 'High energy Persian tracks',
    duration_seconds: 5400,
    id: '3',
    is_public: false,
    owner: MOCK_USER,
    title: 'Workout Mix',
    track_count: 30,
    tracks: MOCK_TRACKS.slice(1, 4),
    updated_at: '2024-03-05T10:00:00Z',
  },
]

const MOCK_LIKED_TRACKS = MOCK_TRACKS.filter((t) => t.is_liked)
const MOCK_FOLLOWED_ARTISTS = MOCK_ARTISTS.slice(1, 3)
const MOCK_LIKED_ALBUMS = MOCK_ALBUMS.slice(1, 2)

const MOCK_HISTORY = [
  { completed: true, id: 'h1', played_at: '2024-12-01T10:30:00Z', progress_seconds: 245, track: MOCK_TRACKS[0] },
  { completed: true, id: 'h2', played_at: '2024-12-01T09:15:00Z', progress_seconds: 198, track: MOCK_TRACKS[1] },
  { completed: false, id: 'h3', played_at: '2024-11-30T20:00:00Z', progress_seconds: 150, track: MOCK_TRACKS[2] },
  { completed: true, id: 'h4', played_at: '2024-11-30T18:45:00Z', progress_seconds: 420, track: MOCK_TRACKS[3] },
]

function paginate<T>(items: T[], page = 1, limit = 20) {
  const start = (page - 1) * limit
  const end = start + limit
  return {
    items: items.slice(start, end),
    limit,
    page,
    total: items.length,
    total_pages: Math.ceil(items.length / limit),
  }
}

function requireAuth(request: Request) {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    return HttpResponse.json(
      { code: 'UNAUTHORIZED', message: 'Authorization header required', success: false },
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
        { code: 'VALIDATION_ERROR', message: 'Email and password required', success: false },
        { status: 400 }
      )
    }
    if (body.email === 'fail@test.com') {
      return HttpResponse.json(
        { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', success: false },
        { status: 401 }
      )
    }
    return HttpResponse.json({
      data: {
        access_token: 'mock-access-token-' + Date.now(),
        refresh_token: 'mock-refresh-token-' + Date.now(),
        user: { ...MOCK_USER, email: body.email },
      },
      message: 'Login successful',
      success: true,
    })
  }),

  http.post('/api/v1/auth/register', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    if (!body.email || !body.password || !body.username) {
      return HttpResponse.json(
        { code: 'VALIDATION_ERROR', message: 'Email, password, and username required', success: false },
        { status: 400 }
      )
    }
    if (body.invite_code !== 'MUSE-BETA-2024') {
      return HttpResponse.json(
        { code: 'INVALID_INVITE_CODE', message: 'Invalid or expired invite code', success: false },
        { status: 400 }
      )
    }
    return HttpResponse.json({
      data: {
        access_token: 'mock-access-token-' + Date.now(),
        refresh_token: 'mock-refresh-token-' + Date.now(),
        user: { id: 'u-new', ...body, avatar_url: null, created_at: new Date().toISOString(), role: 'listener' },
      },
      message: 'Registration successful',
      success: true,
    })
  }),

  http.post('/api/v1/auth/refresh', async ({ request }) => {
    await delay(100)
    const body = (await request.json().catch(() => ({}))) as { refresh_token?: string }
    if (!body.refresh_token) {
      return HttpResponse.json(
        { code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token required', success: false },
        { status: 401 }
      )
    }
    return HttpResponse.json({
      data: {
        access_token: 'mock-access-token-refreshed-' + Date.now(),
        refresh_token: 'mock-refresh-token-refreshed-' + Date.now(),
      },
      message: 'Token refreshed',
      success: true,
    })
  }),

  http.post('/api/v1/auth/logout', async ({ request: _request }) => {
    await delay(50)
    return HttpResponse.json({ message: 'Logged out', success: true })
  }),

  http.get('/api/v1/auth/me', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      data: MOCK_USER,
      message: 'User profile',
      success: true,
    })
  }),

  http.post('/api/v1/auth/forgot-password', async ({ request: _request }) => {
    await delay(200)
    return HttpResponse.json({ message: 'If the email exists, a reset link has been sent', success: true })
  }),

  // ────────────────── PHONE + OTP (fake SMS dev mode) ──────────────────
  // The issued code is echoed back in the response `x-dev-code` header.

  http.post('/api/v1/auth/otp/request', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { deviceId?: string; phone?: string }
    if (!body.phone) {
      return HttpResponse.json(
        { code: 'INVALID_PHONE', message: 'شماره تلفن نامعتبر است', success: false },
        { status: 400 },
      )
    }
    // Simulate rate limiting for a known blocked number
    if (body.phone === '09000000000') {
      return HttpResponse.json(
        { code: 'RATE_LIMITED', message: 'بسیار تلاش کرده‌اید. لطفاً بعداً تلاش کنید', success: false },
        { status: 429 },
      )
    }
    if (body.phone === '09000000001') {
      return HttpResponse.json(
        { code: 'SMS_TEMPORARILY_UNAVAILABLE', message: 'سرویس ارسال پیامک موقتاً در دسترس نیست', success: false },
        { status: 503 },
      )
    }
    const code = '123456'
    const requestId = 'req-' + Date.now()
    otpCodes.set(requestId, {
      attempts: 0,
      code,
      expiresAt: Date.now() + 120 * 1000,
    })
    return HttpResponse.json(
      {
        data: { expiresIn: 120, requestId, resendAfter: 60 },
        message: 'کد تایید ارسال شد',
        success: true,
      },
      { headers: { 'x-dev-code': code } },
    )
  }),

  http.post('/api/v1/auth/otp/resend', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { requestId?: string }
    if (!body.requestId || !otpCodes.has(body.requestId)) {
      return HttpResponse.json(
        { code: 'OTP_NOT_FOUND', message: 'درخواست تایید یافت نشد', success: false },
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
        data: { expiresIn: 120, requestId: body.requestId, resendAfter: 60 },
        message: 'کد تایید دوباره ارسال شد',
        success: true,
      },
      { headers: { 'x-dev-code': code } },
    )
  }),

  http.post('/api/v1/auth/otp/verify', async ({ request }) => {
    await delay(300)
    const body = (await request.json().catch(() => ({}))) as { code?: string; requestId?: string }
    if (!body.requestId || !body.code) {
      return HttpResponse.json(
        { code: 'OTP_INVALID', message: 'کد تایید نامعتبر است', success: false },
        { status: 400 },
      )
    }
    const entry = otpCodes.get(body.requestId)
    if (!entry) {
      return HttpResponse.json(
        { code: 'OTP_NOT_FOUND', message: 'درخواست تایید یافت نشد یا منقضی شده است', success: false },
        { status: 410 },
      )
    }
    if (Date.now() > entry.expiresAt) {
      return HttpResponse.json(
        { code: 'OTP_EXPIRED', message: 'کد تایید منقضی شده است', success: false },
        { status: 401 },
      )
    }
    entry.attempts += 1
    if (body.code !== entry.code) {
      if (entry.attempts >= 5) {
        return HttpResponse.json(
          { code: 'OTP_ATTEMPTS_EXCEEDED', message: 'تعداد تلاش‌ها به حدّ مجاز رسید', remainingAttempts: 0, success: false },
          { status: 401 },
        )
      }
      return HttpResponse.json(
        {
          code: 'OTP_INVALID',
          message: 'کد تایید نامعتبر است',
          remainingAttempts: Math.max(0, 5 - entry.attempts),
          success: false,
        },
        { status: 400 },
      )
    }
    otpCodes.delete(body.requestId)
    return HttpResponse.json({
      data: {
        access_token: 'mock-access-token-otp-' + Date.now(),
        expires_in: 900,
        isNewUser: false,
        refresh_token: 'mock-refresh-token-otp-' + Date.now(),
        sessionId: 'sess-' + Date.now(),
        token_type: 'Bearer',
        user: { ...MOCK_USER, phone: '09123456789' },
      },
      message: 'تأیید با موفقیت انجام شد',
      success: true,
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

    return HttpResponse.json({ data: paginate(tracks, page, limit), message: 'Tracks retrieved', success: true })
  }),

  http.get('/api/v1/tracks/:id', async ({ params }) => {
    await delay(100)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: track, message: 'Track retrieved', success: true })
  }),

  http.get('/api/v1/tracks/:id/lyrics', async ({ params }) => {
    await delay(150)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({
      data: {
        lines: [
          { text: 'Shur-e eshgh, dard-e del', time: 0 },
          { text: 'Har chi ke goftam, kam ast', time: 5.2 },
          { text: 'To ke nisti, man tanhaam', time: 12.8 },
          { text: 'Shur-e eshgh, dard-e del', time: 20.1 },
        ],
        source: 'embedded',
        synced: true,
        track_id: track.id,
      },
      message: 'Lyrics retrieved',
      success: true,
    })
  }),

  http.get('/api/v1/tracks/:id/similar', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({
      data: MOCK_TRACKS.filter((t) => t.id !== params.id).slice(0, 5),
      message: 'Similar tracks',
      success: true,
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

    return HttpResponse.json({ data: paginate(albums, page, limit), message: 'Albums retrieved', success: true })
  }),

  http.get('/api/v1/albums/:id', async ({ params }) => {
    await delay(100)
    const album = MOCK_ALBUMS.find((a) => a.id === params.id)
    if (!album) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Album not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: album, message: 'Album retrieved', success: true })
  }),

  http.get('/api/v1/albums/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const album = MOCK_ALBUMS.find((a) => a.id === params.id)
    if (!album) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Album not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: paginate(album.tracks, page, limit), message: 'Album tracks', success: true })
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

    return HttpResponse.json({ data: paginate(artists, page, limit), message: 'Artists retrieved', success: true })
  }),

  http.get('/api/v1/artists/:id', async ({ params }) => {
    await delay(100)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Artist not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: artist, message: 'Artist retrieved', success: true })
  }),

  http.get('/api/v1/artists/:id/top-tracks', async ({ params }) => {
    await delay(150)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Artist not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: artist.top_tracks, message: 'Artist top tracks', success: true })
  }),

  http.get('/api/v1/artists/:id/albums', async ({ params }) => {
    await delay(150)
    const artist = MOCK_ARTISTS.find((a) => a.id === params.id)
    if (!artist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Artist not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: artist.albums, message: 'Artist albums', success: true })
  }),

  http.get('/api/v1/artists/:id/related', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({
      data: MOCK_ARTISTS.filter((a) => a.id !== params.id).slice(0, 5),
      message: 'Related artists',
      success: true,
    })
  }),

  http.post('/api/v1/artists/:id/follow', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { followed: true }, message: 'Artist followed', success: true })
  }),

  http.delete('/api/v1/artists/:id/follow', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { followed: false }, message: 'Artist unfollowed', success: true })
  }),

  // ────────────────── CATALOG: GENRES ──────────────────
  http.get('/api/v1/genres', async ({ request: _request }) => {
    await delay(150)
    return HttpResponse.json({ data: MOCK_GENRES, message: 'Genres retrieved', success: true })
  }),

  http.get('/api/v1/genres/:id', async ({ params }) => {
    await delay(100)
    const genre = MOCK_GENRES.find((g) => g.id === params.id || g.slug === params.id)
    if (!genre) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Genre not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: genre, message: 'Genre retrieved', success: true })
  }),

  http.get('/api/v1/genres/:id/tracks', async ({ params, request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const genre = MOCK_GENRES.find((g) => g.id === params.id || g.slug === params.id)
    if (!genre) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Genre not found', success: false }, { status: 404 })
    }
    const tracks = MOCK_TRACKS.filter((t) => t.genre.toLowerCase() === genre.name.toLowerCase())
    return HttpResponse.json({ data: paginate(tracks, page, limit), message: 'Genre tracks', success: true })
  }),

  // ────────────────── LIBRARY ──────────────────
  http.get('/api/v1/library/tracks/liked', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_LIKED_TRACKS, page, limit), message: 'Liked tracks', success: true })
  }),

  http.post('/api/v1/library/tracks/:id/like', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    track.is_liked = true
    return HttpResponse.json({ data: { liked: true }, message: 'Track liked', success: true })
  }),

  http.delete('/api/v1/library/tracks/:id/like', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    track.is_liked = false
    return HttpResponse.json({ data: { liked: false }, message: 'Track unliked', success: true })
  }),

  http.get('/api/v1/library/albums/liked', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_LIKED_ALBUMS, page, limit), message: 'Liked albums', success: true })
  }),

  http.post('/api/v1/library/albums/:id/like', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { liked: true }, message: 'Album liked', success: true })
  }),

  http.delete('/api/v1/library/albums/:id/like', async ({ params: _params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { liked: false }, message: 'Album unliked', success: true })
  }),

  http.get('/api/v1/library/artists/followed', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_FOLLOWED_ARTISTS, page, limit), message: 'Followed artists', success: true })
  }),

  http.get('/api/v1/library/history', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_HISTORY, page, limit), message: 'Play history', success: true })
  }),

  http.get('/api/v1/library/history/recent', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: MOCK_HISTORY.slice(0, 10), message: 'Recent history', success: true })
  }),

  http.post('/api/v1/library/history', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { recorded: true }, message: 'History recorded', success: true })
  }),

  // ────────────────── PLAYLISTS ──────────────────
  http.get('/api/v1/playlists', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_PLAYLISTS, page, limit), message: 'Playlists retrieved', success: true })
  }),

  http.get('/api/v1/playlists/me', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({ data: paginate(MOCK_PLAYLISTS, page, limit), message: 'My playlists', success: true })
  }),

  http.get('/api/v1/playlists/public', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const publicPlaylists = MOCK_PLAYLISTS.filter((p) => p.is_public)
    return HttpResponse.json({ data: paginate(publicPlaylists, page, limit), message: 'Public playlists', success: true })
  }),

  http.get('/api/v1/playlists/:id', async ({ params }) => {
    await delay(100)
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: playlist, message: 'Playlist retrieved', success: true })
  }),

  http.post('/api/v1/playlists', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const body = (await request.json().catch(() => ({}))) as { description?: string; is_public?: boolean; title: string }
    const newPlaylist = {
      cover_url: null,
      created_at: new Date().toISOString(),
      description: body.description || '',
      duration_seconds: 0,
      id: String(MOCK_PLAYLISTS.length + 1),
      is_public: body.is_public ?? true,
      owner: MOCK_USER,
      title: body.title,
      track_count: 0,
      tracks: [],
      updated_at: new Date().toISOString(),
    }
    MOCK_PLAYLISTS.push(newPlaylist)
    return HttpResponse.json({ data: newPlaylist, message: 'Playlist created', success: true }, { status: 201 })
  }),

  http.patch('/api/v1/playlists/:id', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as Partial<typeof playlist>
    Object.assign(playlist, body, { updated_at: new Date().toISOString() })
    return HttpResponse.json({ data: playlist, message: 'Playlist updated', success: true })
  }),

  http.delete('/api/v1/playlists/:id', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const idx = MOCK_PLAYLISTS.findIndex((p) => p.id === params.id)
    if (idx === -1) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    MOCK_PLAYLISTS.splice(idx, 1)
    return HttpResponse.json({ message: 'Playlist deleted', success: true })
  }),

  http.get('/api/v1/playlists/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    return HttpResponse.json({ data: paginate(playlist.tracks, page, limit), message: 'Playlist tracks', success: true })
  }),

  http.post('/api/v1/playlists/:id/tracks', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as { position?: number; track_id: string }
    const track = MOCK_TRACKS.find((t) => t.id === body.track_id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    if (body.position !== undefined) {
      playlist.tracks.splice(body.position, 0, track)
    } else {
      playlist.tracks.push(track)
    }
    playlist.track_count = playlist.tracks.length
    playlist.duration_seconds = playlist.tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0)
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ data: playlist, message: 'Track added to playlist', success: true })
  }),

  http.delete('/api/v1/playlists/:id/tracks/:trackId', async ({ params, request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    const idx = playlist.tracks.findIndex((t) => t.id === params.trackId)
    if (idx === -1) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not in playlist', success: false }, { status: 404 })
    }
    playlist.tracks.splice(idx, 1)
    playlist.track_count = playlist.tracks.length
    playlist.duration_seconds = playlist.tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0)
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ data: playlist, message: 'Track removed from playlist', success: true })
  }),

  http.patch('/api/v1/playlists/:id/tracks/reorder', async ({ params, request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const playlist = MOCK_PLAYLISTS.find((p) => p.id === params.id)
    if (!playlist) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Playlist not found', success: false }, { status: 404 })
    }
    const body = (await request.json().catch(() => ({}))) as { new_position: number; track_id: string }
    const idx = playlist.tracks.findIndex((t) => t.id === body.track_id)
    if (idx === -1) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not in playlist', success: false }, { status: 404 })
    }
    const [track] = playlist.tracks.splice(idx, 1)
    if (track) {
      playlist.tracks.splice(body.new_position, 0, track)
    }
    playlist.updated_at = new Date().toISOString()
    return HttpResponse.json({ data: playlist, message: 'Track reordered', success: true })
  }),

  // ────────────────── PLAYER ──────────────────
  http.get('/api/v1/player/tracks/:id', async ({ params, request: _request }) => {
    await delay(100)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({
      data: {
        album_title: track.album_title,
        artist_name: track.artist_name,
        cover_url: track.cover_url,
        duration_seconds: track.duration_seconds,
        id: track.id,
        stream_url: track.stream_url,
        title: track.title,
      },
      message: 'Playback info',
      success: true,
    })
  }),

  http.get('/api/v1/player/tracks/:id/stream', async ({ params, request: _request }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    // In redirect mode, return 302 to presigned URL
    return HttpResponse.json(
      { data: { expires_in: 3600, stream_url: track.stream_url }, message: 'Stream URL', success: true },
      { status: 200 }
    )
  }),

  http.get('/api/v1/player/tracks/:id/cover', async ({ params }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.id)
    if (!track) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: 'Track not found', success: false }, { status: 404 })
    }
    return HttpResponse.json({ data: { cover_url: track.cover_url }, message: 'Cover URL', success: true })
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
      headers: { 'Content-Length': '12345', 'Content-Type': 'audio/mpeg' },
    })
  }),

  http.get('/api/v1/public/media/cover/:trackID', async ({ params }) => {
    await delay(50)
    const track = MOCK_TRACKS.find((t) => t.id === params.trackID)
    if (!track) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({ data: { cover_url: track.cover_url }, message: 'Cover', success: true })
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
      return HttpResponse.json({ data: { albums: [], artists: [], playlists: [], tracks: [] }, message: 'Search results', success: true })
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
      albums: type === 'all' || type === 'albums' ? paginate(filteredAlbums, page, limit).items : [],
      artists: type === 'all' || type === 'artists' ? paginate(filteredArtists, page, limit).items : [],
      playlists: type === 'all' || type === 'playlists' ? paginate(filteredPlaylists, page, limit).items : [],
      tracks: type === 'all' || type === 'tracks' ? paginate(filteredTracks, page, limit).items : [],
    }

    return HttpResponse.json({ data: results, message: 'Search results', success: true })
  }),

  // ────────────────── RECOMMENDATIONS ──────────────────
  http.get('/api/v1/recommendations/for-you', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: MOCK_TRACKS.slice(0, 10), message: 'For you recommendations', success: true })
  }),

  http.get('/api/v1/recommendations/popular', async () => {
    await delay(200)
    return HttpResponse.json({ data: [...MOCK_TRACKS].sort((a, b) => b.play_count - a.play_count).slice(0, 10), message: 'Popular tracks', success: true })
  }),

  http.get('/api/v1/recommendations/recent', async () => {
    await delay(200)
    return HttpResponse.json({ data: [...MOCK_TRACKS].sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime()).slice(0, 10), message: 'Recent releases', success: true })
  }),

  http.get('/api/v1/recommendations/best', async () => {
    await delay(200)
    return HttpResponse.json({ data: MOCK_TRACKS.slice(0, 10), message: 'Best rated', success: true })
  }),

  http.get('/api/v1/recommendations/mood/:mood', async ({ params }) => {
    await delay(200)
    return HttpResponse.json({ data: MOCK_TRACKS.slice(0, 10), message: `Mood: ${params.mood}`, success: true })
  }),

  // ────────────────── UPLOADS ──────────────────
  http.post('/api/v1/uploads/preflight', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      data: {
        audio_url: 'https://storage.example.com/presigned-audio-url',
        cover_url: 'https://storage.example.com/presigned-cover-url',
        expires_in: 3600,
        upload_id: 'upload-' + Date.now(),
      },
      message: 'Preflight OK',
      success: true,
    })
  }),

  http.post('/api/v1/uploads/complete', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      data: { status: 'processing', track_id: String(MOCK_TRACKS.length + 1) },
      message: 'Upload complete',
      success: true,
    })
  }),

  http.post('/api/v1/uploads/discard', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ message: 'Upload discarded', success: true })
  }),

  http.get('/api/v1/uploads/slots', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { available: true, max: 5, used: MOCK_TRACKS.length }, message: 'Upload slots', success: true })
  }),

  http.get('/api/v1/uploads/drafts', async ({ request }) => {
    await delay(150)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: [], message: 'Drafts', success: true })
  }),

  // ────────────────── SOCIAL ──────────────────
  http.get('/api/v1/social/clubs', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    return HttpResponse.json({
      data: paginate(
        [
          { description: 'Dastgah enthusiasts', id: '1', is_member: false, member_count: 1250, name: 'Persian Classical Lovers' },
          { description: 'Queen of Persian pop', id: '2', is_member: true, member_count: 5600, name: 'Googoosh Fans' },
          { description: 'Modern Persian fusion', id: '3', is_member: false, member_count: 890, name: 'Fusion Explorers' },
        ],
        page,
        limit
      ),
      message: 'Clubs',
      success: true,
    })
  }),

  http.get('/api/v1/social/feed', async ({ request }) => {
    await delay(200)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({
      data: [
        { created_at: '2024-12-01T10:00:00Z', id: '1', track: MOCK_TRACKS[0], type: 'track_play', user: MOCK_USER },
        { created_at: '2024-12-01T09:00:00Z', id: '2', playlist: MOCK_PLAYLISTS[0], type: 'playlist_create', user: MOCK_USER },
        { artist: MOCK_ARTISTS[0], created_at: '2024-11-30T20:00:00Z', id: '3', type: 'artist_follow', user: MOCK_USER },
      ],
      message: 'Activity feed',
      success: true,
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
      data: [
        { created_at: '2024-12-01T10:00:00Z', id: '1', message: 'User started following you', read: false, title: 'New follower', type: 'new_follower' },
        { created_at: '2024-11-30T20:00:00Z', id: '2', message: 'Someone liked your playlist', read: true, title: 'Playlist liked', type: 'playlist_like' },
      ],
      message: 'Notifications',
      success: true,
    })
  }),

  http.patch('/api/v1/notifications/:id/read', async ({ params, request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: { id: params.id, read: true }, message: 'Notification marked read', success: true })
  }),

  // ────────────────── SETTINGS / USER ──────────────────
  http.get('/api/v1/users/me', async ({ request }) => {
    await delay(50)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    return HttpResponse.json({ data: MOCK_USER, message: 'User profile', success: true })
  }),

  http.patch('/api/v1/users/me', async ({ request }) => {
    await delay(100)
    const authErr = requireAuth(request)
    if (authErr) return authErr
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    return HttpResponse.json({ data: { ...MOCK_USER, ...body }, message: 'Profile updated', success: true })
  }),
]