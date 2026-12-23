<template>
  <Dialog
    :visible="visible"
    :modal="true"
    :draggable="false"
    dir="rtl"
    :style="{ maxWidth: '34rem', width: 'calc(100vw - 2rem)' }"
    :pt="{
      root: 'detail-dialog flex w-[calc(100vw-2rem)] max-w-lg max-h-[85dvh] flex-col overflow-hidden rounded-3xl',
      header: 'detail-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
      content: 'detail-dialog-content min-h-0 flex-1 overflow-y-auto p-0',
      mask: 'detail-dialog-mask',
    }"
    @update:visible="$emit('update:visible', $event)"
  >
    <template #header>
      <div dir="rtl" class="flex items-center gap-2.5">
        <div class="bg-info-subtle text-info-hover flex h-8 w-8 items-center justify-center rounded-xl">
          <Users aria-hidden="true" class="h-4 w-4" />
        </div>
        <div>
          <span class="text-primary block text-sm font-bold">مدیریت همکاری و اعضا</span>
          <span class="text-tertiary block text-[11px]">
            {{ members.length.toLocaleString('fa-IR') }} عضو
          </span>
        </div>
      </div>
    </template>

    <div dir="rtl" class="space-y-4 p-4 sm:p-6">
      <!-- Tabs -->
      <div class="bg-surface-2 border-border-subtle flex gap-1 rounded-xl border p-1">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="flex-1 cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors"
          :class="
            activeTab === tab.key
              ? 'bg-accent text-accent-text shadow-sm'
              : 'text-secondary hover:text-primary'
          "
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Members Tab -->
      <div v-if="activeTab === 'members'" class="space-y-3">
        <!-- Invite Form (Owner only) -->
        <form
          v-if="canManageMembers"
          class="bg-surface-2/80 border-border-subtle space-y-2.5 rounded-2xl border p-3.5"
          @submit.prevent="handleInvite"
        >
          <p class="text-primary text-xs font-bold">دعوت عضو جدید</p>
          <div class="flex flex-col gap-2 sm:flex-row">
            <input
              v-model="inviteUsername"
              type="text"
              placeholder="نام کاربری..."
              class="bg-surface-1 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-10 flex-1 rounded-xl border px-3 text-sm outline-none"
            />
            <select
              v-model="inviteRole"
              class="bg-surface-1 border-border-default text-primary min-h-10 rounded-xl border px-3 text-xs font-semibold outline-none"
            >
              <option value="EDITOR">ویرایشگر (افزودن و مرتب‌سازی)</option>
              <option value="VIEWER">مشاهده‌گر (فقط پخش)</option>
            </select>
            <button
              type="submit"
              :disabled="!inviteUsername.trim() || inviting"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition disabled:opacity-50"
            >
              <UserPlus class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ inviting ? 'در حال ارسال…' : 'دعوت' }}</span>
            </button>
          </div>
        </form>

        <!-- Members List -->
        <div v-if="loadingMembers" class="text-tertiary py-8 text-center text-xs">
          در حال بارگذاری اعضا…
        </div>
        <div v-else class="space-y-2">
          <div
            v-for="m in members"
            :key="m.user_id"
            class="bg-surface-2/60 border-border-subtle flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <div class="bg-surface-3 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                {{ m.username.charAt(0).toUpperCase() }}
              </div>
              <div class="min-w-0">
                <p class="text-primary truncate text-sm font-semibold">{{ m.username }}</p>
                <p class="text-tertiary text-[11px]">{{ roleLabel(m.role) }}</p>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <template v-if="canManageMembers && m.role !== 'OWNER'">
                <select
                  :value="m.role"
                  aria-label="تغییر نقش عضو"
                  class="bg-surface-1 border-border-default text-primary h-8 rounded-lg border px-2 text-xs font-medium outline-none"
                  @change="onRoleChange(m.user_id, ($event.target as HTMLSelectElement).value as 'EDITOR' | 'VIEWER')"
                >
                  <option value="EDITOR">ویرایشگر</option>
                  <option value="VIEWER">مشاهده‌گر</option>
                </select>
                <button
                  type="button"
                  title="حذف عضو"
                  class="text-tertiary hover:bg-danger-subtle hover:text-danger-hover flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition"
                  @click="$emit('remove-member', m.user_id)"
                >
                  <UserMinus class="h-4 w-4" aria-hidden="true" />
                </button>
              </template>
              <span
                v-else
                class="bg-surface-3 text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              >
                {{ roleLabel(m.role) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Leave playlist button for non-owners -->
        <div v-if="!isOwner && currentUserRole" class="pt-2">
          <button
            type="button"
            class="border-danger/30 bg-danger-muted text-danger-hover hover:bg-danger-subtle w-full cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition"
            @click="$emit('leave')"
          >
            خروج از این پلی‌لیست مشترک
          </button>
        </div>
      </div>

      <!-- Activity History Tab -->
      <div v-else class="space-y-2">
        <div v-if="loadingActivities" class="text-tertiary py-8 text-center text-xs">
          در حال بارگذاری تاریخچه تغییرات…
        </div>
        <div v-else-if="!activities.length" class="text-tertiary py-8 text-center text-xs">
          هنوز تغییری در این پلی‌لیست ثبت نشده است.
        </div>
        <div v-else class="space-y-2">
          <div
            v-for="act in activities"
            :key="act.id"
            class="bg-surface-2/60 border-border-subtle flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5"
          >
            <History class="text-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <p class="text-primary text-xs font-semibold">
                {{ formatActivity(act) }}
              </p>
              <p class="text-tertiary mt-0.5 text-[10px]">
                {{ formatRelativeTimeAgo(act.created_at) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import { History, UserMinus, UserPlus, Users } from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { ref, watch } from 'vue'

import type { PlaylistActivity, PlaylistMember } from '@/services/api/playlist'

import { formatRelativeTimeAgo } from '@/utils/persian'

const props = defineProps<{
  activities: PlaylistActivity[]
  canManageMembers: boolean
  currentUserRole?: null | string
  inviting?: boolean
  isOwner: boolean
  loadingActivities?: boolean
  loadingMembers?: boolean
  members: PlaylistMember[]
  visible: boolean
}>()

const emit = defineEmits<{
  'change-role': [userId: string, role: 'EDITOR' | 'VIEWER']
  invite: [username: string, role: 'EDITOR' | 'VIEWER']
  leave: []
  'load-activities': []
  'load-members': []
  'remove-member': [userId: string]
  'update:visible': [val: boolean]
}>()

const activeTab = ref<'activity' | 'members'>('members')
const inviteUsername = ref('')
const inviteRole = ref<'EDITOR' | 'VIEWER'>('EDITOR')

const tabs = [
  { key: 'members' as const, label: 'اعضا و دعوت' },
  { key: 'activity' as const, label: 'تاریخچه تغییرات' },
]

watch(
  () => props.visible,
  (open) => {
    if (open) {
      emit('load-members')
      if (activeTab.value === 'activity') emit('load-activities')
    }
  },
)

watch(activeTab, (tab) => {
  if (props.visible && tab === 'activity') {
    emit('load-activities')
  }
})

function formatActivity(act: PlaylistActivity): string {
  let meta: Record<string, unknown> = {}
  try {
    meta = JSON.parse(act.metadata || '{}')
  } catch {
    meta = {}
  }
  const trackTitle = typeof meta.track_title === 'string' ? ` «${meta.track_title}»` : ''
  switch (act.action) {
    case 'collaboration.disabled':
      return `${act.actor_name} حالت همکاری را غیرفعال کرد`
    case 'collaboration.enabled':
      return `${act.actor_name} حالت همکاری را فعال کرد`
    case 'member.invited':
      return `${act.actor_name} کاربر ${String(meta.invitee_username || '')} را دعوت کرد`
    case 'member.joined':
      return `${act.actor_name} به پلی‌لیست پیوست`
    case 'member.left':
      return `${act.actor_name} پلی‌لیست را ترک کرد`
    case 'member.removed':
      return `${act.actor_name} یک عضو را حذف کرد`
    case 'member.role_changed':
      return `${act.actor_name} نقش یک عضو را تغییر داد`
    case 'ownership.transferred':
      return `${act.actor_name} مالکیت پلی‌لیست را منتقل کرد`
    case 'track.added':
      return `${act.actor_name} آهنگ${trackTitle} را اضافه کرد`
    case 'track.removed':
      return `${act.actor_name} آهنگ${trackTitle} را حذف کرد`
    case 'track.reordered':
      return `${act.actor_name} ترتیب آهنگ${trackTitle} را تغییر داد`
    default:
      return `${act.actor_name} تغییری ثبت کرد`
  }
}

function handleInvite() {
  const username = inviteUsername.value.trim()
  if (!username) return
  emit('invite', username, inviteRole.value)
  inviteUsername.value = ''
}

function onRoleChange(userId: string, role: 'EDITOR' | 'VIEWER') {
  emit('change-role', userId, role)
}

function roleLabel(role: string): string {
  switch (role) {
    case 'EDITOR':
      return 'ویرایشگر'
    case 'OWNER':
      return 'مالک'
    case 'VIEWER':
      return 'مشاهده‌گر'
    default:
      return role
  }
}
</script>
