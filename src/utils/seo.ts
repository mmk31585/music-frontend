import type { RouteLocationNormalized } from 'vue-router'

export const SITE_ORIGIN = 'https://music-frontend-umber-delta.vercel.app'
export const SITE_NAME = 'MUSE — میوز'
export const DEFAULT_TITLE = 'میوز (MUSE) — پخش آنلاین موسیقی فارسی و بین‌المللی'
export const DEFAULT_DESCRIPTION =
  'میوز (MUSE) پلتفرم پخش آنلاین موسیقی فارسی و بین‌المللی است. آهنگ‌های جدید و محبوب را بشنوید، پلی‌لیست بسازید و هنرمندان را دنبال کنید.'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/assets/brand/app-icons/icon-512x512.png`

export interface SeoMetaInput {
  canonicalPath?: string
  description?: string
  image?: string
  noindex?: boolean
  ogType?: 'music.album' | 'music.playlist' | 'music.song' | 'profile' | 'website'
  schema?: Record<string, unknown> | Record<string, unknown>[]
  title?: string
}

const NON_INDEXABLE_PREFIXES = [
  '/admin',
  '/auth',
  '/onboarding',
  '/maintenance',
  '/settings',
  '/library',
  '/notifications',
  '/reports',
  '/subscription',
  '/contributions',
  '/creator-dashboard',
  '/upload',
  '/gamification',
  '/stats',
  '/create-edit',
  '/ai/playlist-generator',
  '/social/clubs/browse',
]

const NON_INDEXABLE_ROUTE_NAMES = new Set([
  'admin',
  'auth',
  'maintenance',
  'not-found',
  'onboarding',
  'onboarding.genres',
])

const ROUTE_SEO_DEFAULTS: Record<string, { description: string; title: string }> = {
  'ai.mood-explorer': {
    description:
      'با کاوشگر حال‌وهوای هوش مصنوعی میوز، موسیقی مناسب لحظه فعلی خود را پیدا کنید — آرام، پرانرژی، تمرکز یا کشف تازه.',
    title: 'کاوشگر حال‌وهوا و پیشنهاد هوشمند موسیقی | MUSE',
  },
  'app.explore': {
    description:
      'موسیقی‌های تازه، سبک‌های متنوع، ترندهای روز و آثار منتخب فارسی و بین‌المللی را در میوز کشف کنید.',
    title: 'کشف موسیقی و سبک‌ها | MUSE',
  },
  'app.home': {
    description: DEFAULT_DESCRIPTION,
    title: DEFAULT_TITLE,
  },
  'app.videos': {
    description: 'موزیک‌ویدیوها و ادیت‌های کوتاه موسیقی را در پلتفرم میوز تماشا کنید.',
    title: 'موزیک‌ویدیوها و ادیت‌ها | MUSE',
  },
  browse: {
    description: 'مرور دسته‌بندی‌ها، سبک‌های موسیقی، آلبوم‌ها و هنرمندان در میوز.',
    title: 'مرور سبک‌ها و موسیقی | MUSE',
  },
  help: {
    description: 'راهنمای استفاده از پلتفرم موسیقی میوز، پخش، پلی‌لیست‌ها و مدیریت حساب.',
    title: 'راهنما و پشتیبانی | MUSE',
  },
  privacy: {
    description: 'سیاست حفظ حریم خصوصی، نحوه نگهداری داده‌ها و قوانین استفاده از میوز.',
    title: 'حریم خصوصی و قوانین | MUSE',
  },
  recommendations: {
    description: 'پیشنهادهای شخصی‌سازی‌شده موسیقی بر اساس سلیقه و شنیده‌های اخیر شما در میوز.',
    title: 'پیشنهادهای موسیقی برای شما | MUSE',
  },
  'recommendations.best': {
    description: 'برترین آهنگ‌های فارسی و بین‌المللی منتخب در میوز.',
    title: 'برترین آهنگ‌ها | MUSE',
  },
  'recommendations.for-you': {
    description: 'آهنگ‌های پیشنهادی اختصاصی بر اساس سلیقه موسیقایی شما.',
    title: 'پیشنهاد برای تو | MUSE',
  },
  'recommendations.popular': {
    description: 'محبوب‌ترین آهنگ‌های در حال پخش در میان شنوندگان میوز.',
    title: 'محبوب‌ترین آهنگ‌ها | MUSE',
  },
  'recommendations.recent': {
    description: 'جدیدترین آهنگ‌های منتشرشده در پلتفرم موسیقی میوز.',
    title: 'جدیدترین آهنگ‌ها | MUSE',
  },
  search: {
    description: 'جستجوی آهنگ، هنرمند، آلبوم و پلی‌لیست فارسی و بین‌المللی در میوز.',
    title: 'جستجو در موسیقی | MUSE',
  },
}

export function isRouteIndexable(route: RouteLocationNormalized): boolean {
  if (route.meta.requiresAuth) return false
  if (route.meta.guestOnly) return false
  if (typeof route.name === 'string' && NON_INDEXABLE_ROUTE_NAMES.has(route.name)) return false

  const path = route.path || '/'
  if (NON_INDEXABLE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return false
  }
  // Own profile (/user without id) is private; public profiles (/user/:id) are indexable.
  if (path === '/user' || path === '/user/' || path === '/profile') return false
  return true
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(url: string): void {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', url)
}

export function buildCanonicalUrl(path: string): string {
  const clean = (path || '/').split('?')[0]?.split('#')[0] || '/'
  const normalized = clean === '/' ? '/' : clean.replace(/\/+$/, '')
  return `${SITE_ORIGIN}${normalized}`
}

export function setStructuredData(schema?: Record<string, unknown> | Record<string, unknown>[]): void {
  if (typeof document === 'undefined') return
  const existing = document.head.querySelector('script[data-muse-seo="jsonld"]')
  if (existing) existing.remove()
  if (!schema) return

  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.setAttribute('data-muse-seo', 'jsonld')
  script.textContent = JSON.stringify(schema)
  document.head.appendChild(script)
}

export function applySeoMeta(input: SeoMetaInput): void {
  if (typeof document === 'undefined') return

  const title = input.title?.trim() || DEFAULT_TITLE
  const description = input.description?.trim() || DEFAULT_DESCRIPTION
  const canonicalUrl = buildCanonicalUrl(input.canonicalPath ?? window.location.pathname)
  const image = input.image?.trim() || DEFAULT_OG_IMAGE
  const robots = input.noindex ? 'noindex, nofollow' : 'index, follow'
  const ogType = input.ogType ?? 'website'

  document.title = title
  upsertMeta('name', 'description', description)
  upsertMeta('name', 'robots', robots)
  upsertCanonical(canonicalUrl)

  upsertMeta('property', 'og:type', ogType)
  upsertMeta('property', 'og:site_name', SITE_NAME)
  upsertMeta('property', 'og:locale', 'fa_IR')
  upsertMeta('property', 'og:title', title)
  upsertMeta('property', 'og:description', description)
  upsertMeta('property', 'og:url', canonicalUrl)
  upsertMeta('property', 'og:image', image)

  upsertMeta('name', 'twitter:card', 'summary_large_image')
  upsertMeta('name', 'twitter:title', title)
  upsertMeta('name', 'twitter:description', description)
  upsertMeta('name', 'twitter:image', image)

  if (input.schema !== undefined) {
    setStructuredData(input.schema)
  }
}

export function applyRouteSeo(route: RouteLocationNormalized): void {
  const indexable = isRouteIndexable(route)
  const routeKey = typeof route.name === 'string' ? route.name : ''
  const preset = ROUTE_SEO_DEFAULTS[routeKey]
  const metaTitle = typeof route.meta.title === 'string' ? route.meta.title : ''

  applySeoMeta({
    canonicalPath: route.path,
    description: preset?.description ?? DEFAULT_DESCRIPTION,
    noindex: !indexable,
    title: preset?.title ?? (metaTitle ? `${metaTitle} | MUSE` : DEFAULT_TITLE),
  })
}

export function buildMusicRecordingSchema(track: {
  artistName?: string
  durationSeconds?: number
  image?: string
  path: string
  title: string
}): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: track.title,
    url: buildCanonicalUrl(track.path),
  }
  if (track.artistName) {
    schema.byArtist = { '@type': 'MusicGroup', name: track.artistName }
  }
  if (track.image) schema.image = track.image
  if (track.durationSeconds && track.durationSeconds > 0) {
    const mins = Math.floor(track.durationSeconds / 60)
    const secs = Math.floor(track.durationSeconds % 60)
    schema.duration = `PT${mins}M${secs}S`
  }
  return schema
}

export function buildMusicAlbumSchema(album: {
  artistName?: string
  image?: string
  path: string
  releaseDate?: string
  title: string
}): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'MusicAlbum',
    name: album.title,
    url: buildCanonicalUrl(album.path),
  }
  if (album.artistName) {
    schema.byArtist = { '@type': 'MusicGroup', name: album.artistName }
  }
  if (album.image) schema.image = album.image
  if (album.releaseDate) schema.datePublished = album.releaseDate
  return schema
}

export function buildMusicGroupSchema(artist: {
  description?: string
  image?: string
  name: string
  path: string
}): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name: artist.name,
    url: buildCanonicalUrl(artist.path),
  }
  if (artist.description) schema.description = artist.description
  if (artist.image) schema.image = artist.image
  return schema
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      item: buildCanonicalUrl(item.path),
      name: item.name,
      position: idx + 1,
    })),
  }
}
