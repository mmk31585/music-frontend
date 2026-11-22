<template>
  <Teleport to="body">
    <Transition name="ambient-enter">
      <div
        v-if="visible"
        ref="rootEl"
        class="fixed inset-0 z-[200] flex flex-col overflow-hidden select-none"
        :style="bgStyle"
        @keydown="onKeydown"
        tabindex="0"
      >
        <!-- Blurred album art background -->
        <div class="pointer-events-none absolute inset-0 scale-110">
          <img
            v-if="coverUrl"
            :src="coverUrl"
            alt=""
            loading="lazy"
            class="h-full w-full object-cover opacity-70"
          />
          <div
            v-else
            class="from-surface-base via-surface-raised to-surface-overlay h-full w-full bg-linear-to-br"
          />
        </div>

        <!-- Dark gradient overlay -->
        <div
          class="pointer-events-none absolute inset-0 bg-linear-to-b from-black/60 via-black/30 to-black/80"
        />

        <!-- Ambient particles layer -->
        <canvas ref="particleCanvas" class="pointer-events-none absolute inset-0 z-0" />

        <!-- Content -->
        <div class="relative z-10 flex flex-1 flex-col">
          <!-- Top bar -->
          <div class="flex items-center justify-between px-5 pt-5 pb-3">
            <button
              type="button"
              class="spring text-secondary hover:bg-surface-active hover:text-primary flex h-10 w-10 items-center justify-center rounded-full transition-transform"
              aria-label="Close"
              @click="close"
            >
              <ChevronDown aria-hidden="true" class="text-lg" />
            </button>
            <div
              class="text-secondary bg-surface-3 border-border-default flex items-center gap-2 rounded-full border px-4 py-2 text-xs"
            >
              <span
                class="bg-accent flex h-2 w-2 rounded-full"
                :class="{ 'glow-spread': isPlaying }"
              />
              <span class="font-semibold tracking-wider uppercase">Ambient Mode</span>
            </div>
            <div class="w-10" />
          </div>

          <!-- Center: Album art + info (minimal) -->
          <div class="flex flex-1 flex-col items-center justify-center gap-5 px-6">
            <div class="relative h-48 w-48 md:h-64 md:w-64 lg:h-80 lg:w-80">
              <div
                class="shadow-bg-overlay/50 ring-border-default h-full w-full overflow-hidden rounded-3xl shadow-2xl ring-1"
              >
                <img
                  v-if="coverUrl"
                  :src="coverUrl"
                  :alt="title"
                  class="h-full w-full object-cover transition-transform duration-[3000ms] ease-out"
                  :class="isPlaying ? 'scale-110' : 'scale-100'"
                />
                <div
                  v-else
                  class="from-spotify/30 to-surface-raised flex h-full w-full items-center justify-center bg-linear-to-br"
                >
                  <Music aria-hidden="true" class="text-muted text-5xl" />
                </div>
              </div>
            </div>

            <div class="text-center">
              <p class="text-primary text-2xl font-bold drop-shadow-lg">{{ title }}</p>
              <p class="text-secondary mt-1 text-sm drop-shadow">{{ artistName }}</p>
            </div>
          </div>

          <!-- Bottom controls (minimal, translucent) -->
          <div class="relative z-10 flex flex-col items-center gap-3 px-6 pb-8">
            <!-- Seekbar -->
            <Slider
              :model-value="progressPercent"
              @update:model-value="onSeek"
              :min="0"
              :max="100"
              :step="0.1"
              class="w-full max-w-md"
              :disabled="!currentTrack"
              aria-label="Seek"
            />

            <div class="flex items-center gap-6">
              <button
                type="button"
                class="spring text-tertiary hover:bg-surface-active hover:text-primary relative flex h-10 w-10 items-center justify-center rounded-full transition-transform"
                :class="{ 'text-accent!': shuffleMode !== 'off' }"
                :disabled="!currentTrack"
                aria-label="Shuffle"
                @click="toggleShuffle"
              >
                <ArrowUpDown aria-hidden="true" class="text-sm" />
                <span
                  v-if="shuffleMode !== 'off'"
                  class="bg-aurora-purple text-primary absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold"
                  >{{ shuffleMode === 'queue' ? 'Q' : shuffleMode === 'catalog' ? 'R' : 'S' }}</span
                >
              </button>

              <button
                type="button"
                class="spring text-secondary hover:bg-surface-active hover:text-primary flex h-12 w-12 items-center justify-center rounded-full transition-transform disabled:opacity-20"
                :disabled="!hasPrevious"
                aria-label="Previous track"
                @click="playPrevious"
              >
                <SkipBack aria-hidden="true" class="text-xl" />
              </button>

              <button
                type="button"
                class="glow-green spring bg-surface-active hover:bg-accent hover:text-primary relative flex h-16 w-16 items-center justify-center rounded-full text-black shadow-2xl transition-transform hover:scale-105 disabled:opacity-40"
                :class="{ 'bg-accent! text-primary!': isPlaying }"
                :disabled="!currentTrack || isLoadingTrack"
                :aria-label="
                  isLoadingTrack || isBuffering ? 'Loading' : isPlaying ? 'Pause' : 'Play'
                "
                @click="togglePlayPause"
              >
                <Loader2
                  aria-hidden="true"
                  v-if="isLoadingTrack || isBuffering"
                  class="animate-spin text-xl"
                />
                <component
                  :is="isPlaying ? Pause : Play"
                  aria-hidden="true"
                  v-else
                  class="text-xl"
                />
                <div
                  v-if="isPlaying"
                  class="border-spotify/30 absolute -inset-2 animate-ping rounded-full border-2"
                />
              </button>

              <button
                type="button"
                class="spring text-secondary hover:bg-surface-active hover:text-primary flex h-12 w-12 items-center justify-center rounded-full transition-transform disabled:opacity-20"
                :disabled="!hasNext"
                aria-label="Next track"
                @click="playNext"
              >
                <SkipForward aria-hidden="true" class="text-xl" />
              </button>

              <button
                type="button"
                class="spring text-tertiary hover:bg-surface-active hover:text-primary relative flex h-10 w-10 items-center justify-center rounded-full transition-transform"
                :class="{ 'text-accent!': repeatMode !== 'off' }"
                :disabled="!currentTrack"
                aria-label="Repeat"
                @click="toggleRepeat"
              >
                <RefreshCw aria-hidden="true" class="text-sm" />
                <span
                  v-if="repeatMode === 'one'"
                  class="bg-accent absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-black"
                  >1</span
                >
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom gradient -->
        <div
          class="pointer-events-none absolute right-0 bottom-0 left-0 z-[1] h-48 bg-linear-to-t from-black/60 to-transparent"
        />
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ArrowUpDown,
  ChevronDown,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
} from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { usePlayerControls } from '@/composables/player'
import { useAlbumColors } from '@/composables/useAlbumColors'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const rootEl = ref<HTMLElement | null>(null)
const particleCanvas = ref<HTMLCanvasElement | null>(null)

