<template>
  <Teleport to="body">
    <Transition name="track-picker-fade">
      <div
        v-if="visible"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        :aria-label="title || 'انتخاب آهنگ'"
        class="fixed inset-0 z-[100] flex items-start justify-center bg-black/65 p-4 pt-14 backdrop-blur-sm md:pt-24"
        @click.self="close"
      >
        <div
          class="bg-surface-1 border-border-default flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
        >
          <!-- Header -->
          <div class="border-border-subtle flex shrink-0 items-center justify-between border-b px-5 py-3.5">
            <h2 class="text-primary text-sm font-bold">{{ title || 'انتخاب آهنگ' }}</h2>
            <button
              type="button"
              class="bg-surface-2 text-secondary hover:bg-surface-3 hover:text-primary flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition"
              aria-label="بستن"
              @click="close"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <!-- Search Input -->
          <div class="border-border-subtle relative flex shrink-0 items-center border-b px-4">
            <Search class="text-tertiary h-4 w-4 shrink-0" aria-hidden="true" />
            <input
              ref="inputRef"
              v-model="query"
              type="search"
              placeholder="جستجوی نام آهنگ..."
              aria-label="جستجوی آهنگ"
              class="text-primary placeholder:text-tertiary min-h-[48px] flex-1 bg-transparent px-3 py-3 text-sm outline-none"
              @input="onInput"
              @keydown="onKeydown"
            />
            <button
              v-if="query"
              type="button"
              class="text-tertiary hover:text-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition"
              aria-label="پاک کردن جستجو"
              @click="clearQuery"
            >
              <X class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <Loader2
              v-if="searching"
              class="text-accent ms-1 h-4 w-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
          </div>

          <!-- Results / Personal Suggestions -->
          <div class="scroll-bar min-h-0 flex-1 overflow-y-auto p-2.5">
            <!-- Section label -->
            <div
              v-if="displayTracks.length && !searching && !loadingSuggestions"
              class="text-tertiary flex items-center gap-1.5 px-2.5 pt-1 pb-2 text-[11px] font-semibold"
            >
              <Sparkles v-if="!query.trim()" class="text-accent h-3.5 w-3.5" aria-hidden="true" />
              <Music v-else class="text-accent h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ sectionLabel }}</span>
            </div>

            <!-- Loading -->
            <div
              v-if="(query.trim() && searching) || (!query.trim() && loadingSuggestions)"
              class="text-secondary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Loader2 class="text-accent h-5 w-5 animate-spin" aria-hidden="true" />
              <span>{{ query.trim() ? 'در حال جستجوی آهنگ...' : 'در حال دریافت پیشنهادها...' }}</span>
            </div>

            <!-- Empty search -->
            <div
              v-else-if="query.trim() && !results.length"
              class="text-tertiary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Info class="h-6 w-6 opacity-40" aria-hidden="true" />
              <span>آهنگی برای «{{ query }}» پیدا نشد</span>
            </div>

            <!-- Empty suggestions fallback -->
            <div
              v-else-if="!displayTracks.length"
              class="text-tertiary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Headphones class="h-7 w-7 opacity-40" aria-hidden="true" />
              <span>برای پیدا کردن آهنگ نام آن را تایپ کنید</span>
            </div>

            <!-- Track list -->
            <div v-else class="space-y-1">
              <button
                v-for="(track, i) in displayTracks"
                :key="track.id"
                type="button"
                role="option"
                :aria-selected="focusedIdx === i"
                class="group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                :class="
                  addedIds.has(String(track.id))
                    ? 'bg-accent/10 ring-accent/25 ring-1'
                    : focusedIdx === i
                      ? 'bg-surface-3 ring-border-default ring-1'
                      : 'hover:bg-surface-2'
                "
                @click="selectTrack(track)"
                @mouseenter="focusedIdx = i"
              >
                <div
                  class="bg-surface-3 border-border-subtle relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border"
                >
                  <img
                    v-if="trackCover(track)"
                    :src="trackCover(track)"
                    :alt="track.title"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Music class="text-tertiary h-4 w-4" aria-hidden="true" />
                  </div>
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ track.title }}</bdi>
                  </p>
                  <p class="text-secondary truncate text-xs">
                    <bdi>{{ trackArtist(track) }}</bdi>
                  </p>
                </div>

                <span
                  v-if="trackDurationSeconds(track) > 0"
                  class="text-tertiary hidden shrink-0 font-mono text-[11px] tabular-nums sm:inline"
                  dir="ltr"
                >
                  {{ fmtDuration(trackDurationSeconds(track)) }}
                </span>

                <span
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition"
                  :class="
                    addedIds.has(String(track.id))
                      ? 'bg-accent text-accent-text'
                      : 'bg-surface-2 text-secondary group-hover:bg-accent group-hover:text-accent-text'
                  "
                  aria-hidden="true"
                >
                  <Check v-if="addedIds.has(String(track.id))" class="h-4 w-4" />
                  <Plus v-else class="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { Check, Headphones, Info, Loader2, Music, Plus, Search, Sparkles, X } from 'lucide-vue-next'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'

