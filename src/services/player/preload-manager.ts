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

const MAX_PRELOAD_SLOTS = 2

export class PreloadManager {
  private readonly slots = new Map<string, HTMLAudioElement>()

  cancel() {
    for (const audio of this.slots.values()) {
      this.disposeElement(audio)
    }
    this.slots.clear()
  }

  has(url: string): boolean {
    return this.slots.has(url)
  }

  preload(url: string, useCors = false) {
    if (!url) return

    // Already warm in ring: refresh recency and keep the buffered connection alive.
    const existing = this.slots.get(url)
    if (existing) {
      this.slots.delete(url)
      this.slots.set(url, existing)
      return
    }

    // Evict oldest slot(s) when ring is full so memory stays bounded.
    while (this.slots.size >= MAX_PRELOAD_SLOTS) {
      const oldestKey = this.slots.keys().next().value
      if (oldestKey === undefined) break
      const oldestEl = this.slots.get(oldestKey)
      this.slots.delete(oldestKey)
      if (oldestEl) this.disposeElement(oldestEl)
    }

    const audio = new Audio()
    // Match AudioEngine's crossOrigin mode so the browser reuses the same HTTP cache/connection pool
    if (useCors) {
      audio.crossOrigin = 'anonymous'
    }
    audio.preload = shouldAggressivePreload() ? 'auto' : 'metadata'
    audio.src = url
    // Setting `src` triggers loading automatically per HTML spec
    this.slots.set(url, audio)
  }

  private disposeElement(audio: HTMLAudioElement) {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
}

export const preloadManager = new PreloadManager()
