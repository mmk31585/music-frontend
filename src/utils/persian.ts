const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const

/** Format time as m:ss with Persian digits. */
export function formatTimePersian(seconds: null | number | undefined): string {
  const total = Math.max(0, Math.floor(Number(seconds ?? 0)))
  const m = Math.floor(total / 60)
  const s = total % 60
  const sec = String(s).padStart(2, '0')
  return `${toPersianDigits(m)}:${sec.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d)}`
}

/** Convert ASCII digits to Persian digits. */
export function toPersianDigits(num: number | string): string {
  const s = String(num)
  return s.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d)
}

/** Convert Persian/Arabic digits to ASCII (English) digits. */
export function toEnglishDigits(num: string): string {
  return String(num)
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
}

/** Strip spaces and convert Persian/Arabic digits to ASCII for phone numbers. */
export function normalizePhone(raw: string): string {
  return toEnglishDigits(raw).replace(/\s/g, '')
}

/** Iranian mobile validation: 09xxxxxxxxx (11 digits, starts with 09). */
export function isValidIranianMobile(phone: string): boolean {
  const normalized = normalizePhone(phone)
  return /^09\d{9}$/.test(normalized)
}