const pc = usePlayerControls()
const currentTrack = pc.currentTrack
const isPlaying = pc.isPlaying
const isBuffering = pc.isBuffering
const isLoadingTrack = pc.isLoadingTrack
const progressPercent = pc.progressPercent
const hasNext = pc.hasNext
const hasPrevious = pc.hasPrevious
const shuffleMode = pc.shuffleMode
const repeatMode = pc.repeatMode

const togglePlayPause = pc.togglePlayPause
const seekPercent = pc.seekPercent
const playNext = pc.playNext
const playPrevious = pc.playPrevious
const toggleShuffle = pc.toggleShuffle
const toggleRepeat = pc.toggleRepeat

const title = computed(() => currentTrack.value?.title || 'No track')
const artistName = computed(() => currentTrack.value?.artistName || '')
const coverUrl = computed(() => currentTrack.value?.coverUrl || '')
const { palette: albumPalette } = useAlbumColors(coverUrl)

const bgStyle = computed(() => {
  if (!coverUrl.value) {
    return {
      background: 'var(--bg-gradient)',
    }
  }
  return {
    background: `linear-gradient(135deg, ${albumPalette.value.dominant}ee 0%, ${albumPalette.value.dark} 100%)`,
  }
})

// Particle system
interface AmbParticle {
  alpha: number
  alphaSpeed: number
  size: number
  vx: number
  vy: number
  x: number
  y: number
}

