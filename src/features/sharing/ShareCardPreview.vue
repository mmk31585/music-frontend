<template>
  <div
    class="relative mx-auto flex w-full flex-col justify-between overflow-hidden rounded-[22px] border shadow-2xl transition-all duration-300 ease-out"
    :class="[formatSpec.aspectClass, formatSpec.previewMaxWidth, isWide ? 'p-4 sm:p-5' : 'p-4']"
    :style="cardRootStyle"
  >
    <!-- Blurred Cover Backdrop -->
    <img
      v-if="coverUrl && !coverFailed"
      :src="coverUrl"
      alt=""
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl saturate-150 transition-opacity duration-300"
      :style="{ opacity: backdropOpacity }"
      @error="$emit('cover-error')"
    />

    <!-- Gradient & Ambient Glow Overlay -->
    <div
      class="pointer-events-none absolute inset-0 transition-all duration-300"
      :style="overlayStyle"
      aria-hidden="true"
    />

    <!-- Hairline Inner Frame -->
    <div
      class="pointer-events-none absolute inset-2 rounded-[16px] border"
      :style="{
        borderColor: theme.isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.1)',
      }"
      aria-hidden="true"
    />

    <!-- WIDE (16:9) EDITORIAL SPLIT LAYOUT -->
    <template v-if="isWide">
      <div class="relative z-10 flex items-center" :class="mainDir === 'rtl' ? 'justify-start' : 'justify-end'">
        <span
          v-if="showBranding"
          class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-bold tracking-wide backdrop-blur-md"
          :style="badgeStyle"
        >
          <span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: theme.accent }" aria-hidden="true" />
          <span dir="ltr">MUSE · میوز</span>
        </span>
      </div>

      <div
        class="relative z-10 my-auto flex items-center gap-4 py-1"
        :class="mainDir === 'rtl' ? 'flex-row' : 'flex-row-reverse'"
      >
        <!-- Artwork -->
        <div
          v-if="template !== 'typography'"
          class="h-24 w-24 shrink-0 overflow-hidden border shadow-xl transition-all duration-300 sm:h-28 sm:w-28"
          :class="isArtist ? 'rounded-full' : 'rounded-2xl'"
          :style="artworkFrameStyle"
        >
          <img
            v-if="coverUrl && !coverFailed"
            :src="coverUrl"
            :alt="title"
            class="h-full w-full object-cover"
            @error="$emit('cover-error')"
          />
          <div v-else class="relative flex h-full w-full items-center justify-center overflow-hidden" :style="proceduralStyle">
            <span class="text-3xl font-black" :style="{ color: theme.accent }">{{ monogram }}</span>
          </div>
        </div>

        <!-- Text Content -->
        <div class="min-w-0 flex-1 space-y-1.5" :class="mainDir === 'rtl' ? 'text-right' : 'text-left'">
          <div
            v-if="hasLyrics"
            class="rounded-xl border px-2.5 py-1.5 backdrop-blur-sm"
            :style="lyricsBlockStyle"
          >
            <p
              v-for="(line, idx) in lyricLines"
              :key="`${idx}-${line}`"
              :dir="detectTextDirection(line)"
              class="truncate font-bold leading-snug"
              :class="[
                lyricLines.length === 1
                  ? 'text-[12px]'
                  : lyricLines.length === 2
                    ? 'text-[11px]'
                    : 'text-[10px]',
                detectTextDirection(line) === 'rtl' ? 'text-right' : 'text-left',
              ]"
              :style="{ color: theme.textPrimary }"
            >
              {{ line }}
            </p>
          </div>

          <div class="min-w-0">
            <h3
              :dir="detectTextDirection(title)"
              class="line-clamp-2 leading-tight font-extrabold"
              :class="template === 'typography' ? 'text-xl' : hasLyrics ? 'text-sm' : 'text-base'"
              :style="{ color: theme.textPrimary }"
            >
              {{ title }}
            </h3>
            <p
              v-if="subtitleText"
              :dir="detectTextDirection(subtitleText)"
              class="mt-0.5 truncate text-[11px] font-medium"
              :style="{ color: theme.textSecondary }"
            >
              {{ subtitleText }}
            </p>
          </div>

          <div
            v-if="template === 'soundwave'"
            class="flex h-4 items-center gap-[3px]"
            aria-hidden="true"
          >
            <span
              v-for="(bar, idx) in waveBars.slice(0, 18)"
              :key="idx"
              class="w-[3px] rounded-full"
              :style="{ backgroundColor: theme.accent, height: `${Math.round(4 + bar * 12)}px` }"
            />
          </div>

          <p
            v-if="showNote"
            :dir="detectTextDirection(personalNote)"
            class="line-clamp-1 rounded-lg border px-2 py-1 text-[10px]"
            :style="{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textSecondary,
            }"
          >
            {{ personalNote }}
          </p>
        </div>
      </div>

      <!-- Wide Footer -->
      <div v-if="showFooter" class="relative z-10 flex items-center justify-between gap-2 pt-1">
        <span
          v-if="showUrl"
          dir="ltr"
          class="truncate text-[9px] font-semibold"
          :style="{ color: theme.textMuted }"
        >
          {{ displayUrl }}
        </span>
        <span v-else />

        <div class="flex items-center gap-2">
          <div
            v-if="showMuseCode"
            class="flex h-6 items-center gap-[2px] rounded-lg border px-1.5"
            :style="{ backgroundColor: theme.surface, borderColor: theme.surfaceBorder }"
            aria-label="MUSE Code"
          >
            <span
              v-for="(bar, idx) in museCodeBars.slice(0, 14)"
              :key="idx"
              class="w-[2px] rounded-full"
              :style="{ backgroundColor: theme.accent, height: `${Math.round(4 + bar * 12)}px` }"
            />
          </div>
          <div
            v-if="showQr"
            class="rounded-md p-0.5 shadow-sm"
            :style="{ backgroundColor: theme.qrBg }"
            aria-label="QR Code"
          >
            <svg
              :viewBox="`0 0 ${qrMatrix.length} ${qrMatrix.length}`"
              class="h-7 w-7"
              shape-rendering="crispEdges"
            >
              <template v-for="(row, r) in qrMatrix" :key="r">
                <template v-for="(cell, c) in row" :key="`${r}-${c}`">
                  <rect v-if="cell" :x="c" :y="r" width="1" height="1" :fill="theme.qrFg" />
                </template>
              </template>
            </svg>
          </div>
        </div>
      </div>
    </template>

    <!-- VERTICAL LAYOUT (Story 9:16 & Square 1:1) -->
    <template v-else>
      <div class="relative z-10 flex justify-center">
        <span
          v-if="showBranding"
          class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-wide backdrop-blur-md"
          :style="badgeStyle"
        >
          <span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: theme.accent }" aria-hidden="true" />
          <span dir="ltr">MUSE · میوز</span>
        </span>
      </div>

      <!-- Tightly Balanced Center Stack -->
      <div
        class="relative z-10 my-auto flex flex-col items-center justify-center text-center transition-all duration-300"
        :class="format === 'story' ? 'gap-3 py-2' : 'gap-2.5 py-1'"
      >
        <div
          v-if="template !== 'typography'"
          class="shrink-0 overflow-hidden border shadow-2xl transition-all duration-300"
          :class="[artworkSizeClass, isArtist ? 'rounded-full' : 'rounded-2xl']"
          :style="artworkFrameStyle"
        >
          <img
            v-if="coverUrl && !coverFailed"
            :src="coverUrl"
            :alt="title"
            class="h-full w-full object-cover"
            @error="$emit('cover-error')"
          />
          <div
            v-else
            class="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
            :style="proceduralStyle"
          >
            <div
              class="pointer-events-none absolute inset-3 rounded-full border"
              :style="{
                borderColor: theme.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)',
              }"
              aria-hidden="true"
            />
            <span class="text-4xl font-black" :style="{ color: theme.accent }">{{ monogram }}</span>
          </div>
        </div>

        <!-- Optional Smart Lyrics Card -->
        <div
          v-if="hasLyrics"
          class="w-full rounded-2xl border px-3 py-2.5 backdrop-blur-sm transition-all duration-300"
          :style="lyricsBlockStyle"
        >
          <div class="space-y-1">
            <p
              v-for="(line, idx) in lyricLines"
              :key="`${idx}-${line}`"
              :dir="detectTextDirection(line)"
              class="leading-snug font-bold"
              :class="[
                lyricTextClass,
                detectTextDirection(line) === 'rtl' ? 'text-right' : 'text-left',
              ]"
              :style="{ color: theme.textPrimary }"
            >
              {{ line }}
            </p>
          </div>
        </div>

        <!-- Title & Artist -->
        <div class="w-full px-1">
          <h3
            :dir="detectTextDirection(title)"
            class="line-clamp-2 leading-snug font-extrabold"
            :class="titleSizeClass"
            :style="{ color: theme.textPrimary }"
          >
            {{ title }}
          </h3>
          <p
            v-if="subtitleText"
            :dir="detectTextDirection(subtitleText)"
            class="mt-0.5 truncate text-[11px] font-medium"
            :style="{ color: theme.textSecondary }"
          >
            {{ subtitleText }}
          </p>
        </div>

        <!-- Soundwave -->
        <div
          v-if="template === 'soundwave'"
          class="flex h-6 items-center justify-center gap-1"
          aria-hidden="true"
        >
          <span
            v-for="(bar, idx) in waveBars"
            :key="idx"
            class="w-[3px] rounded-full"
            :style="{ backgroundColor: theme.accent, height: `${Math.round(5 + bar * 17)}px` }"
          />
        </div>

        <!-- Personal Note -->
        <p
          v-if="showNote"
          :dir="detectTextDirection(personalNote)"
          class="line-clamp-2 w-full rounded-xl border px-3 py-1.5 text-[10px] leading-relaxed"
          :style="{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
            color: theme.textSecondary,
          }"
        >
          {{ personalNote }}
        </p>
      </div>

      <!-- Vertical Footer -->
      <div v-if="showFooter" class="relative z-10 flex items-end justify-between gap-2 pt-1">
        <div class="min-w-0 space-y-1">
          <div
            v-if="showMuseCode"
            class="inline-flex h-7 items-center gap-[2px] rounded-lg border px-2"
            :style="{ backgroundColor: theme.surface, borderColor: theme.surfaceBorder }"
            aria-label="MUSE Code"
          >
            <span
              v-for="(bar, idx) in museCodeBars"
              :key="idx"
              class="w-[2px] rounded-full"
              :style="{ backgroundColor: theme.accent, height: `${Math.round(4 + bar * 14)}px` }"
            />
          </div>
          <p
            v-if="showUrl"
            dir="ltr"
            class="truncate text-[9px] font-semibold"
            :style="{ color: theme.textMuted }"
          >
            {{ displayUrl }}
          </p>
        </div>

        <div
          v-if="showQr"
          class="shrink-0 rounded-lg p-1 shadow-md"
          :style="{ backgroundColor: theme.qrBg }"
          aria-label="QR Code"
        >
          <svg
            :viewBox="`0 0 ${qrMatrix.length} ${qrMatrix.length}`"
            class="h-10 w-10"
            shape-rendering="crispEdges"
          >
            <template v-for="(row, r) in qrMatrix" :key="r">
              <template v-for="(cell, c) in row" :key="`${r}-${c}`">
                <rect v-if="cell" :x="c" :y="r" width="1" height="1" :fill="theme.qrFg" />
              </template>
            </template>
          </svg>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { getMonogram } from '@/utils/coverFallback'

