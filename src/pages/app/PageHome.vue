<template>
  <AppPageContainer>
    <div class="home-page py-4 pb-28 sm:py-5 md:py-7 md:pb-24">
      <!-- Atmospheric Greeting Hero with Spotlight & Mood Pills -->
      <HomeGreetingHero
        :featured-items="featuredItems"
        :personalized-items="personalizedHeroItems"
        :popular-items="popularItems"
        :new-release-items="newReleaseItems"
        :spotlight-track="spotlightTrack"
      />

      <!-- Moment / Context-Aware Discovery Strip -->
      <MoodMomentsSection />

      <!-- Featured / Starter Picks (hidden automatically when empty) -->
      <FeaturedSection :exclude-ids="spotlightExcludeIds" />
      
      <!-- New Releases -->
      <NewReleasesSection
        :eager-first-shelf="featuredItems.length === 0"
        :exclude-ids="spotlightExcludeIds"
      />
      
      <!-- Personalized Recommendations (auth & guest, non-blocking) -->
      <PersonalizedSection :exclude-ids="spotlightExcludeIds" />
      
      <!-- Recently Played (auth history or guest local lookup) -->
      <RecentlyPlayedSection />

      <!-- Popular -->
      <PopularSection :exclude-ids="spotlightExcludeIds" />

      <!-- Random & Out-of-Taste Discovery (always fresh, breaks the taste bubble) -->
      <UnexpectedDiscoverySection />

      <!-- Calm Discovery / Personalization Footer Strip -->
      <section class="home-cta-strip mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:rounded-3xl sm:p-6">
        <div class="flex items-start gap-3.5 sm:items-center">
          <div class="home-cta-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
            <Sparkles class="h-5 w-5" aria-hidden="true" />
          </div>
          <div class="space-y-0.5 text-start">
            <h2 class="home-cta-title text-base font-bold">
              {{
                isAuthenticated
                  ? $t('home.explore_banner_title')
                  : $t('home.guest_banner_title')
              }}
            </h2>
            <p class="home-cta-subtitle text-xs leading-6 sm:text-sm">
              {{
                isAuthenticated
                  ? $t('home.explore_banner_subtitle')
                  : $t('home.guest_banner_subtitle')
              }}
            </p>
          </div>
        </div>

        <RouterLink
          :to="isAuthenticated ? { name: 'ai.mood-explorer' } : { name: 'auth' }"
          class="home-cta-btn inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold whitespace-nowrap transition-[transform,opacity,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-10 sm:w-auto sm:text-sm"
        >
          <span>
            {{
              isAuthenticated
                ? $t('home.explore_banner_cta')
                : $t('home.guest_banner_cta')
            }}
          </span>
          <ChevronLeft class="h-4 w-4 shrink-0" aria-hidden="true" />
        </RouterLink>
      </section>
    </div>
  </AppPageContainer>
</template>

<script setup lang="ts">
import { ChevronLeft, Sparkles } from 'lucide-vue-next'
import { computed, onMounted, watch } from 'vue'

import AppPageContainer from '@/components/common/AppPageContainer.vue'
import FeaturedSection from '@/components/music/home/FeaturedSection.vue'
import HomeGreetingHero from '@/components/music/home/HomeGreetingHero.vue'
import MoodMomentsSection from '@/components/music/home/MoodMomentsSection.vue'
import NewReleasesSection from '@/components/music/home/NewReleasesSection.vue'
import PersonalizedSection from '@/components/music/home/PersonalizedSection.vue'
import PopularSection from '@/components/music/home/PopularSection.vue'
import RecentlyPlayedSection from '@/components/music/home/RecentlyPlayedSection.vue'
import UnexpectedDiscoverySection from '@/components/music/home/UnexpectedDiscoverySection.vue'
import { pickSpotlightTrack, useHome } from '@/composables/home/useHome'
import { useUserAuthStore } from '@/stores/user-auth'
import { preloadCoverUrls, resolveCoverField } from '@/utils/coverFallback'

const auth = useUserAuthStore()
const { fetchAll, personalizedSections, sections } = useHome()

const isAuthenticated = computed(() => auth.isAuthenticated && !auth.isGuest)
const featuredItems = computed(() => sections.value.featured?.items ?? [])
const personalizedHeroItems = computed(() => {
  const forYou = personalizedSections.value.find((s) => s.id === 'for_you')
  if (forYou && forYou.items.length > 0) return forYou.items
  const because = personalizedSections.value.find((s) => s.id.startsWith('because_of_'))
  if (because && because.items.length > 0) return because.items
  const discover = personalizedSections.value.find((s) => s.id === 'discover_weekly')
  if (discover && discover.items.length > 0) return discover.items
  return personalizedSections.value.find((s) => s.items.length > 0)?.items ?? []
})
const popularItems = computed(() => sections.value.popular?.items ?? [])
const newReleaseItems = computed(() => sections.value.new_releases?.items ?? [])

const heroCandidateQueue = computed(() => {
  if (personalizedHeroItems.value.length > 0) return personalizedHeroItems.value
  if (featuredItems.value.length > 0) return featuredItems.value
  if (popularItems.value.length > 0) return popularItems.value
  return newReleaseItems.value
})

const spotlightTrack = computed(() => pickSpotlightTrack(heroCandidateQueue.value))
const spotlightExcludeIds = computed(() =>
  spotlightTrack.value?.id != null ? [String(spotlightTrack.value.id)] : [],
)

watch(
  [featuredItems, popularItems, newReleaseItems, personalizedHeroItems],
  () => {
    const urls = [
      ...featuredItems.value,
      ...personalizedHeroItems.value,
      ...popularItems.value.slice(0, 10),
      ...newReleaseItems.value.slice(0, 10),
    ].map((item) => resolveCoverField(item as Record<string, unknown>))
    preloadCoverUrls(urls, 24)
  },
  { immediate: true },
)

watch(isAuthenticated, () => {
  void fetchAll(true)
})

onMounted(() => {
  void fetchAll()
})
</script>

<style scoped>
.home-page {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
}

.home-cta-strip {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(ellipse 60% 100% at 100% 0%, rgba(245, 158, 11, 0.08), transparent 60%),
    linear-gradient(
      120deg,
      color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 12%, var(--c-surface, var(--surface-1, #0d0f14))),
      color-mix(in srgb, var(--c-surface-container, var(--surface-2, #13151d)) 90%, transparent)
    );
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.36);
}

.home-cta-icon {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 15%, transparent);
  color: var(--c-primary, var(--accent, #2dd4bf));
}

.home-cta-title {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
}

.home-cta-subtitle {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.62)));
}

.home-cta-btn {
  background: var(--c-primary, var(--accent, #2dd4bf));
  color: var(--accent-text, #042f2e);
  box-shadow: 0 4px 18px color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 28%, transparent);
}

.home-cta-btn:hover {
  background: var(--accent-hover, #5eead4);
  transform: translateY(-1px);
}

.home-cta-btn:focus-visible {
  outline-color: var(--c-primary, var(--accent, #2dd4bf));
}

@media (prefers-reduced-motion: reduce) {
  .home-cta-btn {
    transition: none;
  }
  .home-cta-btn:hover {
    transform: none;
  }
}
</style>
