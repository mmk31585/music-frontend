<template>
  <aside class="border-border-subtle bg-surface-1 hidden h-screen w-56 shrink-0 border-x lg:block">
    <div class="flex h-full flex-col">
      <!-- ── Panel Header ── -->
      <div class="border-border-subtle flex shrink-0 items-center gap-3 border-b px-4 py-4">
        <div
          class="flex h-8 w-8 items-center justify-center rounded-xl"
          :class="categoryMeta.iconBg"
        >
          <i aria-hidden="true" :class="categoryMeta.icon" class="text-sm" />
        </div>
        <div>
          <p class="text-tertiary text-[10px] font-bold tracking-[0.2em] uppercase">Category</p>
          <p class="text-primary text-sm font-bold">{{ categoryMeta.label }}</p>
        </div>
      </div>

      <!-- ── Quick Filters ── -->
      <div v-if="quickFilters.length > 0" class="border-border-subtle shrink-0 border-b px-3 py-3">
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="filter in quickFilters"
            :key="filter.label"
            type="button"
            class="rounded-lg px-3 py-1.5 text-[11px] font-bold transition"
            :class="
              filter.active
                ? 'bg-surface-active text-primary'
                : 'bg-surface-overlay/60 text-secondary hover:bg-surface-active hover:text-primary'
            "
            @click="filter.action?.()"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>

      <!-- ── Navigation Items ── -->
      <nav
        class="flex-1 space-y-0.5 overflow-y-auto px-3 pt-3 pb-24"
        style="scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.06) transparent"
      >
        <template v-for="section in navSections" :key="section.label">
          <p class="text-muted px-2 pt-3 pb-1 text-[9px] font-bold tracking-[0.2em] uppercase">
            {{ section.label }}
          </p>
          <RouterLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition"
            :class="
              isActive(item.to)
                ? 'bg-surface-active/80 text-primary'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <i v-if="item.icon" aria-hidden="true" :class="item.icon" class="text-xs" />
            <span>{{ item.label }}</span>
            <span
              v-if="item.badge"
              class="bg-surface-active text-secondary ml-auto flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 text-[9px] font-bold"
            >
              {{ item.badge }}
            </span>
          </RouterLink>
        </template>
      </nav>

      <!-- ── Bottom Context ── -->
      <div class="border-border-subtle shrink-0 border-t px-4 py-3">
        <div class="bg-surface-overlay/50 flex items-center gap-2 rounded-xl px-3 py-2">
          <div
            class="from-accent/30 to-aurora-purple/30 flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br"
          >
            <Sparkles aria-hidden="true" class="text-secondary text-[10px]" />
          </div>
          <p class="text-tertiary text-[10px] leading-tight font-medium">
            {{ contextHint }}
          </p>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useUserAuthStore } from '@/stores'

interface NavItem {
  badge?: number | string
  icon?: string
  label: string
  to: string
}

interface NavSection {
  items: NavItem[]
  label: string
}

interface QuickFilter {
  action?: () => void
  active: boolean
  label: string
}

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()

// ── Category Detection ──
type Category = 'ai' | 'home' | 'library' | 'more' | 'recommendations' | 'search' | 'social'

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}

const activeCategory = computed<Category>(() => {
  const path = route.path
  if (
    path === '/' ||
    path.startsWith('/track/') ||
    path.startsWith('/album/') ||
    path.startsWith('/artist/')
  )
    return 'home'
  if (path.startsWith('/search')) return 'search'
  if (path.startsWith('/recommendations')) return 'recommendations'
  if (
    path.startsWith('/library') ||
    path.startsWith('/playlist') ||
    path.startsWith('/recently-played')
  )
    return 'library'
  if (path.startsWith('/social') || path.startsWith('/notifications')) return 'social'
  if (path.startsWith('/ai/')) return 'ai'
  return 'more'
})

