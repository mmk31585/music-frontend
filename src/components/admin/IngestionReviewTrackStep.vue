<template>
  <div dir="rtl">
    <div class="mb-6">
      <h2 class="text-primary text-lg font-semibold">قطعه</h2>
      <p class="text-secondary mt-1 text-sm leading-relaxed">
        جزئیات قطعه، پیش‌نمایش صوتی و متن ترانه را بررسی و ویرایش کنید.
      </p>
    </div>

    <!-- Artists summary -->
    <div class="glass-panel border-border-subtle mb-5 rounded-2xl border p-3.5">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-tertiary text-xs font-medium">هنرمندان:</span>
        <template v-for="(a, i) in ctx.finalMetadata.artists" :key="i">
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            :class="i === 0 ? 'bg-accent-subtle text-accent' : 'bg-info-subtle text-info'"
          >
            <User aria-hidden="true" class="h-3 w-3" />
            {{ a.name || 'بدون نام' }}
          </span>
          <span v-if="i < ctx.finalMetadata.artists.length - 1" class="text-tertiary">،</span>
        </template>
      </div>
    </div>

    <!-- Cover image picker -->
    <div v-if="sameCoverAsAlbum" class="bg-info-subtle/40 border-info/25 text-secondary mb-3 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs">
      <span>کاور قطعه فعلاً با کاور آلبوم یکسان است. می‌توانید کاور مستقل انتخاب کنید یا از همین کاور استفاده کنید.</span>
    </div>
    <div class="mb-6 flex flex-wrap gap-4 sm:gap-5">
      <button
        v-if="ctx.embeddedCover.value && !embeddedCoverFailed"
        aria-label="انتخاب کاور توکار فایل"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.embeddedCover.value)"
      >
        <span class="text-tertiary text-xs font-medium">کاور توکار</span>
        <img
          :src="ctx.embeddedCover.value"
          alt="کاور توکار فایل"
          class="h-24 w-24 rounded-xl object-cover shadow-md ring-2"
          :class="
            ctx.finalMetadata.track.coverUrl === ctx.embeddedCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
          @error="onEmbeddedCoverError"
        />
      </button>

      <button
        v-if="ctx.suggestedAlbumCover.value"
        aria-label="انتخاب کاور از Spotify"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.suggestedAlbumCover.value)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Music2 aria-hidden="true" class="text-success h-3.5 w-3.5" />
          <span dir="ltr">Spotify</span>
        </span>
        <img
          :src="ctx.suggestedAlbumCover.value"
          alt="کاور قطعه از Spotify"
          class="h-24 w-24 rounded-xl object-cover shadow-md ring-2"
          :class="
            ctx.finalMetadata.track.coverUrl === ctx.suggestedAlbumCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <button
        v-if="ctx.suggestedLastfmAlbumCover.value"
        aria-label="انتخاب کاور از Last.fm"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.suggestedLastfmAlbumCover.value)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Star aria-hidden="true" class="text-warning h-3.5 w-3.5" />
          <span dir="ltr">Last.fm</span>
        </span>
        <img
          :src="ctx.suggestedLastfmAlbumCover.value"
          alt="کاور قطعه از Last.fm"
          class="h-24 w-24 rounded-xl object-cover shadow-md ring-2"
          :class="
            ctx.finalMetadata.track.coverUrl === ctx.suggestedLastfmAlbumCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <button
        v-if="mlAlbumCoverUrl"
        aria-label="انتخاب کاور از سرور ML"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(mlAlbumCoverUrl)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Bot aria-hidden="true" class="text-info h-3.5 w-3.5" />
          <span>سرور <span dir="ltr">ML</span></span>
        </span>
        <img
          :src="mlAlbumCoverUrl"
          alt="کاور قطعه از سرور ML"
          class="h-24 w-24 rounded-xl object-cover shadow-md ring-2"
          :class="
            ctx.finalMetadata.track.coverUrl === mlAlbumCoverUrl
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <div v-if="isCustomCover" class="shrink-0 p-1">
        <p class="text-tertiary mb-2 text-xs font-medium">انتخاب‌شده</p>
        <img
          :src="ctx.finalMetadata.track.coverUrl"
          alt="کاور انتخاب‌شده قطعه"
          class="ring-accent h-24 w-24 rounded-xl object-cover shadow-md ring-2"
          @error="hideBrokenImage"
        />
      </div>
    </div>

    <!-- Fetch track data -->
    <div class="mb-6">
      <Button
        :disabled="ctx.enriching.value"
        :loading="ctx.enrichingTrack.value"
        aria-label="دریافت اطلاعات و متن ترانه از اینترنت"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-cloud-download"
        label="دریافت اطلاعات از اینترنت"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.fetchSection('track')"
      />
      <p class="text-tertiary mt-1.5 text-xs">
        دریافت متن ترانه از <span dir="ltr">LRCLIB</span> و کاور از منابع خارجی.
      </p>
    </div>

    <!-- Audio Preview Player -->
    <div v-if="ctx.trackAudioUrl.value" class="mb-5">
      <AdminAudioPreview
        ref="audioPreviewRef"
        :src="ctx.trackAudioUrl.value"
        @loaded="ctx.audioDuration.value = $event"
        @playstate="ctx.audioPlaying.value = $event"
        @timeupdate="ctx.audioCurrentTime.value = $event"
      />
    </div>

    <div class="glass-panel border-border-subtle space-y-4 rounded-2xl border p-4 sm:p-5">
      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label
            class="text-tertiary mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium"
            for="track-title-input"
          >
            <span>عنوان قطعه</span>
            <template v-if="titleSuggestion">
              <Badge
                :severity="ctx.sourceSeverity(titleSuggestion.source)"
                :value="ctx.sourceLabel(titleSuggestion.source)"
                size="small"
              />
              <Badge
                :severity="ctx.confidenceSeverity(titleSuggestion.confidence)"
                :value="ctx.confidenceLabel(titleSuggestion.confidence)"
                size="small"
              />
            </template>
          </label>
          <InputText
            id="track-title-input"
            v-model="ctx.finalMetadata.track.title"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="عنوان قطعه"
          />
        </div>

        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-number-input">
            شماره قطعه
          </label>
          <InputNumber
            v-model="ctx.finalMetadata.track.trackNumber"
            :min="1"
            :use-grouping="false"
            class="w-full"
            input-class="min-h-11 w-full"
            input-id="track-number-input"
            placeholder="۱"
          />
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-duration-input">
            مدت زمان (ثانیه)
          </label>
          <InputNumber
            :model-value="ctx.finalMetadata.track.durationSeconds"
            class="w-full"
            disabled
            input-class="min-h-11 w-full text-secondary"
            input-id="track-duration-input"
          />
        </div>

        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-genre-input">
            ژانر
          </label>
          <InputText
            id="track-genre-input"
            v-model="ctx.finalMetadata.track.genre"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="مثلاً: پاپ، راک یا Rap, Hip-Hop"
          />
          <div v-if="parsedGenres.length > 0" class="mt-2 flex flex-wrap gap-1.5">
            <span
              v-for="g in parsedGenres"
              :key="g"
              class="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
            >
              {{ g }}
            </span>
          </div>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="preset in quickGenres"
              :key="preset"
              type="button"
              class="border-border-subtle text-tertiary hover:border-accent/40 hover:text-primary rounded-full border px-2 py-0.5 text-[11px] transition-colors"
              @click="addGenrePreset(preset)"
            >
              + {{ preset }}
            </button>
          </div>
        </div>

        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-language-select">
            زبان متن ترانه
          </label>
          <Select
            v-model="ctx.finalMetadata.track.language"
            :options="lyricsLanguageOptions"
            class="min-h-11 w-full"
            input-id="track-language-select"
            option-label="label"
            option-value="value"
          />
        </div>

        <div>
          <span class="text-tertiary mb-1.5 flex items-center gap-1 text-xs font-medium">
            محتوای صریح
            <Info aria-hidden="true" class="h-3.5 w-3.5" />
          </span>
          <div class="flex min-h-11 items-center gap-2.5">
            <ToggleSwitch
              v-model="ctx.finalMetadata.track.explicit"
              input-id="track-explicit-switch"
            />
            <label class="text-secondary text-xs" for="track-explicit-switch">
              {{ ctx.finalMetadata.track.explicit ? 'بله (صریح)' : 'خیر' }}
            </label>
          </div>
        </div>
      </div>

      <div>
        <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label class="text-tertiary text-xs font-medium" for="track-lyrics-input">
            متن ترانه
          </label>
          <div class="flex flex-wrap items-center gap-2">
            <Badge
              v-if="lyricsTypeSuggestion"
              :severity="lyricsTypeSuggestion.value === 'lrc' ? 'success' : 'info'"
              :value="lyricsTypeSuggestion.value === 'lrc' ? 'همگام' : 'ساده'"
              size="small"
            />
            <Badge
              v-if="lyricsSuggestion"
              :severity="ctx.sourceSeverity(lyricsSuggestion.source)"
              :value="ctx.sourceLabel(lyricsSuggestion.source)"
              size="small"
            />
            <Button
              v-if="
                ctx.trackAudioUrl.value &&
                ctx.lyricsType.value === 'lrc' &&
                ctx.finalMetadata.track.lyrics
              "
              :aria-label="ctx.showSyncedLyrics.value ? 'مخفی کردن کارائوکه' : 'نمایش حالت کارائوکه'"
              :icon="ctx.showSyncedLyrics.value ? 'pi pi-eye-slash' : 'pi pi-eye'"
              :label="ctx.showSyncedLyrics.value ? 'مخفی کردن' : 'کارائوکه'"
              class="min-h-11! rounded-xl! px-3! motion-reduce:transition-none"
              outlined
              severity="secondary"
              size="small"
              @click="ctx.showSyncedLyrics.value = !ctx.showSyncedLyrics.value"
            />
            <Button
              :aria-label="ctx.lyricsExpanded.value ? 'کوچک کردن کادر متن' : 'بزرگ کردن کادر متن'"
              class="min-h-11! min-w-11! rounded-xl! motion-reduce:transition-none"
              icon="pi pi-arrows-alt"
              severity="secondary"
              size="small"
              text
              @click="ctx.lyricsExpanded.value = !ctx.lyricsExpanded.value"
            />
          </div>
        </div>

        <!-- Live synced lyrics display -->
        <div
          v-if="ctx.showSyncedLyrics.value && ctx.trackAudioUrl.value && parsedLyrics.length > 0"
          ref="syncedLyricsContainer"
          class="bg-bg-overlay/90 border-border-subtle mb-3 max-h-64 overflow-y-auto rounded-xl border p-4"
        >
          <button
            v-for="(line, idx) in parsedLyrics"
            :key="idx"
            :ref="
              (el) => {
                if (el) syncedLyricLineRefs[idx] = el as HTMLElement
              }
            "
            class="block w-full cursor-pointer rounded-lg px-2 py-2 text-center text-sm leading-relaxed transition-colors duration-200 motion-reduce:transition-none"
            :class="{
              'bg-accent-subtle text-primary font-bold': idx === activeLyricLine,
              'text-tertiary/60': activeLyricLine >= 0 && idx < activeLyricLine,
              'text-secondary': idx > activeLyricLine || activeLyricLine < 0,
            }"
            dir="auto"
            type="button"
            @click="seekToLyric(line.timeSeconds)"
          >
            {{ line.text }}
          </button>
        </div>

        <Textarea
          id="track-lyrics-input"
          v-model="ctx.finalMetadata.track.lyrics"
          :auto-resize="true"
          :class="{ 'min-h-64': ctx.lyricsExpanded.value, 'min-h-24': !ctx.lyricsExpanded.value }"
          class="w-full font-mono text-xs leading-relaxed"
          dir="auto"
          placeholder="متن ترانه…"
        />
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-cover-url">
            نشانی کاور
          </label>
          <InputText
            id="track-cover-url"
            v-model="ctx.finalMetadata.track.coverUrl"
            class="min-h-11 w-full font-mono text-xs"
            dir="ltr"
            placeholder="https://…"
          />
        </div>

        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="track-preview-url">
            نشانی پیش‌نمایش <span dir="ltr">Spotify</span>
          </label>
          <InputText
            id="track-preview-url"
            v-model="ctx.finalMetadata.track.spotifyPreviewUrl"
            :disabled="!!spotifyPreviewUrl"
            :placeholder="spotifyPreviewUrl || 'در دسترس نیست'"
            class="text-secondary min-h-11 w-full font-mono text-xs"
            dir="ltr"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Bot, Info, Music2, Star, User } from 'lucide-vue-next'
