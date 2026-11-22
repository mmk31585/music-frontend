<template>
  <div :style="rootStyle">
    <!-- Background image + gradient overlay (same as FullscreenPlayer) -->
    <div :style="bgImageStyle" />
    <div :style="bgOverlay" />

    <div :style="contentStyle">
      <!-- Top: Cover + Title/Artist -->
      <div :style="topSectionStyle">
        <div :style="coverWrapStyle">
          <img
            v-if="coverUrl"
            :src="coverUrl"
            :alt="title"
            :style="{ width: '100%', height: '100%', objectFit: 'cover' }"
            @error="onImgError"
          />
          <div v-else :style="coverFallbackStyle">
            <span style="font-size: 22px; opacity: 0.4">♪</span>
          </div>
        </div>
        <div :style="metaStyle">
          <div :style="titleStyle">{{ title || 'No track' }}</div>
          <div :style="artistStyle">{{ artistName || '—' }}</div>
        </div>
      </div>

      <!-- Progress: Matches FullscreenPlayer style (glow + shadow + thumb) -->
      <div :style="progressSectionStyle">
        <div
          ref="progressRef"
          :style="progressTrackStyle"
          role="slider"
          tabindex="0"
          aria-label="Seek"
          :aria-valuemin="0"
          :aria-valuemax="pc.duration.value || 0"
          :aria-valuenow="pc.currentTime.value"
          @click="seekFromEvent"
          @keydown.enter="seekFromEvent"
          @keydown.space.prevent="seekFromEvent"
        >
          <!-- Glow layer behind fill (like FullscreenPlayer's blur layer) -->
          <div v-if="isPlaying" :style="progressGlowStyle" />
          <!-- Main fill with shadow (like FullscreenPlayer) -->
          <div :style="progressFillStyle" />
          <!-- Thumb dot (always visible in PiP, smaller) -->
          <div :style="progressThumbStyle" />
        </div>
        <div :style="progressLabelsStyle">
          <span>{{ currentTimeLabel }}</span>
          <span>{{ durationLabel }}</span>
        </div>
      </div>

      <!-- Controls -->
      <div :style="controlsStyle">
        <button
          :style="ctrlBtnStyle"
          aria-label="Previous track"
          @click="playPrevious"
          :disabled="hasPrevious!"
        >
          ⏮
        </button>
        <button
          :style="{
            ...playBtnBase,
            background: accentColor,
            boxShadow: `0 0 0 3px ${accentColor}22, 0 4px 20px ${accentColor}44`,
          }"
          :aria-label="isPlaying ? 'Pause' : 'Play'"
          @click="togglePlayPause"
        >
          <span :style="playIconStyle">{{ isPlaying ? '⏸' : '▶' }}</span>
        </button>
        <button
          :style="ctrlBtnStyle"
          aria-label="Next track"
          @click="playNext"
          :disabled="hasNext!"
        >
          ⏭
        </button>
        <div :style="{ flex: 1 }" />
        <button :style="closeBtnStyle" aria-label="Close PiP player" @click="close">✕</button>
      </div>
    </div>

    <!-- Live indicator -->
    <div v-if="isPlaying" :style="liveDotStyle" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { usePlayerControls } from '@/composables/player'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { onImgError } from '@/utils/helpers'

const emit = defineEmits<{ close: [] }>()

const pc = usePlayerControls()
const {
  hasNext,
  hasPrevious,
  isPlaying,
  playNext,
  playPrevious,
  progressPercent,
  togglePlayPause,
} = pc
const progressRef = ref<HTMLElement | null>(null)

const title = computed(() => pc.currentTrack.value?.title || '')
const artistName = computed(() => pc.currentTrack.value?.artistName || '')
const coverUrl = computed(() => pc.currentTrack.value?.coverUrl || '')

const { palette } = useAlbumColors(computed(() => pc.currentTrack.value?.coverUrl || null))
const accentColor = computed(() => palette.value.vibrant || 'var(--accent)')
const bgDark = computed(() => palette.value.dark || '#1a1a2e')
const bgDominant = computed(() => palette.value.dominant || '#121212')
const bgMuted = computed(() => palette.value.muted || '#0a0a0a')

// ─── Root / Background ──────────────────────────────────────

const rootStyle = computed(() => ({
  background: `linear-gradient(135deg, ${bgDark.value} 0%, ${bgDominant.value} 60%, ${bgMuted.value} 100%)`,
  color: '#fff',
  display: 'flex' as const,
  flexDirection: 'column' as const,
  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
  height: '100vh',
  margin: 0,
  overflow: 'hidden',
  padding: 0,
  position: 'relative' as const,
  userSelect: 'none' as const,
  width: '100vw',
}))

const bgImageStyle = computed(() => ({
  backgroundImage: coverUrl.value ? `url(${coverUrl.value})` : 'none',
  backgroundPosition: 'center',
  backgroundSize: 'cover' as const,
  inset: 0,
  opacity: 0.15,
  position: 'absolute' as const,
  transition: 'opacity 0.5s',
}))

const bgOverlay = {
  background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 55%, rgba(0,0,0,0.3) 100%)',
  inset: 0,
  position: 'absolute' as const,
}

// ─── Content Layout ─────────────────────────────────────────

const contentStyle = {
  boxSizing: 'border-box' as const,
  display: 'flex' as const,
  flexDirection: 'column' as const,
  height: '100%',
  padding: '10px 12px 10px',
  position: 'relative' as const,
  zIndex: 1,
}

// ─── Top: Cover + Meta ──────────────────────────────────────

const topSectionStyle = {
  alignItems: 'center',
  display: 'flex' as const,
  flex: 1,
  gap: '10px',
  minHeight: 0,
}