const categoryMeta = computed(() => {
  const map: Record<Category, { icon: string; iconBg: string; label: string }> = {
    ai: {
      icon: 'pi pi-magic',
      iconBg: 'bg-linear-to-br from-spotify/20 to-aurora-purple/20 text-white',
      label: 'AI',
    },
    home: { icon: 'pi pi-home', iconBg: 'bg-spotify/20 text-spotify', label: 'Browse' },
    library: {
      icon: 'pi pi-bookmark',
      iconBg: 'bg-aurora-blue/20 text-aurora-blue',
      label: 'Library',
    },
    more: { icon: 'pi pi-ellipsis-h', iconBg: 'bg-white/10 text-white', label: 'More' },
    recommendations: {
      icon: 'pi pi-star',
      iconBg: 'bg-aurora-pink/20 text-aurora-pink',
      label: 'For You',
    },
    search: { icon: 'pi pi-search', iconBg: 'bg-spotify/20 text-spotify', label: 'Search' },
    social: { icon: 'pi pi-users', iconBg: 'bg-amber-500/20 text-amber-500', label: 'Community' },
  }
  return map[activeCategory.value]
})

// ── Quick Filters ──
const quickFilters = computed<QuickFilter[]>(() => {
  const path = route.path
  switch (activeCategory.value) {
    case 'home':
      return [
        { action: () => router.push('/'), active: path === '/', label: 'For You' },
        { action: () => {}, active: false, label: 'Trending' },
        { action: () => {}, active: false, label: 'New' },
      ]
    case 'library':
      return [
        { active: path === '/library', label: 'Tracks' },
        { active: false, label: 'Albums' },
        { active: false, label: 'Artists' },
        { active: path.startsWith('/playlist'), label: 'Playlists' },
      ]
    case 'recommendations':
      return [
        {
          action: () => router.push('/recommendations'),
          active: path === '/recommendations' || path.startsWith('/recommendations/for-you'),
          label: 'All',
        },
        {
          action: () => router.push('/recommendations/popular'),
          active: path.startsWith('/recommendations/popular'),
          label: 'Popular',
        },
        {
          action: () => router.push('/recommendations/best'),
          active: path.startsWith('/recommendations/best'),
          label: 'Best',
        },
        {
          action: () => router.push('/recommendations/recent'),
          active: path.startsWith('/recommendations/recent'),
          label: 'Recent',
        },
      ]
    case 'search':
      return [
        { action: () => router.push('/search'), active: path === '/search', label: 'All' },
        { active: false, label: 'Songs' },
        { active: false, label: 'Artists' },
        { active: false, label: 'Albums' },
      ]
    case 'social':
      return [
        { active: path === '/social', label: 'Feed' },
        { active: path.startsWith('/social/party'), label: 'Parties' },
        { active: path.startsWith('/social/room'), label: 'Rooms' },
        {
          active: path.startsWith('/social/club') || path.startsWith('/social/clubs'),
          label: 'Clubs',
        },
      ]
    default:
      return []
  }
})

