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

// Direct fallback download URLs (GitHub's `/releases/latest/download/` always resolves to the newest release)
const FALLBACK_ANDROID_APK =
  'https://github.com/mmk31585/android-music/releases/latest/download/MUSE-android.apk'
const FALLBACK_WINDOWS_EXE =
  'https://github.com/mmk31585/music-frontend/releases/latest/download/MUSE_1.0.0_x64-setup.exe'
const FALLBACK_MACOS_DMG =
  'https://github.com/mmk31585/music-frontend/releases/latest/download/MUSE_1.0.0_aarch64.dmg'
const FALLBACK_LINUX_APPIMAGE =
  'https://github.com/mmk31585/music-frontend/releases/latest/download/MUSE_1.0.0_amd64.AppImage'
const FALLBACK_IOS_IPA =
  'https://github.com/mmk31585/music-frontend/releases/latest/download/MUSE-unsigned.ipa'

const CACHE_KEY = 'muse:app_install_releases:v3'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

interface CachedReleases {
  androidApkUrl: string | null
  androidVersion: string | null
  iosIpaUrl: string | null
  iosVersion: string | null
  linuxAppImageUrl: string | null
  linuxDebUrl: string | null
  linuxVersion: string | null
  macosDmgUrl: string | null
  macosVersion: string | null
  savedAt: number
  windowsExeUrl: string | null
  windowsVersion: string | null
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

interface GitHubRelease {
  assets?: { browser_download_url: string; name: string }[]
  tag_name?: string
}

async function fetchLatestReleases(): Promise<void> {
  if (fetchInFlight) return fetchInFlight
  if (cached.value && Date.now() - cached.value.savedAt <= CACHE_TTL_MS) return

  fetchInFlight = (async () => {
    try {
      const [androidRes, desktopListRes] = await Promise.allSettled([
        fetch('https://api.github.com/repos/mmk31585/android-music/releases/latest'),
        fetch('https://api.github.com/repos/mmk31585/music-frontend/releases?per_page=10'),
      ])

      const next: CachedReleases = {
        androidApkUrl: null,
        androidVersion: null,
        iosIpaUrl: null,
        iosVersion: null,
        linuxAppImageUrl: null,
        linuxDebUrl: null,
        linuxVersion: null,
        macosDmgUrl: null,
        macosVersion: null,
        savedAt: Date.now(),
        windowsExeUrl: null,
        windowsVersion: null,
      }

      if (androidRes.status === 'fulfilled' && androidRes.value.ok) {
        const data = (await androidRes.value.json()) as GitHubRelease
        next.androidVersion = data.tag_name ?? null
        next.androidApkUrl =
          data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'))?.browser_download_url ??
          null
      }

      // Scan releases newest -> oldest so every platform always gets the newest direct download link,
      // even if a recent release omitted one platform.
      if (desktopListRes.status === 'fulfilled' && desktopListRes.value.ok) {
        const releases = (await desktopListRes.value.json()) as GitHubRelease[]
        for (const rel of Array.isArray(releases) ? releases : []) {
          const assets = rel.assets ?? []
          const tag = rel.tag_name && rel.tag_name !== 'latest' ? rel.tag_name : undefined

          if (!next.windowsExeUrl) {
            const win =
              assets.find((a) => a.name.toLowerCase().endsWith('.exe')) ??
              assets.find((a) => a.name.toLowerCase().endsWith('.msi'))
            if (win) {
              next.windowsExeUrl = win.browser_download_url
              next.windowsVersion = tag ?? null
            }
          }
          if (!next.macosDmgUrl) {
            const mac = assets.find((a) => a.name.toLowerCase().endsWith('.dmg'))
            if (mac) {
              next.macosDmgUrl = mac.browser_download_url
              next.macosVersion = tag ?? null
            }
          }
          if (!next.linuxAppImageUrl) {
            const appImg = assets.find((a) => a.name.toLowerCase().endsWith('.appimage'))
            if (appImg) {
              next.linuxAppImageUrl = appImg.browser_download_url
              next.linuxVersion = tag ?? null
            }
          }
          if (!next.linuxDebUrl) {
            const deb = assets.find((a) => a.name.toLowerCase().endsWith('.deb'))
            if (deb) {
              next.linuxDebUrl = deb.browser_download_url
              if (!next.linuxVersion) next.linuxVersion = tag ?? null
            }
          }
          if (!next.iosIpaUrl) {
            const ipa = assets.find((a) => a.name.toLowerCase().endsWith('.ipa'))
            if (ipa) {
              next.iosIpaUrl = ipa.browser_download_url
              next.iosVersion = tag ?? null
            }
          }
        }
      }

      cached.value = next
      writeCache(next)
    } catch {
      // Keep direct fallback download URLs if GitHub API is unreachable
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
          downloadUrl: rel?.androidApkUrl || FALLBACK_ANDROID_APK,
          fileLabel: 'دانلود نسخه اندروید',
          os: 'android',
          title: 'اپلیکیشن اندروید MUSE',
          version: rel?.androidVersion ?? undefined,
        }
      case 'ios':
        return {
          badge: '.ipa',
          downloadUrl: rel?.iosIpaUrl || FALLBACK_IOS_IPA,
          fileLabel: 'دانلود نسخه iOS',
          os: 'ios',
          title: 'اپلیکیشن iOS میوز',
          version: rel?.iosVersion ?? undefined,
        }
      case 'linux':
        return {
          badge: '.AppImage',
          downloadUrl: rel?.linuxAppImageUrl || rel?.linuxDebUrl || FALLBACK_LINUX_APPIMAGE,
          fileLabel: 'دانلود برای لینوکس',
          os: 'linux',
          title: 'نسخه دسکتاپ لینوکس MUSE',
          version: rel?.linuxVersion ?? undefined,
        }
      case 'macos':
        return {
          badge: '.dmg',
          downloadUrl: rel?.macosDmgUrl || FALLBACK_MACOS_DMG,
          fileLabel: 'دانلود برای مک',
          os: 'macos',
          title: 'نسخه دسکتاپ مک MUSE',
          version: rel?.macosVersion ?? undefined,
        }
      case 'windows':
        return {
          badge: '.exe',
          downloadUrl: rel?.windowsExeUrl || FALLBACK_WINDOWS_EXE,
          fileLabel: 'دانلود برای ویندوز',
          os: 'windows',
          title: 'نسخه دسکتاپ ویندوز MUSE',
          version: rel?.windowsVersion ?? undefined,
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
