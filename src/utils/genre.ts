const GENRE_PERSIAN_NAMES: Record<string, string> = {
  acoustic: 'آکوستیک',
  ambient: 'امبینت',
  blues: 'بلوز',
  classical: 'کلاسیک',
  country: 'کانتری',
  dance: 'دنس',
  electronic: 'الکترونیک',
  folk: 'فولک',
  funk: 'فانک',
  fusion: 'تلفیقی',
  'hip-hop': 'هیپ‌هاپ',
  indie: 'ایندی',
  instrumental: 'بی‌کلام',
  jazz: 'جز',
  latin: 'لاتین',
  'lo-fi': 'لو-فای',
  lofi: 'لو-فای',
  metal: 'متال',
  'new-age': 'نیو ایج',
  'persian-pop': 'پاپ ایرانی',
  pop: 'پاپ',
  'pop-rock': 'پاپ راک',
  'r&b': 'آر اند بی',
  rap: 'رپ',
  reggae: 'رگی',
  rnb: 'آر اند بی',
  rock: 'راک',
  sonati: 'سنتی',
  soul: 'سول',
  soundtrack: 'موسیقی متن',
  traditional: 'سنتی',
}

/**
 * Translate a genre slug (or English fallback name) to its Persian display label.
 * Prefers server-supplied `nameFa` when present.
 */
export function translateGenreName(
  slug?: null | string,
  fallbackName?: null | string,
  nameFa?: null | string,
): string {
  const explicitFa = nameFa?.trim()
  if (explicitFa) return explicitFa

  if (slug) {
    const bySlug = GENRE_PERSIAN_NAMES[normalizeGenreKey(slug)]
    if (bySlug) return bySlug
  }

  if (fallbackName) {
    const byName = GENRE_PERSIAN_NAMES[normalizeGenreKey(fallbackName)]
    if (byName) return byName
  }

  return fallbackName?.trim() || slug?.trim() || ''
}

function normalizeGenreKey(value: string): string {
  return value.trim().toLowerCase().replace(/_/g, '-').replace(/\s+/g, '-')
}
