<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 pt-6 pb-32 md:px-6 lg:px-8">
    <section class="surface-card border-border-subtle rounded-2xl border p-6 sm:p-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-accent text-xs font-bold tracking-wider uppercase">تاریخچه</p>
          <h1 class="text-primary mt-2 text-2xl font-black sm:text-4xl">اخیراً پخش‌شده</h1>
          <p class="text-secondary mt-2 max-w-2xl text-sm">
            آهنگ‌هایی که اخیراً گوش داده‌اید؛ برای پخش مجدد روی هر آهنگ کلیک کنید.
          </p>
        </div>
        <button
          v-if="items.length > 0"
          type="button"
          class="border-border-default text-secondary hover:border-danger/40 hover:text-danger-hover flex h-10 cursor-pointer items-center gap-2 rounded-full border px-5 text-sm font-semibold transition"
          @click="clearAll"
        >
          <Trash2 aria-hidden="true" class="h-4 w-4" />
          <span>پاک کردن همه</span>
        </button>
      </div>
    </section>

    <section class="mt-8" aria-live="polite">
      <div v-if="loading" class="space-y-3">
        <div v-for="i in 8" :key="i" class="shimmer h-16 rounded-2xl" />
      </div>

      <div
        v-else-if="items.length === 0"
        class="surface-card border-border-subtle rounded-3xl border px-6 py-16 text-center"
      >
        <div
          class="bg-surface-3 text-secondary mx-auto flex h-16 w-16 items-center justify-center rounded-full"
        >
          <History aria-hidden="true" class="h-7 w-7" />
        </div>
        <h2 class="text-primary mt-5 text-xl font-black">هنوز آهنگی پخش نشده است</h2>
        <p class="text-secondary mt-2 text-sm">
          با پخش اولین آهنگ، تاریخچه شنیداری شما اینجا نمایش داده می‌شود.
        </p>
        <RouterLink
          to="/explore"
          class="bg-accent text-accent-text hover:bg-accent-hover mt-5 inline-flex rounded-full px-6 py-2.5 text-sm font-bold transition"
        >
          کشف موسیقی
        </RouterLink>
      </div>

      <div v-else class="surface-card border-border-subtle overflow-hidden rounded-3xl border p-2">
        <div
          v-for="(item, index) in trackRows"
          :key="item.historyId || `${item.id}-${index}`"
          class="group/track flex items-center gap-2"
        >
          <TrackRow :track="item" :index="index" :queue="trackRows" class="min-w-0 flex-1" />
          <button
            type="button"
            aria-label="حذف از تاریخچه"
            class="text-tertiary hover:bg-surface-3 hover:text-primary flex h-8 w-8 cursor-pointer items-center justify-center rounded-full opacity-100 transition sm:opacity-0 sm:group-hover/track:opacity-100"
            @click="removeItem(item.historyId)"
          >
            <X aria-hidden="true" class="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { History, Trash2, X } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import { TrackRow } from '@/components/music'
import { useHistoryApi } from '@/services/api/history'

const historyApi = useHistoryApi()
const toast = useToast()
const items = ref<Record<string, unknown>[]>([])
const loading = ref(false)

const trackRows = computed(() =>
  items.value.map((item: Record<string, unknown>) => ({
    album_title: String(item.album_title ?? ''),
    artist_name: String(item.artist_name ?? ''),
    audio_url: item.track_audio_url ? String(item.track_audio_url) : undefined,
    cover_url: String(item.track_cover_url ?? ''),
    duration_seconds: Number(item.track_duration ?? 0),
    historyId: String(item.id ?? ''),
    id: String(item.track_id ?? ''),
    title: String(item.track_title ?? ''),
  })),
)

async function clearAll() {
  const confirmed = confirm('Are you sure you want to clear all listening history?')
  if (!confirmed) return
  try {
    await historyApi.clearAllHistory()
    items.value = []
    toast.add({
      detail: 'All history cleared',
      life: 3000,
      severity: 'success',
      summary: 'Cleared',
    })
  } catch {
    toast.add({
      detail: 'Failed to clear history',
      life: 3000,
      severity: 'error',
      summary: 'Error',
    })
  }
}

async function removeItem(id: string) {
  try {
    await historyApi.deleteHistoryItem(id)
    items.value = items.value.filter((item) => (item as Record<string, unknown>).id !== id)
    toast.add({
      detail: 'History item removed',
      life: 3000,
      severity: 'success',
      summary: 'Removed',
    })
  } catch {
    toast.add({
      detail: 'Failed to remove history item',
      life: 3000,
      severity: 'error',
      summary: 'Error',
    })
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const response = await historyApi.getHistory()
    items.value = response?.items ?? []
  } catch (err) {
    console.error('Failed to fetch history:', err)
    items.value = []
  } finally {
    loading.value = false
  }
})
</script>
