import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export interface AccessibilityPreferences {
  fontScale: FontScale
  highContrast: boolean
  lyricsMode: LyricsMode
  motion: MotionPreference
}
export type FontScale = 'default' | 'large' | 'xlarge'
export type LyricsMode = 'manual' | 'plain' | 'synced'

export type MotionPreference = 'allow' | 'reduce' | 'system'

const STORAGE_KEY = 'muse-accessibility'

const FONT_SCALES: FontScale[] = ['default', 'large', 'xlarge']
const MOTION_PREFERENCES: MotionPreference[] = ['system', 'reduce', 'allow']
const LYRICS_MODES: LyricsMode[] = ['synced', 'manual', 'plain']

const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  fontScale: 'default',
  highContrast: false,
  lyricsMode: 'synced',
  motion: 'system',
}

/**
 * Accessibility preferences store — manages text scaling, motion overrides,
 * high-contrast mode, and lyrics reading mode.
 *
 * Persists to `localStorage` (`muse-accessibility`) and immediately syncs
 * attributes/classes on `document.documentElement`.
 */
export const useAccessibilityStore = defineStore('accessibility', () => {
  const initial = loadSavedPreferences()

  const fontScale = ref<FontScale>(initial.fontScale)
  const motion = ref<MotionPreference>(initial.motion)
  const highContrast = ref<boolean>(initial.highContrast)
  const lyricsMode = ref<LyricsMode>(initial.lyricsMode)

  function applyAccessibility() {
    if (typeof document === 'undefined') return
    const root = document.documentElement

    root.setAttribute('data-font-scale', fontScale.value)
    root.classList.toggle('reduce-motion', motion.value === 'reduce')
    root.classList.toggle('allow-motion', motion.value === 'allow')
    root.classList.toggle('high-contrast', highContrast.value)
  }

  function persist() {
    savePreferences({
      fontScale: fontScale.value,
      highContrast: highContrast.value,
      lyricsMode: lyricsMode.value,
      motion: motion.value,
    })
  }

  function setFontScale(scale: FontScale) {
    if (!FONT_SCALES.includes(scale)) return
    fontScale.value = scale
    persist()
    applyAccessibility()
  }

  function setMotion(preference: MotionPreference) {
    if (!MOTION_PREFERENCES.includes(preference)) return
    motion.value = preference
    persist()
    applyAccessibility()
  }

  function setHighContrast(enabled: boolean) {
    highContrast.value = Boolean(enabled)
    persist()
    applyAccessibility()
  }

  function setLyricsMode(mode: LyricsMode) {
    if (!LYRICS_MODES.includes(mode)) return
    lyricsMode.value = mode
    persist()
    applyAccessibility()
  }

  function resetAccessibility() {
    fontScale.value = DEFAULT_PREFERENCES.fontScale
    motion.value = DEFAULT_PREFERENCES.motion
    highContrast.value = DEFAULT_PREFERENCES.highContrast
    lyricsMode.value = DEFAULT_PREFERENCES.lyricsMode
    persist()
    applyAccessibility()
  }

  // Apply immediately on store initialization
  applyAccessibility()

  // Also keep DOM and localStorage synced if state is mutated directly
  watch([fontScale, motion, highContrast, lyricsMode], () => {
    persist()
    applyAccessibility()
  })

  return {
    applyAccessibility,
    fontScale,
    highContrast,
    lyricsMode,
    motion,
    resetAccessibility,
    setFontScale,
    setHighContrast,
    setLyricsMode,
    setMotion,
  }
})

function isFontScale(value: unknown): value is FontScale {
  return typeof value === 'string' && FONT_SCALES.includes(value as FontScale)
}

function isLyricsMode(value: unknown): value is LyricsMode {
  return typeof value === 'string' && LYRICS_MODES.includes(value as LyricsMode)
}

function isMotionPreference(value: unknown): value is MotionPreference {
  return typeof value === 'string' && MOTION_PREFERENCES.includes(value as MotionPreference)
}

function loadSavedPreferences(): AccessibilityPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PREFERENCES }
    const parsed = JSON.parse(raw) as Partial<Record<keyof AccessibilityPreferences, unknown>>
    return {
      fontScale: isFontScale(parsed?.fontScale)
        ? parsed.fontScale
        : DEFAULT_PREFERENCES.fontScale,
      highContrast:
        typeof parsed?.highContrast === 'boolean'
          ? parsed.highContrast
          : DEFAULT_PREFERENCES.highContrast,
      lyricsMode: isLyricsMode(parsed?.lyricsMode)
        ? parsed.lyricsMode
        : DEFAULT_PREFERENCES.lyricsMode,
      motion: isMotionPreference(parsed?.motion) ? parsed.motion : DEFAULT_PREFERENCES.motion,
    }
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

function savePreferences(prefs: AccessibilityPreferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // localStorage not available
  }
}
