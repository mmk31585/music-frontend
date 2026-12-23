<template>
  <RecommendationTrackListView
    accent="emerald"
    description="پرشنیده‌ترین آهنگ‌های کاتالوگ MUSE در این لحظه."
    empty-description="با پخش آثار توسط کاربران، فهرست پرطرفدارها تکمیل می‌شود."
    empty-title="هنوز آهنگ پرطرفداری ثبت نشده است"
    :error="error"
    eyebrow="پرطرفدار"
    :icon="TrendingUp"
    :items="items"
    :loading="loading"
    title="محبوب‌ترین آهنگ‌ها"
    @refresh="fetchPopular"
  />
</template>

<script setup lang="ts">
import { TrendingUp } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

import type { RecommendationTrack } from '@/services/api/recommendation'

import RecommendationTrackListView from '@/components/music/recommendations/RecommendationTrackListView.vue'
import { useRecommendationsApi } from '@/services/api/recommendation'

defineOptions({ name: 'PageRecommendationsPopular' })

const api = useRecommendationsApi()
const items = ref<RecommendationTrack[]>([])
const loading = ref(false)
const error = ref<null | string>(null)

async function fetchPopular() {
  loading.value = true
  error.value = null
  try {
    const response = await api.getPopular({ limit: 50 })
    items.value = Array.isArray(response?.items) ? response.items : []
  } catch (err) {
    console.error('Failed to fetch popular tracks:', err)
    error.value = 'لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchPopular()
})
</script>
