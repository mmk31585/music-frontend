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

  preload(url: string) {
    if (!url || this.currentUrl === url) return

    this.cancel()

    this.currentUrl = url
    this.preloadAudio = new Audio()
    this.preloadAudio.preload = 'metadata'
    this.preloadAudio.src = url
    this.preloadAudio.load()
  }
}

export const preloadManager = new PreloadManager()