import type { Track } from '@/services/api/catalog/tracks'

import { useSearchApi } from '@/services/api/catalog/search'
import { useHomeApi } from '@/services/api/home'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useUserAuthStore } from '@/stores/user-auth'
import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  title?: string
  visible: boolean
}>()

const emit = defineEmits<{
  select: [track: Track]
  'update:visible': [value: boolean]
}>()

const searchApi = useSearchApi()
const recsApi = useRecommendationsApi()
const homeApi = useHomeApi()
const auth = useUserAuthStore()

const query = ref('')
const results = ref<Track[]>([])
const suggestions = ref<Track[]>([])
const suggestionSource = ref<'for-you' | 'popular'>('popular')
const searching = ref(false)
const loadingSuggestions = ref(false)
const addedIds = ref(new Set<string>())
let debounceTimer: null | ReturnType<typeof setTimeout> = null
let abortController: AbortController | null = null
const inputRef = ref<HTMLInputElement | null>(null)
const focusedIdx = ref(-1)

const displayTracks = computed(() => (query.value.trim() ? results.value : suggestions.value))

const sectionLabel = computed(() => {
  if (query.value.trim()) return `نتایج آهنگ‌ها (${results.value.length})`
  return suggestionSource.value === 'for-you' ? 'پیشنهاد ویژه برای شما' : 'آهنگ‌های محبوب و پیشنهادی'
})

function extractTracksOnly(rawItems: unknown[]): Track[] {
  const out: Track[] = []
  const seen = new Set<string>()
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    // Skip any artist/album items if a mixed response is returned
    const kind = String(rec.type ?? rec.kind ?? '').toLowerCase()
    if (kind === 'artist' || kind === 'album' || kind === 'playlist') continue
    const id = String(rec.id ?? rec.track_id ?? '').trim()
    const title = String(rec.title ?? rec.name ?? '').trim()
    if (!id || !title || seen.has(id)) continue
    seen.add(id)
    out.push({
      ...rec,
      id,
      title,
    } as unknown as Track)
  }
  return out
}

function trackCover(track: Track): string {
  const t = track as unknown as Record<string, unknown>
  const url =
    t.cover_url ||
    t.cover_medium ||
    t.cover_small ||
    t.cover_large ||
    t.coverUrl ||
    t.album_cover_url ||
    t.image_url
  return typeof url === 'string' ? url : ''
}

function trackArtist(track: Track): string {
  const t = track as unknown as Record<string, unknown>
  if (typeof t.artist_name === 'string' && t.artist_name.trim()) return t.artist_name.trim()
  if (typeof t.artistName === 'string' && t.artistName.trim()) return t.artistName.trim()
  if (Array.isArray(t.artists) && t.artists.length > 0) {
    const names = t.artists
      .map((a) => (typeof a === 'string' ? a : (a as Record<string, unknown>)?.name))
      .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
    if (names.length > 0) return names.join('، ')
  }
  const artist = t.artist as Record<string, unknown> | undefined
  if (artist && typeof artist.name === 'string' && artist.name.trim()) return artist.name.trim()
  return 'هنرمند ناشناس'
}

function trackDurationSeconds(track: Track): number {
  const t = track as unknown as Record<string, unknown>
  if (typeof t.duration_seconds === 'number' && Number.isFinite(t.duration_seconds)) {
    return t.duration_seconds
  }
  if (typeof t.durationSeconds === 'number' && Number.isFinite(t.durationSeconds)) {
    return t.durationSeconds
  }
  if (typeof t.duration_ms === 'number' && Number.isFinite(t.duration_ms)) {
    return Math.round(t.duration_ms / 1000)
  }
  return 0
}

