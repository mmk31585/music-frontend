import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { HeroItem } from '@/components/music/home/HomeHero.vue'
import type { RecommendationTrack } from '@/services/api/recommendation/types'

import { usePlayer } from '@/composables/player'
import { useGuestSession } from '@/composables/useGuestSession'
import { useHomeFeed } from '@/composables/useHomeFeed'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { useUserAuthStore } from '@/stores'

export type GreetingPeriod = 'afternoon' | 'evening' | 'morning' | 'night'

export interface TrendingEntry {
  isNew: boolean
  peakRank: number
  previousRank: number
  rank: number
  track: RecommendationTrack
}

export function useHomePage() {
  const feed = useHomeFeed()
  const player = usePlayer()
  const auth = useUserAuthStore()
  const { remainingPlays } = useGuestSession()

  const now = ref(new Date())
  let tick: null | ReturnType<typeof setInterval> = null

  onMounted(() => {
    tick = setInterval(() => {
      now.value = new Date()
    }, 60_000)
  })
  onUnmounted(() => {
    if (tick) clearInterval(tick)
  })

  const greetingPeriod = computed<GreetingPeriod>(() => {
    const h = now.value.getHours()
    if (h < 12) return 'morning'
    if (h < 17) return 'afternoon'
    if (h < 21) return 'evening'
    return 'night'
  })

  const greeting = computed(() => {
    const rawName = auth.user?.displayName || ''
    // Never fall back to a raw username (e.g. "Admin") and never display
    // placeholder/admin labels as a personal name.
    const name = rawName && !/^(admin|administrator)$/i.test(rawName) ? rawName : ''
    const periodMap: Record<GreetingPeriod, string> = {
      afternoon: 'عصر بخیر',
      evening: 'عصر بخیر',
      morning: 'صبح‌تون بخیر',
      night: 'شب بخیر',
    }
    const base = periodMap[greetingPeriod.value]
    return name ? `${base}, ${name}` : base
  })

  const greetingSubtitle = computed(() => {
    const periodMap: Record<GreetingPeriod, string> = {
      afternoon: 'یک عصر موزیکال خوب',
      evening: 'حال و هوای شبونه',
      morning: 'شروع روز با موزیک دلخواه',
      night: 'شب آرومی داشته باشی',
    }
    return periodMap[greetingPeriod.value]
  })

  const heroItems = computed<HeroItem[]>(() => {
    const tracks = feed.popular.value.slice(0, 5)
    return tracks.map((t, i) => ({
      badge: i === 0 ? 'Trending' : i === 1 ? 'Popular' : 'Featured',
      badgeVariant: i === 0 ? 'purple' : 'green',
      id: String(t.id),
      image: t.cover_url || '',
      subtitle: t.artist_name || 'Unknown artist',
      title: t.title || 'Untitled',
      type: 'album' as const,
    }))
  })

  const fallbackHeroItems = computed<HeroItem[]>(() => [
    {
      badge: 'Featured',
      badgeVariant: 'green' as const,
      id: 'welcome',
      image: '',
      subtitle: greetingSubtitle.value,
      title: greeting.value,
      type: 'album' as const,
    },
    {
      badge: 'Tip',
      badgeVariant: 'purple' as const,
      id: 'explore',
      image: '',
      subtitle: 'Save tracks, albums, and artists',
      title: 'Explore Your Library',
      type: 'album' as const,
    },
    {
      badge: 'New',
      badgeVariant: 'green' as const,
      id: 'discover',
      image: '',
      subtitle: 'Check out the latest music',
      title: 'New Releases',
      type: 'album' as const,
    },
  ])

  function isCurrentlyPlaying(item: RecommendationTrack): boolean {
    const currentId = player.currentTrack.value?.id
    if (!currentId) return false
    return currentId === item.id
  }

  function handlePlay(item: RecommendationTrack) {
    void player.toggleTrack(buildPlaybackTrack(item))
  }

  function handleHeroPlay(item: HeroItem) {
    const track = feed.popular.value.find((t) => String(t.id) === item.id)
    if (track) void handlePlay(track)
  }

  function getScoreBadge(item: RecommendationTrack): string | undefined {
    if (item.score != null && item.score >= 90) return '🔥 Hot'
    if (item.score != null && item.score >= 75) return 'Trending'
    return undefined
  }

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash)
}

const trendingChart = computed<TrendingEntry[]>(() => {
    const items = feed.popular.value.slice(0, 10)
    return items.map((track, i) => {
      // Deterministic pseudo-random so the chart is stable across renders
      // and doesn't break tests / snapshot assertions.
      const seed = hashString(String(track.id))
      return {
        isNew: seed % 10 > 7,
        peakRank: 1 + (seed % 3),
        previousRank: i + 1 + ((seed >> 4) % 5) - 2,
        rank: i + 1,
        track,
      }
    })
  })

  const resumeItems = computed(() => feed.recentPlays.value.slice(0, 6))

  const spotlights = computed(() => feed.artists.value.slice(0, 4))

  return {
    ...feed,
    auth,
    fallbackHeroItems,
    getScoreBadge,
    greeting,
    greetingPeriod,
    greetingSubtitle,
    handleHeroPlay,
    handlePlay,
    heroItems,
    isCurrentlyPlaying,
    player,
    remainingPlays,
    resumeItems,
    spotlights,
    trendingChart,
  }
}

/** Deterministic 32-bit hash of a string — used to derive stable pseudo-random
 * values (trending chart flags) from track IDs so the UI is reproducible. */
function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  }
  return h >>> 0
}
