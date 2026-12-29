<template>
  <div dir="rtl" class="mx-auto w-full max-w-3xl px-4 pt-6 pb-28 sm:px-6 lg:px-8">
    <!-- Header -->
    <header class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="text-accent text-xs font-bold">مرکز اعلان‌ها</p>
        <div class="mt-1 flex items-center gap-2.5">
          <h1 class="text-primary text-2xl font-black sm:text-3xl">اعلان‌ها</h1>
          <span
            v-if="unreadCount > 0"
            class="bg-accent/15 text-accent inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums"
          >
            {{ toPersianDigits(unreadCount) }}
          </span>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <RouterLink
          to="/settings"
          class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition"
        >
          <Settings class="h-3.5 w-3.5" aria-hidden="true" />
          <span>تنظیمات اعلان</span>
        </RouterLink>

        <button
          v-if="unreadCount > 0"
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition"
          @click="handleMarkAllRead"
        >
          <CheckCheck class="h-3.5 w-3.5" aria-hidden="true" />
          <span>خواندن همه</span>
        </button>
      </div>
    </header>

    <!-- Category Filter Tabs -->
    <div
      class="glass-panel no-scrollbar mb-6 flex gap-1 overflow-x-auto rounded-2xl p-1.5"
      role="tablist"
      aria-label="دسته‌بندی اعلان‌ها"
    >
      <button
        v-for="tab in categoryTabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeCategory === tab.id"
        class="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition"
        :class="
          activeCategory === tab.id
            ? 'bg-accent/15 text-primary border border-accent/35'
            : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
        "
        @click="activeCategory = tab.id"
      >
        <span>{{ tab.label }}</span>
        <span
          class="bg-surface-3 text-tertiary inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums"
        >
          {{ toPersianDigits(categoryCounts[tab.id]) }}
        </span>
      </button>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="space-y-3" role="status" aria-busy="true">
      <div v-for="i in 5" :key="i" class="glass-panel flex items-center gap-3.5 rounded-2xl p-4">
        <div class="shimmer-skeleton h-10 w-10 shrink-0 rounded-full" />
        <div class="flex-1 space-y-2">
          <div class="shimmer-skeleton h-4 w-3/4 rounded" />
          <div class="shimmer-skeleton h-3 w-1/4 rounded" />
        </div>
      </div>
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="border-danger/25 bg-danger-muted flex flex-col items-center gap-3 rounded-3xl border px-6 py-16 text-center"
      role="alert"
    >
      <AlertTriangle aria-hidden="true" class="text-danger-hover h-8 w-8" />
      <h2 class="text-primary text-lg font-bold">بارگذاری اعلان‌ها انجام نشد</h2>
      <p class="text-secondary text-sm">{{ error }}</p>
      <button
        type="button"
        class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 mt-1 rounded-full border px-5 py-2 text-xs font-bold transition"
        @click="loadNotifications"
      >
        تلاش دوباره
      </button>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredNotifications.length === 0"
      class="glass-panel flex flex-col items-center gap-3 rounded-3xl px-6 py-20 text-center"
      role="status"
    >
      <div class="bg-surface-2 border-border-subtle flex h-16 w-16 items-center justify-center rounded-2xl border">
        <Bell aria-hidden="true" class="text-tertiary h-7 w-7" />
      </div>
      <h2 class="text-primary text-lg font-bold">همه‌چیز به‌روز است!</h2>
      <p class="text-tertiary max-w-sm text-sm leading-relaxed">
        هنوز اعلانی در این بخش نداری. با دنبال کردن هنرمندان و تعامل با موسیقی، آثار جدید را اینجا می‌بینی.
      </p>
    </div>

    <!-- Time-Grouped Sections -->
    <template v-else>
      <section v-if="today.length" class="mb-7" aria-live="polite">
        <h2 class="text-tertiary mb-2.5 px-1 text-xs font-bold">امروز</h2>
        <div class="glass-panel divide-border-subtle divide-y overflow-hidden rounded-2xl">
          <NotificationItem
            v-for="n in today"
            :key="n.id"
            :notification="n"
            @read="handleRead"
            @delete="handleDelete"
            @action="handleAction"
          />
        </div>
      </section>

      <section v-if="thisWeek.length" class="mb-7" aria-live="polite">
        <h2 class="text-tertiary mb-2.5 px-1 text-xs font-bold">این هفته</h2>
        <div class="glass-panel divide-border-subtle divide-y overflow-hidden rounded-2xl">
          <NotificationItem
            v-for="n in thisWeek"
            :key="n.id"
            :notification="n"
            @read="handleRead"
            @delete="handleDelete"
            @action="handleAction"
          />
        </div>
      </section>

      <section v-if="earlier.length" class="mb-7" aria-live="polite">
        <h2 class="text-tertiary mb-2.5 px-1 text-xs font-bold">قدیمی‌تر</h2>
        <div class="glass-panel divide-border-subtle divide-y overflow-hidden rounded-2xl">
          <NotificationItem
            v-for="n in earlier"
            :key="n.id"
            :notification="n"
            @read="handleRead"
            @delete="handleDelete"
            @action="handleAction"
          />
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle, Bell, CheckCheck, Settings } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { NotificationResponse } from '@/services/api/notification'

