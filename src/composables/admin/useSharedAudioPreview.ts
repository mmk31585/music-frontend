import { computed, readonly, ref } from 'vue'

type StopCallback = () => void

const stoppers = new Map<string, StopCallback>()
const activeOwnerId = ref<null | string>(null)

// Single shared HTMLAudioElement for lightweight inline queue/list previews
let sharedAudio: HTMLAudioElement | null = null
let sharedRafId = 0

const previewId = ref<null | string>(null)
const previewTitle = ref('')
const previewSubtitle = ref('')
const previewSrc = ref<null | string>(null)
const previewPlaying = ref(false)
const previewLoading = ref(false)
const previewCurrentTime = ref(0)
const previewDuration = ref(0)
const previewError = ref<null | string>(null)

const SHARED_PLAYER_OWNER = '__shared_inline_preview__'

function cancelSharedRaf() {
  if (sharedRafId) {
    cancelAnimationFrame(sharedRafId)
    sharedRafId = 0
  }
}

function tickSharedTime() {
  if (!sharedAudio) return
  previewCurrentTime.value = sharedAudio.currentTime
  if (previewPlaying.value) {
    sharedRafId = requestAnimationFrame(tickSharedTime)
  }
}

function ensureSharedAudio(): HTMLAudioElement {
  if (sharedAudio) return sharedAudio

  const audio = new Audio()
  audio.preload = 'metadata'

  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) {
      previewDuration.value = audio.duration
    }
  })

  audio.addEventListener('canplay', () => {
    previewLoading.value = false
    previewError.value = null
  })

  audio.addEventListener('waiting', () => {
    if (previewPlaying.value) previewLoading.value = true
  })

  audio.addEventListener('play', () => {
    previewPlaying.value = true
    previewLoading.value = false
    previewError.value = null
    notifyPreviewStarted(SHARED_PLAYER_OWNER)
    cancelSharedRaf()
    sharedRafId = requestAnimationFrame(tickSharedTime)
  })

  audio.addEventListener('pause', () => {
    previewPlaying.value = false
    previewLoading.value = false
    cancelSharedRaf()
  })

  audio.addEventListener('ended', () => {
    previewPlaying.value = false
    previewLoading.value = false
    previewCurrentTime.value = 0
    cancelSharedRaf()
  })

  audio.addEventListener('error', () => {
    previewPlaying.value = false
    previewLoading.value = false
    cancelSharedRaf()
    previewError.value = 'پخش این فایل صوتی ممکن نیست یا فرمت آن پشتیبانی نمی‌شود.'
  })

  sharedAudio = audio
  return audio
}

/** Register a pause/stop callback for an audio preview instance so only one plays at a time. */
export function registerPreviewStopper(ownerId: string, stopFn: StopCallback): () => void {
  stoppers.set(ownerId, stopFn)
  return () => {
    stoppers.delete(ownerId)
    if (activeOwnerId.value === ownerId) {
      activeOwnerId.value = null
    }
  }
}

/** Pause every other registered preview owner before or when `ownerId` begins playing. */
export function notifyPreviewStarted(ownerId: string): void {
  activeOwnerId.value = ownerId
  for (const [id, stopFn] of stoppers) {
    if (id !== ownerId) {
      stopFn()
    }
  }
}

export function notifyPreviewStopped(ownerId: string): void {
  if (activeOwnerId.value === ownerId) {
    activeOwnerId.value = null
  }
}

export function stopSharedInlinePreview(): void {
  cancelSharedRaf()
  if (sharedAudio) {
    sharedAudio.pause()
    sharedAudio.removeAttribute('src')
    sharedAudio.load()
  }
  previewPlaying.value = false
  previewLoading.value = false
  previewCurrentTime.value = 0
  previewDuration.value = 0
  previewError.value = null
  previewSrc.value = null
  previewId.value = null
  previewTitle.value = ''
  previewSubtitle.value = ''
  notifyPreviewStopped(SHARED_PLAYER_OWNER)
}

registerPreviewStopper(SHARED_PLAYER_OWNER, () => {
  if (sharedAudio && !sharedAudio.paused) {
    sharedAudio.pause()
  }
  previewPlaying.value = false
  previewLoading.value = false
  cancelSharedRaf()
})

export function useSharedAudioPreview() {
  const hasActivePreview = computed(() => Boolean(previewId.value && previewSrc.value))

  function isItemActive(id: string): boolean {
    return previewId.value === id
  }

  function isItemPlaying(id: string): boolean {
    return previewId.value === id && previewPlaying.value
  }

  function isItemLoading(id: string): boolean {
    return previewId.value === id && previewLoading.value
  }

  async function togglePreview(options: {
    id: string
    src: string
    subtitle?: string
    title: string
  }): Promise<void> {
    const audio = ensureSharedAudio()

    if (previewId.value === options.id && previewSrc.value === options.src) {
      if (previewPlaying.value) {
        audio.pause()
      } else {
        previewError.value = null
        previewLoading.value = true
        notifyPreviewStarted(SHARED_PLAYER_OWNER)
        try {
          await audio.play()
        } catch {
          previewPlaying.value = false
          previewLoading.value = false
          previewError.value = 'پخش این فایل صوتی ممکن نیست یا فرمت آن پشتیبانی نمی‌شود.'
        }
      }
      return
    }

    notifyPreviewStarted(SHARED_PLAYER_OWNER)
    cancelSharedRaf()
    audio.pause()

    previewId.value = options.id
    previewTitle.value = options.title
    previewSubtitle.value = options.subtitle ?? ''
    previewSrc.value = options.src
    previewCurrentTime.value = 0
    previewDuration.value = 0
    previewError.value = null
    previewLoading.value = true

    audio.src = options.src
    audio.load()

    try {
      await audio.play()
    } catch {
      previewPlaying.value = false
      previewLoading.value = false
      previewError.value = 'پخش این فایل صوتی ممکن نیست یا فرمت آن پشتیبانی نمی‌شود.'
    }
  }

  function seekToRatio(ratio: number): void {
    if (!sharedAudio || !previewDuration.value) return
    const clamped = Math.max(0, Math.min(1, ratio))
    sharedAudio.currentTime = clamped * previewDuration.value
    previewCurrentTime.value = sharedAudio.currentTime
  }

  function skipSeconds(delta: number): void {
    if (!sharedAudio || !previewDuration.value) return
    sharedAudio.currentTime = Math.max(0, Math.min(sharedAudio.currentTime + delta, previewDuration.value))
    previewCurrentTime.value = sharedAudio.currentTime
  }

  function stopIfMatches(id: string): void {
    if (previewId.value === id) {
      stopSharedInlinePreview()
    }
  }

  return {
    activeOwnerId: readonly(activeOwnerId),
    currentTime: readonly(previewCurrentTime),
    duration: readonly(previewDuration),
    error: readonly(previewError),
    hasActivePreview,
    isItemActive,
    isItemLoading,
    isItemPlaying,
    loading: readonly(previewLoading),
    playing: readonly(previewPlaying),
    previewId: readonly(previewId),
    previewSrc: readonly(previewSrc),
    previewSubtitle: readonly(previewSubtitle),
    previewTitle: readonly(previewTitle),
    seekToRatio,
    skipSeconds,
    stop: stopSharedInlinePreview,
    stopIfMatches,
    togglePreview,
  }
}
