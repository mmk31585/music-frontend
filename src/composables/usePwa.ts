import { useRegisterSW } from 'virtual:pwa-register/vue'
import { computed, ref, watch } from 'vue'

import { usePlayerStore } from '@/stores/player'

import { useOnlineStatus } from './useOnlineStatus'

export type InstallState = 'INSTALLABLE' | 'INSTALLED' | 'MANUAL_INSTALL' | 'UNAVAILABLE'

export interface PlaybackRestoreState {
  isPlaying: boolean
  positionMs: number
  repeatMode: string
  shuffle: boolean
  trackId: string
  updatedAt: number
  volume: number
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const INSTALL_DISMISSED_KEY = 'pwa-install-dismissed'
const IOS_DISMISSED_KEY = 'pwa-ios-dismissed'
const PLAYBACK_RESTORE_KEY = 'muse_playback_restore_v1'
const LAST_RELOAD_KEY = 'muse_pwa_last_reload_at'
const RELOAD_COOLDOWN_MS = 15 * 1000
const RELOAD_FALLBACK_MS = 2500
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000
const SW_CHECK_INTERVAL_MS = 15 * 60 * 1000
const AUTO_UPDATE_DELAY_MS = 1400

// ── Shared module-level singleton state (prevents duplicate SW/install listeners) ──
let initialized = false
let deferredPrompt: BeforeInstallPromptEvent | null = null
let swRegistration: ServiceWorkerRegistration | undefined
let playbackWatcherRegistered = false

const isInstallable = ref(false)
const isInstalled = ref(false)
const isIOS = ref(false)
const showIOSInstructions = ref(false)
const installDismissed = ref(false)
const iosDismissed = ref(false)
const updateDismissed = ref(false)
const isApplyingUpdate = ref(false)
const deferredUntilPause = ref(false)

let swInstance: null | ReturnType<typeof useRegisterSW> = null

export function usePwa() {
  ensureInitialized()

  const { isOnline } = useOnlineStatus()
  const player = usePlayerStore()

  const needRefresh = swInstance ? swInstance.needRefresh : ref(false)
  const offlineReady = swInstance ? swInstance.offlineReady : ref(false)

  // Register global watchers: auto-apply updates immediately when idle,
  // or automatically defer until playback pauses/stops so audio is never cut off.
  if (!playbackWatcherRegistered) {
    playbackWatcherRegistered = true

    watch(
      needRefresh,
      (ready) => {
        if (!ready || isApplyingUpdate.value) return
        if (player.isPlaying) {
          deferredUntilPause.value = true
          return
        }
        window.setTimeout(() => {
          if (needRefresh.value && !isApplyingUpdate.value && !player.isPlaying) {
            void applyUpdate({ force: true })
          } else if (needRefresh.value && player.isPlaying) {
            deferredUntilPause.value = true
          }
        }, AUTO_UPDATE_DELAY_MS)
      },
      { immediate: true },
    )

    watch(
      () => player.isPlaying,
      (playing) => {
        if (!playing && deferredUntilPause.value && needRefresh.value && !isApplyingUpdate.value) {
          void applyUpdate({ force: true })
        }
      },
    )
  }

  const installState = computed<InstallState>(() => {
    if (isInstalled.value) return 'INSTALLED'
    if (isInstallable.value) return 'INSTALLABLE'
    if (isIOS.value) return 'MANUAL_INSTALL'
    return 'UNAVAILABLE'
  })

  const showInstallBanner = computed(
    () => !isInstalled.value && isInstallable.value && !installDismissed.value,
  )

  const showIOSBanner = computed(
    () => !isInstalled.value && showIOSInstructions.value && !iosDismissed.value,
  )

  const hasUpdate = computed(() => Boolean(needRefresh.value) && !updateDismissed.value)

  function init() {
    ensureInitialized()
  }

  async function promptInstall(): Promise<boolean> {
    if (!deferredPrompt) return false
    const prompt = deferredPrompt
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    deferredPrompt = null
    if (outcome === 'accepted') {
      isInstallable.value = false
      isInstalled.value = true
      return true
    }
    return false
  }

  function dismissInstall() {
    installDismissed.value = true
    isInstallable.value = false
    deferredPrompt = null
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()))
    } catch {}
  }

  function dismissIOSInstructions() {
    iosDismissed.value = true
    showIOSInstructions.value = false
    try {
      localStorage.setItem(IOS_DISMISSED_KEY, String(Date.now()))
    } catch {}
  }

  function dismissUpdate() {
    updateDismissed.value = true
  }

  async function applyUpdate(options?: { force?: boolean }) {
    if (!swInstance || !needRefresh.value || isApplyingUpdate.value) return

    // Playback protection: defer reload until pause unless the user explicitly forces it.
    if (!options?.force && player.isPlaying) {
      deferredUntilPause.value = true
      return
    }

    // Anti-loop guard: avoid spinning/reloading repeatedly if SW reports needRefresh right after reload.
    try {
      const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_KEY) || 0)
      if (Number.isFinite(lastReload) && lastReload > 0 && Date.now() - lastReload < RELOAD_COOLDOWN_MS) {
        isApplyingUpdate.value = false
        deferredUntilPause.value = false
        needRefresh.value = false
        updateDismissed.value = true
        return
      }
    } catch {
      // Ignore storage errors
    }

    isApplyingUpdate.value = true
    deferredUntilPause.value = false
    savePlaybackRestoreState()

    try {
      sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()))
    } catch {
      // Ignore storage errors
    }

    // If waiting SW doesn't emit controllerchange, updateServiceWorker(true) can resolve
    // without reloading, leaving the toast stuck on "در حال اعمال نسخه جدید…".
    const fallbackTimer = window.setTimeout(() => {
      if (!isApplyingUpdate.value) return
      if (navigator.onLine) {
        window.location.reload()
      } else {
        isApplyingUpdate.value = false
        deferredUntilPause.value = true
      }
    }, RELOAD_FALLBACK_MS)

    try {
      await swInstance.updateServiceWorker(true)
    } catch (err) {
      window.clearTimeout(fallbackTimer)
      isApplyingUpdate.value = false
      console.error('SW update failed:', err)
    }
  }

  function updateApp() {
    void applyUpdate({ force: false })
  }

  return {
    applyUpdate,
    deferredUntilPause,
    dismissInstall,
    dismissIOSInstructions,
    dismissUpdate,
    hasUpdate,
    init,
    installState,
    isApplyingUpdate,
    isInstallable,
    isInstalled,
    isIOS,
    isOnline,
    needRefresh,
    offlineReady,
    promptInstall,
    showInstallBanner,
    showIOSBanner,
    showIOSInstructions,
    updateApp,
  }
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as Window & { MSStream?: unknown }).MSStream
  )
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  )
}

