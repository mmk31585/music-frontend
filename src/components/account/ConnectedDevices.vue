<script setup lang="ts">
import {
  Check,
  Clock,
  Monitor as DesktopIcon,
  LogOut,
  Smartphone as MobileIcon,
  RefreshCw,
  ShieldAlert,
  Tablet as TabletIcon,
  Trash2,
} from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { SkeletonLoader } from '@/components/common'
import { useAppToast } from '@/composables/useAppToast'
import { useUserAuthStore } from '@/stores'
import { formatJalaliDate, formatRelativeTimeAgo, maskIp, toPersianDigits } from '@/utils/persian'

const store = useUserAuthStore()
const router = useRouter()
const toast = useAppToast()

const sessions = computed(() => store.sessions)
const otherSessions = computed(() => store.otherSessions)
const sessionsLoading = computed(() => store.sessionsLoading)

const revokeDialogVisible = ref(false)
const revokeTarget = ref<null | { id: string; name: string }>(null)
const revokeAllDialogVisible = ref(false)
const revoking = ref(false)
const loggingOutCurrent = ref(false)
const loadError = ref(false)

function deviceIconFor(platform: null | string | undefined) {
  const p = (platform ?? '').toLowerCase()
  if (p.includes('mobile') || p.includes('android') || p.includes('iphone')) return MobileIcon
  if (p.includes('tablet') || p.includes('ipad')) return TabletIcon
  if (
    p.includes('desktop') ||
    p.includes('windows') ||
    p.includes('macintosh') ||
    p.includes('linux')
  ) {
    return DesktopIcon
  }
  return MobileIcon
}

async function fetchSessions() {
  loadError.value = false
  try {
    await store.fetchSessions()
  } catch {
    loadError.value = true
  }
}

function formatDeviceName(session: (typeof sessions.value)[number]) {
  return session.deviceName || 'دستگاه نامشخص'
}

function formatLastUsed(session: (typeof sessions.value)[number]) {
  return session.lastUsedAt ? formatRelativeTimeAgo(session.lastUsedAt) : '—'
}

function formatPlatform(session: (typeof sessions.value)[number]) {
  return session.platform || 'مرورگر وب'
}

async function handleLogoutCurrent() {
  if (loggingOutCurrent.value) return
  loggingOutCurrent.value = true
  try {
    await store.logout()
  } catch {
    store.$reset()
    store.setAuthStatus('guest')
  } finally {
    loggingOutCurrent.value = false
    await router.replace({ name: 'auth' })
  }
}

async function handleRevokeAllConfirmed() {
  if (revoking.value) return
  revoking.value = true
  try {
    await store.revokeAllSessions(false)
    revokeAllDialogVisible.value = false
    await fetchSessions()
    toast.success('دسترسی سایر دستگاه‌ها لغو شد.', 'موفق')
  } catch {
    toast.error('لغو نشست‌های دیگر انجام نشد. دوباره تلاش کنید.', 'خطا')
  } finally {
    revoking.value = false
  }
}

async function handleRevokeConfirmed() {
  if (!revokeTarget.value || revoking.value) return
  revoking.value = true
  const targetId = revokeTarget.value.id
  try {
    await store.revokeSession(targetId)
    revokeDialogVisible.value = false
    revokeTarget.value = null
    toast.success('دسترسی دستگاه با موفقیت لغو شد.', 'موفق')
  } catch {
    toast.error('لغو دسترسی دستگاه انجام نشد. دوباره تلاش کنید.', 'خطا')
  } finally {
    revoking.value = false
  }
}

function openRevokeDialog(session: (typeof sessions.value)[number]) {
  revokeTarget.value = { id: session.id, name: formatDeviceName(session) }
  revokeDialogVisible.value = true
}

onMounted(() => {
  void fetchSessions()
})
</script>

