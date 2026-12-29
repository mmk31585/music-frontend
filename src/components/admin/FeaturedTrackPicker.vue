<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="!saving"
    :draggable="false"
    :style="{ width: 'min(560px, calc(100vw - 2rem))' }"
    :pt="{
      root: {
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
      header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
      content: { class: 'bg-transparent! px-5! pt-0! pb-3!' },
      footer: { class: 'bg-transparent! border-0! px-5! pt-2! pb-5!' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
    }"
  >
    <template #header>
      <div class="flex items-center gap-3" dir="rtl">
        <div
          class="bg-info-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <Search aria-hidden="true" class="text-info h-4.5 w-4.5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary truncate text-base font-semibold">
            {{ title || 'انتخاب آهنگ' }}
          </h3>
          <p class="text-tertiary text-xs">
            یک آهنگ از کاتالوگ را برای نمایش در بخش ویژه انتخاب کنید.
          </p>
        </div>
      </div>
    </template>

    <div class="mt-2 space-y-4" dir="rtl">
      <div>
        <label for="featured-track-search" class="text-secondary mb-1.5 block text-xs font-medium">
          جستجوی آهنگ‌ها
        </label>
        <div class="relative">
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3 h-4 w-4 -translate-y-1/2"
          />
          <InputText
            id="featured-track-search"
            v-model="query"
            placeholder="نام آهنگ یا هنرمند را بنویسید…"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! ps-10!"
            @input="onSearchInput"
          />
        </div>
      </div>

      <div class="max-h-80 overflow-y-auto rounded-xl border border-border-subtle">
        <div
          v-if="searching"
          class="text-tertiary flex items-center justify-center gap-2 py-10 text-sm"
        >
          <Loader2 aria-hidden="true" class="h-4 w-4 animate-spin motion-reduce:animate-none" />
          <span>در حال جستجو…</span>
        </div>

        <div
          v-else-if="!query.trim()"
          class="text-tertiary flex items-center justify-center px-4 py-12 text-center text-sm"
        >
          برای جستجو نام آهنگ یا هنرمند را وارد کنید.
        </div>

        <div
          v-else-if="results.length === 0"
          class="text-tertiary flex items-center justify-center px-4 py-12 text-center text-sm"
        >
          آهنگی مطابق با جستجو یافت نشد.
        </div>

        <div v-else class="divide-border-subtle divide-y">
          <button
            v-for="track in results"
            :key="track.id"
            type="button"
            class="flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 py-3 text-start transition-colors motion-reduce:transition-none"
            :class="
              selectedTrack && String(selectedTrack.id) === String(track.id)
                ? 'bg-accent-subtle text-primary'
                : 'hover:bg-surface-hover'
            "
            @click="selectedTrack = track"
            @dblclick="confirmTrack(track)"
          >
            <div
              class="bg-surface-2 border-border-subtle h-11 w-11 shrink-0 overflow-hidden rounded-lg border"
            >
              <img
                v-if="track.cover_url"
                :src="track.cover_url"
                :alt="track.title"
                class="h-full w-full object-cover"
                @error="($event.target as HTMLImageElement).style.display = 'none'"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-medium" :title="track.title">
                {{ track.title }}
              </p>
              <p
                class="text-tertiary truncate text-xs"
                :title="track.artist_name ?? undefined"
              >
                {{ track.artist_name || 'هنرمند ناشناس' }}
              </p>
            </div>
            <span class="text-tertiary shrink-0 text-xs tabular-nums">
              {{ track.duration_seconds ? formatTimePersian(track.duration_seconds) : '—' }}
            </span>
            <Check
              v-if="selectedTrack && String(selectedTrack.id) === String(track.id)"
              aria-hidden="true"
              class="text-accent h-4 w-4 shrink-0"
            />
          </button>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2.5" dir="rtl">
        <Button
          label="انصراف"
          text
          :disabled="saving"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="visible = false"
        />
        <Button
          :label="selectedTrack ? 'انتخاب آهنگ' : 'موردی انتخاب نشده'"
          icon="pi pi-check"
          :disabled="!selectedTrack || saving"
          :loading="saving"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4! disabled:opacity-50!"
          @click="confirmSelect"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Check, Loader2, Music, Search } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { onUnmounted, ref, watch } from 'vue'

import type { Track } from '@/services/api/catalog/tracks'

import { useSearchApi } from '@/services/api/catalog/search'
import { formatTimePersian } from '@/utils/persian'

const visible = defineModel<boolean>({ default: false })

defineProps<{
  saving?: boolean
  title?: string
}>()

const emit = defineEmits<{
  select: [track: { id: string; title: string }]
}>()

const searchApi = useSearchApi()

const query = ref('')
const results = ref<Track[]>([])
const selectedTrack = ref<null | Track>(null)
const searching = ref(false)
let debounceTimer: null | ReturnType<typeof setTimeout> = null
let lastSearchTerm = ''

watch(
  () => visible.value,
  (isOpen) => {
    if (isOpen) {
      query.value = ''
      results.value = []
      selectedTrack.value = null
      searching.value = false
    }
  },
)

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})

function confirmSelect() {
  if (!selectedTrack.value) return
  confirmTrack(selectedTrack.value)
}

function confirmTrack(track: Track) {
  emit('select', { id: String(track.id), title: track.title })
  visible.value = false
}

function onSearchInput() {
  const term = query.value.trim()
  if (debounceTimer) clearTimeout(debounceTimer)

  if (!term) {
    lastSearchTerm = ''
    results.value = []
    selectedTrack.value = null
    searching.value = false
    return
  }

  lastSearchTerm = term
  debounceTimer = setTimeout(async () => {
    searching.value = true
    try {
      const searchResults = await searchApi.searchCatalog({
        limit: 20,
        query: term,
        type: 'tracks',
      })
      if (lastSearchTerm !== term) return
      results.value = (searchResults.tracks ?? []).map(
        (t): Track => ({
          album_id: t.albumId ?? null,
          artist_id: t.artistId ?? null,
          artist_name: t.artists?.[0]?.name ?? null,
          artists: t.artists?.map((a) => ({
            artist_id: a.artistId ?? null,
            name: a.name,
            position: a.position,
            role: a.role,
            slug: a.slug,
          })),
          audio_media_id: null,
          audio_url: t.audioUrl ?? null,
          cover_media_id: null,
          cover_url: t.coverUrl ?? null,
          created_at: t.createdAt ?? null,
          duration_seconds: t.durationSeconds,
          explicit: t.explicit,
          genres: t.genres ?? [],
          id: t.id,
          is_public: t.isPublic,
          play_count: t.playCount,
          slug: t.slug ?? undefined,
          title: t.title,
          track_number: t.trackNumber ?? null,
          updated_at: null,
        }),
      )
      selectedTrack.value = null
    } catch {
      if (lastSearchTerm === term) results.value = []
    } finally {
      if (lastSearchTerm === term) searching.value = false
    }
  }, 300)
}
</script>
