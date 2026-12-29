<template>
  <Dialog
    :visible="visible"
    modal
    :draggable="false"
    dir="rtl"
    aria-labelledby="add-to-playlist-title"
    :style="{ maxWidth: '27rem', width: 'calc(100vw - 2rem)' }"
    :pt="{
      root: 'atp-dialog overflow-hidden rounded-3xl',
      mask: 'atp-dialog-mask',
      header: 'atp-dialog-header border-b px-4 py-3.5 sm:px-5',
      content: 'atp-dialog-content p-0',
    }"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div dir="rtl" class="flex min-w-0 items-center gap-2.5">
        <div class="bg-accent/15 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
          <ListMusic aria-hidden="true" class="h-4 w-4" />
        </div>
        <div class="min-w-0 text-start">
          <span id="add-to-playlist-title" class="text-primary block text-sm font-bold">
            افزودن به پلی‌لیست
          </span>
          <p v-if="trackTitle" class="text-tertiary truncate text-xs">
            <bdi>{{ trackTitle }}</bdi>
          </p>
        </div>
      </div>
    </template>

    <div dir="rtl" class="flex max-h-[68vh] flex-col">
      <!-- Inline Quick-Create Section -->
      <div class="border-border-subtle shrink-0 border-b p-3">
        <button
          v-if="!showQuickCreate"
          type="button"
          class="bg-surface-2/80 border-border-default hover:border-accent/45 hover:bg-surface-2 text-primary flex w-full items-center gap-2.5 rounded-xl border border-dashed px-3 py-2.5 text-start text-sm font-semibold transition"
          @click="openQuickCreate"
        >
          <span class="bg-accent/15 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
            <Plus aria-hidden="true" class="h-4 w-4" />
          </span>
          <span>ساخت پلی‌لیست جدید</span>
        </button>

        <form
          v-else
          class="bg-surface-2/70 border-border-subtle space-y-3 rounded-2xl border p-3"
          @submit.prevent="createAndAdd"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-primary text-xs font-bold">ساخت پلی‌لیست جدید</span>
            <button
              type="button"
              :disabled="creating"
              class="text-tertiary hover:text-primary rounded-lg p-1 transition disabled:opacity-50"
              aria-label="بستن فرم ساخت پلی‌لیست"
              @click="closeQuickCreate"
            >
              <X aria-hidden="true" class="h-3.5 w-3.5" />
            </button>
          </div>

          <input
            ref="quickCreateInputRef"
            v-model="newPlaylistName"
            type="text"
            placeholder="نام پلی‌لیست (مثلاً: گلچین شبانه)"
            aria-label="نام پلی‌لیست جدید"
            class="bg-surface-1 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[40px] w-full rounded-xl border px-3 py-2 text-start text-sm outline-none transition"
          />

          <div class="flex items-center justify-between gap-2">
            <label
              for="atp-quick-create-public"
              class="text-secondary flex cursor-pointer items-center gap-2 text-xs font-medium"
            >
              <Globe v-if="newIsPublic" aria-hidden="true" class="text-accent h-3.5 w-3.5" />
              <Lock v-else aria-hidden="true" class="h-3.5 w-3.5" />
              <span>{{ newIsPublic ? 'عمومی' : 'خصوصی' }}</span>
            </label>
            <ToggleSwitch v-model="newIsPublic" input-id="atp-quick-create-public" />
          </div>

          <div class="flex items-center justify-end gap-2">
            <button
              type="button"
              :disabled="creating"
              class="text-secondary hover:bg-surface-hover rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50"
              @click="closeQuickCreate"
            >
              انصراف
            </button>
            <button
              type="submit"
              :disabled="!newPlaylistName.trim() || creating"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Loader2 v-if="creating" aria-hidden="true" class="h-3.5 w-3.5 animate-spin" />
              <span>{{ creating ? 'در حال ساخت…' : 'ساخت و افزودن' }}</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Search Input -->
      <div v-if="playlists.length > 0" class="shrink-0 px-3 pt-3 pb-1">
        <div class="relative">
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="جستجو در پلی‌لیست‌ها…"
            aria-label="جستجو در پلی‌لیست‌ها"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent w-full rounded-xl border py-2 ps-9 pe-3 text-start text-sm outline-none transition"
          />
        </div>
      </div>

      <!-- Playlist List -->
      <div class="flex-1 overflow-y-auto p-2">
        <div v-if="loading" class="flex items-center justify-center py-10">
          <Loader2 aria-hidden="true" class="text-accent h-5 w-5 animate-spin" />
        </div>

        <div
          v-else-if="playlists.length === 0"
          class="flex flex-col items-center gap-2 px-4 py-8 text-center"
        >
          <Inbox aria-hidden="true" class="text-tertiary h-6 w-6" />
          <p class="text-secondary text-sm font-medium">هنوز پلی‌لیستی نداری</p>
          <p class="text-tertiary text-xs">از بخش بالا اولین پلی‌لیست خودت را بساز.</p>
        </div>

        <div
          v-else-if="filteredPlaylists.length === 0"
          class="flex flex-col items-center gap-2 px-4 py-8 text-center"
        >
          <Search aria-hidden="true" class="text-tertiary h-6 w-6" />
          <p class="text-tertiary text-sm">پلی‌لیستی با این نام پیدا نشد</p>
        </div>

        <button
          v-for="p in filteredPlaylists"
          :key="p.id"
          type="button"
          :disabled="addingId !== null"
          class="group hover:bg-surface-hover flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition disabled:opacity-60"
          @click="addTo(p.id)"
        >
          <div
            class="bg-surface-2 border-border-subtle flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
          >
            <CoverImage
              :src="p.cover_url"
              :alt="p.name"
              :label="p.name"
              variant="playlist"
              fallback-size="xs"
              container-class="h-full w-full"
            />
          </div>
          <div class="min-w-0 flex-1 text-start">
            <p class="text-primary truncate text-sm font-semibold">
              <bdi>{{ p.name }}</bdi>
            </p>
            <p class="text-tertiary mt-0.5 flex items-center gap-1.5 text-xs tabular-nums">
              <span>{{ toPersianDigits(p.track_count || 0) }} آهنگ</span>
              <span aria-hidden="true">·</span>
              <span>{{ p.is_public ? 'عمومی' : 'خصوصی' }}</span>
            </p>
          </div>
          <Loader2
            v-if="addingId === p.id"
            aria-hidden="true"
            class="text-accent h-4 w-4 shrink-0 animate-spin"
          />
          <Plus
            v-else
            aria-hidden="true"
            class="text-tertiary group-hover:text-accent h-4 w-4 shrink-0 transition"
          />
        </button>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import {
  Globe,
  Inbox,
  ListMusic,
  Loader2,
  Lock,
  Plus,
  Search,
  X,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'
import { useAppToast } from '@/composables/useAppToast'
import {
  normalizePlaylistTrackId,
  type PlaylistListItem,
  usePlaylistsApi,
} from '@/services/api/playlist'
import { toEnglishDigits, toPersianDigits } from '@/utils/persian'

const props = defineProps<{
  trackId: string
  trackTitle?: string
  visible: boolean
}>()

const emit = defineEmits<{
  added: [playlistId: string]
  'update:visible': [value: boolean]
}>()

const PERSIAN_NORMALIZE_MAP: Record<string, string> = {
  آ: 'ا',
  أ: 'ا',
  ٱ: 'ا',
  ؤ: 'و',
  إ: 'ا',
  ئ: 'ی',
  ة: 'ه',
  ك: 'ک',
  ڪ: 'ک',
  ګ: 'ک',
  ۀ: 'ه',
  ى: 'ی',
  ي: 'ی',
  ۍ: 'ی',
  ێ: 'ی',
  ے: 'ی',
  ۓ: 'ی',
}

function normalizeSearchText(value: string): string {
  let out = ''
  for (const ch of toEnglishDigits(value)) {
    out += PERSIAN_NORMALIZE_MAP[ch] ?? ch
  }
  return out
    .replace(/[\u200C\u200D\u0640\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const toast = useAppToast()
const playlistsApi = usePlaylistsApi()

const loading = ref(false)
const searchQuery = ref('')
const addingId = ref<null | string>(null)
const playlists = ref<PlaylistListItem[]>([])

// Inline quick-create state (defaults to Private)
const showQuickCreate = ref(false)
const creating = ref(false)
const newPlaylistName = ref('')
const newIsPublic = ref(false)
const quickCreateInputRef = ref<HTMLInputElement | null>(null)

const filteredPlaylists = computed(() => {
  const needle = normalizeSearchText(searchQuery.value)
  if (!needle) return playlists.value
  return playlists.value.filter((p) => normalizeSearchText(p.name).includes(needle))
})

async function addTo(playlistId: string) {
  if (addingId.value !== null) return
  addingId.value = playlistId
  try {
    const detail = await playlistsApi.getPlaylist(playlistId)
    const alreadyIn = (detail.tracks || []).some(
      (t) => normalizePlaylistTrackId(t) === String(props.trackId),
    )
    if (alreadyIn) {
      toast.info('این آهنگ قبلاً در این پلی‌لیست اضافه شده است.', 'اطلاعات')
      return
    }

    await playlistsApi.addTrack(playlistId, { track_id: props.trackId })
    notifyLibraryUpdated()
    toast.success(
      props.trackTitle
        ? `«${props.trackTitle}» به پلی‌لیست اضافه شد.`
        : 'آهنگ به پلی‌لیست اضافه شد.',
      'موفق',
    )
    emit('added', playlistId)
    emit('update:visible', false)
  } catch {
    toast.error('افزودن آهنگ به پلی‌لیست انجام نشد.', 'خطا')
  } finally {
    addingId.value = null
  }
}

function closeQuickCreate() {
  if (creating.value) return
  showQuickCreate.value = false
  newPlaylistName.value = ''
  newIsPublic.value = false
}

async function createAndAdd() {
  const name = newPlaylistName.value.trim()
  if (!name || creating.value) return
  creating.value = true
  let createdId: null | string = null
  try {
    const created = await playlistsApi.createPlaylist({
      is_public: newIsPublic.value,
      name,
    })
    createdId = created?.id ?? null
    if (!createdId) {
      throw new Error('Missing created playlist ID')
    }
    await playlistsApi.addTrack(createdId, { track_id: props.trackId })
    notifyLibraryUpdated()
    toast.success(
      props.trackTitle
        ? `پلی‌لیست «${name}» ساخته شد و «${props.trackTitle}» اضافه شد.`
        : `پلی‌لیست «${name}» ساخته شد و آهنگ اضافه شد.`,
      'موفق',
    )
    closeQuickCreate()
    emit('added', createdId)
    emit('update:visible', false)
  } catch {
    if (createdId) {
      notifyLibraryUpdated()
      await fetchPlaylists()
      toast.error('پلی‌لیست ساخته شد، اما افزودن آهنگ انجام نشد. دوباره روی آن بزن.', 'خطا')
    } else {
      toast.error('ساخت پلی‌لیست انجام نشد.', 'خطا')
    }
  } finally {
    creating.value = false
  }
}

async function fetchPlaylists() {
  loading.value = true
  try {
    const data = await playlistsApi.getMyPlaylists()
    playlists.value = Array.isArray(data) ? data : []
    if (playlists.value.length === 0) {
      showQuickCreate.value = true
    }
  } catch {
    playlists.value = []
  } finally {
    loading.value = false
  }
}

function notifyLibraryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('library-updated'))
  }
}

function openQuickCreate() {
  showQuickCreate.value = true
  void nextTick(() => {
    quickCreateInputRef.value?.focus()
  })
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      searchQuery.value = ''
      showQuickCreate.value = false
      newPlaylistName.value = ''
      newIsPublic.value = false
      void fetchPlaylists()
    }
  },
)

onMounted(() => {
  if (props.visible) void fetchPlaylists()
})
</script>

<style scoped>
:global(.atp-dialog-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.atp-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, #141720) 94%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1)) !important;
  box-shadow: var(--shadow-dialog, 0 28px 80px rgba(0, 0, 0, 0.6)) !important;
  color: var(--text-primary, rgba(255, 255, 255, 0.94)) !important;
}

:global(.atp-dialog .atp-dialog-header) {
  background: transparent !important;
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.06)) !important;
}

:global(.atp-dialog .atp-dialog-content) {
  background: transparent !important;
  -webkit-overflow-scrolling: touch;
}
</style>
