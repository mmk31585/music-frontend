<template>
  <div dir="rtl" class="relative min-h-full w-full pb-12">
    <div class="playlists-ambient pointer-events-none fixed inset-0" aria-hidden="true" />

    <div class="relative z-10 mx-auto w-full max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-8">
      <!-- ── Compact Header ── -->
      <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2.5">
            <h1 class="text-primary text-2xl font-black tracking-tight sm:text-3xl">
              پلی‌لیست‌های من
            </h1>
            <span
              v-if="!loading"
              class="bg-surface-2 border-border-subtle text-tertiary inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums"
            >
              {{ toPersianDigits(playlists.length) }} پلی‌لیست
            </span>
          </div>
          <p class="text-secondary mt-1 text-sm">
            مجموعه‌های موسیقی خودت را بساز، مرتب کن و پخش کن.
          </p>
        </div>

        <button
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover focus-visible:outline-accent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-sm transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-10"
          @click="openCreateDialog"
        >
          <Plus aria-hidden="true" class="h-4 w-4" />
          <span>ساخت پلی‌لیست</span>
        </button>
      </header>

      <!-- ── Pending Collaborative Invitations ── -->
      <section
        v-if="invitations.length"
        aria-label="دعوت‌های پلی‌لیست مشترک"
        class="glass-panel mt-5 space-y-2.5 rounded-2xl p-4"
      >
        <div class="flex items-center gap-2">
          <Users aria-hidden="true" class="text-accent h-4 w-4" />
          <h2 class="text-primary text-sm font-bold">دعوت‌های همکاری در انتظار پاسخ</h2>
        </div>
        <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="inv in invitations"
            :key="inv.id"
            class="bg-surface-2/80 border-border-subtle flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
          >
            <div class="min-w-0">
              <p class="text-primary truncate text-sm font-semibold">{{ inv.playlist_name || 'پلی‌لیست مشترک' }}</p>
              <p class="text-tertiary truncate text-[11px]">
                دعوت از {{ inv.inviter_name || 'کاربر' }} · نقش: {{ inv.role === 'EDITOR' ? 'ویرایشگر' : 'مشاهده‌گر' }}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition"
                @click="respondInvite(inv.id, true)"
              >
                پذیرش
              </button>
              <button
                type="button"
                class="bg-surface-3 text-secondary hover:text-primary cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition"
                @click="respondInvite(inv.id, false)"
              >
                رد
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- ── Compact Toolbar ── -->
      <section
        aria-label="فیلتر و مرتب‌سازی پلی‌لیست‌ها"
        class="glass-panel mt-5 flex flex-col gap-3 rounded-2xl p-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div class="relative min-w-0 flex-1 lg:max-w-sm">
          <label for="playlists-search" class="sr-only">جستجو در پلی‌لیست‌ها</label>
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
          />
          <input
            id="playlists-search"
            v-model="searchQuery"
            type="search"
            placeholder="جستجو در پلی‌لیست‌ها…"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[42px] w-full rounded-xl border py-2 ps-9 pe-4 text-sm outline-none transition sm:min-h-9"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Privacy filter chips -->
          <div
            class="flex items-center gap-1 rounded-xl bg-surface-2/60 p-1"
            role="group"
            aria-label="فیلتر وضعیت نمایش"
          >
            <button
              v-for="filter in privacyFilters"
              :key="filter.id"
              type="button"
              :aria-pressed="privacyFilter === filter.id"
              class="min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition"
              :class="
                privacyFilter === filter.id
                  ? 'bg-accent text-accent-text shadow-sm'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary'
              "
              @click="privacyFilter = filter.id"
            >
              {{ filter.label }}
            </button>
          </div>

          <!-- Sort select -->
          <div class="relative min-w-[140px]">
            <label for="playlists-sort" class="sr-only">مرتب‌سازی پلی‌لیست‌ها</label>
            <select
              id="playlists-sort"
              v-model="sortBy"
              class="playlist-select bg-surface-2/80 border-border-default text-primary focus:border-accent min-h-[38px] w-full appearance-none rounded-xl border py-1.5 ps-3 pe-8 text-xs font-semibold outline-none transition"
            >
              <option v-for="option in sortOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
            <ChevronDown
              aria-hidden="true"
              class="text-tertiary pointer-events-none absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
            />
          </div>
        </div>
      </section>

      <!-- ── Main Content ── -->
      <section class="mt-6" aria-live="polite">
        <!-- Loading Skeleton -->
        <div
          v-if="loading"
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          aria-busy="true"
        >
          <div v-for="i in 6" :key="i" class="glass-panel rounded-2xl p-2.5">
            <div class="shimmer aspect-square w-full rounded-xl" />
            <div class="shimmer mt-3 h-4 w-3/4 rounded" />
            <div class="shimmer mt-1.5 h-3 w-1/2 rounded" />
          </div>
        </div>

        <!-- Error State -->
        <div
          v-else-if="loadError"
          class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-6 text-center text-sm"
          role="alert"
        >
          <span>بارگذاری پلی‌لیست‌ها انجام نشد.</span>
          <button
            type="button"
            class="font-semibold underline underline-offset-4"
            @click="fetchPlaylists"
          >
            تلاش دوباره
          </button>
        </div>

        <!-- Empty: no playlists at all -->
        <div
          v-else-if="playlists.length === 0"
          class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
        >
          <div
            class="bg-surface-2 border-border-subtle text-tertiary flex h-16 w-16 items-center justify-center rounded-2xl border"
          >
            <ListMusic aria-hidden="true" class="h-7 w-7" />
          </div>
          <h2 class="text-primary text-lg font-bold">هنوز پلی‌لیستی نداری</h2>
          <p class="text-tertiary max-w-sm text-sm">
            اولین پلی‌لیست خودت را بساز و آهنگ‌های محبوبت را در یک مجموعه جمع کن.
          </p>
          <button
            type="button"
            class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
            @click="openCreateDialog"
          >
            <Plus aria-hidden="true" class="h-4 w-4" />
            <span>ساخت اولین پلی‌لیست</span>
          </button>
        </div>

        <!-- Empty: filtered out -->
        <div
          v-else-if="filteredPlaylists.length === 0"
          class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-14 text-center"
        >
          <div
            class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border"
          >
            <Search aria-hidden="true" class="h-6 w-6" />
          </div>
          <h2 class="text-primary text-base font-bold">پلی‌لیستی پیدا نشد</h2>
          <p class="text-tertiary text-sm">فیلتر یا عبارت جستجو را تغییر بده و دوباره امتحان کن.</p>
          <button
            type="button"
            class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 mt-1 rounded-full border px-5 py-2 text-xs font-semibold transition"
            @click="resetFilters"
          >
            پاک کردن فیلترها
          </button>
        </div>

        <!-- Playlist Grid -->
        <div
          v-else
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        >
          <article
            v-for="playlist in filteredPlaylists"
            :key="playlist.id"
            class="playlist-card glass-panel group relative rounded-2xl p-2.5"
          >
            <div
              class="bg-surface-2 border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border"
            >
              <RouterLink :to="`/playlist/${playlist.id}`" class="block h-full w-full">
                <img
                  v-if="playlist.cover_url"
                  :src="playlist.cover_url"
                  :alt="playlist.name"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                  @error="onImgError"
                />
                <div
                  v-else
                  class="playlist-fallback flex h-full w-full flex-col items-center justify-center gap-2"
                >
                  <ListMusic aria-hidden="true" class="text-muted h-8 w-8" />
                </div>
              </RouterLink>

              <span
                class="visibility-badge absolute start-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
              >
                <Globe v-if="playlist.is_public" aria-hidden="true" class="h-3 w-3" />
                <Lock v-else aria-hidden="true" class="h-3 w-3" />
                <span>{{ playlist.is_public ? 'عمومی' : 'خصوصی' }}</span>
              </span>

              <div
                class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <button
                  type="button"
                  :aria-label="`پخش پلی‌لیست ${playlist.name}`"
                  class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition hover:scale-105"
                  @click.stop="playPlaylist(playlist.id)"
                >
                  <Play aria-hidden="true" class="h-5 w-5" />
                </button>
              </div>
            </div>

            <RouterLink :to="`/playlist/${playlist.id}`" class="block min-w-0 px-0.5">
              <p class="text-primary truncate text-sm font-semibold">
                <bdi>{{ playlist.name }}</bdi>
              </p>
              <p
                v-if="playlist.description"
                class="text-secondary mt-0.5 truncate text-xs"
              >
                <bdi>{{ playlist.description }}</bdi>
              </p>
              <p class="text-tertiary mt-1 text-xs tabular-nums">
                {{ toPersianDigits(playlist.track_count ?? 0) }} آهنگ
              </p>
            </RouterLink>
          </article>
        </div>
      </section>
    </div>

    <!-- ── Create Playlist Dialog ── -->
    <Dialog
      v-model:visible="showCreate"
      :modal="true"
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'playlists-dialog flex w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] flex-col overflow-hidden rounded-3xl',
        header: 'playlists-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'playlists-dialog-content min-h-0 flex-1 overflow-y-auto p-0',
        mask: 'playlists-dialog-mask',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
            <Plus aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="text-primary text-sm font-bold">ساخت پلی‌لیست جدید</span>
        </div>
      </template>

      <form dir="rtl" class="space-y-4 p-4 sm:space-y-5 sm:p-6" @submit.prevent="handleCreate">
        <div>
          <label for="new-playlist-name" class="text-secondary mb-2 block text-xs font-semibold">
            نام پلی‌لیست
          </label>
          <input
            id="new-playlist-name"
            v-model="newName"
            type="text"
            placeholder="مثلاً: سفر جاده‌ای"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-base outline-none transition sm:min-h-10 sm:text-sm"
          />
        </div>

        <div>
          <label
            for="new-playlist-description"
            class="text-secondary mb-2 block text-xs font-semibold"
          >
            توضیحات (اختیاری)
          </label>
          <textarea
            id="new-playlist-description"
            v-model="newDescription"
            placeholder="توضیح کوتاهی درباره حال‌وهوای این پلی‌لیست..."
            rows="2"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent w-full resize-none rounded-xl border px-4 py-2.5 text-base outline-none transition sm:text-sm"
          />
        </div>

        <!-- Cover Choice (Default mosaic or Preset artwork) -->
        <div>
          <span class="text-secondary mb-2 block text-xs font-semibold">انتخاب کاور</span>
          <div class="grid grid-cols-5 gap-2">
            <button
              type="button"
              class="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border text-[10px] font-semibold transition"
              :class="
                newCoverUrl === null
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border-subtle bg-surface-2/80 text-secondary hover:text-primary'
              "
              @click="newCoverUrl = null"
            >
              <ListMusic class="h-4 w-4" aria-hidden="true" />
              <span>پیش‌فرض</span>
            </button>
            <button
              v-for="preset in COVER_PRESETS"
              :key="preset.id"
              type="button"
              class="aspect-square cursor-pointer overflow-hidden rounded-xl border transition"
              :class="
                newCoverUrl === preset.url
                  ? 'border-accent ring-accent/40 ring-2'
                  : 'border-border-subtle opacity-80 hover:opacity-100'
              "
              :aria-label="preset.label"
              @click="newCoverUrl = preset.url"
            >
              <img :src="preset.url" :alt="preset.label" class="h-full w-full object-cover" />
            </button>
          </div>
        </div>

        <div
          class="bg-surface-2/60 border-border-subtle flex items-center justify-between gap-3 rounded-2xl border px-4 py-3"
        >
          <div class="min-w-0">
            <label
              for="new-playlist-public"
              class="text-primary block cursor-pointer text-sm font-semibold"
            >
              {{ newIsPublic ? 'پلی‌لیست عمومی' : 'پلی‌لیست خصوصی' }}
            </label>
            <p class="text-tertiary mt-0.5 text-xs">
              {{
                newIsPublic
                  ? 'همه کاربران می‌توانند این پلی‌لیست را ببینند.'
                  : 'فقط خودت به این پلی‌لیست دسترسی داری.'
              }}
            </p>
          </div>
          <ToggleSwitch v-model="newIsPublic" input-id="new-playlist-public" />
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition sm:min-h-9"
            @click="showCreate = false"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="!newName.trim() || creating"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <LoaderCircle
              v-if="creating"
              aria-hidden="true"
              class="h-3.5 w-3.5 motion-safe:animate-spin"
            />
            <span>{{ creating ? 'در حال ساخت...' : 'ساخت پلی‌لیست' }}</span>
          </button>
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  ChevronDown,
  Globe,
  ListMusic,
  LoaderCircle,
  Lock,
  Play,
  Plus,
  Search,
  Users,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { PlaylistInvitation, PlaylistListItem } from '@/services/api/playlist'