async function fetchSuggestions() {
  loadingSuggestions.value = true
  try {
    if (auth.isAuthenticated) {
      try {
        const forYou = await recsApi.getForYou({ limit: 12 }, { silent: true })
        const list = Array.isArray(forYou)
          ? forYou
          : Array.isArray((forYou as unknown as { items?: unknown[] })?.items)
            ? (forYou as unknown as { items: unknown[] }).items
            : []
        const tracks = extractTracksOnly(list)
        if (tracks.length > 0) {
          suggestions.value = tracks
          suggestionSource.value = 'for-you'
          return
        }
      } catch {
        // Fall through to public popular tracks
      }
    }

    const popular = await homeApi.getPopular({ limit: 12 })
    const popularItems = Array.isArray(popular)
      ? popular
      : Array.isArray((popular as unknown as { items?: unknown[] })?.items)
        ? (popular as unknown as { items: unknown[] }).items
        : []
    const tracks = extractTracksOnly(popularItems)
    if (tracks.length > 0) {
      suggestions.value = tracks
      suggestionSource.value = 'popular'
      return
    }

    const releases = await homeApi.getNewReleases({ limit: 12 })
    const releaseItems = Array.isArray(releases)
      ? releases
      : Array.isArray((releases as unknown as { items?: unknown[] })?.items)
        ? (releases as unknown as { items: unknown[] }).items
        : []
    suggestions.value = extractTracksOnly(releaseItems)
    suggestionSource.value = 'popular'
  } catch {
    suggestions.value = []
  } finally {
    loadingSuggestions.value = false
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      focusedIdx.value = -1
      addedIds.value = new Set()
      if (suggestions.value.length === 0) {
        void fetchSuggestions()
      }
      void nextTick(() => {
        inputRef.value?.focus()
        inputRef.value?.select()
      })
    } else {
      query.value = ''
      results.value = []
    }
  },
)

async function doSearch() {
  const term = query.value.trim()
  if (!term) {
    results.value = []
    searching.value = false
    return
  }

  abortController?.abort()
  abortController = new AbortController()

  searching.value = true
  try {
    // Use default 'all' catalog search (consistent with SearchOverlay) and keep strictly tracks
    const res = await searchApi.searchCatalog({ limit: 16, query: term }, {
      signal: abortController.signal,
    } as Record<string, unknown>)
    const rawTracks = Array.isArray(res?.tracks) ? res.tracks : []
    results.value = extractTracksOnly(rawTracks)
  } catch (err) {
    if (
      (err as Record<string, unknown>)?.name === 'AbortError' ||
      (err as Record<string, unknown>)?.code === 'ERR_CANCELED'
    ) {
      return
    }
    results.value = []
  } finally {
    searching.value = false
  }
}

function onInput() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    void doSearch()
  }, 240)
  focusedIdx.value = -1
}

function clearQuery() {
  query.value = ''
  results.value = []
  focusedIdx.value = -1
  inputRef.value?.focus()
}

function onKeydown(e: KeyboardEvent) {
  const list = displayTracks.value
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (focusedIdx.value < list.length - 1) focusedIdx.value++
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (focusedIdx.value > 0) focusedIdx.value--
  } else if (e.key === 'Enter' && focusedIdx.value >= 0) {
    e.preventDefault()
    const track = list[focusedIdx.value]
    if (track) selectTrack(track)
  } else if (e.key === 'Escape') {
    close()
  }
}

function selectTrack(track: Track) {
  emit('select', track)
  const next = new Set(addedIds.value)
  next.add(String(track.id))
  addedIds.value = next
}

onUnmounted(() => {
  abortController?.abort()
  if (debounceTimer) clearTimeout(debounceTimer)
})

function close() {
  emit('update:visible', false)
}

function fmtDuration(s: number) {
  const total = Math.max(0, Math.round(s))
  const m = Math.floor(total / 60)
  const sec = total % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}
</script>

<style scoped>
.track-picker-fade-enter-active,
.track-picker-fade-leave-active {
  transition: opacity 180ms ease;
}

.track-picker-fade-enter-from,
.track-picker-fade-leave-to {
  opacity: 0;
}
</style>
