function shouldAggressivePreload(): boolean {
  if (typeof navigator === 'undefined') return true
  const conn = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean }
    }
  ).connection
  if (!conn) return true
  if (conn.saveData) return false
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return false
  return true
}

export class PreloadManager {
  private currentUrl: null | string = null
  private preloadAudio: HTMLAudioElement | null = null

  cancel() {
    if (!this.preloadAudio) return

    this.preloadAudio.pause()
    this.preloadAudio.removeAttribute('src')
    this.preloadAudio.load()

    this.preloadAudio = null
    this.currentUrl = null
  }

  preload(url: string, useCors = false) {
    if (!url || this.currentUrl === url) return

    this.cancel()

    this.currentUrl = url
    this.preloadAudio = new Audio()
    // Match AudioEngine's crossOrigin mode so the browser reuses the same HTTP cache/connection pool
    if (useCors) {
      this.preloadAudio.crossOrigin = 'anonymous'
    }
    this.preloadAudio.preload = shouldAggressivePreload() ? 'auto' : 'metadata'
    this.preloadAudio.src = url
    // Setting `src` triggers loading automatically per HTML spec
  }
}

export const preloadManager = new PreloadManager()