import { encodeQRMatrix, generateMuseCodeBars } from './qrEncoder'
import {
  detectTextDirection,
  formatDisplayUrl,
  getCompactQrUrl,
  SHARE_FORMATS,
  type ShareEntityType,
  type ShareFormat,
  type ShareTemplateId,
  type ShareThemePalette,
} from './shareConfig'

interface Props {
  artistName?: null | string
  coverFailed: boolean
  coverUrl?: null | string
  entityId: string
  entityType: ShareEntityType
  format: ShareFormat
  lyricLines: string[]
  personalNote: string
  shareUrl: string
  showBranding: boolean
  showMuseCode: boolean
  showQr: boolean
  showUrl: boolean
  subtitle?: string
  template: ShareTemplateId
  theme: ShareThemePalette
  title: string
}

const props = defineProps<Props>()

defineEmits<{
  'cover-error': []
}>()

const formatSpec = computed(() => SHARE_FORMATS[props.format])
const isWide = computed(() => props.format === 'wide')
const isArtist = computed(() => props.entityType === 'artist')
const hasLyrics = computed(() => props.lyricLines.length > 0)
const subtitleText = computed(() => (props.artistName || props.subtitle || '').trim())
const showNote = computed(
  () => Boolean(props.personalNote.trim()) && (props.template === 'moment' || !hasLyrics.value),
)
const showFooter = computed(() => props.showQr || props.showMuseCode || props.showUrl)
const monogram = computed(() => getMonogram(props.title) || '♪')
const displayUrl = computed(() => formatDisplayUrl(props.shareUrl))

