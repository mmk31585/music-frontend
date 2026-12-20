<template>
  <div
    dir="rtl"
    class="hover:bg-surface-hover group flex items-start gap-3.5 rounded-xl px-4 py-3.5 transition"
    :class="notification.isRead ? 'opacity-60' : 'bg-accent/[0.04]'"
  >
    <div
      class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      :class="iconConfig.bg"
    >
      <component :is="iconConfig.icon" aria-hidden="true" class="h-4.5 w-4.5" />
    </div>

    <button
      type="button"
      class="min-w-0 flex-1 text-start focus-visible:outline-none"
      @click="handleClick"
    >
      <p class="text-primary text-sm leading-relaxed">
        <span class="font-bold">{{ notification.title }}</span>
        <span v-if="notification.body" class="text-secondary ms-1.5">{{ notification.body }}</span>
      </p>
      <p class="text-tertiary mt-1 text-xs">
        {{ timeAgo }}
      </p>
    </button>

    <div class="flex shrink-0 items-center gap-1 self-center">
      <button
        v-if="!notification.isRead"
        type="button"
        class="bg-accent/15 text-accent hover:bg-accent/25 inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition"
        @click.stop="handleMarkRead"
      >
        <Check class="h-3.5 w-3.5" aria-hidden="true" />
        <span>خواندم</span>
      </button>

      <button
        type="button"
        class="text-tertiary hover:bg-surface-active hover:text-danger-hover flex h-9 w-9 items-center justify-center rounded-full opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        aria-label="حذف اعلان"
        title="حذف اعلان"
        @click.stop="handleDelete"
      >
        <Trash2 class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Bell,
  Check,
  Crown,
  ListMusic,
  Music2,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { type Component, computed } from 'vue'

import type { NotificationResponse } from '@/services/api/notification'

import { useNotificationApi } from '@/services/api/notification'
import { toPersianDigits } from '@/utils/persian'

const notifApi = useNotificationApi()

const props = defineProps<{
  notification: NotificationResponse
}>()

const emit = defineEmits<{
  action: [notification: NotificationResponse]
  delete: [id: string]
  read: [id: string]
}>()

const toast = useToast()

const iconMap: Record<string, { bg: string; icon: Component }> = {
  artist_published_track: { bg: 'bg-purple-500/20 text-purple-300', icon: Music2 },
  playlist_created: { bg: 'bg-blue-500/20 text-blue-300', icon: ListMusic },
  playlist_shared: { bg: 'bg-sky-500/20 text-sky-300', icon: Share2 },
  subscription_purchased: { bg: 'bg-emerald-500/20 text-emerald-300', icon: Crown },
  subscription_renewed: { bg: 'bg-emerald-500/20 text-emerald-300', icon: Crown },
  user_followed: { bg: 'bg-pink-500/20 text-pink-300', icon: UserPlus },
  welcome: { bg: 'bg-amber-500/20 text-amber-300', icon: Sparkles },
}

const iconConfig = computed(
  () => iconMap[props.notification.type] ?? { bg: 'bg-surface-3 text-tertiary', icon: Bell },
)

const timeAgo = computed(() => {
  const ts = props.notification.createdAt
  if (!ts) return ''
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'هم‌اکنون'
  if (mins < 60) return `${toPersianDigits(mins)} دقیقه پیش`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${toPersianDigits(hours)} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${toPersianDigits(days)} روز پیش`
  return new Date(ts).toLocaleDateString('fa-IR')
})

function handleClick() {
  if (!props.notification.isRead) {
    void handleMarkRead()
  }
  emit('action', props.notification)
}

async function handleMarkRead() {
  try {
    await notifApi.markRead(props.notification.id)
    emit('read', props.notification.id)
  } catch (err) {
    console.error('Failed to mark as read:', err)
    toast.add({ life: 2200, severity: 'error', summary: 'ثبت وضعیت خوانده‌شده انجام نشد' })
  }
}

async function handleDelete() {
  try {
    await notifApi.deleteNotification(props.notification.id)
    emit('delete', props.notification.id)
  } catch {
    toast.add({ life: 2200, severity: 'error', summary: 'حذف اعلان انجام نشد' })
  }
}
</script>