import Select from 'primevue/select'
import { computed, onUnmounted, ref, watch } from 'vue'

import type { ParsedLine } from '@/composables/lyrics'

import AdminAudioPreview from '@/components/admin/AdminAudioPreview.vue'
import { parseLRCLines, parsePlainLines } from '@/composables/lyrics'
import { useIngestionReviewContext } from '@/composables/useIngestionReviewContext'

const ctx = useIngestionReviewContext()

const lyricsLanguageOptions = [
  { label: 'فارسی (fa)', value: 'fa' },
  { label: 'انگلیسی (en)', value: 'en' },
  { label: 'عربی (ar)', value: 'ar' },
  { label: 'ترکی (tr)', value: 'tr' },
  { label: 'تشخیص خودکار (auto)', value: 'auto' },
]

const quickGenres = ['پاپ', 'رپ', 'هیپ‌هاپ', 'سنتی', 'راک', 'الکترونیک', 'تلفیقی', 'کلاسیک']

function normalizeGenreToken(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ')
  if (!cleaned) return ''
  const lower = cleaned.toLowerCase()
  if (lower === 'hip hop' || lower === 'hip-hop' || lower === 'hiphop') return 'Hip-Hop'
  if (lower === 'r&b' || lower === 'rnb' || lower === 'r & b') return 'R&B'
  if (lower === 'هیپ هاپ' || lower === 'هیپ‌هاپ') return 'هیپ‌هاپ'
  return cleaned
}

