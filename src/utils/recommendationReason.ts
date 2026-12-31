/**
 * Localizes recommendation reason pills cleanly.
 * Guarantee: raw English strings are NEVER shown when locale is Persian (`fa`).
 */

const PERSIAN_SCRIPT_RE = /[\u0600-\u06FF]/
const SNAKE_CASE_CODE_RE = /^[a-z0-9]+(?:_[a-z0-9]+)+$/i

const REASON_CODE_KEYS: Record<string, string> = {
  artist_affinity: 'home.reason.favorite_artist',
  because_of: 'home.reason.similar_track',
  because_you_listened: 'home.reason.similar_track',
  context_match: 'home.reason.mood_match',
  discover_weekly: 'home.reason.discovery',
  discovery: 'home.reason.discovery',
  discovery_unplayed: 'home.reason.discovery',
  evening_pick: 'home.reason.time_of_day',
  favorite_artist: 'home.reason.favorite_artist',
  favorite_genre: 'home.reason.genre_match',
  for_you: 'home.reason.for_you',
  fresh_drop: 'home.reason.new_release',
  from_your_artists: 'home.reason.favorite_artist',
  genre_match: 'home.reason.genre_match',
  hidden_gems: 'home.reason.discovery',
  liked_similar: 'home.reason.liked_similar',
  mood_match: 'home.reason.mood_match',
  morning_pick: 'home.reason.time_of_day',
  new_release: 'home.reason.new_release',
  night_pick: 'home.reason.time_of_day',
  personalized: 'home.reason.for_you',
  popular: 'home.reason.trending',
  similar_to_recent: 'home.reason.similar_track',
  similar_to_seed: 'home.reason.similar_track',
  similar_track: 'home.reason.similar_track',
  taste_breaker: 'home.reason.discovery',
  taste_match: 'home.reason.for_you',
  time_of_day: 'home.reason.time_of_day',
  trending: 'home.reason.trending',
  your_genres: 'home.reason.genre_match',
}

export interface ReasonCandidate {
  reason?: null | string
  reason_code?: null | string
  reasonCode?: null | string
  title_fa?: null | string
  titleFa?: null | string
}

export function hasPersianScript(value?: null | string): boolean {
  if (!value || typeof value !== 'string') return false
  return PERSIAN_SCRIPT_RE.test(value)
}

/**
 * Resolves a concise, localized reason label for a recommendation card.
 * Returns empty string when no appropriate localized label is available.
 */
export function resolveRecommendationReason(
  candidate: null | ReasonCandidate | undefined,
  locale: string,
  t: (key: string) => string,
): string {
  if (!candidate) return ''
  const isPersian = locale.toLowerCase().startsWith('fa')

  const titleFa = (candidate.titleFa ?? candidate.title_fa ?? '').trim()
  const rawCode = candidate.reasonCode ?? candidate.reason_code ?? ''
  const rawReason = (candidate.reason ?? '').trim()
  const code = normalizeCode(rawCode)

  if (isPersian) {
    if (titleFa && hasPersianScript(titleFa)) {
      return titleFa
    }
    const mappedKey = code ? REASON_CODE_KEYS[code] : undefined
    if (mappedKey) {
      return t(mappedKey)
    }
    if (rawReason && hasPersianScript(rawReason)) {
      return rawReason
    }
    return ''
  }

  // Non-Persian locales (e.g. English)
  const mappedKey = code ? REASON_CODE_KEYS[code] : undefined
  if (mappedKey) {
    return t(mappedKey)
  }
  if (rawReason && !SNAKE_CASE_CODE_RE.test(rawReason) && !hasPersianScript(rawReason)) {
    return rawReason
  }
  return ''
}

function normalizeCode(raw?: null | string): string {
  if (!raw || typeof raw !== 'string') return ''
  return raw.trim().toLowerCase().replace(/[\s-]+/g, '_')
}
