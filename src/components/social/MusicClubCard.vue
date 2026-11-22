<template>
  <div
    class="group bg-surface-overlay/60 ring-border-default hover:bg-surface-active/80 hover:ring-border-strong focus-within:ring-spotify overflow-hidden rounded-2xl ring-1 transition-transform duration-300 focus-within:ring-2"
    role="article"
    :aria-label="`Club: ${club.name}`"
  >
    <!-- Cover image header -->
    <div
      v-if="club.cover_url"
      class="h-28 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
      :style="{ backgroundImage: `url(${club.cover_url})` }"
    />
    <div
      v-else
      class="flex h-20 items-center justify-center bg-linear-to-br from-purple-500/10 to-purple-500/5"
    >
      <Building2 aria-hidden="true" class="text-accent/30 text-2xl" />
    </div>

    <div class="p-5">
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <h3 class="text-primary text-sm font-bold">{{ club.name }}</h3>
          <p v-if="creatorName" class="text-primary/30 mt-0.5 text-xs">{{ creatorName }}</p>
          <p
            v-if="club.description"
            class="text-primary/40 mt-1 line-clamp-2 text-xs leading-relaxed"
          >
            {{ club.description }}
          </p>

          <!-- Meta row -->
          <div class="text-primary/30 mt-3 flex items-center gap-3 text-[11px]">
            <span class="flex items-center gap-1">
              <Users aria-hidden="true" class="text-[10px]" />
              {{ club.member_count || 0 }} / {{ club.max_members || '∞' }}
            </span>
            <span
              class="rounded-full px-2 py-0.5 text-[10px] font-medium"
              :class="
                club.is_public ? 'bg-green-500/10 text-green-400' : 'bg-amber-500/10 text-amber-400'
              "
            >
              {{ club.is_public ? 'Public' : 'Private' }}
            </span>
          </div>

          <!-- Member capacity bar -->
          <div class="bg-surface-overlay mt-2 h-1 w-full overflow-hidden rounded-full">
            <div
              class="h-full rounded-full bg-purple-500/40 transition-transform duration-500"
              :style="{ width: `${capacityPercent}%` }"
            />
          </div>

          <!-- Recent member avatars -->
          <div v-if="clubAvatars.length" class="mt-3 flex -space-x-1.5">
            <div
              v-for="(avatar, i) in clubAvatars.slice(0, 5)"
              :key="i"
              class="border-surface-base h-5 w-5 overflow-hidden rounded-full border-2"
            >
              <img :src="avatar" alt="" class="h-full w-full object-cover" />
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 flex items-center gap-2">
        <button
          aria-label="Join club"
          class="bg-accent-subtle text-accent flex-1 rounded-lg py-2.5 text-xs font-bold transition hover:bg-purple-500/20 focus-visible:outline-2 focus-visible:outline-purple-400 active:scale-[0.98]"
          @click="$emit('join', club.id)"
        >
          <span class="flex items-center justify-center gap-1.5">
            <Plus aria-hidden="true" class="text-[10px]" />
            Join Club
          </span>
        </button>
        <button
          aria-label="Share club"
          class="text-primary/30 hover:bg-surface-overlay/60 hover:text-primary/60 focus-visible:outline-accent flex h-9 w-9 items-center justify-center rounded-lg transition focus-visible:outline-2"
          @click="$emit('share', club.id)"
        >
          <Share2 aria-hidden="true" class="text-sm" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Building2, Plus, Share2, Users } from 'lucide-vue-next'
import { computed } from 'vue'

import type { MusicClub } from '@/services/api/social'

const props = defineProps<{
  club: MusicClub
  creatorName?: string
}>()

defineEmits<{
  join: [id: string]
  share: [id: string]
}>()

const capacityPercent = computed(() => {
  if (!props.club.max_members) return 0
  return Math.min(100, ((props.club.member_count || 0) / props.club.max_members) * 100)
})

const clubAvatars = computed(() => {
  return (props.club as any).avatars || []
})
</script>
