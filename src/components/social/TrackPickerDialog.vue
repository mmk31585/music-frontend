<template>
  <Teleport to="body">
    <Transition name="track-picker-fade">
      <div
        v-if="visible"
        class="surface-card fixed inset-0 z-[100] flex items-start justify-center bg-black/60 pt-16 md:pt-24"
        @click.self="close"
      >
        <div
          class="from-surface-overlay to-surface-raised ring-border-default mx-4 w-full max-w-xl overflow-hidden rounded-2xl bg-linear-to-b shadow-2xl ring-1"
        >
          <div class="border-border-default flex items-center justify-between border-b px-4 py-3">
            <h2 class="text-primary text-sm font-bold">{{ title }}</h2>
            <button
              type="button"
              class="bg-surface-active text-secondary hover:bg-surface-hover flex h-7 w-7 items-center justify-center rounded-full text-xs transition"
              @click="close"
              aria-label="Close"
            >
              <X aria-hidden="true" class="" />
            </button>
          </div>

          <div class="border-border-default relative flex items-center border-b px-4">
            <Search aria-hidden="true" class="text-secondary text-sm" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              placeholder="Search tracks..."
              aria-label="Search tracks"
              autofocus
              class="text-primary placeholder:text-tertiary flex-1 bg-transparent px-3 py-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary-400)]/50"
              @input="onInput"
              @keydown="onKeydown"
            />
            <Loader2
              aria-hidden="true"
              v-if="searching"
              class="text-secondary animate-spin text-xs"
            />
          </div>

          <div class="max-h-72 overflow-y-auto p-2">
            <div v-if="!query" class="text-tertiary flex items-center justify-center py-12 text-xs">
              <Headphones aria-hidden="true" class="mr-2" /> Type to search for tracks
            </div>

            <div
              v-else-if="searching"
              class="text-secondary flex items-center justify-center py-12 text-xs"
            >
              <div class="flex flex-col items-center gap-2">
                <div class="flex gap-1">
                  <div
                    class="h-2 w-2 animate-bounce rounded-full bg-slate-500 [animation-delay:0ms]"
                  />
                  <div
                    class="h-2 w-2 animate-bounce rounded-full bg-slate-500 [animation-delay:150ms]"
                  />
                  <div
                    class="h-2 w-2 animate-bounce rounded-full bg-slate-500 [animation-delay:300ms]"
                  />
                </div>
                <span>Searching...</span>
              </div>
            </div>

            <div
              v-else-if="!results.length"
              class="text-tertiary flex items-center justify-center py-12 text-xs"
            >
              <Info aria-hidden="true" class="mr-2" /> No tracks found for "{{ query }}"
            </div>

            <div v-else class="space-y-1">
              <div
                v-for="(track, i) in results"
                :key="track.id"
                role="option"
                :aria-selected="focusedIdx === i"
                tabindex="0"
                class="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-transform outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                :class="focusedIdx === i ? 'bg-white/12 ring-1 ring-white/20' : 'hover:bg-white/8'"
                @click="selectTrack(track)"
                @mouseenter="focusedIdx = i"
                @keydown.enter="selectTrack(track)"
                @keydown.space.prevent="selectTrack(track)"
              >
                <div
                  class="bg-surface-active relative h-10 w-10 shrink-0 overflow-hidden rounded-lg"
                >
                  <img
                    v-if="track.cover_url"
                    :src="track.cover_url"
                    :alt="track.title"
                    loading="lazy"
                    class="h-full w-full object-cover"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Headphones aria-hidden="true" class="text-tertiary text-xs" />
                  </div>
                  <div
                    class="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100"
                  >
                    <Plus aria-hidden="true" class="text-primary text-xs" />
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate text-sm font-medium">{{ track.title }}</p>
                  <p class="text-secondary truncate text-xs">
                    {{ track.artist_name || 'Unknown' }}
                  </p>
                </div>
                <span
                  v-if="track.duration_seconds"
                  class="text-tertiary shrink-0 text-xs tabular-nums"
                >
                  {{ fmtDuration(track.duration_seconds) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { Headphones, Info, Loader2, Plus, Search, X } from 'lucide-vue-next'
import { nextTick, onUnmounted, ref, watch } from 'vue'

import type { Track } from '@/services/api/catalog/tracks'

import { useSearchApi } from '@/services/api/catalog/search'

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
    const res = await searchApi.searchCatalog({ limit: 10, query: term, type: 'tracks' }, {
      signal: abortController.signal,
    } as Record<string, unknown>)
    results.value = (res.tracks ?? []) as unknown as Track[]
  } catch (err) {
    if (
      (err as Record<string, unknown>)?.name === 'AbortError' ||
      (err as Record<string, unknown>)?.code === 'ERR_CANCELED'
    )
      return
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
.track-picker-fade-enter-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}
.track-picker-fade-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}
.track-picker-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.98);
}
.track-picker-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.98);
}
</style>