// ── Navigation Sections ──
const navSections = computed<NavSection[]>(() => {
  const cat = activeCategory.value
  const sections: NavSection[] = []

  switch (cat) {
    case 'ai':
      sections.push({
        items: [
          { icon: 'pi pi-magic', label: 'Mood Explorer', to: '/ai/mood-explorer' },
          { icon: 'pi pi-sync', label: 'Playlist Generator', to: '/ai/playlist-generator' },
        ],
        label: 'AI Features',
      })
      break

    case 'home':
      sections.push({
        items: [
          { icon: 'pi pi-home', label: 'Home', to: '/' },
          { icon: 'pi pi-search', label: 'Search', to: '/search' },
        ],
        label: 'Main',
      })
      sections.push({
        items: [
          { icon: 'pi pi-bookmark', label: 'Library', to: '/library' },
          { icon: 'pi pi-list', label: 'Playlists', to: '/playlists' },
          { icon: 'pi pi-history', label: 'Recently Played', to: '/recently-played' },
        ],
        label: 'Quick Access',
      })
      break

    case 'library':
      sections.push({
        items: [
          { icon: 'pi pi-music', label: 'Tracks', to: '/library' },
          { icon: 'pi pi-book', label: 'Albums', to: '/library/albums' },
          { icon: 'pi pi-users', label: 'Artists', to: '/library/artists' },
          { icon: 'pi pi-list', label: 'Playlists', to: '/playlists' },
        ],
        label: 'Collection',
      })
      if (store.isAuthenticated) {
        sections.push({
          items: [{ icon: 'pi pi-history', label: 'Recently Played', to: '/recently-played' }],
          label: 'History',
        })
      }
      break

    case 'more':
      sections.push({
        items: [
          { icon: 'pi pi-user', label: 'Profile', to: '/profile' },
          { icon: 'pi pi-cog', label: 'Settings', to: '/settings' },
          { icon: 'pi pi-credit-card', label: 'Subscription', to: '/subscription' },
        ],
        label: 'Account',
      })
      sections.push({
        items: [
          { icon: 'pi pi-trophy', label: 'Gamification', to: '/gamification' },
          { icon: 'pi pi-cloud-upload', label: 'Contributions', to: '/contributions' },
          { icon: 'pi pi-chart-bar', label: 'Creator Dashboard', to: '/creator-dashboard' },
        ],
        label: 'Community',
      })
      break

    case 'recommendations':
      sections.push({
        items: [
          { icon: 'pi pi-user', label: 'For You', to: '/recommendations' },
          { icon: 'pi pi-fire', label: 'Popular', to: '/recommendations/popular' },
          { icon: 'pi pi-trophy', label: 'Best of All Time', to: '/recommendations/best' },
          { icon: 'pi pi-clock', label: 'Recent', to: '/recommendations/recent' },
        ],
        label: 'Curated',
      })
      break

    case 'search':
      sections.push({
        items: [
          { icon: 'pi pi-tag', label: 'Genres', to: '/search' },
          { icon: 'pi pi-heart', label: 'Moods', to: '/ai/mood-explorer' },
          { icon: 'pi pi-star', label: 'New Releases', to: '/recommendations/recent' },
          { icon: 'pi pi-chart-bar', label: 'Popular', to: '/recommendations/popular' },
        ],
        label: 'Browse',
      })
      sections.push({
        items: [
          { icon: 'pi pi-user', label: 'Made For You', to: '/search' },
          { icon: 'pi pi-fire', label: 'Trending', to: '/search' },
          { icon: 'pi pi-bolt', label: 'Viral Hits', to: '/search' },
        ],
        label: 'Discover',
      })
      break

    case 'social':
      sections.push({
        items: [
          { icon: 'pi pi-clock', label: 'Feed', to: '/social' },
          { badge: '3', icon: 'pi pi-bell', label: 'Notifications', to: '/notifications' },
          { icon: 'pi pi-comments', label: 'Messages', to: '/social/messages' },
        ],
        label: 'Social',
      })
      sections.push({
        items: [
          { icon: 'pi pi-users', label: 'Listening Parties', to: '/social/party' },
          { icon: 'pi pi-video', label: 'Live Rooms', to: '/social/room' },
          { icon: 'pi pi-building', label: 'Music Clubs', to: '/social/clubs/browse' },
        ],
        label: 'Live',
      })
      break
  }

  return sections
})

// ── Context Hint ──
const contextHint = computed(() => {
  const map: Record<Category, string> = {
    ai: 'Powered by intelligence',
    home: 'Explore your music world',
    library: 'Your personal collection',
    more: 'Everything else',
    recommendations: 'Handpicked just for you',
    search: 'Search songs, artists, albums, and more',
    social: 'Connect through music',
  }
  return map[activeCategory.value]
})
</script>