<template>
  <div class="connected-devices space-y-6" dir="rtl">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="devices-title text-lg font-bold">دستگاه‌های متصل</h3>
        <p class="devices-subtitle mt-1 text-sm">
          دستگاه‌هایی که به حساب شما وارد شده‌اند را ببینید و دسترسی هرکدام را در صورت نیاز لغو کنید.
        </p>
      </div>

      <button
        type="button"
        :disabled="sessionsLoading"
        class="devices-refresh-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 sm:min-h-0"
        @click="fetchSessions"
      >
        <RefreshCw
          aria-hidden="true"
          class="h-3.5 w-3.5"
          :class="sessionsLoading ? 'motion-safe:animate-spin' : ''"
        />
        <span>بروزرسانی</span>
      </button>
    </div>

    <div class="devices-card rounded-2xl p-4 sm:p-6">
      <div class="mb-5 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <Clock aria-hidden="true" class="devices-accent h-4 w-4" />
          <span class="devices-heading text-sm font-semibold">نشست‌های فعال</span>
          <span
            v-if="!sessionsLoading && sessions.length > 0"
            class="devices-count-pill rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
          >
            {{ toPersianDigits(sessions.length) }}
          </span>
        </div>
      </div>

      <div v-if="sessionsLoading" class="py-4">
        <SkeletonLoader variant="lines" :lines="3" />
      </div>

      <div
        v-else-if="loadError"
        class="devices-error flex flex-col items-center gap-3 rounded-xl px-4 py-8 text-center text-sm"
        role="alert"
      >
        <ShieldAlert aria-hidden="true" class="h-6 w-6" />
        <p>بارگذاری فهرست دستگاه‌ها با خطا مواجه شد.</p>
        <button
          type="button"
          class="devices-retry-btn min-h-[44px] rounded-full px-5 py-2 text-xs font-semibold sm:min-h-0 sm:px-4 sm:py-1.5"
          @click="fetchSessions"
        >
          تلاش دوباره
        </button>
      </div>

      <div
        v-else-if="sessions.length === 0"
        class="devices-empty flex flex-col items-center gap-2 rounded-xl px-4 py-10 text-center text-sm"
      >
        <MobileIcon aria-hidden="true" class="h-7 w-7 opacity-40" />
        <p>نشست فعالی پیدا نشد.</p>
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-row flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
          :class="session.isCurrent ? 'session-row--current' : ''"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <div
              class="session-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <component :is="deviceIconFor(session.platform)" aria-hidden="true" class="h-4 w-4" />
            </div>
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="devices-title truncate text-sm font-semibold">{{
                formatDeviceName(session)
              }}</span>
              <span class="devices-subtitle truncate text-xs">{{ formatPlatform(session) }}</span>
              <span class="devices-muted text-xs tabular-nums" dir="ltr" style="text-align: start">{{
                maskIp(session.ip)
              }}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 sm:gap-4 sm:justify-end">
            <div class="flex flex-col text-start sm:text-end">
              <span class="devices-heading text-xs font-medium tabular-nums">{{
                formatJalaliDate(session.createdAt)
              }}</span>
              <span class="devices-muted text-xs">{{ formatLastUsed(session) }}</span>
            </div>

            <span
              v-if="session.isCurrent"
              class="current-pill inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            >
              <Check aria-hidden="true" class="h-3 w-3" />
              دستگاه فعلی
            </span>
            <button
              v-else
              type="button"
              class="revoke-btn min-h-[44px] shrink-0 rounded-full px-4 py-2 text-xs font-semibold sm:min-h-0 sm:px-3 sm:py-1.5"
              :aria-label="`لغو دسترسی ${formatDeviceName(session)}`"
              @click="openRevokeDialog(session)"
            >
              لغو دسترسی
            </button>
          </div>
        </div>
      </div>

      <div class="devices-footer mt-7 space-y-4 border-t pt-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="devices-heading text-sm font-semibold">سایر دستگاه‌ها</p>
            <p class="devices-muted mt-0.5 text-xs">
              {{
                otherSessions.length > 0
                  ? `${toPersianDigits(otherSessions.length)} دستگاه دیگر به حساب شما متصل است.`
                  : 'دستگاه دیگری متصل نیست.'
              }}
            </p>
          </div>

          <button
            type="button"
            :disabled="sessionsLoading || otherSessions.length === 0"
            class="revoke-all-btn min-h-[44px] w-full rounded-full px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:w-auto"
            @click="revokeAllDialogVisible = true"
          >
            لغو همه دستگاه‌های دیگر
          </button>
        </div>

        <button
          type="button"
          :disabled="sessionsLoading || loggingOutCurrent"
          class="logout-current-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50 sm:min-h-0"
          @click="handleLogoutCurrent"
        >
          <LogOut aria-hidden="true" class="h-4 w-4" />
          <span>{{ loggingOutCurrent ? 'در حال خروج...' : 'خروج از دستگاه فعلی' }}</span>
        </button>
      </div>
    </div>

    <!-- Revoke single device dialog -->
    <Dialog
      v-model:visible="revokeDialogVisible"
      :modal="true"
      :draggable="false"
      :closable="!revoking"
      :style="{ maxWidth: '26.25rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'device-dialog flex w-[calc(100vw-2rem)] max-w-[26.25rem] max-h-[85dvh] flex-col rounded-3xl overflow-hidden',
        header: 'device-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'device-dialog-content min-h-0 flex-1 overflow-y-auto p-4 sm:p-6',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="dialog-danger-icon flex h-9 w-9 items-center justify-center rounded-xl">
            <Trash2 aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="devices-title text-sm font-bold">لغو دسترسی دستگاه</span>
        </div>
      </template>

      <div dir="rtl" class="space-y-5">
        <p class="devices-subtitle text-sm leading-relaxed">
          آیا مطمئن هستید که می‌خواهید دسترسی دستگاه
          <strong class="devices-title">«{{ revokeTarget?.name ?? '' }}»</strong>
          را لغو کنید؟ این دستگاه بلافاصله از حساب شما خارج می‌شود.
        </p>

        <div class="flex items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="revoking"
            class="devices-refresh-btn min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 sm:min-h-0"
            @click="revokeDialogVisible = false"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="revoking"
            class="dialog-danger-btn min-h-[44px] rounded-full px-5 py-2 text-xs font-bold disabled:opacity-50 sm:min-h-0"
            @click="handleRevokeConfirmed"
          >
            {{ revoking ? 'در حال لغو...' : 'تأیید و لغو' }}
          </button>
        </div>
      </div>
    </Dialog>

    <!-- Revoke all other devices dialog -->
    <Dialog
      v-model:visible="revokeAllDialogVisible"
      :modal="true"
      :draggable="false"
      :closable="!revoking"
      :style="{ maxWidth: '26.25rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'device-dialog flex w-[calc(100vw-2rem)] max-w-[26.25rem] max-h-[85dvh] flex-col rounded-3xl overflow-hidden',
        header: 'device-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'device-dialog-content min-h-0 flex-1 overflow-y-auto p-4 sm:p-6',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="dialog-danger-icon flex h-9 w-9 items-center justify-center rounded-xl">
            <ShieldAlert aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="devices-title text-sm font-bold">لغو همه نشست‌های دیگر</span>
        </div>
      </template>

      <div dir="rtl" class="space-y-5">
        <p class="devices-subtitle text-sm leading-relaxed">
          تمامی دستگاه‌های دیگر از حساب شما خارج می‌شوند و تنها همین دستگاه فعال باقی می‌ماند.
        </p>

        <div class="flex items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="revoking"
            class="devices-refresh-btn min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 sm:min-h-0"
            @click="revokeAllDialogVisible = false"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="revoking"
            class="dialog-danger-btn min-h-[44px] rounded-full px-5 py-2 text-xs font-bold disabled:opacity-50 sm:min-h-0"
            @click="handleRevokeAllConfirmed"
          >
            {{ revoking ? 'در حال لغو...' : 'لغو سایر دستگاه‌ها' }}
          </button>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.devices-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 20px 56px rgb(0 0 0 / 26%));
}

