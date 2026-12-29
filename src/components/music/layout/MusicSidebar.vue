<template>
  <nav
    aria-label="کتابخانه و منوی اصلی"
    class="music-sidebar border-border-subtle hidden shrink-0 overflow-hidden backdrop-blur-xl transition-[width] duration-200 md:flex md:h-full md:flex-col md:rounded-2xl md:border"
    :class="[
      sidebarCollapsed ? 'w-[68px]' : 'w-[264px]',
      bottomPadding,
    ]"
  >
    <!-- Top Brand Header -->
    <div
      class="sidebar-header flex shrink-0 items-center border-b px-3.5 py-3.5"
      :class="sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'"
    >
      <SidebarLogo v-if="!sidebarCollapsed" />
      <button
        type="button"
        class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        :aria-label="sidebarCollapsed ? 'باز کردن نوار کتابخانه' : 'جمع کردن نوار کتابخانه'"
        :title="sidebarCollapsed ? 'باز کردن کتابخانه' : 'جمع کردن کتابخانه'"
        @click="toggleSidebarCollapsed"
      >
        <PanelRightOpen v-if="sidebarCollapsed" :size="16" aria-hidden="true" />
        <PanelRightClose v-else :size="16" aria-hidden="true" />
      </button>
    </div>

    <!-- Library Toolbar (Expanded) -->
    <div v-if="!sidebarCollapsed" class="flex shrink-0 flex-col gap-2.5 px-3 pt-3 pb-2">
      <div class="flex items-center justify-between gap-2 px-1">
        <RouterLink
          to="/library"
          class="text-secondary hover:text-primary flex min-w-0 items-center gap-2 rounded-lg py-1 text-xs font-bold transition-colors"
        >
          <Library :size="16" aria-hidden="true" class="text-accent shrink-0" />
          <span class="truncate">کتابخانه من</span>
        </RouterLink>

        <div class="flex shrink-0 items-center gap-1">
          <button
            v-if="authStore.isAuthenticated"
            type="button"
            class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
            :class="showSearch ? 'bg-surface-active text-primary' : ''"
            aria-label="جستجو در کتابخانه"
            title="جستجو در کتابخانه"
            @click="toggleSearch"
          >
            <Search :size="14" aria-hidden="true" />
          </button>

          <button
            v-if="authStore.isAuthenticated"
            type="button"
            class="text-tertiary hover:bg-surface-hover hover:text-accent flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
            aria-label="ساخت پلی‌لیست جدید"
            title="ساخت پلی‌لیست جدید"
            @click="openCreatePlaylist"
          >
            <Plus :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- Filter Chips -->
      <div
        v-if="authStore.isAuthenticated"
        class="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-0.5"
        role="tablist"
        aria-label="فیلتر کتابخانه"
      >
        <button
          v-for="tab in filterTabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="activeFilter === tab.value"
          class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          :class="
            activeFilter === tab.value
              ? 'bg-accent text-accent-text font-semibold shadow-sm'
              : 'bg-surface-2/80 text-secondary hover:bg-surface-active hover:text-primary'
          "
          @click="activeFilter = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Search + Sort Controls -->
      <div v-if="authStore.isAuthenticated && (showSearch || searchQuery)" class="flex items-center gap-1.5">
        <div class="relative flex-1">
          <Search
            :size="13"
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute top-1/2 inset-s-2.5 -translate-y-1/2"
          />
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            placeholder="جستجو در کتابخانه…"
            aria-label="جستجو در کتابخانه"
            class="bg-surface-2/80 border-border-subtle text-primary placeholder:text-tertiary focus:border-accent/60 h-8 w-full rounded-lg border ps-8 pe-2.5 text-xs outline-none transition-colors"
          />
        </div>
        <button
          type="button"
          class="bg-surface-2/80 border-border-subtle text-secondary hover:text-primary flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors"
          :title="sortOrder === 'recent' ? 'مرتب‌سازی: اخیر' : 'مرتب‌سازی: الفبایی'"
          @click="toggleSort"
        >
          <ArrowUpDown :size="12" aria-hidden="true" />
          <span>{{ sortOrder === 'recent' ? 'اخیر' : 'الفبا' }}</span>
        </button>
      </div>
      <div v-else-if="authStore.isAuthenticated" class="flex items-center justify-end px-1">
        <button
          type="button"
          class="text-tertiary hover:text-primary flex items-center gap-1 text-[11px] font-medium transition-colors"
          @click="toggleSort"
        >
          <ArrowUpDown :size="11" aria-hidden="true" />
          <span>{{ sortOrder === 'recent' ? 'مرتب‌سازی: اخیر' : 'مرتب‌سازی: الفبایی' }}</span>
        </button>
      </div>
    </div>

    <!-- Scrollable Library Items -->
    <div class="scroll-bar flex-1 overflow-y-auto py-2" :class="sidebarCollapsed ? 'px-1.5' : 'px-2.5'">
      <!-- Guest state -->
      <RouterLink
        v-if="!authStore.isAuthenticated && sidebarCollapsed"
        to="/auth"
        aria-label="ورود به کتابخانه"
        title="ورود به کتابخانه"
        class="bg-surface-2/70 hover:bg-surface-hover mx-auto my-2 flex h-11 w-11 items-center justify-center rounded-xl transition-colors"
      >
        <Library :size="18" class="text-accent" aria-hidden="true" />
      </RouterLink>
      <div
        v-else-if="!authStore.isAuthenticated"
        class="mx-0.5 my-2 flex flex-col items-center gap-2.5 rounded-2xl bg-white/[0.03] p-4 text-center"
      >
        <div class="bg-accent/15 flex h-10 w-10 items-center justify-center rounded-xl">
          <Library :size="18" class="text-accent" aria-hidden="true" />
        </div>
        <div>
          <p class="text-primary text-xs font-bold">کتابخانه شخصی شما</p>
          <p class="text-tertiary mt-1 text-[11px] leading-relaxed">
            برای ساخت پلی‌لیست و دنبال کردن هنرمندان وارد شوید
          </p>
          <RouterLink
            to="/auth"
            class="bg-accent text-accent-text hover:bg-accent-hover mt-3 inline-flex items-center justify-center rounded-full px-4 py-1.5 text-xs font-bold transition-colors"
          >
            ورود / ثبت‌نام
          </RouterLink>
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-else-if="libraryLoading" class="space-y-1.5 py-1" aria-busy="true">
        <div
          v-for="i in 6"
          :key="i"
          class="flex items-center rounded-xl py-1"
          :class="sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-1.5'"
        >
          <div class="shimmer-skeleton h-10 w-10 shrink-0" :class="i % 3 === 0 ? 'rounded-full' : 'rounded-lg'" />
          <div v-if="!sidebarCollapsed" class="min-w-0 flex-1 space-y-1.5">
            <div class="shimmer-skeleton h-3 w-3/4 rounded" />
            <div class="shimmer-skeleton h-2.5 w-1/2 rounded" />
          </div>
        </div>
      </div>

      <!-- Library List -->
      <div v-else class="space-y-0.5">
        <!-- Pinned Liked Songs -->
        <RouterLink
          v-if="showLikedRow"
          to="/library"
          class="group flex items-center rounded-xl py-1.5 transition-colors"
          :class="[
            route.path === '/library'
              ? 'bg-accent/12 text-primary'
              : 'hover:bg-surface-hover text-primary',
            sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-2',
          ]"
          :title="sidebarCollapsed ? 'آهنگ‌های پسندیده' : undefined"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-emerald-500/85 via-teal-500/75 to-amber-400/70 text-white shadow-sm"
            :class="route.path === '/library' ? 'ring-accent/40 ring-2' : ''"
          >
            <Heart :size="17" fill="currentColor" aria-hidden="true" />
          </div>
          <div v-if="!sidebarCollapsed" class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold">آهنگ‌های پسندیده</p>
            <p class="text-tertiary truncate text-[11px]">
              پلی‌لیست · {{ likedCountLabel }}
            </p>
          </div>
        </RouterLink>

        <!-- Filtered Entries -->
        <RouterLink
          v-for="entry in filteredEntries"
          :key="entry.key"
          :to="entry.to"
          class="group flex items-center rounded-xl py-1.5 transition-colors"
          :class="[
            isEntryActive(entry.to)
              ? 'bg-accent/12 text-primary'
              : 'hover:bg-surface-hover text-primary',
            sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-2',
          ]"
          :title="sidebarCollapsed ? `${entry.title} — ${entry.subtitle}` : undefined"
          @contextmenu.prevent="openEntryMenu($event, entry)"
        >
          <div
            class="bg-surface-3 relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-white/6"
            :class="[
              entry.kind === 'artist' ? 'rounded-full' : 'rounded-lg',
              isEntryActive(entry.to) ? 'ring-accent/45 ring-2' : '',
            ]"
          >
            <img
              v-if="entry.imageUrl && !failedImages.has(entry.key)"
              :src="entry.imageUrl"
              :alt="entry.title"
              loading="lazy"
              class="h-full w-full object-cover"
              @error="markImageFailed(entry.key)"
            />
            <span
              v-else-if="entry.kind === 'artist'"
              class="text-secondary text-xs font-bold"
              aria-hidden="true"
            >
              {{ getInitial(entry.title) }}
            </span>
            <Disc3
              v-else-if="entry.kind === 'album'"
              :size="17"
              aria-hidden="true"
              class="text-tertiary"
            />
            <ListMusic v-else :size="17" aria-hidden="true" class="text-tertiary" />
          </div>

          <div v-if="!sidebarCollapsed" class="min-w-0 flex-1">
            <p
              class="truncate text-sm font-medium"
              :class="isEntryActive(entry.to) ? 'text-accent font-semibold' : 'text-primary'"
            >
              <bdi>{{ entry.title }}</bdi>
            </p>
            <p class="text-tertiary truncate text-[11px]">
              <bdi>{{ entry.subtitle }}</bdi>
            </p>
          </div>
        </RouterLink>

        <!-- Empty filtered state -->
        <div
          v-if="!sidebarCollapsed && filteredEntries.length === 0 && !showLikedRow"
          class="px-3 py-8 text-center"
        >
          <p class="text-secondary text-xs font-medium">موردی در کتابخانه یافت نشد</p>
          <button
            v-if="searchQuery || activeFilter !== 'all'"
            type="button"
            class="text-accent mt-2 text-[11px] font-semibold hover:underline"
            @click="resetFilters"
          >
            نمایش همه موارد
          </button>
        </div>
      </div>
    </div>

    <!-- Bottom Account Footer (Profile & Settings separated from library) -->
    <div
      v-if="authStore.isAuthenticated"
      class="border-border-subtle bg-surface-1/40 flex shrink-0 items-center border-t px-2.5 py-2.5"
      :class="sidebarCollapsed ? 'flex-col gap-2' : 'justify-between gap-2'"
    >
      <RouterLink
        to="/user"
        class="hover:bg-surface-hover flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors"
        :class="[
          route.path.startsWith('/user') ? 'bg-accent/12 text-primary' : 'text-primary',
          sidebarCollapsed ? 'justify-center p-1.5' : 'flex-1',
        ]"
        :title="sidebarCollapsed ? displayUserName : undefined"
      >
        <div
          class="bg-accent/20 text-accent flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold ring-1 ring-white/10"
        >
          <img
            v-if="userAvatarUrl && !userAvatarFailed"
            :src="userAvatarUrl"
            :alt="displayUserName"
            referrerpolicy="no-referrer"
            class="h-full w-full object-cover"
            @error="userAvatarFailed = true"
          />
          <span v-else>{{ getInitial(displayUserName) }}</span>
        </div>
        <div v-if="!sidebarCollapsed" class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold" :title="displayUserName">
            <bdi>{{ displayUserName }}</bdi>
          </p>
          <p class="text-tertiary truncate text-[10px]">مشاهده پروفایل</p>
        </div>
      </RouterLink>

      <RouterLink
        to="/settings"
        class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors"
        :class="route.path.startsWith('/settings') ? 'bg-accent/12 text-accent' : ''"
        aria-label="تنظیمات"
        title="تنظیمات"
      >
        <Settings :size="16" aria-hidden="true" />
      </RouterLink>
    </div>

    <!-- Context Menu -->
    <ContextMenu
      v-model:visible="menuVisible"
      :sections="menuSections"
      :header="menuHeader"
      :position="menuPosition"
    />

    <!-- Create / Rename Playlist Dialog -->
    <Dialog
      v-model:visible="playlistDialogVisible"
      modal
      :header="editingPlaylist ? 'تغییر نام پلی‌لیست' : 'ساخت پلی‌لیست جدید'"
      :style="{ width: 'min(92vw, 24rem)' }"
      dir="rtl"
    >
      <form class="flex flex-col gap-4 pt-1" @submit.prevent="submitPlaylistDialog">
        <div>
          <label for="sidebar-playlist-name" class="text-secondary mb-1.5 block text-xs font-medium">
            نام پلی‌لیست
          </label>
          <InputText
            id="sidebar-playlist-name"
            v-model="playlistNameInput"
            class="w-full"
            placeholder="مثلاً: گلچین شبانه"
            autofocus
          />
        </div>
        <div v-if="!editingPlaylist" class="flex items-center justify-between">
          <label for="sidebar-playlist-public" class="text-secondary text-xs">
            پلی‌لیست عمومی باشد
          </label>
          <ToggleSwitch v-model="playlistPublicInput" input-id="sidebar-playlist-public" />
        </div>
        <div class="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            label="انصراف"
            text
            severity="secondary"
            @click="playlistDialogVisible = false"
          />
          <Button
            type="submit"
            :label="editingPlaylist ? 'ذخیره' : 'ساخت پلی‌لیست'"
            :loading="savingPlaylist"
            :disabled="!playlistNameInput.trim()"
          />
        </div>
      </form>
    </Dialog>
  </nav>
