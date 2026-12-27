import { computed, ref } from 'vue'

export type DetectedOS = 'android' | 'ios' | 'linux' | 'macos' | 'unknown' | 'windows'

export interface InstallOption {
  badge: string
  downloadUrl: string
  fileLabel: string
  os: DetectedOS
  title: string
  version?: string
}

const ANDROID_RELEASE_PAGE = 'https://github.com/mmk31585/android-music/releases/latest'
const DESKTOP_RELEASE_PAGE = 'https://github.com/mmk31585/music-frontend/releases/latest'
const CACHE_KEY = 'muse:app_install_releases:v1'
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

interface CachedReleases {
  androidApkUrl: string | null
  androidVersion: string | null
  desktopVersion: string | null
  iosIpaUrl: string | null
  linuxAppImageUrl: string | null
  linuxDebUrl: string | null
  macosDmgUrl: string | null
  savedAt: number
  windowsExeUrl: string | null
}

function detectOS(): DetectedOS {
  if (typeof navigator === 'undefined') return 'unknown'
  const ua = navigator.userAgent.toLowerCase()
  const platform = (navigator.platform || '').toLowerCase()

  if (/android/.test(ua)) return 'android'
  if (/iphone|ipad|ipod/.test(ua) || (platform === 'macintel' && navigator.maxTouchPoints > 1)) {
    return 'ios'
  }
  if (/win/.test(platform) || /windows/.test(ua)) return 'windows'
  if (/mac/.test(platform) || /mac os x/.test(ua)) return 'macos'
  if (/linux|x11/.test(platform) || /linux/.test(ua)) return 'linux'
  return 'unknown'
}

export function isRunningNativeApp(): boolean {
  if (typeof window === 'undefined') return false
  const win = window as unknown as Record<string, unknown>
  const cap = win.Capacitor as { isNativePlatform?: () => boolean } | undefined
  if (cap?.isNativePlatform?.()) return true
  if ('__TAURI__' in win || '__TAURI_INTERNALS__' in win) return true
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true
  return false
}

function readCache(): CachedReleases | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedReleases
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(data: CachedReleases): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage quota errors
  }
}

const cached = ref<CachedReleases | null>(typeof window !== 'undefined' ? readCache() : null)
let fetchInFlight: null | Promise<void> = null

async function fetchLatestReleases(): Promise<void> {
  if (fetchInFlight) return fetchInFlight
  if (cached.value && Date.now() - cached.value.savedAt <= CACHE_TTL_MS) return

  fetchInFlight = (async () => {
    try {
      const [androidRes, desktopRes] = await Promise.allSettled([
        fetch('https://api.github.com/repos/mmk31585/android-music/releases/latest'),
        fetch('https://api.github.com/repos/mmk31585/music-frontend/releases/latest'),
      ])

      const next: CachedReleases = {
        androidApkUrl: null,
        androidVersion: null,
        desktopVersion: null,
        iosIpaUrl: null,
        linuxAppImageUrl: null,
        linuxDebUrl: null,
        macosDmgUrl: null,
        savedAt: Date.now(),
        windowsExeUrl: null,
      }

      if (androidRes.status === 'fulfilled' && androidRes.value.ok) {
        const data = (await androidRes.value.json()) as {
          assets?: { browser_download_url: string; name: string }[]
          tag_name?: string
        }
        next.androidVersion = data.tag_name ?? null
        next.androidApkUrl =
          data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'))?.browser_download_url ??
          null
      }

      if (desktopRes.status === 'fulfilled' && desktopRes.value.ok) {
        const data = (await desktopRes.value.json()) as {
          assets?: { browser_download_url: string; name: string }[]
          tag_name?: string
        }
        next.desktopVersion = data.tag_name ?? null
        const assets = data.assets ?? []
        next.windowsExeUrl =
          assets.find((a) => a.name.toLowerCase().endsWith('.exe'))?.browser_download_url ??
          assets.find((a) => a.name.toLowerCase().endsWith('.msi'))?.browser_download_url ??
          null
        next.macosDmgUrl =
          assets.find((a) => a.name.toLowerCase().endsWith('.dmg'))?.browser_download_url ?? null
        next.linuxAppImageUrl =
          assets.find((a) => a.name.toLowerCase().endsWith('.appimage'))?.browser_download_url ??
          null
        next.linuxDebUrl =
          assets.find((a) => a.name.toLowerCase().endsWith('.deb'))?.browser_download_url ?? null
        next.iosIpaUrl =
          assets.find((a) => a.name.toLowerCase().endsWith('.ipa'))?.browser_download_url ?? null
      }

      cached.value = next
      writeCache(next)
    } catch {
      // Keep fallback URLs if GitHub API is unreachable
    } finally {
      fetchInFlight = null
    }
  })()

  return fetchInFlight
}

export function useAppInstall() {
  const os = detectOS()
  const isNative = isRunningNativeApp()

  const installOption = computed<InstallOption | null>(() => {
    const rel = cached.value
    switch (os) {
      case 'android':
        return {
          badge: '.apk',
          downloadUrl: rel?.androidApkUrl || ANDROID_RELEASE_PAGE,
          fileLabel: 'دانلود نسخه اندروید',
          os: 'android',
          title: 'اپلیکیشن اندروید MUSE',
          version: rel?.androidVersion ?? undefined,
        }
      case 'windows':
        return {
          badge: '.exe',
          downloadUrl: rel?.windowsExeUrl || DESKTOP_RELEASE_PAGE,
          fileLabel: 'دانلود برای ویندوز',
          os: 'windows',
          title: 'نسخه دسکتاپ ویندوز MUSE',
          version: rel?.desktopVersion ?? undefined,
        }
      case 'macos':
        return {
          badge: '.dmg',
          downloadUrl: rel?.macosDmgUrl || DESKTOP_RELEASE_PAGE,
          fileLabel: 'دانلود برای مک',
          os: 'macos',
          title: 'نسخه دسکتاپ مک MUSE',
          version: rel?.desktopVersion ?? undefined,
        }
      case 'linux':
        return {
          badge: rel?.linuxAppImageUrl ? '.AppImage' : rel?.linuxDebUrl ? '.deb' : 'AppImage',
          downloadUrl: rel?.linuxAppImageUrl || rel?.linuxDebUrl || DESKTOP_RELEASE_PAGE,
          fileLabel: 'دانلود برای لینوکس',
          os: 'linux',
          title: 'نسخه دسکتاپ لینوکس MUSE',
          version: rel?.desktopVersion ?? undefined,
        }
      case 'ios':
        return {
          badge: '.ipa',
          downloadUrl: rel?.iosIpaUrl || DESKTOP_RELEASE_PAGE,
          fileLabel: 'دانلود نسخه iOS',
          os: 'ios',
          title: 'اپلیکیشن iOS میوز',
          version: rel?.desktopVersion ?? undefined,
        }
      default:
        return null
    }
  })

  return {
    fetchLatestReleases,
    installOption,
    isNative,
    os,
  }
}
