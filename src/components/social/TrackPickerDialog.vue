<template>
  <Teleport to="body">
    <Transition name="track-picker-fade">
      <div
        v-if="visible"
        dir="rtl"
        class="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-sm md:pt-24"
        @click.self="close"
      >
        <div
          class="bg-surface-1 border-border-default w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl"
        >
          <!-- Header -->
          <div class="border-border-subtle flex items-center justify-between border-b px-5 py-3.5">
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
          <div class="border-border-subtle relative flex items-center border-b px-4">
            <Search class="text-tertiary h-4 w-4 shrink-0" aria-hidden="true" />
            <input
              ref="inputRef"
              v-model="query"
              type="search"
              placeholder="جستجوی نام آهنگ یا خواننده..."
              aria-label="جستجوی آهنگ"
              autofocus
              class="text-primary placeholder:text-tertiary min-h-[48px] flex-1 bg-transparent px-3 py-3 text-sm outline-none"
              @input="onInput"
              @keydown="onKeydown"
            />
            <Loader2
              v-if="searching"
              class="text-accent h-4 w-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
          </div>

          <!-- Results -->
          <div class="max-h-80 overflow-y-auto p-2">
            <div
              v-if="!query.trim()"
              class="text-tertiary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Headphones class="h-7 w-7 opacity-40" aria-hidden="true" />
              <span>برای پیدا کردن آهنگ تایپ کنید</span>
            </div>

            <div
              v-else-if="searching"
              class="text-secondary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Loader2 class="text-accent h-5 w-5 animate-spin" aria-hidden="true" />
              <span>در حال جستجو...</span>
            </div>

            <div
              v-else-if="!results.length"
              class="text-tertiary flex flex-col items-center justify-center gap-2 py-12 text-xs"
            >
              <Info class="h-6 w-6 opacity-40" aria-hidden="true" />
              <span>آهنگی برای «{{ query }}» پیدا نشد</span>
            </div>

            <div v-else class="space-y-1">
              <button
                v-for="(track, i) in results"
                :key="track.id"
                type="button"
                role="option"
                :aria-selected="focusedIdx === i"
                class="group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/50"
                :class="
                  focusedIdx === i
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
                  <div
                    class="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100"
                  >
                    <Plus class="h-4 w-4 text-white" aria-hidden="true" />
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
                  v-if="track.duration_seconds"
                  class="text-tertiary shrink-0 text-xs tabular-nums"
                  dir="ltr"
                >
                  {{ fmtDuration(track.duration_seconds) }}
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
import { Headphones, Info, Loader2, Music, Plus, Search, X } from 'lucide-vue-next'
import { nextTick, onUnmounted, ref, watch } from 'vue'

import type { Track } from '@/services/api/catalog/tracks'

import { useSearchApi } from '@/services/api/catalog/search'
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

const query = ref('')
const results = ref<Track[]>([])
const searching = ref(false)
let debounceTimer: null | ReturnType<typeof setTimeout> = null
let abortController: AbortController | null = null
const inputRef = ref<HTMLInputElement | null>(null)
const focusedIdx = ref(-1)

function trackCover(track: Track): string {
  const t = track as unknown as Record<string, unknown>
  const url = t.cover_url || t.cover_small || t.coverUrl || t.album_cover_url || t.image_url
  return typeof url === 'string' ? url : ''
}

function trackArtist(track: Track): string {
  const t = track as unknown as Record<string, unknown>
  return String(t.artist_name || t.artistName || 'هنرمند ناشناس')
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      focusedIdx.value = -1
      nextTick(() => {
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
    const res = await searchApi.searchCatalog({ limit: 12, query: term, type: 'tracks' }, {
      signal: abortController.signal,
    } as Record<string, unknown>)
    results.value = (res.tracks ?? []) as unknown as Track[]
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
  debounceTimer = setTimeout(doSearch, 250)
  focusedIdx.value = -1
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (focusedIdx.value < results.value.length - 1) focusedIdx.value++
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (focusedIdx.value > 0) focusedIdx.value--
  } else if (e.key === 'Enter' && focusedIdx.value >= 0) {
    e.preventDefault()
    const track = results.value[focusedIdx.value]
    if (track) selectTrack(track)
  } else if (e.key === 'Escape') {
    close()
  }
}

function selectTrack(track: Track) {
  emit('select', track)
  query.value = ''
  results.value = []
}

onUnmounted(() => {
  abortController?.abort()
  if (debounceTimer) clearTimeout(debounceTimer)
})

function close() {
  emit('update:visible', false)
}

function fmtDuration(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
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
