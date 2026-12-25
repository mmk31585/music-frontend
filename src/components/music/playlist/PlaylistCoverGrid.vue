<template>
  <div
    class="from-accent/20 to-surface-2 relative h-full w-full overflow-hidden rounded-2xl bg-linear-to-br"
  >
    <!-- Single cover (1 unique valid cover) -->
    <div v-if="uniqueCovers.length === 1" class="relative h-full w-full overflow-hidden">
      <img
        v-if="!failedUrls.has(uniqueCovers[0]!)"
        :src="uniqueCovers[0]"
        alt="کاور پلی‌لیست"
        class="h-full w-full object-cover"
        loading="lazy"
        @error="markFailed(uniqueCovers[0]!)"
      />
      <div v-else class="flex h-full w-full items-center justify-center">
        <Music aria-hidden="true" class="text-muted h-12 w-12" />
      </div>
    </div>

    <!-- 2-cover split collage -->
    <div v-else-if="uniqueCovers.length === 2" class="grid h-full w-full grid-cols-2 gap-px bg-black/20">
      <div
        v-for="(cover, index) in uniqueCovers"
        :key="cover"
        class="relative h-full w-full overflow-hidden bg-surface-2"
      >
        <img
          v-if="!failedUrls.has(cover)"
          :src="cover"
          :alt="`کاور ${index + 1}`"
          class="h-full w-full object-cover"
          loading="lazy"
          @error="markFailed(cover)"
        />
        <div v-else class="flex h-full w-full items-center justify-center">
          <Music aria-hidden="true" class="text-muted h-7 w-7" />
        </div>
      </div>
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
        <img
          v-if="cover && !failedUrls.has(cover)"
          :src="cover"
          :alt="`کاور ${index + 1}`"
          class="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          loading="lazy"
          @error="markFailed(cover)"
        />
        <div v-else class="bg-surface-overlay/50 flex h-full w-full items-center justify-center">
          <Music aria-hidden="true" class="text-muted h-6 w-6" />
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-else
      class="flex h-full w-full flex-col items-center justify-center gap-2"
    >
      <ListMusic aria-hidden="true" class="text-muted h-10 w-10" />
      <span class="text-tertiary text-xs font-medium">پلی‌لیست خالی</span>
    </div>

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
import { ListMusic, Music } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    covers: (null | string | undefined)[]
    trackCount?: number
  }>(),
  {
    trackCount: undefined,
  },
)

const failedUrls = ref(new Set<string>())

watch(
  () => props.covers,
  () => {
    failedUrls.value = new Set()
  },
)

const uniqueCovers = computed(() => {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of props.covers) {
    if (!raw) continue
    if (seen.has(raw)) continue
    seen.add(raw)
    result.push(raw)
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

function markFailed(url: string) {
  const next = new Set(failedUrls.value)
  next.add(url)
  failedUrls.value = next
}
</script>
