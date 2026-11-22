<template>
  <div
    class="hover:bg-surface-hover flex items-start gap-4 rounded-xl px-4 py-3 transition"
    :class="{ 'opacity-50': notification.isRead }"
  >
    <div
      class="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
      :class="iconBgClass"
    >
      <i aria-hidden="true" :class="iconClass" class="text-sm" />
    </div>

    <button type="button" class="min-w-0 flex-1 text-left" @click="handleClick">
      <p class="text-primary text-sm leading-relaxed">
        <span class="font-semibold">{{ notification.title }}</span>
        <span class="text-secondary ml-1">{{ notification.body }}</span>
      </p>
      <p class="text-tertiary mt-0.5 text-xs">
        {{ timeAgo }}
      </p>
    </button>

    <button
      v-if="!notification.isRead"
      type="button"
      class="bg-surface-active text-primary hover:bg-surface-active shrink-0 self-center rounded-full px-3 py-1 text-xs font-bold transition"
      @click.stop="handleMarkRead"
    >
      Mark read
    </button>
  </div>
</template>

<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed } from 'vue'

import type { NotificationResponse } from '@/services/api/notification'

import { useNotificationApi } from '@/services/api/notification'

const notifApi = useNotificationApi()

const props = defineProps<{
  notification: NotificationResponse
}>()

const emit = defineEmits<{
  action: [notification: NotificationResponse]
  read: [id: string]
}>()

const toast = useToast()

const iconMap: Record<string, { bg: string; icon: string }> = {
  artist_published_track: { bg: 'bg-purple-500/20 text-purple-400', icon: 'pi pi-discord' },
  playlist_created: { bg: 'bg-blue-500/20 text-blue-400', icon: 'pi pi-list' },
  playlist_shared: { bg: 'bg-sky-500/20 text-sky-400', icon: 'pi pi-share-alt' },
  subscription_purchased: { bg: 'bg-spotify/20 text-spotify', icon: 'pi pi-crown' },
  subscription_renewed: { bg: 'bg-emerald-500/20 text-emerald-400', icon: 'pi pi-sync' },
  user_followed: { bg: 'bg-pink-500/20 text-pink-400', icon: 'pi pi-user-plus' },
  welcome: { bg: 'bg-amber-500/20 text-amber-400', icon: 'pi pi-star' },
}

const iconClass = computed(() => iconMap[props.notification.type]?.icon || 'pi pi-bell')
const iconBgClass = computed(
  () => iconMap[props.notification.type]?.bg || 'bg-white/10 text-slate-400',
)

const timeAgo = computed(() => {
  const ts = props.notification.createdAt
  if (!ts) return ''
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString()
})

function handleClick() {
  emit('action', props.notification)
}

async function handleMarkRead() {
  try {
    await notifApi.markRead(props.notification.id)
    emit('read', props.notification.id)
  } catch (err) {
    console.error('Failed to mark as read:', err)
    toast.add({ life: 2000, severity: 'error', summary: 'Failed to mark as read' })
  }
}
</script>