</template>

<script setup lang="ts">
import {
  ArrowUpDown,
  Disc3,
  Heart,
  Library,
  ListMusic,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  Settings,
} from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { LibraryAlbum, LibraryArtist } from '@/services/api/library/types'
import type { PlaylistListItem } from '@/services/api/playlist/types'
import type { ContextMenuHeader, ContextMenuSection } from '@/types/context-menu'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useAppToast } from '@/composables/useAppToast'
import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { usePlayerStore } from '@/stores/player'
import { useUserAuthStore } from '@/stores/user-auth'
import { normalizeMediaUrl } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

import SidebarLogo from './sidebar/SidebarLogo.vue'

type FilterKind = 'albums' | 'all' | 'artists' | 'playlists'
interface SidebarLibraryEntry {
  id: string
  imageUrl?: null | string
  key: string
  kind: 'album' | 'artist' | 'playlist'
  subtitle: string
  timestamp: number
  title: string
  to: string
}

type SortKind = 'alpha' | 'recent'

const route = useRoute()
const router = useRouter()
const toast = useAppToast()
const authStore = useUserAuthStore()
const playerStore = usePlayerStore()
const playlistsApi = usePlaylistsApi()
const libraryApi = useLibraryApi()

const filterTabs: Array<{ label: string; value: FilterKind }> = [
  { label: 'همه', value: 'all' },
  { label: 'پلی‌لیست‌ها', value: 'playlists' },
  { label: 'هنرمندان', value: 'artists' },
  { label: 'آلبوم‌ها', value: 'albums' },
]