const mainDir = computed(() =>
  detectTextDirection(hasLyrics.value ? props.lyricLines.join(' ') : props.title),
)

const qrMatrix = computed(() => encodeQRMatrix(getCompactQrUrl(props.shareUrl)))
const museCodeBars = computed(() => generateMuseCodeBars(props.entityId, 16))
const waveBars = computed(() => generateMuseCodeBars(`${props.entityId}-wave`, 22))

const backdropOpacity = computed(() => {
  if (props.theme.isLight) return props.template === 'cinematic' ? 0.18 : 0.1
  return props.template === 'cinematic' ? 0.56 : 0.34
})

const cardRootStyle = computed(() => ({
  background: `linear-gradient(155deg, ${props.theme.bgStart} 0%, ${props.theme.bgMid} 52%, ${props.theme.bgEnd} 100%)`,
  borderColor: props.theme.surfaceBorder,
}))

const overlayStyle = computed(() => ({
  background: `radial-gradient(circle at 50% 30%, ${props.theme.accentGlow} 0%, transparent 58%), linear-gradient(180deg, ${props.theme.overlayTop} 0%, ${props.theme.overlayMid} 52%, ${props.theme.overlayBottom} 100%)`,
}))

const badgeStyle = computed(() => ({
  backgroundColor: props.theme.badgeBg,
  borderColor: props.theme.badgeBorder,
  color: props.theme.badgeText,
}))