import { useAppToast } from '@/composables/useAppToast'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { usePlaylistsApi } from '@/services/api/playlist'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'
import { toEnglishDigits, toPersianDigits } from '@/utils/persian'

type PrivacyFilter = 'all' | 'private' | 'public'
type SortKey = 'alpha' | 'recent' | 'tracks'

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

const playlistsApi = usePlaylistsApi()
const playerStore = usePlayerStore()
const toast = useAppToast()
const router = useRouter()

const playlists = ref<PlaylistListItem[]>([])
const invitations = ref<PlaylistInvitation[]>([])
const loading = ref(false)
const loadError = ref(false)

const searchQuery = ref('')
const privacyFilter = ref<PrivacyFilter>('all')
const sortBy = ref<SortKey>('recent')

const privacyFilters: Array<{ id: PrivacyFilter; label: string }> = [
  { id: 'all', label: 'همه' },
  { id: 'public', label: 'عمومی' },
  { id: 'private', label: 'خصوصی' },
]

const sortOptions: Array<{ label: string; value: SortKey }> = [
  { label: 'جدیدترین', value: 'recent' },
  { label: 'الفبایی', value: 'alpha' },
  { label: 'بیشترین آهنگ', value: 'tracks' },
]

const showCreate = ref(false)
const creating = ref(false)
const newName = ref('')
const newDescription = ref('')
const newIsPublic = ref(false)
const newCoverUrl = ref<null | string>(null)