function readBoolStorage(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

const isTabletViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches

const sidebarCollapsed = ref(
  isTabletViewport() ? true : readBoolStorage('music-sidebar-collapsed'),
)
const barCollapsed = ref(readBoolStorage('player-bar-collapsed'))
const activeFilter = ref<FilterKind>('all')
const sortOrder = ref<SortKind>('recent')
const showSearch = ref(false)
const searchQuery = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)

const playlists = ref<PlaylistListItem[]>([])
const followedArtists = ref<LibraryArtist[]>([])
const savedAlbums = ref<LibraryAlbum[]>([])
const likedTracksCount = ref<null | number>(null)
const libraryLoading = ref(false)
const failedImages = ref<Set<string>>(new Set())

// Context menu state
const menuVisible = ref(false)
const menuPosition = ref({ x: 0, y: 0 })
const selectedEntry = ref<null | SidebarLibraryEntry>(null)

// Create / rename playlist dialog state
const playlistDialogVisible = ref(false)
const editingPlaylist = ref<null | PlaylistListItem>(null)
const playlistNameInput = ref('')
const playlistPublicInput = ref(false)
const savingPlaylist = ref(false)

const userAvatarFailed = ref(false)

const displayUserName = computed(() => {
  const user = authStore.user as null | {
    display_name?: null | string
    displayName?: null | string
    name?: null | string
    username?: null | string
  }
  return (user?.displayName || user?.display_name || user?.name || user?.username || 'حساب کاربری').trim()
})

