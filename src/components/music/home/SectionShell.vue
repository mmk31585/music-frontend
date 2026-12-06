<template>
  <section v-if="shouldRender" class="mb-8">
    <HomeSectionHeader
      :title="title"
      :see-all-label="$t('common.more')"
      :see-all-route="seeAllRoute"
    />

    <!-- State rendering -->
    <div v-if="state === 'loading' || state === 'refreshing'">
      <SkeletonLoader variant="card" class="w-full" />
      <SkeletonLoader variant="card" class="w-full mt-3" />
      <SkeletonLoader variant="card" class="w-full mt-3" />
    </div>

    <div v-else-if="state === 'empty'" class="text-center py-8">
      <p class="text-muted text-sm">{{ emptyMessage }}</p>
    </div>

    <div v-else-if="state === 'error'" class="text-center py-8">
      <p class="text-error text-sm">{{ errorMessage }}</p>
      <Button
        variant="outlined"
        size="small"
        class="mt-3"
        @click="onRetry"
      >
        {{ $t('common.retry') }}
      </Button>
    </div>

    <div v-else-if="state === 'success' || state === 'stale'">
      <slot />
    </div>

    <!-- Stale/offline banner -->
    <div v-if="state === 'stale' && !isRefreshing" class="mt-3">
      <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-low text-xs text-tertiary border border-outline">
        <span>{{ $t('home.stale_offline') }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Button } from '@/components/common'
import { SkeletonLoader } from '@/components/common'
import HomeSectionHeader from '@/components/music/home/HomeSectionHeader.vue'

const props = withDefaults(
  defineProps<{
    emptyMessage?: string
    errorMessage?: string
    isRefreshing?: boolean
    seeAllRoute?: string
    state: 'empty' | 'error' | 'loading' | 'refreshing' | 'stale' | 'success' | 'unavailable'
    title: string
  }>(),
  {
    emptyMessage: 'محتوایی موجود نیست',
    errorMessage: 'خطا در بارگذاری',
    isRefreshing: false,
  },
)

const emit = defineEmits<{
  retry: []
}>()

const shouldRender = computed(() => {
  // Featured section hides when empty
  if (props.state === 'empty') return false
  return true
})

function onRetry() {
  emit('retry')
}
</script>
