<template>
  <section class="relative mb-10 overflow-hidden rounded-2xl" aria-label="Home hero">
    <div
      class="from-aurora-purple/20 to-aurora-blue/10 absolute inset-0 bg-linear-to-br via-black/60"
    />
    <div
      class="from-spotify/10 absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--tw-gradient-stops))] via-transparent to-transparent"
    />

    <div
      class="relative z-10 flex flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between md:px-10 md:py-14"
    >
      <div class="max-w-xl space-y-4">
        <p class="text-[10px] font-bold tracking-[0.3em] text-white/40 uppercase">
          {{ periodLabel }}
        </p>
        <h1 class="text-3xl font-black text-white md:text-5xl" style="letter-spacing: -0.03em">
          {{ greeting }}
        </h1>
        <p class="text-base text-white/50 md:text-lg">
          {{ subtitle }}
        </p>
        <div class="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            class="bg-spotify hover:bg-spotify-hover focus-visible:ring-spotify inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-7 text-sm font-bold text-black transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-95"
            @click="$emit('explore')"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-4 w-4"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Explore Music
          </button>
          <button
            type="button"
            class="focus-visible:ring-spotify inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/4 px-6 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-95"
            @click="$emit('discover')"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-4 w-4"
            >
              <circle cx="12" cy="12" r="10" />
              <polygon
                points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            Discover
          </button>
        </div>
      </div>

      <div v-if="hasArt" class="hidden shrink-0 md:block">
        <div class="relative">
          <img
            :src="artSrc"
            alt="cover"
            class="h-40 w-40 rounded-2xl object-cover shadow-2xl ring-1 ring-white/10 md:h-48 md:w-48"
            style="transform: rotate(3deg)"
          />
          <button
            class="bg-spotify absolute -right-3 -bottom-3 flex h-10 w-10 items-center justify-center rounded-full text-black shadow-lg"
             @click="(items ?? []).length && $emit('play', (items ?? [])[0] as RecommendationTrack)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-5 w-5"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { RecommendationTrack } from '@/services/api/recommendation/types'

const props = defineProps<{
  artSrc?: string
  greeting: string
  items: RecommendationTrack[]
  periodLabel: string
  showExplore?: boolean
  subtitle: string
}>()

defineEmits<{
  discover: []
  explore: []
  play: [item: RecommendationTrack]
}>()


const hasArt = computed(() => !!props.artSrc)
</script>