const userAvatarUrl = computed(() => {
  const user = authStore.user as null | {
    avatar_url?: null | string
    avatarUrl?: null | string
  }
  const raw = user?.avatarUrl || user?.avatar_url || null
  if (typeof raw !== 'string' || raw.trim().length === 0) return null
  return normalizeMediaUrl(raw.trim())
})

watch(userAvatarUrl, () => {
  userAvatarFailed.value = false
})

const likedCountLabel = computed(() => {
  if (likedTracksCount.value === null) return 'مجموعه آثار'
  return `${toPersianDigits(likedTracksCount.value)} آهنگ`
})

const showLikedRow = computed(() => {
  if (!authStore.isAuthenticated) return false
  if (activeFilter.value !== 'all' && activeFilter.value !== 'playlists') return false
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return true
  return 'آهنگ‌های پسندیده'.includes(q) || 'liked songs'.includes(q)
})

const allEntries = computed<SidebarLibraryEntry[]>(() => {
  const list: SidebarLibraryEntry[] = []

  for (const p of playlists.value) {
    list.push({
      id: p.id,
      imageUrl: p.cover_url,
      key: `pl-${p.id}`,
      kind: 'playlist',
      subtitle: `پلی‌لیست · ${toPersianDigits(p.track_count)} آهنگ`,
      timestamp: Date.parse(p.updated_at || p.created_at || '') || 0,
      title: p.name,
      to: `/playlist/${p.id}`,
    })
  }

  for (const a of followedArtists.value) {
    list.push({
      id: a.artist_id,
      imageUrl: a.cover_url,
      key: `ar-${a.artist_id}`,
      kind: 'artist',
      subtitle: 'هنرمند',
      timestamp: Date.parse(a.followed_at) || 0,
      title: a.name,
      to: `/artist/${a.artist_id}`,
    })
  }

  for (const al of savedAlbums.value) {
    list.push({
      id: al.album_id,
      imageUrl: al.cover_url,
      key: `al-${al.album_id}`,
      kind: 'album',
      subtitle: al.artist_name ? `آلبوم · ${al.artist_name}` : 'آلبوم',
      timestamp: Date.parse(al.added_at) || 0,
      title: al.title,
      to: `/album/${al.album_id}`,
    })
  }

  return list
})

