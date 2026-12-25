export interface PresetAvatar {
  accent: string
  id: string
  name: string
  subtitle: string
  url: string
}

export const PRESET_AVATARS: readonly PresetAvatar[] = [
  {
    accent: '#a78bfa',
    id: 'nava',
    name: 'نوا',
    subtitle: 'شب‌شنو',
    url: '/assets/avatars/muse_avatar_01_headphones_lavender.png',
  },
  {
    accent: '#fb7185',
    id: 'ava',
    name: 'آوا',
    subtitle: 'ریتم‌ساز',
    url: '/assets/avatars/muse_avatar_02_sunglasses_coral.png',
  },
  {
    accent: '#2dd4bf',
    id: 'soroush',
    name: 'سروش',
    subtitle: 'موجِ آرام',
    url: '/assets/avatars/muse_avatar_03_earbuds_mint.png',
  },
  {
    accent: '#fbbf24',
    id: 'taraneh',
    name: 'ترانه',
    subtitle: 'دلنشین',
    url: '/assets/avatars/muse_avatar_04_bun_glasses_peach.png',
  },
  {
    accent: '#38bdf8',
    id: 'kian',
    name: 'کیان',
    subtitle: 'بیت‌باز',
    url: '/assets/avatars/muse_avatar_05_beanie_sky.png',
  },
] as const

export const DEFAULT_AVATAR_URL = PRESET_AVATARS[0]!.url

export function findPresetAvatar(url?: null | string): PresetAvatar | undefined {
  if (!url) return undefined
  return PRESET_AVATARS.find((a) => a.url === url)
}