const COVER_PRESETS = [
  {
    id: 'emerald',
    label: 'طرح زمردی',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#064e3b"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="150" cy="50" r="55" fill="rgba(255,255,255,0.12)"/><circle cx="55" cy="145" r="40" fill="rgba(255,255,255,0.08)"/></svg>')}`,
  },
  {
    id: 'sunset',
    label: 'طرح غروب',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#881337"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="100" cy="100" r="60" fill="rgba(255,255,255,0.12)"/></svg>')}`,
  },
  {
    id: 'violet',
    label: 'طرح بنفش',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><rect x="30" y="30" width="140" height="140" rx="32" fill="rgba(255,255,255,0.09)"/></svg>')}`,
  },
  {
    id: 'ocean',
    label: 'طرح اقیانوس',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="60" cy="60" r="50" fill="rgba(255,255,255,0.1)"/></svg>')}`,
  },
]

const filteredPlaylists = computed(() => {
  let list = [...playlists.value]

  if (privacyFilter.value === 'public') {
    list = list.filter((p) => p.is_public)
  } else if (privacyFilter.value === 'private') {
    list = list.filter((p) => !p.is_public)
  }

  const needle = normalizeSearchText(searchQuery.value)
  if (needle) {
    list = list.filter(
      (p) =>
        normalizeSearchText(p.name).includes(needle) ||
        normalizeSearchText(p.description || '').includes(needle),
    )
  }

  if (sortBy.value === 'alpha') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'fa'))
  } else if (sortBy.value === 'tracks') {
    list.sort((a, b) => (b.track_count ?? 0) - (a.track_count ?? 0))
  } else {
    list.sort((a, b) => {
      const timeA = Date.parse(a.updated_at || a.created_at) || 0
      const timeB = Date.parse(b.updated_at || b.created_at) || 0
      return timeB - timeA
    })
  }

  return list
})

function notifyLibraryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('library-updated'))
  }
}

function openCreateDialog() {
  newName.value = ''
  newDescription.value = ''
  newIsPublic.value = false
  showCreate.value = true
}

function resetFilters() {
  searchQuery.value = ''
  privacyFilter.value = 'all'
  sortBy.value = 'recent'
}

async function fetchPlaylists() {
  loading.value = true
  loadError.value = false
  try {
    const data = await playlistsApi.getMyPlaylists()
    playlists.value = Array.isArray(data) ? data : []
  } catch {
    loadError.value = true
    playlists.value = []
  } finally {
    loading.value = false
  }
}

async function playPlaylist(playlistId: string) {
  try {
    const detail = await playlistsApi.getPlaylist(playlistId)
    const tracks = detail?.tracks ?? []
    if (!tracks.length) {
      toast.info('این پلی‌لیست هنوز آهنگی ندارد.', 'اطلاعات')
      return
    }
    await playerStore.setQueueAndPlay(
      mapToPlaybackTracks(tracks.map((t) => ({ ...t, id: t.track_id }))),
      0,
    )
  } catch {
    toast.error('پخش پلی‌لیست انجام نشد.', 'خطا')
  }
}

async function handleCreate() {
  const name = newName.value.trim()
  if (!name || creating.value) return
  creating.value = true
  try {
    const result = await playlistsApi.createPlaylist({
      cover_url: newCoverUrl.value,
      description: newDescription.value.trim() || undefined,
      is_public: newIsPublic.value,
      name,
    })
    showCreate.value = false
    newName.value = ''
    newDescription.value = ''
    newIsPublic.value = false
    newCoverUrl.value = null
    notifyLibraryUpdated()
    toast.success('پلی‌لیست جدید ساخته شد.', 'موفق')
    if (result?.id) {
      await router.push(`/playlist/${result.id}`)
    } else {
      await fetchPlaylists()
    }
  } catch {
    toast.error('ساخت پلی‌لیست انجام نشد. دوباره تلاش کن.', 'خطا')
  } finally {
    creating.value = false
  }
}