const filteredEntries = computed<SidebarLibraryEntry[]>(() => {
  let items = allEntries.value
  if (activeFilter.value === 'playlists') items = items.filter((e) => e.kind === 'playlist')
  else if (activeFilter.value === 'artists') items = items.filter((e) => e.kind === 'artist')
  else if (activeFilter.value === 'albums') items = items.filter((e) => e.kind === 'album')

  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    items = items.filter(
      (e) => e.title.toLowerCase().includes(q) || e.subtitle.toLowerCase().includes(q),
    )
  }

  const sorted = [...items]
  if (sortOrder.value === 'alpha') {
    sorted.sort((a, b) => a.title.localeCompare(b.title, 'fa'))
  } else {
    sorted.sort((a, b) => b.timestamp - a.timestamp)
  }
  return sorted
})

const menuHeader = computed<ContextMenuHeader | undefined>(() => {
  if (!selectedEntry.value) return undefined
  return {
    artistName: selectedEntry.value.subtitle,
    coverUrl: selectedEntry.value.imageUrl ?? undefined,
    title: selectedEntry.value.title,
  }
})

const menuSections = computed<ContextMenuSection[]>(() => {
  const entry = selectedEntry.value
  if (!entry) return []

  const items: ContextMenuSection['items'] = [
    {
      action: () => {
        void router.push(entry.to)
      },
      icon: entry.kind === 'artist' ? 'UserRound' : entry.kind === 'album' ? 'Disc3' : 'ListMusic',
      id: 'open',
      label: 'مشاهده صفحه',
    },
    {
      action: () => {
        const url = `${window.location.origin}${entry.to}`
        navigator.clipboard
          ?.writeText(url)
          .then(() => toast.success('لینک کپی شد'))
          .catch(() => toast.error('کپی لینک انجام نشد'))
      },
      icon: 'Link2',
      id: 'copy-link',
      label: 'کپی لینک',
    },
  ]

  if (entry.kind === 'playlist') {
    const pl = playlists.value.find((p) => p.id === entry.id)
    if (pl) {
      items.push(
        {
          action: () => openRenamePlaylist(pl),
          icon: 'Settings2',
          id: 'rename',
          label: 'تغییر نام پلی‌لیست',
        },
        {
          action: () => void handleDeletePlaylist(pl),
          danger: true,
          icon: 'Trash2',
          id: 'delete',
          label: 'حذف پلی‌لیست',
        },
      )
    }
  } else if (entry.kind === 'artist') {
    items.push({
      action: () => void handleUnfollowArtist(entry),
      danger: true,
      icon: 'UserRound',
      id: 'unfollow',
      label: 'لغو دنبال کردن',
    })
  } else if (entry.kind === 'album') {
    items.push({
      action: () => void handleUnlikeAlbum(entry),
      danger: true,
      icon: 'Heart',
      id: 'unlike-album',
      label: 'حذف از کتابخانه',
    })
  }

  return [{ id: 'library-entry', items }]
})

