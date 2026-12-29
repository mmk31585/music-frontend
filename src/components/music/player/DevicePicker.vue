<script setup lang="ts">
import {
  Check,
  Laptop,
  Monitor,
  Music,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Tablet,
  Trash2,
  Tv,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, nextTick, ref, toRef, watch } from 'vue'

import type { DeviceState } from '@/stores/device'

import MarqueeText from '@/components/common/MarqueeText.vue'
import { buildPlaybackSnapshot } from '@/composables/player/useDevicePlaybackSync'
import { useAppToast } from '@/composables/useAppToast'
import { useDeviceStore, usePlayerStore, useUserAuthStore } from '@/stores'
import { formatRelativeTimeAgo } from '@/utils/persian'

const visible = defineModel<boolean>('visible', { default: false })

const store = useDeviceStore()
const authStore = useUserAuthStore()
const playerStore = usePlayerStore()
const toast = useAppToast()

const devices = computed(() => store.devices)
const currentDeviceId = computed(() => store.currentDeviceId)
const transfer = toRef(store, 'transfer')
const wsConnected = toRef(store, 'wsConnected')
const wsPolling = toRef(store, 'wsPolling')
const remotePlayback = computed(() => store.remotePlaybackState)
const remoteActiveDevice = computed(() => store.remoteActiveDevice)

const loading = ref(false)
const pullingHere = ref(false)
const remoteVolume = ref(0.8)

// Inline rename state
const editingDeviceId = ref<null | string>(null)
const editingName = ref('')
const renameSaving = ref(false)
const renameInputRef = ref<HTMLInputElement | null>(null)

// Inline disconnect confirmation state (avoids nested dialogs)
const confirmRemoveId = ref<null | string>(null)
const removingDeviceId = ref<null | string>(null)

const currentDevice = computed(() => devices.value.find((d) => d.isCurrent) ?? null)
const onlineOtherDevices = computed(() => store.onlineOtherDevices)
const offlineDevices = computed(() => store.offlineDevices)

const hasRemoteTrack = computed(() => Boolean(remotePlayback.value?.trackId))
const isRemotePlaying = computed(
  () => Boolean(remotePlayback.value?.trackId && remotePlayback.value?.isPlaying),
)
const isLocalPlaying = computed(() => Boolean(playerStore.currentTrack && playerStore.isPlaying))

const activeTrackBanner = computed(() => {
  if (isRemotePlaying.value && remotePlayback.value?.trackId) {
    return {
      artist: remotePlayback.value.artist || 'هنرمند ناشناس',
      coverUrl: remotePlayback.value.coverUrl || null,
      deviceLabel: remoteActiveDevice.value?.deviceName || 'دستگاه دیگر',
      isPlaying: true,
      isRemote: true,
      title: remotePlayback.value.title || 'آهنگ در حال پخش',
    }
  }
  if (playerStore.currentTrack) {
    return {
      artist: playerStore.currentTrack.artistName || 'هنرمند ناشناس',
      coverUrl: playerStore.currentTrack.coverUrl || null,
      deviceLabel: currentDevice.value?.deviceName || 'این دستگاه',
      isPlaying: playerStore.isPlaying,
      isRemote: false,
      title: playerStore.currentTrack.title || 'آهنگ انتخاب‌شده',
    }
  }
  if (remotePlayback.value?.trackId) {
    return {
      artist: remotePlayback.value.artist || 'هنرمند ناشناس',
      coverUrl: remotePlayback.value.coverUrl || null,
      deviceLabel: remoteActiveDevice.value?.deviceName || 'دستگاه دیگر',
      isPlaying: false,
      isRemote: true,
      title: remotePlayback.value.title || 'آهنگ متوقف‌شده',
    }
  }
  return null
})

const canSync = computed(() => wsConnected.value || wsPolling.value)

watch(visible, async (isVisible) => {
  if (!isVisible) {
    cancelRename()
    confirmRemoveId.value = null
    return
  }
  await loadDevices()
})

async function loadDevices() {
  if (!authStore.isAuthenticated) return
  loading.value = true
  try {
    await store.syncNow()
  } finally {
    loading.value = false
  }
}

const deviceTypeIcon = (type: string | undefined) => {
  switch (type) {
    case 'desktop':
      return Laptop
    case 'phone':
      return Smartphone
    case 'speaker':
      return Speaker
    case 'tablet':
      return Tablet
    case 'tv':
      return Tv
    default:
      return Monitor
  }
}

