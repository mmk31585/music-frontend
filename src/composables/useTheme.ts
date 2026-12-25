import { reactive, watch } from 'vue'

export type PrimaryColor = 'amber' | 'cyan' | 'emerald' | 'indigo' | 'rose' | 'turquoise' | 'violet'
export type SurfaceColor = 'graphite' | 'midnight' | 'stone' | 'warm'
export type ThemeMode = 'dark' | 'light' | 'system'

export interface ThemeState {
  mode: ThemeMode
  primary: PrimaryColor
  surface: SurfaceColor
}

type ShadeScale = Record<string, string>

const STORAGE_KEY = 'muse-theme'
const THEME_MODES: readonly ThemeMode[] = ['dark', 'light', 'system']

export const DEFAULT_THEME: Readonly<ThemeState> = {
  mode: 'dark',
  primary: 'turquoise',
  surface: 'graphite',
}

function createScale(
  shades: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ],
): ShadeScale {
  const keys = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']
  return Object.fromEntries(keys.map((key, i) => [key, shades[i]!]))
}

function createSurfaceScale(
  shades: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ],
): ShadeScale {
  const keys = [
    '0',
    '50',
    '100',
    '200',
    '300',
    '400',
    '500',
    '600',
    '700',
    '800',
    '900',
    '950',
  ]
  return Object.fromEntries(keys.map((key, i) => [key, shades[i]!]))
}

const primaryPalettes: Record<string, ShadeScale> = {
  amber: createScale([
    '#fffbeb',
    '#fef3c7',
    '#fde68a',
    '#fcd34d',
    '#fbbf24',
    '#f59e0b',
    '#d97706',
    '#b45309',
    '#92400e',
    '#78350f',
    '#451a03',
  ]),
  cyan: createScale([
    '#ecfeff',
    '#cffafe',
    '#a5f3fc',
    '#67e8f9',
    '#22d3ee',
    '#06b6d4',
    '#0891b2',
    '#0e7490',
    '#155e75',
    '#164e63',
    '#083344',
  ]),
  emerald: createScale([
    '#ecfdf5',
    '#d1fae5',
    '#a7f3d0',
    '#6ee7b7',
    '#34d399',
    '#1db954',
    '#16a34a',
    '#15803d',
    '#166534',
    '#14532d',
    '#052e16',
  ]),
  indigo: createScale([
    '#eef2ff',
    '#e0e7ff',
    '#c7d2fe',
    '#a5b4fc',
    '#818cf8',
    '#6366f1',
    '#4f46e5',
    '#4338ca',
    '#3730a3',
    '#312e81',
    '#1e1b4b',
  ]),
  rose: createScale([
    '#fff1f2',
    '#ffe4e6',
    '#fecdd3',
    '#fda4af',
    '#fb7185',
    '#f43f5e',
    '#e11d48',
    '#be123c',
    '#9f1239',
    '#881337',
    '#4c0519',
  ]),
  turquoise: createScale([
    '#ecfeff',
    '#f0fdfa',
    '#ccfbf1',
    '#99f6e4',
    '#5eead4',
    '#2dd4bf',
    '#14b8a6',
    '#0d9488',
    '#0f766e',
    '#134e4a',
    '#042f2e',
  ]),
  violet: createScale([
    '#f5f3ff',
    '#ede9fe',
    '#ddd6fe',
    '#c4b5fd',
    '#a78bfa',
    '#8b5cf6',
    '#7c3aed',
    '#6d28d9',
    '#5b21b6',
    '#4c1d95',
    '#2e1065',
  ]),
}

const surfacePalettes: Record<SurfaceColor, ShadeScale> = {
  graphite: createSurfaceScale([
    '#ffffff',
    '#f4f4f5',
    '#e4e4e7',
    '#d4d4d8',
    '#a1a1aa',
    '#71717a',
    '#52525b',
    '#3f3f46',
    '#27272a',
    '#18181b',
    '#09090b',
    '#040406',
  ]),
  midnight: createSurfaceScale([
    '#ffffff',
    '#eff2f9',
    '#dce2f2',
    '#bcc7e4',
    '#93a3cf',
    '#687bb2',
    '#4c5d91',
    '#384570',
    '#252e4d',
    '#161c30',
    '#0d111e',
    '#070912',
  ]),
  stone: createSurfaceScale([
    '#ffffff',
    '#f5f5f4',
    '#e7e5e4',
    '#d6d3d1',
    '#a8a29e',
    '#78716c',
    '#57534e',
    '#44403c',
    '#292524',
    '#1c1917',
    '#0c0a09',
    '#050404',
  ]),
  warm: createSurfaceScale([
    '#ffffff',
    '#faf7f2',
    '#efe9de',
    '#dfd5c5',
    '#c7b79f',
    '#a89478',
    '#877459',
    '#695943',
    '#4d4131',
    '#332a20',
    '#1f1913',
    '#110d09',
  ]),
}