async function fetchSidebarLibrary() {
  if (!authStore.isAuthenticated) {
    playlists.value = []
    followedArtists.value = []
    savedAlbums.value = []
    likedTracksCount.value = null
    return
  }

  libraryLoading.value = true
  try {
    const [playlistsResult, artistsResult, albumsResult, likedResult] = await Promise.allSettled([
      playlistsApi.getMyPlaylists(),
      libraryApi.getFollowedArtists({ limit: 30 }),
      libraryApi.getLikedAlbums({ limit: 30 }),
      libraryApi.getLikedTracks({ limit: 100 }),
    ])

    playlists.value =
      playlistsResult.status === 'fulfilled' && Array.isArray(playlistsResult.value)
        ? playlistsResult.value
        : []

    followedArtists.value =
      artistsResult.status === 'fulfilled' && Array.isArray(artistsResult.value)
        ? artistsResult.value
        : []

    savedAlbums.value =
      albumsResult.status === 'fulfilled' && Array.isArray(albumsResult.value)
        ? albumsResult.value
        : []

    likedTracksCount.value =
      likedResult.status === 'fulfilled' && Array.isArray(likedResult.value)
        ? likedResult.value.length
        : null
  } finally {
    libraryLoading.value = false
  }
}

function getInitial(name: string): string {
  const trimmed = name.trim()
  return trimmed ? trimmed.charAt(0).toUpperCase() : '♪'
}

async function handleDeletePlaylist(pl: PlaylistListItem) {
  try {
    await playlistsApi.deletePlaylist(pl.id)
    playlists.value = playlists.value.filter((p) => p.id !== pl.id)
    toast.success(`پلی‌لیست «${pl.name}» حذف شد`)
  } catch {
    toast.error('حذف پلی‌لیست انجام نشد')
  }
}

async function handleUnfollowArtist(entry: SidebarLibraryEntry) {
  try {
    await libraryApi.unfollowArtist(entry.id)
    followedArtists.value = followedArtists.value.filter((a) => a.artist_id !== entry.id)
    toast.info(`دنبال کردن «${entry.title}» لغو شد`)
  } catch {
    toast.error('لغو دنبال کردن انجام نشد')
  }
}