import NotificationItem from '@/components/music/social/NotificationItem.vue'
import { useNotificationApi } from '@/services/api/notification'
import { wsClient } from '@/services/socket/client'
import { toPersianDigits } from '@/utils/persian'

type CategoryId = 'all' | 'music' | 'social' | 'system'

const router = useRouter()
const toast = useToast()
const notifApi = useNotificationApi()

const loading = ref(true)
const error = ref('')
const notifications = ref<NotificationResponse[]>([])
const activeCategory = ref<CategoryId>('all')

const categoryTabs: Array<{ id: CategoryId; label: string }> = [
  { id: 'all', label: 'همه' },
  { id: 'music', label: 'موسیقی' },
  { id: 'social', label: 'اجتماعی' },
  { id: 'system', label: 'سیستم' },
]

function classifyNotification(type: string): Exclude<CategoryId, 'all'> {
  if (type === 'artist_published_track' || type === 'recommendation') return 'music'
  if (type === 'user_followed' || type === 'playlist_shared' || type === 'playlist_followed') {
    return 'social'
  }
  return 'system'
}

const unreadCount = computed(() => notifications.value.filter((n) => !n.isRead).length)

const categoryCounts = computed<Record<CategoryId, number>>(() => {
  const counts: Record<CategoryId, number> = {
    all: notifications.value.length,
    music: 0,
    social: 0,
    system: 0,
  }
  for (const n of notifications.value) {
    counts[classifyNotification(n.type)]++
  }
  return counts
})

const filteredNotifications = computed(() => {
  if (activeCategory.value === 'all') return notifications.value
  return notifications.value.filter((n) => classifyNotification(n.type) === activeCategory.value)
})

const grouped = computed(() => {
  const now = Date.now()
  const todayList: NotificationResponse[] = []
  const weekList: NotificationResponse[] = []
  const earlierList: NotificationResponse[] = []
  for (const n of filteredNotifications.value) {
    const diff = now - new Date(n.createdAt).getTime()
    if (diff < 86400000) todayList.push(n)
    else if (diff < 604800000) weekList.push(n)
    else earlierList.push(n)
  }
  return { earlier: earlierList, thisWeek: weekList, today: todayList }
})

const today = computed(() => grouped.value.today)
const thisWeek = computed(() => grouped.value.thisWeek)
const earlier = computed(() => grouped.value.earlier)

let unsubNotification: (() => void) | null = null

onMounted(() => {
  void loadNotifications()
  unsubNotification = wsClient.on('notification', (msg) => {
    const n = msg.payload as NotificationResponse
    if (n && n.id) {
      notifications.value = [n, ...notifications.value]
    }
  })
  wsClient.connect()
})

onUnmounted(() => {
  unsubNotification?.()
})

function handleAction(notification: NotificationResponse) {
  const payload = notification.payload && typeof notification.payload === 'object' ? notification.payload : null
  const et = String(notification.entityType ?? payload?.entity_type ?? payload?.entityType ?? '').toLowerCase()
  const eid = String(notification.entityId ?? payload?.entity_id ?? payload?.entityId ?? '').trim()
  if (!et && notification.type === 'welcome') {
    void router.push('/')
    return
  }
  if (et && eid) {
    if (et === 'track') void router.push(`/track/${eid}`)
    else if (et === 'album') void router.push(`/album/${eid}`)
    else if (et === 'playlist') void router.push(`/playlist/${eid}`)
    else if (et === 'subscription') void router.push('/subscription')
    else if (et === 'user') void router.push(`/user/${eid}`)
    else if (et === 'artist') void router.push(`/artist/${eid}`)
    else if (et === 'party') void router.push(`/social/parties/${eid}`)
    else if (et === 'room') void router.push(`/social/rooms/${eid}`)
    else if (et === 'club') void router.push(`/social/clubs/${eid}`)
  } else if (notification.type === 'subscription_purchased' || notification.type === 'subscription_renewed') {
    void router.push('/subscription')
  }
}

function handleDelete(id: string) {
  notifications.value = notifications.value.filter((x) => x.id !== id)
}

async function handleMarkAllRead() {
  try {
    await notifApi.markAllRead()
    notifications.value = notifications.value.map((n) => ({ ...n, isRead: true }))
    toast.add({ life: 2200, severity: 'success', summary: 'همه اعلان‌ها خوانده شد' })
  } catch (err) {
    console.error('Failed to mark all as read:', err)
    toast.add({ life: 2200, severity: 'error', summary: 'ثبت وضعیت انجام نشد' })
  }
}

function handleRead(id: string) {
  const n = notifications.value.find((x) => x.id === id)
  if (n) n.isRead = true
}

async function loadNotifications() {
  loading.value = true
  error.value = ''
  try {
    const res = await notifApi.getNotifications()
    notifications.value = res.notifications
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'خطای غیرمنتظره رخ داد'
  } finally {
    loading.value = false
  }
}
</script>