const parsedGenres = computed(() => {
  const raw = (ctx.finalMetadata.track.genre || '').replace(/^\(\d{1,3}\)\s*/, '')
  if (!raw.trim()) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,،;/\\|•]+/)) {
    const token = normalizeGenreToken(part)
    if (!token) continue
    const key = token.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(token)
  }
  return out
})

function addGenrePreset(preset: string) {
  const current = parsedGenres.value
  if (current.some((g) => g.toLowerCase() === preset.toLowerCase())) return
  ctx.finalMetadata.track.genre = [...current, preset].join(', ')
  ctx.hasUnsavedChanges.value = true
}

const audioPreviewRef = ref<InstanceType<typeof AdminAudioPreview> | null>(null)
const embeddedCoverFailed = ref(false)
const syncedLyricLineRefs = ref<HTMLElement[]>([])
const syncedLyricsContainer = ref<HTMLElement | null>(null)
let lyricsScrollTimer: null | ReturnType<typeof setTimeout> = null

const lyricsSuggestion = computed(() => ctx.findSuggestion('lyrics'))
const lyricsTypeSuggestion = computed(() => ctx.findSuggestion('lyrics_type'))
const mlAlbumCoverUrl = computed(() => ctx.enrichment.value?.ml?.albumCoverUrl || '')
const spotifyPreviewUrl = computed(() => ctx.enrichment.value?.spotify?.previewUrl || '')
const titleSuggestion = computed(() => ctx.findSuggestion('title'))