const coverWrapStyle = {
  borderRadius: '12px',
  boxShadow: '0 3px 16px rgba(0,0,0,0.5)',
  flexShrink: 0,
  height: '60px',
  overflow: 'hidden',
  width: '60px',
}

const coverFallbackStyle = {
  alignItems: 'center',
  background: 'rgba(255,255,255,0.06)',
  borderRadius: '12px',
  display: 'flex' as const,
  height: '100%',
  justifyContent: 'center',
  width: '100%',
}

const metaStyle = { flex: 1, minWidth: 0 }

const titleStyle = {
  fontSize: '14px',
  fontWeight: 700,
  lineHeight: '1.2',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
}

const artistStyle = {
  color: 'rgba(255,255,255,0.5)',
  fontSize: '12px',
  marginTop: '3px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
}

// ─── Progress Bar (matches FullscreenPlayer style) ──────────

const progressSectionStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  gap: '3px',
  marginTop: '6px',
}

const progressTrackStyle = {
  background: 'rgba(255,255,255,0.1)',
  borderRadius: '3px',
  cursor: 'pointer' as const,
  height: '4px',
  overflow: 'visible' as const, // so thumb can overflow
  position: 'relative' as const,
}

/** Glow layer behind the fill (matches FullscreenPlayer's .blur-[3px] layer) */
const progressGlowStyle = computed(() => ({
  background: accentColor.value,
  borderRadius: '3px',
  filter: 'blur(3px)',
  height: '100%',
  left: 0,
  opacity: 0.35,
  position: 'absolute' as const,
  top: 0,
  transition: 'width 0.2s linear',
  width: `${progressPercent.value}%`,
}))

/** Main fill bar with box-shadow glow (matches FullscreenPlayer) */
const progressFillStyle = computed(() => ({
  background: `linear-gradient(to right, ${accentColor.value}, ${accentColor.value}dd)`,
  borderRadius: '3px',
  boxShadow: `0 0 8px ${accentColor.value}66`,
  height: '100%',
  left: 0,
  position: 'absolute' as const,
  top: 0,
  transition: 'width 0.2s linear',
  width: `${progressPercent.value}%`,
}))

/** Thumb dot at progress position (always visible in PiP) */
const progressThumbStyle = computed(() => ({
  background: accentColor.value,
  borderRadius: '50%',
  boxShadow: `0 0 0 2px ${accentColor.value}22, 0 2px 6px rgba(0,0,0,0.5)`,
  height: '10px',
  left: `calc(${progressPercent.value}% - 5px)`,
  position: 'absolute' as const,
  top: '50%',
  transform: 'translateY(-50%)',
  transition: 'left 0.2s linear',
  width: '10px',
}))

const progressLabelsStyle = {
  color: 'rgba(255,255,255,0.3)',
  display: 'flex' as const,
  fontSize: '9px',
  fontVariantNumeric: 'tabular-nums' as const,
  justifyContent: 'space-between' as const,
}

// ─── Controls ───────────────────────────────────────────────

const controlsStyle = {
  alignItems: 'center',
  display: 'flex' as const,
  gap: '14px',
  marginTop: '6px',
}

const ctrlBtnStyle = {
  alignItems: 'center' as const,
  backdropFilter: 'blur(4px)',
  background: 'rgba(255,255,255,0.08)',
  border: 'none',
  borderRadius: '50%',
  color: 'rgba(255,255,255,0.7)',
  cursor: 'pointer' as const,
  display: 'flex' as const,
  flexShrink: 0 as const,
  fontSize: '14px',
  height: '36px',
  justifyContent: 'center' as const,
  transition: 'all 0.15s',
  width: '36px',
}

const playBtnBase = {
  alignItems: 'center' as const,
  border: 'none',
  borderRadius: '50%',
  color: '#fff',
  cursor: 'pointer' as const,
  display: 'flex' as const,
  flexShrink: 0 as const,
  fontSize: '14px',
  height: '44px',
  justifyContent: 'center' as const,
  transition: 'all 0.15s',
  width: '44px',
}

const playIconStyle = {
  left: '1px', // optical centering for ▶
  position: 'relative' as const,
}

const closeBtnStyle = {
  alignItems: 'center' as const,
  background: 'rgba(255,255,255,0.08)',
  border: 'none',
  borderRadius: '50%',
  color: 'rgba(255,255,255,0.5)',
  cursor: 'pointer' as const,
  display: 'flex' as const,
  flexShrink: 0 as const,
  fontSize: '11px',
  height: '28px',
  justifyContent: 'center' as const,
  transition: 'opacity 0.15s',
  width: '28px',
}

const liveDotStyle = {
  background: 'var(--accent)',
  borderRadius: '50%',
  boxShadow: '0 0 8px var(--accent-glow)',
  height: '6px',
  left: '6px',
  position: 'absolute' as const,
  top: '6px',
  width: '6px',
}

const timeCache = new Map<number, string>()
function fmtTime(s: number) {
  const total = Math.max(0, Math.floor(Number(s) || 0))
  const cached = timeCache.get(total)
  if (cached) return cached
  const str = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
  timeCache.set(total, str)
  if (timeCache.size > 200) timeCache.clear()
  return str
}

const currentTimeLabel = computed(() => fmtTime(pc.currentTime.value))
const durationLabel = computed(() =>
  fmtTime(pc.duration.value || pc.currentTrack.value?.durationSeconds || 0),
)

function close() {
  emit('close')
}

function seekFromEvent(e: KeyboardEvent | MouseEvent) {
  const el = progressRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, ((e as MouseEvent).clientX - rect.left) / rect.width))
  pc.seek(ratio * (pc.duration.value || pc.currentTrack.value?.durationSeconds || 0))
}
</script>
