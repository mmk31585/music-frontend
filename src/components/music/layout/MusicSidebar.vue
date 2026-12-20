<template>
  <nav
    aria-label="منوی اصلی"
    class="music-sidebar border-border-subtle bg-surface-raised/60 hidden w-[260px] shrink-0 overflow-hidden backdrop-blur-xl lg:flex lg:h-full lg:flex-col lg:rounded-2xl lg:border lg:border-white/[0.06]"
  >
    <div class="sidebar-header flex shrink-0 flex-col border-b px-4 pt-3.5 pb-3.5">
      <SidebarLogo />
    </div>

    <div class="scroll-bar flex-1 overflow-y-auto px-3 pt-3" :class="bottomPadding">
      <div class="flex flex-col gap-3">
        <SidebarSection v-for="section in visibleSections" :key="section.id" :section="section">
          <template #after-item="{ item }">
            <div
              v-if="
                item.id === 'library' &&
                authStore.isAuthenticated &&
                (libraryLoading || visiblePlaylists.length > 0 || followedArtists.length > 0)
              "
              class="sidebar-library-grid mt-2 mb-2 px-1"
            >
              <div
                v-if="libraryLoading"
                class="grid grid-cols-4 gap-2"
                aria-hidden="true"
              >
                <div class="sidebar-skeleton h-11 w-11 rounded-xl" />
                <div class="sidebar-skeleton h-11 w-11 rounded-full" />
                <div class="sidebar-skeleton h-11 w-11 rounded-xl" />
                <div class="sidebar-skeleton h-11 w-11 rounded-full" />
              </div>

              <div v-else class="grid grid-cols-4 gap-2">
                <RouterLink
                  v-for="p in visiblePlaylists"
                  :key="`pl-${p.id}`"
                  :to="`/playlist/${p.id}`"
                  :title="p.name"
                  :aria-label="p.name"
                  class="sidebar-art-tile sidebar-thumb flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl"
                >
                  <img
                    v-if="p.cover_url && !failedPlaylistCovers.has(p.id)"
                    :src="p.cover_url"
                    :alt="p.name"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="markPlaylistCoverFailed(p.id)"
                  />
                  <ListMusic v-else :size="16" aria-hidden="true" class="sidebar-thumb-icon" />
                </RouterLink>

                <RouterLink
                  v-for="a in followedArtists"
                  :key="`ar-${a.artist_id}`"
                  :to="`/artist/${a.artist_id}`"
                  :title="a.name"
                  :aria-label="a.name"
                  class="sidebar-art-tile sidebar-avatar flex h-11 w-11 items-center justify-center overflow-hidden rounded-full text-xs font-bold"
                >
                  <img
                    v-if="a.cover_url && !failedArtistAvatars.has(a.artist_id)"
                    :src="a.cover_url"
                    :alt="a.name"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="markArtistAvatarFailed(a.artist_id)"
                  />
                  <span v-else aria-hidden="true">{{ getInitial(a.name) }}</span>
                </RouterLink>
              </div>
            </div>
          </template>
        </SidebarSection>
      </div>
      <div class="h-4" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ListMusic } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import type { LibraryArtist } from '@/services/api/library/types'
import type { PlaylistListItem } from '@/services/api/playlist/types'

import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { usePlayerStore } from '@/stores/player'
import { useUserAuthStore } from '@/stores/user-auth'

import SidebarLogo from './sidebar/SidebarLogo.vue'
import SidebarSection from './sidebar/SidebarSection.vue'
import { useNavigation } from './sidebar/useNavigation'

const MAX_PLAYLISTS = 5
const MAX_ARTISTS = 6

const authStore = useUserAuthStore()
const playerStore = usePlayerStore()
const playlistsApi = usePlaylistsApi()
const libraryApi = useLibraryApi()
const { visibleSections } = useNavigation()

const playlists = ref<PlaylistListItem[]>([])
const followedArtists = ref<LibraryArtist[]>([])
const libraryLoading = ref(false)
const failedPlaylistCovers = ref<Set<string>>(new Set())
const failedArtistAvatars = ref<Set<string>>(new Set())

const visiblePlaylists = computed(() => playlists.value.slice(0, MAX_PLAYLISTS))

