<template>
  <AppPageContainer>
    <!-- Hero / Greeting -->
    <div class="mb-8 px-4 md:px-0 text-start">
      <h1 class="text-3xl font-bold text-primary md:text-4xl letter-spacing-tight">
        {{ $t('home.welcome') }}
      </h1>
      <p class="text-secondary mt-1 text-sm md:text-base">
        {{ $t('home.welcome_subtitle') }}
      </p>
    </div>

    <!-- New Releases -->
    <NewReleasesSection />

    <!-- Popular -->
    <PopularSection />

    <!-- Featured -->
    <FeaturedSection />

    <!-- Recently Played -->
    <RecentlyPlayedSection />
  </AppPageContainer>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

import AppPageContainer from '@/components/common/AppPageContainer.vue'
import FeaturedSection from '@/components/music/home/FeaturedSection.vue'
import NewReleasesSection from '@/components/music/home/NewReleasesSection.vue'
import PopularSection from '@/components/music/home/PopularSection.vue'
import RecentlyPlayedSection from '@/components/music/home/RecentlyPlayedSection.vue'
import { useHome } from '@/composables/home/useHome'

const { fetchAll, hasError, isLoading, sections } = useHome()

console.log('[PageHome] mount — fetching home sections', {
  hasError: hasError.value,
  isLoading: isLoading.value,
  sections: Object.keys(sections.value),
})

onMounted(() => {
  console.log('[PageHome] onMounted — calling fetchAll()')
  void fetchAll()
})
</script>
