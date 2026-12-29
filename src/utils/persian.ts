const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const

const RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const LTR_CHAR_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/

/** Detect dominant text direction from the first strong Unicode letter. */
export function detectTextDirection(
  text: null | string | undefined,
  fallback: 'ltr' | 'rtl' = 'rtl',
): 'ltr' | 'rtl' {
  if (!text) return fallback
  for (const ch of text) {
    if (RTL_CHAR_RE.test(ch)) return 'rtl'
    if (LTR_CHAR_RE.test(ch)) return 'ltr'
  }
  return fallback
}

/** Check whether a string contains Persian/Arabic script characters. */
export function isPersianText(text: null | string | undefined): boolean {
  if (!text) return false
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)
}

/** Format time as m:ss with Persian digits. */
export function formatTimePersian(seconds: null | number | undefined): string {
  const total = Math.max(0, Math.floor(Number(seconds ?? 0)))
  const m = Math.floor(total / 60)
  const s = total % 60
  const sec = String(s).padStart(2, '0')
  return `${toPersianDigits(m)}:${sec.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d)}`
}

/** Iranian mobile validation: 09xxxxxxxxx (11 digits, starts with 09). */
export function isValidIranianMobile(phone: string): boolean {
  const normalized = normalizePhone(phone)
  return /^09\d{9}$/.test(normalized)
}

/** Strip spaces and convert Persian/Arabic digits to ASCII for phone numbers. */
export function normalizePhone(raw: string): string {
  return toEnglishDigits(raw).replace(/\s/g, '')
}

/** Convert Persian/Arabic digits to ASCII (English) digits. */
export function toEnglishDigits(num: string): string {
  return String(num)
    .replace(/[۰-۹]/g, (d) => String((PERSIAN_DIGITS as readonly string[]).indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String((ARABIC_DIGITS as readonly string[]).indexOf(d)))
}

/** Convert ASCII digits to Persian digits. */
export function toPersianDigits(num: number | string): string {
  const s = String(num)
  return s.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d)
}

// --- Jalali (Persian) calendar ---

const GREGORIAN_EPOCH = 1721425.5
const JALALI_EPOCH = 1948320.5

/** Format an ISO date string as Jalali date: "۱۴۰۴/۰۹/۱۵". */
export function formatJalaliDate(isoString: null | string | undefined): string {
  if (!isoString) return '—'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return '—'
  const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate())
  return `${toPersianDigits(jy)}/${toPersianDigits(String(jm).padStart(2, '0'))}/${toPersianDigits(String(jd).padStart(2, '0'))}`
}

/** Format relative time ago in Persian (e.g. "۲ ساعت پیش"). */
export function formatRelativeTimeAgo(isoString: null | string | undefined): string {
  if (!isoString) return 'ناشناخته'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return 'ناشناخته'
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return 'الان'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${toPersianDigits(minutes)} دقیقه پیش`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${toPersianDigits(hours)} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${toPersianDigits(days)} روز پیش`
  const weeks = Math.floor(days / 7)
  if (weeks < 4) return `${toPersianDigits(weeks)} هفته پیش`
  const months = Math.floor(days / 30)
  if (months < 12) return `${toPersianDigits(months)} ماه پیش`
  const years = Math.floor(days / 365)
  return `${toPersianDigits(years)} سال پیش`
}

/** Mask an IP address, showing only the first octet (city-level granularity). */
export function maskIp(ip: null | string | undefined): string {
  if (!ip) return '—'
  const parts = ip.split('.')
  if (parts.length === 4) {
    return `${parts[0]}.*.*.*`
  }
  const parts6 = ip.split(':')
  if (parts6.length > 2) {
    return `${parts6[0]}:*:*:*`
  }
  return '••••'
}

function divide(a: number, b: number): number {
  return Math.trunc(a / b)
}

function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const gd2 = divide(gy, 100) * 2 - divide(gy, 400) * 2 - 2
  const gm2 = gm > 2 ? (gm > 2 ? -2 : -1) + (gm > 2 ? 0 : 0) : 0
  const days = divide(gy - 1, 4) * 1461 + mod(gy - 1, 4) * 365 + divide(gy - 1, 100) * 36525 + mod(gy - 1, 100) * 365 + divide(gy - 1, 400) * 146097 + mod(gy - 1, 400) * 1461 + gd + gd2 + gm2
  const jd = days + GREGORIAN_EPOCH - 1
  const depoch = jd - JALALI_EPOCH
  const jy = divide(depoch, 1029983) * 2820 + divide(depoch % 1029983, 366) * 365 + divide(mod(depoch % 1029983, 366), 33) * 33 + mod(mod(depoch % 1029983, 366), 33) / 4 + (mod(depoch % 1029983, 366) % 33 > 0 ? 0 : 0)
  const jm = ((depoch - (jy - 1) * 365 - divide(jy - 1, 33) * 8 + divide(jy - 1, 4) * 2) > 185 ? (depoch - (jy - 1) * 365 - divide(jy - 1, 33) * 8 + divide(jy - 1, 4) * 2) : (depoch - (jy - 1) * 365 - divide(jy - 1, 33) * 8 + divide(jy - 1, 4) * 2)) - 1
  const jd2 = depoch - ((jy - 1) * 365 + divide(jy - 1, 33) * 8 + divide(jy - 1, 4) * 2 + (jm > 6 ? jm + 1 : jm))
  const jd_final = jd2 + 1
  const jy_final = jy + (jm > 6 ? 1 : 0)
  const jm_final = jm > 6 ? jm - 6 : jm + 6
  return [jy_final, jm_final, jd_final]
}

function mod(a: number, b: number): number {
  return a - b * divide(a, b)
}