const barCollapsed = ref(localStorage.getItem('player-bar-collapsed') === 'true')

async function fetchSidebarLibrary() {
  if (!authStore.isAuthenticated) {
    playlists.value = []
    followedArtists.value = []
    return
  }

  libraryLoading.value = true
  try {
    const [playlistsResult, artistsResult] = await Promise.allSettled([
      playlistsApi.getMyPlaylists(),
      libraryApi.getFollowedArtists({ limit: MAX_ARTISTS }),
    ])

    playlists.value =
      playlistsResult.status === 'fulfilled' && Array.isArray(playlistsResult.value)
        ? playlistsResult.value
        : []

    followedArtists.value =
      artistsResult.status === 'fulfilled' && Array.isArray(artistsResult.value)
        ? artistsResult.value.slice(0, MAX_ARTISTS)
        : []
  } finally {
    libraryLoading.value = false
  }
}

function getInitial(name: string): string {
  const trimmed = name.trim()
  return trimmed ? trimmed.charAt(0).toUpperCase() : '♪'
}

function markArtistAvatarFailed(id: string) {
  const next = new Set(failedArtistAvatars.value)
  next.add(id)
  failedArtistAvatars.value = next
}

function markPlaylistCoverFailed(id: string) {
  const next = new Set(failedPlaylistCovers.value)
  next.add(id)
  failedPlaylistCovers.value = next
}

watch(
  () => authStore.isAuthenticated,
  () => {
    failedPlaylistCovers.value = new Set()
    failedArtistAvatars.value = new Set()
    void fetchSidebarLibrary()
  },
  { immediate: true },
)

function onPlayerbarCollapse(e: Event) {
  barCollapsed.value = Boolean((e as CustomEvent).detail)
}

onMounted(() => {
  window.addEventListener('playerbar-collapse', onPlayerbarCollapse)
})

onUnmounted(() => {
  window.removeEventListener('playerbar-collapse', onPlayerbarCollapse)
})

const bottomPadding = computed(() => {
  if (!playerStore.currentTrack) return 'pb-4'
  return barCollapsed.value ? 'pb-20' : 'pb-32'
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

/* Ensure section cards & active items inherit design tokens cleanly in Tailwind v4 */
.music-sidebar :deep(.rounded-2xl.border) {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 44%, transparent);
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.05)));
}

.music-sidebar :deep(p.text-muted) {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
  letter-spacing: 0;
  text-transform: none;
}

.music-sidebar :deep(a) {
  transition:
    background-color 160ms ease,
    color 160ms ease,
    transform 150ms ease;
}

.music-sidebar :deep(a:hover) {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.music-sidebar :deep(a[aria-current='page']) {
  background: var(--accent-subtle, color-mix(in srgb, var(--c-primary, #10b981) 14%, transparent));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.96)));
}

.music-sidebar :deep(a[aria-current='page'] > .nav-active-indicator) {
  background: var(--accent, var(--c-primary, #10b981));
}

.sidebar-library-tree {
  border-inline-start-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.sidebar-subtree-label {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.46)));
}

.sidebar-subtree-count {
  color: var(--text-muted, rgba(255, 255, 255, 0.34));
}

.sidebar-sublink {
  color: var(--text-secondary, rgba(255, 255, 255, 0.7));
}

.sidebar-sublink:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 1px;
}

.sidebar-thumb {
  background: color-mix(in srgb, var(--surface-3, var(--c-surface-container, #1a1c24)) 86%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.sidebar-thumb-icon {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
}

.sidebar-avatar {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 28%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 92%, transparent)
  );
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.92)));
}

.sidebar-empty-hint {
  color: var(--text-muted, rgba(255, 255, 255, 0.34));
}

.sidebar-skeleton {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.03) 25%,
    rgba(255, 255, 255, 0.07) 50%,
    rgba(255, 255, 255, 0.03) 75%
  );
  background-size: 200% 100%;
  animation: sidebar-shimmer 1.5s ease-in-out infinite;
}

@keyframes sidebar-shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .music-sidebar :deep(a) {
    transition: none !important;
  }
  .sidebar-skeleton {
    animation: none !important;
  }
}
</style>
