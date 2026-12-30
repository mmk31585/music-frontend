<template>
  <RouterLink :to="`/artist/${artist.id}`" class="group block w-40 shrink-0 space-y-3">
    <div
      class="bg-surface-overlay ring-border-default group-hover:ring-accent/50 mx-auto h-36 w-36 overflow-hidden rounded-full ring-1 transition"
    >
      <CoverImage
        v-if="artist.image_url"
        :src="artist.image_url"
        :alt="artist.name"
        container-class="h-full w-full"
        img-class="object-cover transition duration-300 group-hover:scale-105"
        @error="onImgError"
      />
      <div v-else class="flex h-full items-center justify-center">
        <User aria-hidden="true" class="text-tertiary h-10 w-10" />
      </div>
    </div>
    <div class="space-y-0.5 text-center">
      <p class="text-primary flex items-center justify-center gap-1 truncate text-sm font-bold">
        <bdi class="truncate">{{ artist.name }}</bdi>
        <BadgeCheck
          v-if="artist.is_verified"
          aria-label="هنرمند تأییدشده"
          class="text-accent h-3.5 w-3.5 shrink-0"
        />
      </p>
      <p class="text-tertiary text-xs">هنرمند</p>
    </div>
  </RouterLink>
</template>

<script setup lang="ts">
import { BadgeCheck, User } from 'lucide-vue-next'

import type { Artist } from '@/services/api/catalog/artists'

import CoverImage from '@/components/common/CoverImage.vue'
import { onImgError } from '@/utils/helpers'

defineProps<{
  artist: Artist
}>()
</script>
