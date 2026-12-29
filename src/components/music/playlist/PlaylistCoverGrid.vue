<template>
  <div
    class="from-accent/20 to-surface-2 relative h-full w-full overflow-hidden rounded-2xl bg-linear-to-br"
  >
    <!-- Single cover (1 unique valid cover) -->
    <div v-if="uniqueCovers.length === 1" class="relative h-full w-full overflow-hidden">
      <CoverImage
        :src="uniqueCovers[0]"
        :alt="label || 'کاور پلی‌لیست'"
        :label="label"
        variant="playlist"
        fallback-size="lg"
        container-class="h-full w-full"
      />
    </div>

    <!-- 2-cover split collage -->
    <div v-else-if="uniqueCovers.length === 2" class="grid h-full w-full grid-cols-2 gap-px bg-black/20">
      <CoverImage
        v-for="(cover, index) in uniqueCovers"
        :key="cover"
        :src="cover"
        :alt="`کاور ${index + 1}`"
        :label="label"
        variant="playlist"
        fallback-size="md"
        container-class="h-full w-full bg-surface-2"
      />
    </div>

    <!-- 2x2 Grid (3 or 4+ unique covers) -->
    <div
      v-else-if="gridCells.length > 0"
      class="grid h-full w-full grid-cols-2 grid-rows-2 gap-px bg-black/20"
    >
      <div
        v-for="(cover, index) in gridCells"
        :key="cover ? `${cover}-${index}` : `empty-${index}`"
        class="relative h-full w-full overflow-hidden bg-surface-2"
      >
        <CoverImage
          v-if="cover"
          :src="cover"
          :alt="`کاور ${index + 1}`"
          :label="label"
          variant="playlist"
          fallback-size="sm"
          container-class="h-full w-full"
          img-class="transition-transform duration-500 hover:scale-105"
        />
        <ArtworkFallback v-else :label="label" variant="playlist" size="sm" />
      </div>
    </div>

    <!-- Empty state -->
    <ArtworkFallback v-else :label="label" variant="playlist" size="lg" />

    <!-- Optional track count badge -->
    <div
      v-if="trackCount !== undefined"
      dir="ltr"
      class="bg-black/65 absolute inset-e-2 bottom-2 z-10 rounded-full border border-white/15 px-2 py-0.5 font-mono text-[10px] leading-none font-bold tabular-nums text-white backdrop-blur-sm"
    >
      {{ trackCount }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import CoverImage from '@/components/common/CoverImage.vue'

const props = withDefaults(
  defineProps<{
    covers: (null | string | undefined)[]
    label?: string
    trackCount?: number
  }>(),
  {
    label: '',
    trackCount: undefined,
  },
)

const uniqueCovers = computed(() => {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of props.covers) {
    if (!raw || typeof raw !== 'string' || !raw.trim()) continue
    const trimmed = raw.trim()
    if (seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
    if (result.length >= 4) break
  }
  return result
})

const gridCells = computed<(null | string)[]>(() => {
  const list = uniqueCovers.value
  if (list.length === 0) return []
  if (list.length === 3) return [list[0]!, list[1]!, list[2]!, null]
  return list.slice(0, 4)
})
</script>