function close() {
  emit('update:visible', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
  if (e.key === ' ' && e.target === e.currentTarget) {
    e.preventDefault()
    togglePlayPause()
  }
}

function onSeek(val: number | number[]) {
  seekPercent(typeof val === 'number' ? val : (val[0] ?? 0))
}

let particles: AmbParticle[] = []
let animFrameId: null | number = null
let particleCtx: CanvasRenderingContext2D | null = null

function createAmbParticle(): AmbParticle {
  const canvas = particleCanvas.value
  const w = canvas?.offsetWidth || 800
  const h = canvas?.offsetHeight || 600
  return {
    alpha: 0.05 + Math.random() * 0.2,
    alphaSpeed: 0.001 + Math.random() * 0.003,
    size: 1 + Math.random() * 2.5,
    vx: (Math.random() - 0.5) * 0.15,
    vy: -(0.05 + Math.random() * 0.1),
    x: Math.random() * w,
    y: Math.random() * h,
  }
}

function initParticles() {
  const canvas = particleCanvas.value
  if (!canvas) return
  particleCtx = canvas.getContext('2d')
  if (!particleCtx) return

  resizeParticles()
  window.addEventListener('resize', resizeParticles)

  const count = 50
  particles = Array.from({ length: count }, () => createAmbParticle())
  startParticleLoop()
}

function resizeParticles() {
  const canvas = particleCanvas.value
  if (!canvas) return
  canvas.width = canvas.offsetWidth * window.devicePixelRatio
  canvas.height = canvas.offsetHeight * window.devicePixelRatio
}

function startParticleLoop() {
  function draw() {
    const canvas = particleCanvas.value
    const ctx = particleCtx
    if (!ctx || !canvas) return
    const dpr = window.devicePixelRatio
    const w = canvas.offsetWidth
    const h = canvas.offsetHeight

    ctx.clearRect(0, 0, w * dpr, h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    particles.forEach((p) => {
      p.x += p.vx
      p.y += p.vy
      p.alpha += p.alphaSpeed
      if (p.alpha > 0.3 || p.alpha < 0.02) p.alphaSpeed *= -1

      if (p.y < -10 || p.x < -10 || p.x > w + 10) {
        Object.assign(p, createAmbParticle())
        p.y = h + 5
      }

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`
      ctx.fill()
    })

    animFrameId = window.requestAnimationFrame(draw)
  }
  animFrameId = window.requestAnimationFrame(draw)
}

function stopParticles() {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }
  window.removeEventListener('resize', resizeParticles)
  particles = []
  particleCtx = null
}

watch(
  () => props.visible,
  async (v) => {
    if (v) {
      await nextTick()
      initParticles()
    } else {
      stopParticles()
    }
  },
)

onMounted(async () => {
  await nextTick()
  rootEl.value?.focus()
})

onBeforeUnmount(() => {
  stopParticles()
})
</script>

<style scoped>
.ambient-enter-enter-active {
  transition:
    opacity 800ms ease,
    transform 800ms ease;
}
.ambient-enter-leave-active {
  transition:
    opacity 400ms ease,
    transform 400ms ease;
}
.ambient-enter-enter-from {
  opacity: 0;
  transform: scale(1.05);
}
.ambient-enter-leave-to {
  opacity: 0;
  transform: scale(1.05);
}
.spring {
  transition:
    opacity 0.3s cubic-bezier(0.34, 1, 0.22, 1),
    transform 0.3s cubic-bezier(0.34, 1, 0.22, 1);
}
</style>
