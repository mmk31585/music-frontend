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
import { useHomeApi } from '@/services/api/home/routes'

defineOptions({ name: 'PageRecommendationsRecent' })

const homeApi = useHomeApi()
const items = ref<RecommendationTrack[]>([])
const loading = ref(false)
const error = ref<null | string>(null)

async function fetchRecent() {
  loading.value = true
  error.value = null
  try {
    // Public new-releases endpoint: works for both guests and authenticated users
    // and resolves fresh signed cover_key URLs at read time.
    const response = await homeApi.getNewReleases({ limit: 50 })
    const rawItems = Array.isArray(response?.items) ? response.items : []
    items.value = rawItems.map((item) => ({
      album_id: item.album_id != null ? String(item.album_id) : null,
      album_title: item.album_title ?? null,
      artist_id: item.artist_id ? String(item.artist_id) : null,
      artist_name: item.artist_name ?? null,
      audio_url: null,
      cover_url:
        item.cover_url || item.cover_medium || item.cover_large || item.cover_small || null,
      duration_seconds:
        item.duration_seconds ?? (item.duration_ms ? Math.round(item.duration_ms / 1000) : 0),
      genre: null,
      id: String(item.id),
      score: 0,
      title: item.title || 'آهنگ بدون عنوان',
    }))
  } catch (err) {
    console.error('Failed to fetch recent releases:', err)
    error.value = 'لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchRecent()
})
</script>
