<template>
  <RecommendationTrackListView
    accent="amber"
    description="آهنگ‌های باکیفیت و منتخب بر اساس امتیاز و تجربه شنیداری کاربران."
    empty-description="با ثبت پسندها و پخش‌های بیشتر، برترین آثار در این بخش نمایش داده می‌شوند."
    empty-title="هنوز آهنگ برتری ثبت نشده است"
    :error="error"
    eyebrow="منتخب"
    :icon="Star"
    :items="items"
    :loading="loading"
    show-score
    title="برترین آهنگ‌ها"
    @refresh="fetchBest"
  />
</template>

<script setup lang="ts">
import { Star } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

import type { RecommendationTrack } from '@/services/api/recommendation'

import RecommendationTrackListView from '@/components/music/recommendations/RecommendationTrackListView.vue'
import { useRecommendationsApi } from '@/services/api/recommendation'

defineOptions({ name: 'PageRecommendationsBest' })

const api = useRecommendationsApi()
const items = ref<RecommendationTrack[]>([])
const loading = ref(false)
const error = ref<null | string>(null)

async function fetchBest() {
  loading.value = true
  error.value = null
  try {
    const response = await api.getBest({ limit: 50 })
    items.value = Array.isArray(response?.items) ? response.items : []
  } catch (err) {
    console.error('Failed to fetch best tracks:', err)
    error.value = 'لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchBest()
})
</script>
