import type { RouteLocationNormalizedLoaded } from 'vue-router'

import { computed, watch } from 'vue'

const browseItems = [
  { icon: 'pi pi-home', label: 'Home', to: '/' },
  { icon: 'pi pi-search', label: 'Search', to: '/search' },
  { icon: 'pi pi-star', label: 'Recommendations', to: '/recommendations' },
]

const libraryItems = [
  { icon: 'pi pi-bookmark', label: 'Library', to: '/library' },
  { icon: 'pi pi-list', label: 'Playlists', to: '/playlists' },
  { icon: 'pi pi-history', label: 'Recently Played', to: '/recently-played' },
]

const socialItems = [
  { icon: 'pi pi-compass', label: 'Explore', to: '/explore' },
  { icon: 'pi pi-users', label: 'Social Hub', to: '/social' },
  { icon: 'pi pi-bell', label: 'Notifications', to: '/notifications' },
]

const moreItems = [
  { icon: 'pi pi-user', label: 'Profile', to: '/profile' },
  { icon: 'pi pi-cog', label: 'Settings', to: '/settings' },
  { icon: 'pi pi-magic', label: 'AI Mood Explorer', to: '/ai/mood-explorer' },
  { icon: 'pi pi-sync', label: 'AI Playlist Generator', to: '/ai/playlist-generator' },
  { icon: 'pi pi-credit-card', label: 'Subscription', to: '/subscription' },
  { icon: 'pi pi-trophy', label: 'Gamification', to: '/gamification' },
  { icon: 'pi pi-cloud-upload', label: 'Contributions', to: '/contributions' },
  { icon: 'pi pi-chart-bar', label: 'Creator Dashboard', to: '/creator-dashboard' },
]

const pageTitleMap: Record<string, string> = {
  '/': 'Home',
  '/ai/mood-explorer': 'AI Mood Explorer',
  '/ai/playlist-generator': 'AI Playlist Generator',
  '/contributions': 'Contributions',
  '/creator-dashboard': 'Creator Dashboard',
  '/explore': 'Explore',
  '/gamification': 'Gamification',
  '/library': 'Library',
  '/notifications': 'Notifications',
  '/playlists': 'Playlists',
  '/profile': 'Profile',
  '/recently-played': 'Recently Played',
  '/recommendations': 'Recommendations',
  '/search': 'Search',
  '/settings': 'Settings',
  '/social': 'Social Hub',
  '/subscription': 'Subscription',
}

const allNavItems = [...browseItems, ...libraryItems, ...socialItems, ...moreItems]

export function usePageMeta(route: RouteLocationNormalizedLoaded) {
  const activeNavBase = computed(() => {
    const path = route.path
    for (const item of allNavItems) {
      if (item.to === '/' ? path === '/' : path.startsWith(item.to)) {
        return item.to
      }
    }
    return null
  })

  const pageTitle = computed(() => {
    const path = route.path
    let bestMatch = 'Music'
    let bestLength = 0

    for (const [prefix, title] of Object.entries(pageTitleMap)) {
      if (path.startsWith(prefix) && prefix.length > bestLength) {
        bestMatch = title
        bestLength = prefix.length
      }
    }

    if (path.startsWith('/playlist/')) return 'Playlist'
    if (path.startsWith('/track/')) return 'Track'
    if (path.startsWith('/album/')) return 'Album'
    if (path.startsWith('/artist/')) return 'Artist'
    if (path.startsWith('/user/')) return 'Profile'
    if (path.startsWith('/social/party/')) return 'Listening Party'
    if (path.startsWith('/social/room/')) return 'Live Room'
    if (path.startsWith('/social/club/')) return 'Music Club'
    if (path.startsWith('/recommendations/')) return 'Recommendations'

    return bestMatch
  })

  watch(
    pageTitle,
    (title) => {
      document.title = title ? `${title} — Muse` : 'Muse'
    },
    { immediate: true },
  )

  return {
    activeNavBase,
    browseItems,
    libraryItems,
    moreItems,
    pageTitle,
    socialItems,
  }
}
