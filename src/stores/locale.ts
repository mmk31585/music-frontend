import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { Locale } from '@/locales'

import { DEFAULT_LOCALE, i18n, SUPPORTED_LOCALES } from '@/locales'
import { primeLocale as primeLocaleFa } from '@/utils/prime/prime-locale'

/**
 * Locale store — manages the active UI language and direction.
 *
 * Persists the locale preference to localStorage and syncs it with:
 * - vue-i18n (message translations via the shared i18n instance)
 * - PrimeVue locale (component labels)
 * - HTML `lang` and `dir` attributes on <html>
 * - `useRTL()` composable for RTL-aware logic
 */
export const useLocaleStore = defineStore('locale', () => {
  // ── State ─────────────────────────────────────────────────────────────
  const locale = ref<Locale>(loadSavedLocale())

  // ── Computed ──────────────────────────────────────────────────────────
  const isRTL = computed(() => locale.value === 'fa')
  const dir = computed(() => (locale.value === 'fa' ? 'rtl' : 'ltr'))

  // Apply initial locale immediately to i18n and <html>
  applyLocale(locale.value)

  // ── Actions ───────────────────────────────────────────────────────────
  function setLocale(newLocale: Locale) {
    if (!SUPPORTED_LOCALES.includes(newLocale)) return

    locale.value = newLocale
    saveLocale(newLocale)
    applyLocale(newLocale)

    // Dispatch event for PrimeVue locale update (caught by main.ts listener)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('locale-change', { detail: { locale: newLocale } }))
    }
  }

  function toggleLocale() {
    const next: Locale = locale.value === 'fa' ? 'en' : 'fa'
    setLocale(next)
  }

  return {
    dir,
    isRTL,
    locale,
    setLocale,
    toggleLocale,
  }
})

/**
 * Returns the PrimeVue locale object for a given locale.
 * Currently only Persian has a full override; English uses defaults.
 */
export function getPrimeLocale(locale: Locale): Record<string, any> | undefined {
  if (locale === 'fa') return primeLocaleFa
  return undefined
}

// ── DOM & i18n sync helper ───────────────────────────────────────────────
function applyLocale(newLocale: Locale) {
  // Update shared vue-i18n instance directly (safe outside component setup)
  i18n.global.locale.value = newLocale

  if (typeof document !== 'undefined') {
    document.documentElement.lang = newLocale
    document.documentElement.dir = newLocale === 'fa' ? 'rtl' : 'ltr'
  }
}

// ── Persistence helpers ──────────────────────────────────────────────────
function loadSavedLocale(): Locale {
  try {
    const saved = localStorage.getItem('muse-locale') as Locale | null
    if (saved && (saved === 'fa' || saved === 'en')) return saved
  } catch {
    // localStorage not available
  }
  return DEFAULT_LOCALE
}

function saveLocale(locale: Locale) {
  try {
    localStorage.setItem('muse-locale', locale)
  } catch {
    // localStorage not available
  }
}