const ACCENT_TEXT_MAP: Record<string, string> = {
  amber: '#09090b',
  cyan: '#083344',
  emerald: '#052e16',
  indigo: '#ffffff',
  rose: '#ffffff',
  turquoise: '#042f2e',
  violet: '#ffffff',
}

function applyTheme(current: ThemeState) {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const isDark = current.mode === 'dark' || (current.mode === 'system' && prefersSystemDark())
  root.classList.toggle('app-dark', isDark)

  const primary = primaryPalettes[current.primary] ?? primaryPalettes[DEFAULT_THEME.primary]
  const surface = surfacePalettes[current.surface] ?? surfacePalettes[DEFAULT_THEME.surface]

  if (primary) {
    setCssShades(root, 'color-primary', primary)
    setCssShades(root, 'p', primary)
    const accentText = ACCENT_TEXT_MAP[current.primary] ?? (isDark ? '#000000' : '#ffffff')
    root.style.setProperty('--accent-text', accentText)
    root.style.setProperty('--c-primary', primary['500']!)
  }

  if (surface) {
    setCssShades(root, 's', surface)
    if (isDark) {
      root.style.setProperty('--c-background', surface['950']!)
      root.style.setProperty('--surface-0', surface['950']!)
      root.style.setProperty('--surface-1', surface['900']!)
      root.style.setProperty('--surface-2', surface['800']!)
      root.style.setProperty('--surface-3', surface['700']!)
      root.style.setProperty('--surface-4', surface['600']!)
      root.style.setProperty('--surface-5', surface['500']!)
      root.style.setProperty('--surface-sidebar', surface['900']!)
      root.style.setProperty('--surface-elevated', surface['800']!)
      root.style.setProperty('--surface-popover', surface['800']!)
      root.style.setProperty('--surface-dialog', surface['900']!)
    } else {
      root.style.setProperty('--c-background', surface['50']!)
      root.style.setProperty('--surface-0', surface['0']!)
      root.style.setProperty('--surface-1', surface['50']!)
      root.style.setProperty('--surface-2', surface['100']!)
      root.style.setProperty('--surface-3', surface['200']!)
      root.style.setProperty('--surface-4', surface['300']!)
      root.style.setProperty('--surface-5', surface['400']!)
      root.style.setProperty('--surface-sidebar', surface['100']!)
      root.style.setProperty('--surface-elevated', surface['0']!)
      root.style.setProperty('--surface-popover', surface['0']!)
      root.style.setProperty('--surface-dialog', surface['0']!)
    }
  }
}

function loadThemeState(): ThemeState {
  if (typeof window === 'undefined') return { ...DEFAULT_THEME }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_THEME }

    const parsed = JSON.parse(raw) as Partial<Record<keyof ThemeState, unknown>>
    const mode =
      typeof parsed.mode === 'string' && THEME_MODES.includes(parsed.mode as ThemeMode)
        ? (parsed.mode as ThemeMode)
        : DEFAULT_THEME.mode

    const primary =
      typeof parsed.primary === 'string' && parsed.primary in primaryPalettes
        ? (parsed.primary as PrimaryColor)
        : DEFAULT_THEME.primary

    const surface =
      typeof parsed.surface === 'string' && parsed.surface in surfacePalettes
        ? (parsed.surface as SurfaceColor)
        : DEFAULT_THEME.surface

    return { mode, primary, surface }
  } catch {
    return { ...DEFAULT_THEME }
  }
}

function persistThemeState(current: ThemeState) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function prefersSystemDark(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function setCssShades(el: HTMLElement, prefix: string, shades: ShadeScale) {
  for (const [shade, hex] of Object.entries(shades)) {
    el.style.setProperty(`--${prefix}-${shade}`, hex)
  }
}

const state = reactive<ThemeState>(loadThemeState())

applyTheme(state)

watch(
  state,
  (next) => {
    applyTheme(next)
    persistThemeState(next)
  },
  { deep: true },
)

if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.mode === 'system') {
      applyTheme(state)
    }
  })
}

export function useTheme() {
  function setMode(mode: ThemeMode) {
    state.mode = mode
  }

  function setPrimary(primary: PrimaryColor) {
    state.primary = primary
  }

  function setSurface(surface: SurfaceColor) {
    state.surface = surface
  }

  function toggleMode() {
    const currentIndex = THEME_MODES.indexOf(state.mode)
    state.mode = THEME_MODES[(currentIndex + 1) % THEME_MODES.length]!
  }

  function registerTheme(name: string, shades: ShadeScale) {
    primaryPalettes[name] = shades
    if (state.primary === name) {
      applyTheme(state)
    }
  }

  return {
    availablePrimaries: Object.keys(primaryPalettes) as PrimaryColor[],
    availableSurfaces: Object.keys(surfacePalettes) as SurfaceColor[],
    defaultTheme: DEFAULT_THEME,
    primaryPalettes,
    registerTheme,
    setMode,
    setPrimary,
    setSurface,
    state,
    surfacePalettes,
    toggleMode,
  }
}