async function handleUnlikeAlbum(entry: SidebarLibraryEntry) {
  try {
    await libraryApi.unlikeAlbum(entry.id)
    savedAlbums.value = savedAlbums.value.filter((a) => a.album_id !== entry.id)
    toast.info(`آلبوم «${entry.title}» از کتابخانه حذف شد`)
  } catch {
    toast.error('حذف آلبوم انجام نشد')
  }
}

function isEntryActive(to: string): boolean {
  return route.path === to || route.path.startsWith(`${to}/`)
}

function markImageFailed(key: string) {
  const next = new Set(failedImages.value)
  next.add(key)
  failedImages.value = next
}

function openCreatePlaylist() {
  editingPlaylist.value = null
  playlistNameInput.value = ''
  playlistPublicInput.value = false
  playlistDialogVisible.value = true
}

function openEntryMenu(e: MouseEvent, entry: SidebarLibraryEntry) {
  selectedEntry.value = entry
  menuPosition.value = { x: e.clientX, y: e.clientY }
  menuVisible.value = true
}

function openRenamePlaylist(pl: PlaylistListItem) {
  editingPlaylist.value = pl
  playlistNameInput.value = pl.name
  playlistDialogVisible.value = true
}

function resetFilters() {
  activeFilter.value = 'all'
  searchQuery.value = ''
  showSearch.value = false
}

async function submitPlaylistDialog() {
  const name = playlistNameInput.value.trim()
  if (!name || savingPlaylist.value) return
  savingPlaylist.value = true
  try {
    if (editingPlaylist.value) {
      await playlistsApi.updatePlaylist(editingPlaylist.value.id, { name })
      playlists.value = playlists.value.map((p) =>
        p.id === editingPlaylist.value!.id ? { ...p, name } : p,
      )
      toast.success('نام پلی‌لیست تغییر کرد')
    } else {
      const created = await playlistsApi.createPlaylist({
        is_public: playlistPublicInput.value,
        name,
      })
      toast.success(`پلی‌لیست «${name}» ساخته شد`)
      await fetchSidebarLibrary()
      if (created && typeof created === 'object' && 'id' in created && created.id) {
        void router.push(`/playlist/${String(created.id)}`)
      }
    }
    playlistDialogVisible.value = false
  } catch {
    toast.error(editingPlaylist.value ? 'تغییر نام انجام نشد' : 'ساخت پلی‌لیست انجام نشد')
  } finally {
    savingPlaylist.value = false
  }
}

function toggleSearch() {
  showSearch.value = !showSearch.value
  if (showSearch.value) {
    void nextTick(() => searchInputRef.value?.focus())
  } else {
    searchQuery.value = ''
  }
}

function toggleSidebarCollapsed() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  try {
    localStorage.setItem('music-sidebar-collapsed', String(sidebarCollapsed.value))
  } catch {
    // ignore storage errors
  }
}

function toggleSort() {
  sortOrder.value = sortOrder.value === 'recent' ? 'alpha' : 'recent'
}

watch(
  () => authStore.isAuthenticated,
  () => {
    failedImages.value = new Set()
    void fetchSidebarLibrary()
  },
  { immediate: true },
)

function onLibraryUpdated() {
  void fetchSidebarLibrary()
}

function onPlayerbarCollapse(e: Event) {
  barCollapsed.value = Boolean((e as CustomEvent).detail)
}

onMounted(() => {
  window.addEventListener('playerbar-collapse', onPlayerbarCollapse)
  window.addEventListener('library-updated', onLibraryUpdated)
})

onUnmounted(() => {
  window.removeEventListener('playerbar-collapse', onPlayerbarCollapse)
  window.removeEventListener('library-updated', onLibraryUpdated)
})

const bottomPadding = computed(() => {
  if (!playerStore.currentTrack) return 'pb-0'
  return barCollapsed.value ? 'pb-14' : 'pb-24'
})
</script>

<style scoped>
.music-sidebar {
  background: color-mix(in srgb, var(--surface-sidebar, var(--c-surface, #0c0d12)) 78%, transparent);
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
}

.sidebar-header {
  border-bottom-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.05)));
}

@media (prefers-reduced-motion: reduce) {
  .music-sidebar {
    transition: none !important;
  }
}
</style>
