<script setup lang="ts">
import { Check, Clock, LogOut } from 'lucide-vue-next'
import { Monitor as DesktopIcon, Smartphone as MobileIcon, Tablet as TabletIcon } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import { SkeletonLoader } from '@/components/common'
import { useUserAuthStore } from '@/stores'
import { formatJalaliDate, formatRelativeTimeAgo, maskIp } from '@/utils/persian'

const store = useUserAuthStore()

const sessions = computed(() => store.sessions)
const otherSessions = computed(() => store.otherSessions)
const sessionsLoading = computed(() => store.sessionsLoading)

const revokeDialogVisible = ref(false)
const revokeDialogData = ref<null | { id: string; name: string }>(null)
const revokeAllDialog = ref(false)
const loggingOutCurrent = ref(false)

function deviceIconFor(platform: null | string | undefined) {
  const p = (platform ?? '').toLowerCase()
  if (p.includes('mobile')) return MobileIcon
  if (p.includes('tablet')) return TabletIcon
  if (p.includes('desktop') || p.includes('windows') || p.includes('macintosh') || p.includes('linux')) return DesktopIcon
  return MobileIcon
}

async function fetchSessions() {
  await store.fetchSessions()
}

function formatDeviceName(session: typeof sessions.value[number]) {
  return session.deviceName || 'دستگاه نامشخص'
}

function formatLastUsed(session: typeof sessions.value[number]) {
  return session.lastUsedAt ? formatRelativeTimeAgo(session.lastUsedAt) : '—'
}

function formatPlatform(session: typeof sessions.value[number]) {
  return session.platform || '—'
}

async function handleLogoutCurrent() {
  loggingOutCurrent.value = true
  try {
    await store.revokeAllSessions(true)
  } catch {
    store.$reset()
    store.setAuthStatus('guest')
  } finally {
    loggingOutCurrent.value = false
  }
}

async function handleRevoke(sessionId: string) {
  try {
    await store.revokeSession(sessionId)
  } catch {
    // Rollback handled inside store.
  }
}

async function handleRevokeAll() {
  try {
    await store.revokeAllSessions(false)
  } catch {
    // Rollback handled inside store.
  }
}
</script>

<template>
  <div class="connected-devices space-y-6">
    <div>
      <h3 class="text-lg font-bold text-white">{{ $t('sessions.title') }}</h3>
      <p class="text-sm text-slate-400">{{ $t('sessions.subtitle') }}</p>
    </div>

    <div class="rounded-2xl border border-white/6 bg-white/2 p-6">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2">
          <Clock aria-hidden="true" class="text-spotify/60 w-4 h-4" />
          <span class="text-sm font-medium text-slate-300">{{ $t('sessions.active_sessions') }}</span>
        </div>
        <button
          type="button"
          :disabled="sessionsLoading"
          class="text-xs font-medium text-spotify hover:text-spotify-hover underline"
          @click="fetchSessions"
        >
          {{ $t('sessions.refresh') }}
        </button>
      </div>

      <div v-if="sessionsLoading" class="flex items-center justify-center py-8">
        <SkeletonLoader variant="lines" :lines="3" class="w-64" />
      </div>

      <div v-else-if="sessions.length === 0" class="text-center py-8 text-slate-400 text-sm">
        {{ $t('sessions.no_sessions') }}
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="flex items-center justify-between gap-4 rounded-xl border border-white/6 bg-white/4 p-4"
          :class="{ 'bg-white/8 border-spotify/30': session.isCurrent }"
        >
          <div class="flex items-center gap-3 flex-1 min-w-0">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 shrink-0">
              <component :is="deviceIconFor(session.platform)" class="text-spotify/60 w-4 h-4" />
            </div>
            <div class="flex flex-col min-w-0">
              <span class="text-sm font-medium text-white truncate">{{ formatDeviceName(session) }}</span>
              <span class="text-xs text-slate-400 truncate">{{ formatPlatform(session) }}</span>
              <span class="text-xs text-slate-500">{{ maskIp(session.ip) }}</span>
            </div>
          </div>
          <div class="flex items-center gap-4 text-right">
            <div class="hidden md:flex flex-col items-end">
              <span class="text-sm text-slate-300">{{ formatJalaliDate(session.createdAt) }}</span>
              <span class="text-xs text-slate-500">{{ formatLastUsed(session) }}</span>
            </div>
            <span
              v-if="session.isCurrent"
              class="inline-flex items-center gap-1.5 rounded-full border border-spotify/30 bg-spotify/10 px-2 py-0.5 text-[10px] font-medium text-spotify"
            >
              <Check class="w-3 h-3" aria-hidden="true" />
              {{ $t('sessions.current_device') }}
            </span>
            <button
              v-if="!session.isCurrent"
              type="button"
              class="text-xs text-red-400 hover:text-red-300 underline"
              @click="() => { revokeDialogData.value = { id: session.id, name: formatDeviceName(session) }; revokeDialogVisible.value = true }"
              :aria-label="$t('sessions.revoke', { name: formatDeviceName(session) })"
            >
              {{ $t('sessions.revoke_short') }}
            </button>
          </div>
        </div>
      </div>

      <div class="mt-8 pt-6 border-t border-white/6">
        <div class="flex items-center justify-between mb-4">
          <span class="text-sm font-medium text-slate-300">{{ $t('sessions.other_sessions') }}</span>
          <button
            type="button"
            :disabled="sessionsLoading || otherSessions.value.length === 0"
            class="text-xs font-medium text-red-400 hover:text-red-300 underline disabled:text-slate-500"
            @click="(revokeAllDialog.value = true)"
            :aria-label="$t('sessions.revoke_all_others')"
          >
            {{ $t('sessions.revoke_all_others') }}
          </button>
        </div>

        <button
          type="button"
          :disabled="sessionsLoading"
          class="w-full rounded-full border border-red-500/30 px-4 py-2.5 text-sm font-bold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
          @click="handleLogoutCurrent"
          :aria-label="$t('sessions.logout_current')"
        >
          <LogOut class="w-4 h-4 mr-2" aria-hidden="true" />
          {{ loggingOutCurrent ? $t('sessions.signing_out') : $t('sessions.logout_current') }}
        </button>
      </div>
    </div>

    <AdminDeleteConfirm
      v-model:visible="revokeDialogVisible"
      :title="$t('sessions.revoke_title')"
      :item-name="revokeDialogData.value?.name ?? ''"
      :deleting="false"
      @confirm="() => { if (revokeDialogData.value) { handleRevoke(revokeDialogData.value.id) } revokeDialogVisible.value = false; revokeDialogData.value = null }"
    >
      {{ $t('sessions.revoke_confirm', { name: revokeDialogData.value?.name ?? '' }) }}
    </AdminDeleteConfirm>

    <AdminDeleteConfirm
      v-model:visible="revokeAllDialog"
      :title="$t('sessions.revoke_all_title')"
      item-name=""
      :deleting="false"
      @confirm="handleRevokeAll"
    >
      {{ $t('sessions.revoke_all_confirm') }}
    </AdminDeleteConfirm>
  </div>
</template>
