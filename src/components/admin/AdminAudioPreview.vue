<template>
  <div class="border-border-subtle bg-surface-2 rounded-xl border p-3" dir="ltr">
    <div class="flex items-center gap-3">
      <Button
        :icon="playing ? 'pi pi-pause' : 'pi pi-play'"
        :severity="playing ? 'secondary' : 'primary'"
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
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{
  src: null | string
}>()

const emit = defineEmits<{
  loaded: [duration: number]
  playstate: [playing: boolean]
  timeupdate: [currentTime: number]
}>()

/** Exposed for external seek control (e.g. synced lyrics) */
function setCurrentTime(seconds: number) {
  audio.currentTime = seconds
  currentTime.value = seconds
}

defineExpose({ setCurrentTime })

const audio = new Audio()
audio.preload = 'metadata'

const playing = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const seekBar = ref<HTMLElement | null>(null)
let animFrameId = 0

watch(
  () => props.src,
  (url) => {
    if (url) {
      audio.src = url
      audio.load()
    } else {
      audio.pause()
      audio.src = ''
      audio.removeAttribute('src')
      currentTime.value = 0
      duration.value = 0
      playing.value = false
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

function onAudioEnded() {
  playing.value = false
  currentTime.value = 0
  cancelAnimationFrame(animFrameId)
  emit('playstate', false)
  emit('timeupdate', 0)
}

function onAudioLoaded() {
  duration.value = audio.duration
  emit('loaded', audio.duration)
}

function onAudioPause() {
  playing.value = false
  emit('playstate', false)
  cancelAnimationFrame(animFrameId)
}

function onAudioPlay() {
  playing.value = true
  emit('playstate', true)
  animFrameId = requestAnimationFrame(onAudioTime)
}

function onAudioTime() {
  currentTime.value = audio.currentTime
  emit('timeupdate', audio.currentTime)
  animFrameId = requestAnimationFrame(onAudioTime)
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
  audio.currentTime = Math.max(0, Math.min(audio.currentTime + seconds, duration.value))
  currentTime.value = audio.currentTime
}

function toggle() {
  if (playing.value) {
    audio.pause()
  } else {
    void audio.play().catch(() => {
      playing.value = false
    })
  }
}

onMounted(() => {
  audio.addEventListener('loadedmetadata', onAudioLoaded)
  audio.addEventListener('play', onAudioPlay)
  audio.addEventListener('pause', onAudioPause)
  audio.addEventListener('ended', onAudioEnded)
})

onUnmounted(() => {
  cancelAnimationFrame(animFrameId)
  audio.removeEventListener('loadedmetadata', onAudioLoaded)
  audio.removeEventListener('play', onAudioPlay)
  audio.removeEventListener('pause', onAudioPause)
  audio.removeEventListener('ended', onAudioEnded)
  audio.pause()
  audio.src = ''
  audio.removeAttribute('src')
})
</script>