const deviceTypeLabel = (type: string | undefined) => {
  switch (type) {
    case 'desktop':
      return 'دسکتاپ'
    case 'phone':
      return 'موبایل'
    case 'speaker':
      return 'اسپیکر'
    case 'tablet':
      return 'تبلت'
    case 'tv':
      return 'تلویزیون'
    default:
      return 'وب'
  }
}

function formatLastSeen(lastSeenAt: null | string): string {
  if (!lastSeenAt) return 'زمان نامشخص'
  return formatRelativeTimeAgo(lastSeenAt)
}

function isDevicePlaying(device: DeviceState): boolean {
  if (device.isCurrent) return isLocalPlaying.value
  return (
    Boolean(remotePlayback.value?.isPlaying) &&
    remotePlayback.value?.activeDeviceId === device.deviceId
  )
}

function closePicker() {
  visible.value = false
}

async function refreshDevices() {
  await loadDevices()
}

async function selectDevice(deviceId: string) {
  if (transfer.value?.inProgress || editingDeviceId.value === deviceId) return
  if (deviceId === currentDeviceId.value) {
    await handlePullToCurrentDevice()
    return
  }

  try {
    const snapshot = playerStore.currentTrack ? buildPlaybackSnapshot() : undefined
    await store.transferPlayback(deviceId, snapshot)
    toast.success('پخش به دستگاه انتخاب‌شده منتقل شد')
    visible.value = false
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    toast.error(msg || transfer.value?.error || 'خطا در انتقال پخش')
  }
}

async function handlePullToCurrentDevice() {
  if (pullingHere.value || !hasRemoteTrack.value) return
  pullingHere.value = true
  try {
    const ok = await store.pullPlaybackToCurrentDevice()
    if (ok) {
      toast.success('پخش به این دستگاه منتقل شد')
    }
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    toast.error(msg || 'انتقال پخش به این دستگاه انجام نشد')
  } finally {
    pullingHere.value = false
  }
}

function sendRemote(command: 'NEXT' | 'PAUSE' | 'PLAY' | 'PREVIOUS' | 'RESUME') {
  const targetId = remoteActiveDevice.value?.deviceId
  if (!targetId) return
  store.sendRemoteCommand(command, {}, targetId)
  if (command === 'PAUSE' && remotePlayback.value) {
    store.remotePlaybackState = { ...remotePlayback.value, isPlaying: false }
  } else if (command === 'RESUME' && remotePlayback.value) {
    store.remotePlaybackState = { ...remotePlayback.value, isPlaying: true }
  }
}

function onRemoteVolumeInput(e: Event) {
  const target = e.target as HTMLInputElement
  const val = Number(target.value)
  if (!Number.isFinite(val)) return
  remoteVolume.value = Math.min(1, Math.max(0, val))
  const targetId = remoteActiveDevice.value?.deviceId
  if (!targetId) return
  store.sendRemoteCommand('SET_VOLUME', { volume: remoteVolume.value }, targetId)
}

async function startRename(device: DeviceState) {
  confirmRemoveId.value = null
  editingDeviceId.value = device.deviceId
  editingName.value = device.deviceName || ''
  await nextTick()
  renameInputRef.value?.focus()
  renameInputRef.value?.select()
}

function cancelRename() {
  editingDeviceId.value = null
  editingName.value = ''
}

async function submitRename(deviceId: string) {
  if (renameSaving.value) return
  const nextName = editingName.value.trim()
  if (!nextName) {
    toast.error('نام دستگاه نمی‌تواند خالی باشد')
    return
  }
  renameSaving.value = true
  try {
    await store.renameDevice(deviceId, nextName)
    cancelRename()
    toast.success('نام دستگاه به‌روزرسانی شد')
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    toast.error(msg || 'تغییر نام دستگاه انجام نشد')
  } finally {
    renameSaving.value = false
  }
}

function requestRemove(deviceId: string) {
  cancelRename()
  confirmRemoveId.value = deviceId
}

function cancelRemove() {
  confirmRemoveId.value = null
}