function ensureInitialized() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  isIOS.value = detectIOS()
  isInstalled.value = detectStandalone()
  installDismissed.value = isWithinCooldown(INSTALL_DISMISSED_KEY)
  iosDismissed.value = isWithinCooldown(IOS_DISMISSED_KEY)

  if (isIOS.value && !isInstalled.value) {
    showIOSInstructions.value = true
  }

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  window.addEventListener('appinstalled', handleAppInstalled)
  window.addEventListener('focus', handleWindowFocus)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  swInstance = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      swRegistration = registration
      if (registration) {
        setInterval(() => {
          registration.update().catch(() => {})
        }, SW_CHECK_INTERVAL_MS)
      }
    },
    onRegisterError(error) {
      console.error('SW registration failed:', error)
    },
  })
}

function handleAppInstalled() {
  isInstallable.value = false
  isInstalled.value = true
  showIOSInstructions.value = false
  deferredPrompt = null
}

function handleBeforeInstallPrompt(event: Event) {
  event.preventDefault()
  deferredPrompt = event as BeforeInstallPromptEvent
  if (!isInstalled.value) {
    isInstallable.value = true
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && swRegistration) {
    swRegistration.update().catch(() => {})
  }
}

function handleWindowFocus() {
  if (swRegistration) {
    swRegistration.update().catch(() => {})
  }
}

function isWithinCooldown(storageKey: string): boolean {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return false
    const elapsed = Date.now() - Number(raw)
    return Number.isFinite(elapsed) && elapsed < DISMISS_COOLDOWN_MS
  } catch {
    return false
  }
}

function savePlaybackRestoreState() {
  try {
    const player = usePlayerStore()
    if (!player.currentTrack?.id) return
    const state: PlaybackRestoreState = {
      isPlaying: player.isPlaying,
      positionMs: Math.round((player.currentTime || 0) * 1000),
      repeatMode: player.repeatMode,
      shuffle: player.shuffleMode !== 'off',
      trackId: player.currentTrack.id,
      updatedAt: Date.now(),
      volume: player.volume,
    }
    sessionStorage.setItem(PLAYBACK_RESTORE_KEY, JSON.stringify(state))
  } catch {
    // Non-blocking: ignore storage failures
  }
}
