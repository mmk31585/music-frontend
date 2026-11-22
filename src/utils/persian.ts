const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const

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