async function confirmRemove(device: DeviceState) {
  if (removingDeviceId.value) return
  removingDeviceId.value = device.deviceId
  confirmRemoveId.value = null
  try {
    await store.revokeDevice(device.deviceId)
    toast.success(`اتصال «${device.deviceName || 'دستگاه'}» قطع شد`)
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    toast.error(msg || 'قطع اتصال دستگاه انجام نشد')
  } finally {
    removingDeviceId.value = null
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="false"
    :draggable="false"
    styleClass="w-full max-w-[460px]"
    :pt="{
      root: { class: 'device-dialog rounded-3xl! border! border-border-default! shadow-2xl!' },
      header: { class: 'bg-transparent! border-0! p-0!' },
      content: { class: 'bg-transparent! p-0!' },
      mask: { class: 'bg-black/55! backdrop-blur-md!' },
    }"
  >
    <template #header>
      <div
        dir="rtl"
        class="border-border-subtle flex w-full items-center justify-between gap-2 border-b px-5 pt-4 pb-3.5"
      >
        <div class="flex min-w-0 items-center gap-2.5">
          <span
            class="bg-accent-subtle text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          >
            <Speaker class="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div class="min-w-0">
            <h3 class="text-primary text-sm font-bold">دستگاه‌های متصل</h3>
            <p class="text-secondary truncate text-[11px]">
              انتقال پخش و کنترل از راه دور بین دستگاه‌ها
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-1">
          <button
            v-if="authStore.isAuthenticated"
            type="button"
            :disabled="loading"
            class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
            aria-label="به‌روزرسانی فهرست دستگاه‌ها"
            title="به‌روزرسانی"
            @click="refreshDevices"
          >
            <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          </button>

          <button
            type="button"
            class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
            aria-label="بستن"
            @click="closePicker"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </template>

    <div dir="rtl" class="device-scroll-area max-h-[75dvh] space-y-4 overflow-y-auto scroll-smooth px-5 py-4">
      <!-- Connection mode status -->
      <div class="flex items-center justify-between gap-2">
        <div
          class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold"
          :class="
            wsConnected
              ? 'border-accent/35 bg-accent-subtle text-accent'
              : wsPolling
                ? 'border-amber-500/35 bg-amber-500/12 text-amber-300'
                : 'border-border-default bg-surface-2 text-secondary'
          "
        >
          <Wifi v-if="canSync" class="h-3.5 w-3.5" aria-hidden="true" />
          <WifiOff v-else class="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {{
              wsConnected
                ? 'همگام‌سازی زنده فعال'
                : wsPolling
                  ? 'همگام‌سازی دوره‌ای فعال'
                  : 'آفلاین / بدون همگام‌سازی'
            }}
          </span>
        </div>

        <span
          v-if="authStore.isAuthenticated && devices.length > 0"
          class="text-tertiary text-[11px] font-medium"
        >
          {{ onlineOtherDevices.length + (currentDevice ? 1 : 0) }} آنلاین
        </span>
      </div>

      <!-- Guest notice -->
      <div
        v-if="!authStore.isAuthenticated"
        class="border-border-default bg-surface-2 text-secondary rounded-2xl border p-5 text-center text-xs leading-6"
      >
        برای مشاهده و انتقال پخش بین دستگاه‌های خود، ابتدا وارد حساب کاربری شوید.
      </div>

      <template v-else>
        <!-- Active track indicator -->
        <div
          v-if="activeTrackBanner"
          class="border-border-default bg-surface-2/90 space-y-3 rounded-2xl border p-3.5"
        >
          <div class="flex items-center gap-3">
            <div
              class="border-border-default relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border"
            >
              <img
                v-if="activeTrackBanner.coverUrl"
                :src="activeTrackBanner.coverUrl"
                :alt="activeTrackBanner.title"
                class="h-full w-full object-cover"
              />
              <div
                v-else
                class="bg-surface-3 flex h-full w-full items-center justify-center"
              >
                <Music class="text-tertiary h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div
                v-if="activeTrackBanner.isPlaying"
                class="pointer-events-none absolute inset-x-0 bottom-0 flex h-4 items-end justify-center gap-0.5 bg-linear-to-t from-black/80 to-transparent pb-0.5"
                aria-hidden="true"
              >
                <span class="bg-accent h-2 w-0.5 animate-pulse rounded-full" />
                <span class="bg-accent h-2.5 w-0.5 animate-pulse rounded-full [animation-delay:120ms]" />
                <span class="bg-accent h-1.5 w-0.5 animate-pulse rounded-full [animation-delay:240ms]" />
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span
                  class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="
                    activeTrackBanner.isPlaying
                      ? 'bg-accent/18 text-accent'
                      : 'bg-surface-3 text-secondary'
                  "
                >
                  {{ activeTrackBanner.isPlaying ? 'در حال پخش' : 'متوقف' }}
                </span>
                <span class="text-tertiary truncate text-[10px] font-medium">
                  روی {{ activeTrackBanner.deviceLabel }}
                </span>
              </div>
              <p class="text-primary mt-1 text-xs font-semibold">
                <MarqueeText :text="activeTrackBanner.title" :speed="32" />
              </p>
              <p class="text-secondary text-[11px]">
                <MarqueeText :text="activeTrackBanner.artist" :speed="28" />
              </p>
            </div>
          </div>

          <!-- Remote playback controls when active playback is on another device -->
          <div
            v-if="activeTrackBanner.isRemote && remoteActiveDevice"
            class="border-border-subtle space-y-2.5 border-t pt-2.5"
          >
            <div dir="ltr" class="flex items-center justify-center gap-3">
              <button
                type="button"
                class="text-secondary hover:bg-surface-active hover:text-primary flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors"
                aria-label="آهنگ قبلی در دستگاه دیگر"
                @click="sendRemote('PREVIOUS')"
              >
                <SkipBack class="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                class="bg-accent text-slate-950 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95"
                :aria-label="activeTrackBanner.isPlaying ? 'مکث پخش' : 'ادامه پخش'"
                @click="sendRemote(activeTrackBanner.isPlaying ? 'PAUSE' : 'RESUME')"
              >
                <Pause v-if="activeTrackBanner.isPlaying" class="h-4 w-4" aria-hidden="true" />
                <Play v-else class="h-4 w-4 translate-x-px" aria-hidden="true" />
              </button>

              <button
                type="button"
                class="text-secondary hover:bg-surface-active hover:text-primary flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors"
                aria-label="آهنگ بعدی در دستگاه دیگر"
                @click="sendRemote('NEXT')"
              >
                <SkipForward class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div dir="ltr" class="flex items-center gap-2 px-1">
              <Volume2 class="text-secondary h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="remoteVolume"
                aria-label="تنظیم صدا در دستگاه دیگر"
                class="accent-teal-400 h-1.5 w-full cursor-pointer"
                @input="onRemoteVolumeInput"
              />
            </div>

            <button
              type="button"
              :disabled="pullingHere"
              class="bg-accent/18 text-accent border-accent/35 hover:bg-accent/25 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold transition-colors disabled:opacity-50"
              @click="handlePullToCurrentDevice"
            >
              <span>{{ pullingHere ? 'در حال انتقال...' : 'انتقال پخش به این دستگاه' }}</span>
            </button>
          </div>
        </div>

        <!-- Fetch error notice -->
        <div
          v-if="store.devicesError"
          role="alert"
          class="border-danger/30 bg-danger-subtle text-danger flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
        >
          <span>{{ store.devicesError }}</span>
          <button
            type="button"
            class="underline font-semibold shrink-0 cursor-pointer"
            @click="refreshDevices"
          >
            تلاش مجدد
          </button>
        </div>

        <!-- Current device card -->
        <div
          v-if="currentDevice"
          class="border-accent/40 bg-accent-subtle space-y-2.5 rounded-2xl border p-3.5"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div
                class="bg-accent/20 text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              >
                <component
                  :is="deviceTypeIcon(currentDevice.deviceType)"
                  class="h-5 w-5"
                  aria-hidden="true"
                />
              </div>

              <div v-if="editingDeviceId === currentDevice.deviceId" class="min-w-0 flex-1">
                <form
                  class="flex items-center gap-1.5"
                  @submit.prevent="submitRename(currentDevice.deviceId)"
                >
                  <input
                    ref="renameInputRef"
                    v-model="editingName"
                    type="text"
                    maxlength="100"
                    aria-label="نام جدید این دستگاه"
                    class="border-accent/50 bg-surface-1 text-primary w-full min-w-0 rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none"
                    placeholder="نام دستگاه"
                    @keydown.escape.prevent="cancelRename"
                  />
                  <button
                    type="submit"
                    :disabled="renameSaving"
                    class="bg-accent text-slate-950 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg disabled:opacity-50"
                    aria-label="ذخیره نام"
                  >
                    <Check class="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="text-secondary hover:bg-surface-active flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg"
                    aria-label="انصراف"
                    @click="cancelRename"
                  >
                    <X class="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>

              <div v-else class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <p class="text-primary truncate text-sm font-bold">
                    {{ currentDevice.deviceName || 'همین دستگاه' }}
                  </p>
                  <span
                    class="bg-accent/20 text-accent shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                  >
                    این دستگاه
                  </span>
                </div>
                <p class="text-accent/90 mt-0.5 flex items-center gap-1.5 text-[11px] font-medium">
                  <span class="bg-accent h-1.5 w-1.5 rounded-full" aria-hidden="true" />
                  <span>آنلاین</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ deviceTypeLabel(currentDevice.deviceType) }}</span>
                  <template v-if="isLocalPlaying">
                    <span aria-hidden="true">·</span>
                    <span class="font-bold">در حال پخش</span>
                  </template>
                </p>
              </div>
            </div>

            <button
              v-if="editingDeviceId !== currentDevice.deviceId"
              type="button"
              class="text-secondary hover:bg-accent/15 hover:text-accent flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
              aria-label="تغییر نام این دستگاه"
              title="تغییر نام"
              @click="startRename(currentDevice)"
            >
              <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          v-else-if="!loading"
          class="border-border-subtle bg-surface-2 text-secondary rounded-2xl border py-4 text-center text-xs"
        >
          در حال شناسایی خودکار این دستگاه...
        </div>

        <!-- Online other devices -->
        <div v-if="onlineOtherDevices.length > 0" class="space-y-2">
          <p class="text-secondary px-1 text-[11px] font-semibold">سایر دستگاه‌های آنلاین</p>
          <div class="space-y-2">
            <div
              v-for="device in onlineOtherDevices"
              :key="device.deviceId"
              class="border-border-subtle bg-surface-2 rounded-2xl border p-3 transition-colors"
              :class="
                isDevicePlaying(device)
                  ? 'border-accent/45 bg-accent-subtle'
                  : 'hover:border-border-default'
              "
            >
              <!-- Rename mode -->
              <form
                v-if="editingDeviceId === device.deviceId"
                class="flex items-center gap-1.5"
                @submit.prevent="submitRename(device.deviceId)"
              >
                <input
                  ref="renameInputRef"
                  v-model="editingName"
                  type="text"
                  maxlength="100"
                  aria-label="نام جدید دستگاه"
                  class="border-accent/50 bg-surface-1 text-primary w-full min-w-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none"
                  placeholder="نام جدید دستگاه"
                  @keydown.escape.prevent="cancelRename"
                />
                <button
                  type="submit"
                  :disabled="renameSaving"
                  class="bg-accent text-slate-950 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg disabled:opacity-50"
                  aria-label="ذخیره نام"
                >
                  <Check class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="text-secondary hover:bg-surface-active flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg"
                  aria-label="انصراف"
                  @click="cancelRename"
                >
                  <X class="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <!-- Normal mode -->
              <template v-else>
                <div class="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-start focus-visible:outline-none disabled:opacity-50"
                    :disabled="transfer?.inProgress"
                    @click="selectDevice(device.deviceId)"
                  >
                    <div
                      class="bg-surface-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    >
                      <component
                        :is="deviceTypeIcon(device.deviceType)"
                        class="text-accent h-4 w-4"
                        aria-hidden="true"
                      />
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="text-primary truncate text-sm font-semibold">
                        {{ device.deviceName || 'دستگاه پخش' }}
                      </p>
                      <p class="text-secondary mt-0.5 flex items-center gap-1.5 text-[11px]">
                        <span class="bg-accent h-1.5 w-1.5 rounded-full" aria-hidden="true" />
                        <span class="text-accent font-medium">آنلاین</span>
                        <span aria-hidden="true">·</span>
                        <span>{{ deviceTypeLabel(device.deviceType) }}</span>
                        <template v-if="isDevicePlaying(device)">
                          <span aria-hidden="true">·</span>
                          <span class="text-accent font-semibold">در حال پخش</span>
                        </template>
                      </p>
                    </div>
                  </button>

                  <div class="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      class="text-secondary hover:bg-surface-active hover:text-primary flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors"
                      aria-label="تغییر نام دستگاه"
                      title="تغییر نام"
                      @click.stop="startRename(device)"
                    >
                      <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="text-secondary hover:bg-danger-subtle hover:text-danger flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors"
                      aria-label="قطع اتصال دستگاه"
                      title="قطع اتصال"
                      @click.stop="requestRemove(device.deviceId)"
                    >
                      <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <!-- Inline remove confirmation -->
                <div
                  v-if="confirmRemoveId === device.deviceId"
                  class="border-danger/25 bg-danger-subtle mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px]"
                >
                  <span class="text-danger font-medium">اتصال این دستگاه قطع شود؟</span>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      class="text-secondary hover:text-primary cursor-pointer rounded-lg px-2 py-1 font-medium"
                      @click="cancelRemove"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      :disabled="removingDeviceId === device.deviceId"
                      class="bg-danger text-white cursor-pointer rounded-lg px-2.5 py-1 font-bold disabled:opacity-50"
                      @click="confirmRemove(device)"
                    >
                      قطع اتصال
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>

        <div
          v-else-if="!loading"
          class="border-border-subtle bg-surface-2 text-secondary rounded-2xl border py-5 text-center text-xs"
        >
          دستگاه آنلاین دیگری متصل نیست.
        </div>

        <!-- Offline / previously seen devices -->
        <div v-if="offlineDevices.length > 0" class="space-y-2 pt-1">
          <p class="text-tertiary px-1 text-[11px] font-semibold">دستگاه‌های آفلاین قبلی</p>
          <div class="space-y-1.5">
            <div
              v-for="device in offlineDevices"
              :key="device.deviceId"
              class="border-border-subtle bg-surface-2/60 rounded-2xl border px-3 py-2.5"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2.5">
                  <div
                    class="bg-surface-3 text-tertiary flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  >
                    <component
                      :is="deviceTypeIcon(device.deviceType)"
                      class="h-4 w-4"
                      aria-hidden="true"
                    />
                  </div>
                  <div class="min-w-0">
                    <p class="text-secondary truncate text-xs font-semibold">
                      {{ device.deviceName || 'دستگاه' }}
                    </p>
                    <p class="text-tertiary truncate text-[10px]">
                      {{ deviceTypeLabel(device.deviceType) }} · {{ formatLastSeen(device.lastSeenAt) }}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  class="text-tertiary hover:bg-danger-subtle hover:text-danger flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                  aria-label="حذف دستگاه آفلاین"
                  title="حذف دستگاه"
                  @click="requestRemove(device.deviceId)"
                >
                  <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div
                v-if="confirmRemoveId === device.deviceId"
                class="border-danger/25 bg-danger-subtle mt-2 flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px]"
              >
                <span class="text-danger font-medium">حذف شود؟</span>
                <div class="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    class="text-secondary cursor-pointer rounded px-2 py-0.5 font-medium"
                    @click="cancelRemove"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    :disabled="removingDeviceId === device.deviceId"
                    class="bg-danger text-white cursor-pointer rounded px-2 py-0.5 font-bold disabled:opacity-50"
                    @click="confirmRemove(device)"
                  >
                    حذف
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Transfer status -->
      <div
        v-if="transfer?.inProgress"
        role="status"
        aria-live="polite"
        class="border-accent/30 bg-accent-subtle flex items-center gap-2 rounded-xl border px-3 py-2"
      >
        <span class="bg-accent h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
        <span class="text-accent text-xs font-medium">در حال انتقال پخش...</span>
      </div>

      <!-- Transfer error -->
      <div
        v-if="transfer?.error"
        role="alert"
        class="border-danger/30 bg-danger-subtle text-danger flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
      >
        <span>{{ transfer.error }}</span>
      </div>

      <!-- Quick navigation: Manage Devices & Listening Rooms (Jam) -->
      <div v-if="authStore.isAuthenticated" class="grid grid-cols-2 gap-2 pt-1">
        <RouterLink
          to="/settings"
          class="border-border-subtle bg-surface-2 text-secondary hover:bg-surface-active hover:text-primary flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition-colors"
          @click="visible = false"
        >
          <span>مدیریت نشست‌ها</span>
        </RouterLink>
        <RouterLink
          to="/social"
          class="border-accent/25 bg-accent-subtle text-accent hover:opacity-90 flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition-opacity"
          @click="visible = false"
        >
          <span>شنیدن گروهی (Jam)</span>
        </RouterLink>
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
:global(.device-dialog) {
  background:
    radial-gradient(
      ellipse 80% 45% at 50% -10%,
      color-mix(in srgb, var(--accent, #2dd4bf) 12%, transparent),
      transparent 70%
    ),
    color-mix(in srgb, var(--surface-dialog, var(--surface-1, #14151c)) 96%, transparent) !important;
  backdrop-filter: blur(24px);
  box-shadow:
    0 24px 64px -16px rgba(0, 0, 0, 0.72),
    0 0 0 1px color-mix(in srgb, var(--accent, #2dd4bf) 14%, transparent) !important;
}

.device-scroll-area {
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
}

.device-scroll-area::-webkit-scrollbar {
  width: 5px;
}

.device-scroll-area::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.16);
  border-radius: 999px;
}

.device-scroll-area::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.28);
}

@media (prefers-reduced-motion: reduce) {
  .animate-spin,
  .animate-pulse {
    animation: none !important;
  }
}
</style>
