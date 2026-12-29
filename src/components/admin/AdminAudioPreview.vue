<template>
  <div class="border-border-subtle bg-surface-2 rounded-xl border p-3" dir="ltr">
    <div class="flex items-center gap-3">
      <Button
        :icon="loading ? 'pi pi-spin pi-spinner' : playing ? 'pi pi-pause' : 'pi pi-play'"
        :severity="playing ? 'secondary' : 'primary'"
        :disabled="!src"
        rounded
        size="small"
        class="min-h-11! min-w-11! shrink-0"
        :aria-label="playing ? 'توقف پیش‌نمایش' : 'پخش پیش‌نمایش'"
        @click="toggle"
      />
      <div class="flex-1">
        <div
          ref="seekBar"
          class="bg-surface-active relative h-2 cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
          role="slider"
          aria-label="نوار زمان پیش‌نمایش صدا"
          :aria-valuemin="0"
          :aria-valuemax="duration"
          :aria-valuenow="currentTime"
          tabindex="0"
          @click="seek"
          @keydown.left.prevent="skip(-5)"
          @keydown.right.prevent="skip(5)"
        >
          <div
            class="bg-accent absolute inset-y-0 inset-s-0 h-full rounded-full transition-[width] duration-150 motion-reduce:transition-none"
            :style="{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }"
          />
        </div>
      </div>
      <span class="text-secondary w-20 text-end text-[11px] tabular-nums">
        {{ formatTime(currentTime) }} / {{ formatTime(duration) }}
      </span>
    </div>
    <p v-if="errorMsg" dir="rtl" class="text-danger mt-2 text-xs leading-relaxed">
      {{ errorMsg }}
    </p>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { onMounted, onUnmounted, ref, watch } from 'vue'

import {
  notifyPreviewStarted,
  notifyPreviewStopped,
  registerPreviewStopper,
} from '@/composables/admin/useSharedAudioPreview'

const props = defineProps<{
  src: null | string
}>()

const emit = defineEmits<{
  loaded: [duration: number]
  playstate: [playing: boolean]
  timeupdate: [currentTime: number]
}>()

const previewOwnerId = `admin-audio-preview-${Math.random().toString(36).slice(2, 10)}`
let unregisterStopper: (() => void) | null = null

/** Exposed for external seek control (e.g. synced lyrics) */
function setCurrentTime(seconds: number) {
  if (!Number.isFinite(seconds)) return
  audio.currentTime = Math.max(0, seconds)
  currentTime.value = audio.currentTime
}

defineExpose({ setCurrentTime })

const audio = new Audio()
audio.preload = 'metadata'

const playing = ref(false)
const loading = ref(false)
const errorMsg = ref<null | string>(null)
const currentTime = ref(0)
const duration = ref(0)
const seekBar = ref<HTMLElement | null>(null)
let animFrameId = 0

watch(
  () => props.src,
  (url) => {
    cancelAnimationFrame(animFrameId)
    errorMsg.value = null
    loading.value = false
    playing.value = false
    currentTime.value = 0
    duration.value = 0
    if (url) {
      audio.src = url
      audio.load()
    } else {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  },
  { immediate: true },
)

function formatTime(seconds: number): string {
  if (!seconds || !Number.isFinite(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function onAudioCanPlay() {
  loading.value = false
  errorMsg.value = null
}

function onAudioEnded() {
  playing.value = false
  loading.value = false
  currentTime.value = 0
  cancelAnimationFrame(animFrameId)
  notifyPreviewStopped(previewOwnerId)
  emit('playstate', false)
  emit('timeupdate', 0)
}

function onAudioError() {
  playing.value = false
  loading.value = false
  cancelAnimationFrame(animFrameId)
  notifyPreviewStopped(previewOwnerId)
  errorMsg.value = 'پخش این فایل صوتی ممکن نیست یا فرمت آن پشتیبانی نمی‌شود.'
  emit('playstate', false)
}

function onAudioLoaded() {
  if (Number.isFinite(audio.duration)) {
    duration.value = audio.duration
    emit('loaded', audio.duration)
  }
}

function onAudioPause() {
  playing.value = false
  loading.value = false
  notifyPreviewStopped(previewOwnerId)
  emit('playstate', false)
  cancelAnimationFrame(animFrameId)
}

function onAudioPlay() {
  playing.value = true
  loading.value = false
  errorMsg.value = null
  notifyPreviewStarted(previewOwnerId)
  emit('playstate', true)
  cancelAnimationFrame(animFrameId)
  animFrameId = requestAnimationFrame(onAudioTime)
}

function onAudioTime() {
  currentTime.value = audio.currentTime
  emit('timeupdate', audio.currentTime)
  if (playing.value) {
    animFrameId = requestAnimationFrame(onAudioTime)
  }
}

function onAudioWaiting() {
  if (playing.value) loading.value = true
}

function seek(e: MouseEvent) {
  const bar = seekBar.value
  if (!bar || !duration.value) return
  const rect = bar.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  audio.currentTime = ratio * duration.value
  currentTime.value = audio.currentTime
}

function skip(seconds: number) {
  if (!duration.value) return
  audio.currentTime = Math.max(0, Math.min(audio.currentTime + seconds, duration.value))
  currentTime.value = audio.currentTime
}

function toggle() {
  if (!props.src) return
  if (playing.value) {
    audio.pause()
  } else {
    errorMsg.value = null
    loading.value = true
    void audio.play().catch(() => {
      playing.value = false
      loading.value = false
      errorMsg.value = 'پخش این فایل صوتی ممکن نیست یا فرمت آن پشتیبانی نمی‌شود.'
    })
  }
}

onMounted(() => {
  unregisterStopper = registerPreviewStopper(previewOwnerId, () => {
    if (!audio.paused) {
      audio.pause()
    }
  })
  audio.addEventListener('loadedmetadata', onAudioLoaded)
  audio.addEventListener('canplay', onAudioCanPlay)
  audio.addEventListener('waiting', onAudioWaiting)
  audio.addEventListener('play', onAudioPlay)
  audio.addEventListener('pause', onAudioPause)
  audio.addEventListener('ended', onAudioEnded)
  audio.addEventListener('error', onAudioError)
})

onUnmounted(() => {
  unregisterStopper?.()
  unregisterStopper = null
  notifyPreviewStopped(previewOwnerId)
  cancelAnimationFrame(animFrameId)
  audio.removeEventListener('loadedmetadata', onAudioLoaded)
  audio.removeEventListener('canplay', onAudioCanPlay)
  audio.removeEventListener('waiting', onAudioWaiting)
  audio.removeEventListener('play', onAudioPlay)
  audio.removeEventListener('pause', onAudioPause)
  audio.removeEventListener('ended', onAudioEnded)
  audio.removeEventListener('error', onAudioError)
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
})
</script>
