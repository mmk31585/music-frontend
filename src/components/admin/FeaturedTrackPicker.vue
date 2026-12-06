<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="true"
    :draggable="false"
    :style="{ width: '560px' }"
    :pt="{
      root: { class: 'border-white/6! bg-surface-raised! rounded-2xl! shadow-2xl!' },
      header: { class: 'bg-transparent! border-0! pb-2!' },
      content: { class: 'bg-transparent! px-6! pt-0! pb-2!' },
      footer: { class: 'bg-transparent! border-0!' },
      mask: { class: 'surface-card!' },
    }"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
          <Search aria-hidden="true" class="text-blue-400" />
        </div>
        <div>
          <h3 class="text-base font-semibold text-white">{{ title }}</h3>
          <p class="text-xs text-slate-500">{{ $t('featured.pick_track_description') }}</p>
        </div>
      </div>
    </template>

    <div class="mt-4 space-y-4">
      <!-- Search -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.search_tracks') }}
        </label>
        <div class="relative">
          <Search
            aria-hidden="true"
            class="absolute left-3 top-3 text-xs text-slate-500"
          />
          <InputText
            v-model="query"
            placeholder="{{ $t('featured.search_placeholder') }}"
            class="w-full pl-9 rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600! focus:border-emerald-500/40!"
            @input="onSearchInput"
          />
        </div>
      </div>

      <!-- Results -->
      <div class="max-h-96 overflow-y-auto">
        <div v-if="searching" class="flex items-center justify-center py-8 text-xs text-slate-500">
          {{ $t('featured.searching') }}
        </div>

        <div v-else-if="!query" class="flex items-center justify-center py-12 text-xs text-slate-500">
          {{ $t('featured.type_to_search') }}
        </div>

        <div v-else-if="results.length === 0" class="flex items-center justify-center py-12 text-xs text-slate-500">
          {{ $t('featured.no_tracks_found') }}
        </div>

        <div v-else class="divide-y divide-white/6">
          <div
            v-for="track in results"
            :key="track.id"
            class="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-white/5 rounded-xl"
            @click="selectTrack(track)"
          >
            <div
              class="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-white/6"
            >
              <img
                v-if="track.cover_url"
                :src="track.cover_url"
                :alt="track.title"
                class="h-full w-full object-cover"
                @error="($event.target as HTMLImageElement).style.display = 'none'"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Music aria-hidden="true" class="text-xs text-slate-700" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-white" :title="track.title">
                {{ track.title }}
              </p>
              <p class="truncate text-xs text-slate-500" :title="track.artist_name">
                {{ track.artist_name || $t('common.unknown_artist') }}
              </p>
            </div>
            <span class="text-xs text-slate-600 tabular-nums shrink-0">
              {{ track.duration_seconds ? Math.floor(track.duration_seconds / 60) + ':' + String(track.duration_seconds % 60).padStart(2, '0') : '—' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          label="{{ $t('common.cancel') }}"
          text
          :disabled="saving"
          class="text-slate-400! hover:text-white!"
          @click="visible = false"
        />
        <Button
          :label="selectedTrack ? $t('featured.select') : $t('common.no_selection')"
          :disabled="!selectedTrack || saving"
          :loading="saving"
          class="rounded-xl! bg-emerald-500! text-black! hover:bg-emerald-400!"
          @click="confirmSelect"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Music, Search } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { computed, ref, watch } from 'vue'

import type { Track } from '@/services/api/catalog/tracks'

import { useSearchApi } from '@/services/api/catalog/search'

const visible = defineModel<boolean>({ default: false })

const props = defineProps<{
  saving?: boolean
  title?: string
}>()

const emit = defineEmits<{
  select: [trackId: string]
}>()

const searchApi = useSearchApi()

const query = ref('')
const results = ref<Track[]>([])
const searching = ref(false)
let debounceTimer: null | ReturnType<typeof setTimeout> = null
let lastSearchTerm = ''

const selectedTrack = computed(() => results.value.find((t) => t.id === query.value.trim()) || null)

watch(
  () => visible.value,
  (v) => {
    if (v) {
      query.value = ''
      results.value = []
    }
  },
)

function confirmSelect() {
  if (!selectedTrack.value) return
  emit('select', selectedTrack.value.id)
  visible.value = false
}

function onSearchInput() {
  const term = query.value.trim()
  if (!term) {
    results.value = []
    searching.value = false
    return
  }

  if (debounceTimer) clearTimeout(debounceTimer)
  lastSearchTerm = term
  debounceTimer = setTimeout(async () => {
    searching.value = true
    try {
      const searchResults = await searchApi.searchTracks({ limit: 20, q: term })
      // Discard stale responses
      if (lastSearchTerm !== term) return
      results.value = Array.isArray(searchResults) ? searchResults : []
    } catch {
      results.value = []
    } finally {
      if (lastSearchTerm === term) searching.value = false
    }
  }, 300)
}

function selectTrack(track: Track) {
  emit('select', track.id)
  visible.value = false
}
</script>
