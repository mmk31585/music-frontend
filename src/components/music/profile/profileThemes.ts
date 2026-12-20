export type ProfileThemeId =
  | 'cosmic-violet'
  | 'deep-indigo'
  | 'emerald'
  | 'neon-rose'
  | 'ocean-teal'
  | 'warm-gold'

export interface ProfileThemePreset {
  accent: string
  aurora: string
  description: string
  id: ProfileThemeId
  label: string
  pageGlow: string
  secondary: string
  swatch: string
}

export const DEFAULT_PROFILE_THEME: ProfileThemeId = 'emerald'

export const PROFILE_THEMES: ProfileThemePreset[] = [
  {
    accent: '#10b981',
    aurora:
      'radial-gradient(ellipse 72% 105% at 86% 0%, rgba(16, 185, 129, 0.24), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(139, 92, 246, 0.14), transparent 65%)',
    description: 'آرام و امضادار',
    id: 'emerald',
    label: 'زمردی',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(16, 185, 129, 0.12), transparent 68%)',
    secondary: '#8b5cf6',
    swatch: 'linear-gradient(135deg, #064e3b 0%, #10b981 55%, #34d399 100%)',
  },
  {
    accent: '#a78bfa',
    aurora:
      'radial-gradient(ellipse 72% 105% at 84% 0%, rgba(139, 92, 246, 0.3), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(236, 72, 153, 0.18), transparent 65%)',
    description: 'رویایی و عمیق',
    id: 'cosmic-violet',
    label: 'بنفش کیهانی',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(139, 92, 246, 0.14), transparent 68%)',
    secondary: '#ec4899',
    swatch: 'linear-gradient(135deg, #2e1065 0%, #7c3aed 55%, #ec4899 100%)',
  },
  {
    accent: '#fbbf24',
    aurora:
      'radial-gradient(ellipse 72% 105% at 86% 0%, rgba(245, 158, 11, 0.25), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(234, 88, 12, 0.16), transparent 65%)',
    description: 'لوکس و گرم',
    id: 'warm-gold',
    label: 'طلایی گرم',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(245, 158, 11, 0.12), transparent 68%)',
    secondary: '#ea580c',
    swatch: 'linear-gradient(135deg, #451a03 0%, #d97706 55%, #fbbf24 100%)',
  },
  {
    accent: '#818cf8',
    aurora:
      'radial-gradient(ellipse 72% 105% at 86% 0%, rgba(99, 102, 241, 0.28), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(14, 165, 233, 0.18), transparent 65%)',
    description: 'شبانه و متین',
    id: 'deep-indigo',
    label: 'نیلی عمیق',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(99, 102, 241, 0.14), transparent 68%)',
    secondary: '#0ea5e9',
    swatch: 'linear-gradient(135deg, #1e1b4b 0%, #4f46e5 55%, #0ea5e9 100%)',
  },
  {
    accent: '#fb7185',
    aurora:
      'radial-gradient(ellipse 72% 105% at 86% 0%, rgba(244, 63, 94, 0.26), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(168, 85, 247, 0.18), transparent 65%)',
    description: 'پرانرژی و جسور',
    id: 'neon-rose',
    label: 'رز نئون',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(244, 63, 94, 0.13), transparent 68%)',
    secondary: '#a855f7',
    swatch: 'linear-gradient(135deg, #4c0519 0%, #e11d48 55%, #a855f7 100%)',
  },
  {
    accent: '#2dd4bf',
    aurora:
      'radial-gradient(ellipse 72% 105% at 86% 0%, rgba(20, 184, 166, 0.24), transparent 60%), radial-gradient(ellipse 58% 88% at 14% 100%, rgba(59, 130, 246, 0.18), transparent 65%)',
    description: 'خنک و اقیانوسی',
    id: 'ocean-teal',
    label: 'فیروزه‌ای شب',
    pageGlow:
      'radial-gradient(ellipse 65% 48% at 75% 0%, rgba(20, 184, 166, 0.12), transparent 68%)',
    secondary: '#3b82f6',
    swatch: 'linear-gradient(135deg, #042f2e 0%, #0d9488 55%, #3b82f6 100%)',
  },
]

const THEME_MAP = new Map<string, ProfileThemePreset>(PROFILE_THEMES.map((t) => [t.id, t]))

export function isProfileThemeId(value: unknown): value is ProfileThemeId {
  return typeof value === 'string' && THEME_MAP.has(value)
}

export function resolveProfileTheme(id?: null | string): ProfileThemePreset {
  if (id && THEME_MAP.has(id)) {
    return THEME_MAP.get(id)!
  }
  return PROFILE_THEMES[0]!
}
