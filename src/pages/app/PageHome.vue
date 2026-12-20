<template>
  <AppPageContainer>
    <div dir="rtl" class="home-page py-4 sm:py-5 md:py-7">
      <!-- Atmospheric Greeting Hero with Spotlight & Mood Pills -->
      <HomeGreetingHero
        :featured-items="featuredItems"
        :popular-items="popularItems"
        :new-release-items="newReleaseItems"
      />

      <!-- Featured / Starter Picks (hidden automatically when empty) -->
      <FeaturedSection />

      <!-- Recently Played (auth history or guest local lookup) -->
      <RecentlyPlayedSection />

      <!-- Personalized Recommendations (authenticated only, non-blocking) -->
      <PersonalizedSection />

      <!-- New Releases -->
      <NewReleasesSection />

      <!-- Popular -->
      <PopularSection />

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
          class="home-cta-btn inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-10 sm:w-auto sm:text-sm"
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
import NewReleasesSection from '@/components/music/home/NewReleasesSection.vue'
import PersonalizedSection from '@/components/music/home/PersonalizedSection.vue'
import PopularSection from '@/components/music/home/PopularSection.vue'
import RecentlyPlayedSection from '@/components/music/home/RecentlyPlayedSection.vue'
import { useHome } from '@/composables/home/useHome'
import { useUserAuthStore } from '@/stores/user-auth'

const auth = useUserAuthStore()
const { fetchAll, sections } = useHome()

const isAuthenticated = computed(() => auth.isAuthenticated && !auth.isGuest)
const featuredItems = computed(() => sections.value.featured?.items ?? [])
const popularItems = computed(() => sections.value.popular?.items ?? [])
const newReleaseItems = computed(() => sections.value.new_releases?.items ?? [])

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
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 10%, var(--c-surface, var(--surface-1, #0e0f14))),
    color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 92%, transparent)
  );
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.08)));
}

.home-cta-icon {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 15%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
}

.home-cta-title {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
}

.home-cta-subtitle {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.62)));
}

.home-cta-btn {
  background: var(--c-primary, var(--accent, #10b981));
  color: var(--accent-text, #050608);
}

.home-cta-btn:hover {
  background: var(--accent-hover, var(--c-primary, #34d399));
  transform: translateY(-1px);
}

.home-cta-btn:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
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
