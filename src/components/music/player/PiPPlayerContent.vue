<template>
  <div dir="rtl" :style="rootStyle">
    <!-- Blurred album artwork backdrop -->
    <div :style="bgImageStyle" aria-hidden="true" />
    <div :style="bgOverlay" aria-hidden="true" />

    <div :style="contentStyle">
      <!-- Top Row: Cover + Track Info + Close -->
      <div :style="topSectionStyle">
        <div :style="coverWrapStyle">
          <img
            v-if="coverUrl"
            :src="coverUrl"
            :alt="title || 'کاور آهنگ'"
            :style="{ width: '100%', height: '100%', objectFit: 'cover' }"
            @error="onImgError"
          />
          <div v-else :style="coverFallbackStyle">
            <Music :size="20" :style="{ opacity: 0.45 }" aria-hidden="true" />
          </div>
        </div>

        <div :style="metaStyle">
          <div :style="titleStyle">
            <bdi>{{ title || 'آهنگی در حال پخش نیست' }}</bdi>
          </div>
          <div :style="artistStyle">
            <bdi>{{ artistName || '—' }}</bdi>
          </div>
        </div>

        <button
          type="button"
          :style="closeBtnStyle"
          aria-label="بستن پنجره شناور"
          title="بستن"
          @click="close"
        >
          <X :size="14" aria-hidden="true" />
        </button>
      </div>

      <!-- Progress Bar (always LTR for audio timeline) -->
      <div dir="ltr" :style="progressSectionStyle">
        <div
          ref="progressRef"
          :style="progressTrackStyle"
          role="slider"
          tabindex="0"
          aria-label="جستجو در زمان پخش"
          :aria-valuemin="0"
          :aria-valuemax="totalDuration"
          :aria-valuenow="pc.currentTime.value"
          @click="seekFromEvent"
          @keydown.arrow-left.prevent="seekBy(-5)"
          @keydown.arrow-right.prevent="seekBy(5)"
        >
          <div v-if="isPlaying" :style="progressGlowStyle" />
          <div :style="progressFillStyle" />
          <div :style="progressThumbStyle" />
        </div>
        <div :style="progressLabelsStyle">
          <span>{{ currentTimeLabel }}</span>
          <span>{{ durationLabel }}</span>
        </div>
      </div>

      <!-- Controls (always LTR for universal transport direction) -->
      <div dir="ltr" :style="controlsStyle">
        <button
          type="button"
          :style="{ ...ctrlBtnStyle, opacity: hasPrevious ? 1 : 0.32, cursor: hasPrevious ? 'pointer' : 'not-allowed' }"
          aria-label="آهنگ قبلی"
          :disabled="!hasPrevious"
          @click="playPrevious"
        >
          <SkipBack :size="15" aria-hidden="true" />
        </button>

        <button
          type="button"
          :style="{
            ...playBtnBase,
            background: accentColor,
            boxShadow: `0 0 0 3px ${accentColor}26, 0 6px 20px ${accentColor}55`,
          }"
          :aria-label="isPlaying ? 'توقف' : 'پخش'"
          @click="togglePlayPause"
        >
          <Pause v-if="isPlaying" :size="18" aria-hidden="true" />
          <Play v-else :size="18" :style="{ marginLeft: '2px' }" aria-hidden="true" />
        </button>

        <button
          type="button"
          :style="{ ...ctrlBtnStyle, opacity: hasNext ? 1 : 0.32, cursor: hasNext ? 'pointer' : 'not-allowed' }"
          aria-label="آهنگ بعدی"
          :disabled="!hasNext"
          @click="playNext"
        >
          <SkipForward :size="15" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Subtle live indicator dot -->
    <div v-if="isPlaying" :style="liveDotStyle" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { Music, Pause, Play, SkipBack, SkipForward, X } from 'lucide-vue-next'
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
const totalDuration = computed(() => pc.duration.value || pc.currentTrack.value?.durationSeconds || 0)

const { palette } = useAlbumColors(computed(() => pc.currentTrack.value?.coverUrl || null))
const accentColor = computed(() => palette.value.vibrant || '#1db954')
const bgDark = computed(() => palette.value.dark || '#111827')
const bgDominant = computed(() => palette.value.dominant || '#0b0f17')

const rootStyle = computed(() => ({
  background: `linear-gradient(145deg, ${bgDark.value} 0%, ${bgDominant.value} 100%)`,
  color: '#ffffff',
  display: 'flex' as const,
  flexDirection: 'column' as const,
  fontFamily: 'Vazirmatn, -apple-system, BlinkMacSystemFont, sans-serif',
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
  filter: 'blur(28px) saturate(1.4)',
  inset: '-16px',
  opacity: 0.34,
  position: 'absolute' as const,
  transition: 'opacity 0.4s ease',
}))

const bgOverlay = {
  background: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.58) 100%)',
  inset: 0,
  position: 'absolute' as const,
}