const artworkFrameStyle = computed(() => ({
  backgroundColor: props.theme.isLight ? '#E2E8F0' : '#12151D',
  borderColor: props.theme.isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.18)',
}))

const proceduralStyle = computed(() => ({
  background: `radial-gradient(circle at 28% 24%, ${props.theme.accentGlow} 0%, transparent 62%), linear-gradient(135deg, ${props.theme.bgStart} 0%, ${props.theme.bgEnd} 100%)`,
}))

const lyricsBlockStyle = computed(() => {
  const isRtl = detectTextDirection(props.lyricLines[0] || '') === 'rtl'
  return {
    backgroundColor: props.theme.surface,
    borderColor: props.theme.surfaceBorder,
    borderInlineStartColor: props.theme.accent,
    borderInlineStartWidth: '3px',
    direction: isRtl ? ('rtl' as const) : ('ltr' as const),
  }
})

const artworkSizeClass = computed(() => {
  if (props.format === 'story') {
    if (hasLyrics.value) return props.lyricLines.length >= 4 ? 'h-16 w-16' : 'h-20 w-20'
    return 'h-32 w-32'
  }
  if (hasLyrics.value) return props.lyricLines.length >= 4 ? 'h-12 w-12' : 'h-16 w-16'
  return 'h-24 w-24'
})

const lyricTextClass = computed(() => {
  const n = props.lyricLines.length
  if (props.format === 'story') {
    if (n === 1) return 'text-sm'
    if (n === 2) return 'text-[13px]'
    return 'text-[11px]'
  }
  if (n === 1) return 'text-[13px]'
  if (n === 2) return 'text-[11.5px]'
  return 'text-[10.5px]'
})

const titleSizeClass = computed(() => {
  if (props.template === 'typography') return props.format === 'story' ? 'text-xl' : 'text-lg'
  if (hasLyrics.value) return 'text-xs'
  return props.format === 'story' ? 'text-base' : 'text-sm'
})
</script>
