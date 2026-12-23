<template>
  <RecommendationTrackListView
    accent="sky"
    description="جدیدترین آهنگ‌هایی که به‌تازگی به کاتالوگ MUSE اضافه شده‌اند."
    empty-description="با افزودن آثار جدید به کاتالوگ، این بخش به‌صورت خودکار به‌روزرسانی می‌شود."
    empty-title="آهنگ تازه‌ای یافت نشد"
    :error="error"
    eyebrow="تازه‌ها"
    :icon="Clock"
    :items="items"
    :loading="loading"
    title="تازه‌افزوده‌شده‌ها"
    @refresh="fetchRecent"
  />
</template>

<script setup lang="ts">
import { Clock } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

import type { RecommendationTrack } from '@/services/api/recommendation'

import RecommendationTrackListView from '@/components/music/recommendations/RecommendationTrackListView.vue'
import { useRecommendationsApi } from '@/services/api/recommendation'

defineOptions({ name: 'PageRecommendationsRecent' })

const api = useRecommendationsApi()
const items = ref<RecommendationTrack[]>([])
const loading = ref(false)
const error = ref<null | string>(null)

async function fetchRecent() {
  loading.value = true
  error.value = null
  try {
    const response = await api.getRecent({ limit: 50 })
    items.value = Array.isArray(response?.items) ? response.items : []
  } catch (err) {
    console.error('Failed to fetch recent tracks:', err)
    error.value = 'لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchRecent()
})
</script>