.devices-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.devices-heading {
  color: var(--text-primary, rgba(255, 255, 255, 0.86));
}

.devices-subtitle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.58));
}

.devices-muted {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.42)));
}

.devices-accent {
  color: var(--accent, var(--c-primary, #10b981));
}

.devices-count-pill {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  color: var(--accent, var(--c-primary, #10b981));
}

.devices-refresh-btn {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 80%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.9)));
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.devices-refresh-btn:hover:not(:disabled) {
  background: var(--surface-3, #1a1c24);
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
}

.devices-refresh-btn:focus-visible,
.revoke-btn:focus-visible,
.revoke-all-btn:focus-visible,
.logout-current-btn:focus-visible,
.dialog-danger-btn:focus-visible,
.devices-retry-btn:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

.devices-error {
  background: var(--danger-muted, rgba(239, 68, 68, 0.08));
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 24%, transparent);
  color: var(--danger-hover, #f87171);
}

.devices-retry-btn {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.14));
  color: var(--danger-hover, #f87171);
  transition: background-color 160ms ease;
}

.devices-retry-btn:hover {
  background: color-mix(in srgb, var(--danger, #ef4444) 22%, transparent);
}

.devices-empty {
  background: color-mix(in srgb, var(--surface-2, #14151c) 50%, transparent);
  border: 1px dashed var(--border-default, rgba(255, 255, 255, 0.08));
  color: var(--text-tertiary, rgba(255, 255, 255, 0.48));
}

.session-row {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 68%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  transition:
    border-color 160ms ease,
    background-color 160ms ease;
}

.session-row:hover {
  border-color: var(--border-default, rgba(255, 255, 255, 0.1));
}

.session-row--current {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 8%, var(--surface-2, #14151c));
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 32%, transparent);
}

.session-icon {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 88%, transparent);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06));
  color: var(--accent, var(--c-primary, #10b981));
}

.current-pill {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  border: 1px solid color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 32%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.revoke-btn {
  background: var(--danger-muted, rgba(239, 68, 68, 0.08));
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 26%, transparent);
  color: var(--danger-hover, #f87171);
  transition: background-color 160ms ease;
}

.revoke-btn:hover {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.16));
}

.devices-footer {
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.revoke-all-btn {
  background: var(--danger-muted, rgba(239, 68, 68, 0.07));
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 26%, transparent);
  color: var(--danger-hover, #f87171);
  transition: background-color 160ms ease;
}

.revoke-all-btn:hover:not(:disabled) {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.16));
}

.logout-current-btn {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 34%, transparent);
  color: var(--danger-hover, #f87171);
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.logout-current-btn:hover:not(:disabled) {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  border-color: color-mix(in srgb, var(--danger, #ef4444) 50%, transparent);
}

.dialog-danger-icon {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  color: var(--danger-hover, #f87171);
}

.dialog-danger-btn {
  background: var(--danger, #ef4444);
  color: #ffffff;
  transition: background-color 160ms ease;
}

.dialog-danger-btn:hover:not(:disabled) {
  background: var(--danger-hover, #f87171);
}

:deep(.device-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, var(--c-surface, #15171f)) 96%, transparent);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  box-shadow: var(--shadow-dialog, 0 24px 64px rgb(0 0 0 / 50%));
}

:deep(.device-dialog-header) {
  background: transparent;
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

:deep(.device-dialog-content) {
  background: transparent;
}

@media (prefers-reduced-motion: reduce) {
  .devices-refresh-btn,
  .devices-retry-btn,
  .session-row,
  .revoke-btn,
  .revoke-all-btn,
  .logout-current-btn,
  .dialog-danger-btn {
    transition: none;
  }
}
</style>