const contentStyle = {
  boxSizing: 'border-box' as const,
  display: 'flex' as const,
  flexDirection: 'column' as const,
  height: '100%',
  justifyContent: 'space-between' as const,
  padding: '12px 14px',
  position: 'relative' as const,
  zIndex: 1,
}

const topSectionStyle = {
  alignItems: 'center',
  display: 'flex' as const,
  gap: '10px',
  minHeight: 0,
}

const coverWrapStyle = {
  border: '1px solid rgba(255,255,255,0.16)',
  borderRadius: '12px',
  boxShadow: '0 6px 20px rgba(0,0,0,0.45)',
  flexShrink: 0,
  height: '52px',
  overflow: 'hidden',
  width: '52px',
}

const coverFallbackStyle = {
  alignItems: 'center',
  background: 'rgba(255,255,255,0.08)',
  display: 'flex' as const,
  height: '100%',
  justifyContent: 'center',
  width: '100%',
}

const metaStyle = { flex: 1, minWidth: 0 }

const titleStyle = {
  fontSize: '13.5px',
  fontWeight: 700,
  lineHeight: '1.3',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
}

const artistStyle = {
  color: 'rgba(255,255,255,0.68)',
  fontSize: '11.5px',
  marginTop: '2px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
}

const closeBtnStyle = {
  alignItems: 'center' as const,
  alignSelf: 'flex-start' as const,
  background: 'rgba(255,255,255,0.1)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '50%',
  color: 'rgba(255,255,255,0.78)',
  cursor: 'pointer' as const,
  display: 'flex' as const,
  flexShrink: 0 as const,
  height: '26px',
  justifyContent: 'center' as const,
  width: '26px',
}

const progressSectionStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  gap: '4px',
  marginTop: '8px',
}

const progressTrackStyle = {
  background: 'rgba(255,255,255,0.18)',
  borderRadius: '999px',
  cursor: 'pointer' as const,
  height: '4px',
  overflow: 'visible' as const,
  position: 'relative' as const,
}

const progressGlowStyle = computed(() => ({
  background: accentColor.value,
  borderRadius: '999px',
  filter: 'blur(4px)',
  height: '100%',
  left: 0,
  opacity: 0.45,
  position: 'absolute' as const,
  top: 0,
  transition: 'width 0.18s linear',
  width: `${progressPercent.value}%`,
}))

const progressFillStyle = computed(() => ({
  background: accentColor.value,
  borderRadius: '999px',
  height: '100%',
  left: 0,
  position: 'absolute' as const,
  top: 0,
  transition: 'width 0.18s linear',
  width: `${progressPercent.value}%`,
}))

const progressThumbStyle = computed(() => ({
  background: '#ffffff',
  borderRadius: '50%',
  boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
  height: '10px',
  left: `calc(${progressPercent.value}% - 5px)`,
  position: 'absolute' as const,
  top: '50%',
  transform: 'translateY(-50%)',
  transition: 'left 0.18s linear',
  width: '10px',
}))

const progressLabelsStyle = {
  color: 'rgba(255,255,255,0.56)',
  display: 'flex' as const,
  fontSize: '10px',
  fontVariantNumeric: 'tabular-nums' as const,
  justifyContent: 'space-between' as const,
}

const controlsStyle = {
  alignItems: 'center',
  display: 'flex' as const,
  gap: '16px',
  justifyContent: 'center' as const,
  marginTop: '6px',
}

const ctrlBtnStyle = {
  alignItems: 'center' as const,
  background: 'rgba(255,255,255,0.1)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '50%',
  color: '#ffffff',
  display: 'flex' as const,
  flexShrink: 0 as const,
  height: '34px',
  justifyContent: 'center' as const,
  width: '34px',
}

const playBtnBase = {
  alignItems: 'center' as const,
  border: 'none',
  borderRadius: '50%',
  color: '#000000',
  cursor: 'pointer' as const,
  display: 'flex' as const,
  flexShrink: 0 as const,
  height: '42px',
  justifyContent: 'center' as const,
  width: '42px',
}

const liveDotStyle = computed(() => ({
  background: accentColor.value,
  borderRadius: '50%',
  boxShadow: `0 0 8px ${accentColor.value}`,
  height: '6px',
  left: '8px',
  position: 'absolute' as const,
  top: '8px',
  width: '6px',
}))

function fmtTime(s: number) {
  const total = Math.max(0, Math.floor(Number(s) || 0))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

const currentTimeLabel = computed(() => fmtTime(pc.currentTime.value))
const durationLabel = computed(() => fmtTime(totalDuration.value))

function close() {
  emit('close')
}

function seekBy(delta: number) {
  const next = Math.max(0, Math.min(totalDuration.value, pc.currentTime.value + delta))
  pc.seek(next)
}

function seekFromEvent(e: MouseEvent) {
  const el = progressRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  pc.seek(ratio * totalDuration.value)
}
</script>