watch(
  () => ctx.embeddedCover.value,
  () => {
    embeddedCoverFailed.value = false
  },
)

function onEmbeddedCoverError() {
  embeddedCoverFailed.value = true
  if (ctx.finalMetadata.track.coverUrl === ctx.embeddedCover.value) {
    ctx.finalMetadata.track.coverUrl =
      ctx.suggestedAlbumCover.value || ctx.suggestedLastfmAlbumCover.value || mlAlbumCoverUrl.value || ''
  }
}

const isCustomCover = computed(() => {
  const url = ctx.finalMetadata.track.coverUrl
  if (!url) return false
  return (
    url !== ctx.embeddedCover.value &&
    url !== ctx.suggestedAlbumCover.value &&
    url !== ctx.suggestedLastfmAlbumCover.value &&
    url !== mlAlbumCoverUrl.value
  )
})

const sameCoverAsAlbum = computed(() => {
  const trackCover = ctx.finalMetadata.track.coverUrl?.trim()
  const albumCover = ctx.finalMetadata.album.coverUrl?.trim()
  return Boolean(trackCover && albumCover && trackCover === albumCover)
})

const parsedLyrics = computed<ParsedLine[]>(() => {
  const text = ctx.finalMetadata.track.lyrics
  if (!text) return []
  return ctx.lyricsType.value === 'lrc' ? parseLRCLines(text) : parsePlainLines(text)
})

const activeLyricLine = computed(() => {
  const t = ctx.audioCurrentTime.value
  const lines = parsedLyrics.value
  for (let i = lines.length - 1; i >= 0; i--) {
    if (t >= lines[i]!.timeSeconds) return i
  }
  return -1
})

watch(activeLyricLine, (idx) => {
  if (lyricsScrollTimer) clearTimeout(lyricsScrollTimer)
  lyricsScrollTimer = setTimeout(() => {
    if (idx < 0 || !syncedLyricsContainer.value) return
    const target = syncedLyricLineRefs.value[idx]
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' })
  }, 80)
})

onUnmounted(() => {
  if (lyricsScrollTimer) clearTimeout(lyricsScrollTimer)
})

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}

function seekToLyric(seconds: number) {
  ctx.seekAudio(seconds)
  audioPreviewRef.value?.setCurrentTime(seconds)
}

function selectCover(url: null | string) {
  if (!url) return
  ctx.finalMetadata.track.coverUrl = url
  ctx.hasUnsavedChanges.value = true
}
</script>