async function respondInvite(invitationId: string, accept: boolean) {
  try {
    if (accept) {
      await playlistsApi.acceptInvitation(invitationId)
      toast.success('به پلی‌لیست مشترک پیوستید.', 'موفق')
    } else {
      await playlistsApi.declineInvitation(invitationId)
      toast.info('دعوت رد شد.', 'اطلاعات')
    }
    invitations.value = invitations.value.filter((i) => i.id !== invitationId)
    if (accept) await fetchPlaylists()
  } catch {
    toast.error('پردازش دعوت انجام نشد.', 'خطا')
  }
}

onMounted(() => {
  void fetchPlaylists()
  void playlistsApi.listMyInvitations().then((res) => {
    if (Array.isArray(res)) invitations.value = res
  }).catch(() => {})
})
</script>

<style scoped>
.playlists-ambient {
  background: radial-gradient(
    ellipse 65% 42% at 75% 0%,
    color-mix(in srgb, var(--accent, #10b981) 8%, transparent),
    transparent 65%
  );
}

.playlist-card {
  transition:
    transform 190ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 190ms cubic-bezier(0.22, 1, 0.36, 1);
}

.playlist-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--accent, #10b981) 28%, var(--border-default));
}

.playlist-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, #10b981) 14%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
}

.visibility-badge {
  background: rgba(8, 10, 14, 0.72);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.9);
}

.play-overlay {
  background: rgba(0, 0, 0, 0.24);
}

@media (min-width: 640px) {
  .play-overlay {
    background: rgba(0, 0, 0, 0.42);
  }
}

.playlist-select option {
  background: var(--surface-popover, #171a24);
  color: var(--text-primary, #f4f4f5);
}

:global(.playlists-dialog-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.playlists-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, #141720) 94%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1)) !important;
  box-shadow: var(--shadow-dialog, 0 28px 80px rgba(0, 0, 0, 0.6)) !important;
  color: var(--text-primary, rgba(255, 255, 255, 0.94)) !important;
}

:global(.playlists-dialog .playlists-dialog-header) {
  background: transparent !important;
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.06)) !important;
}

:global(.playlists-dialog .playlists-dialog-content) {
  background: transparent !important;
  -webkit-overflow-scrolling: touch;
}

@media (prefers-reduced-motion: reduce) {
  .playlist-card {
    transition: none;
  }
  .playlist-card:hover {
    transform: none;
  }
}
</style>
