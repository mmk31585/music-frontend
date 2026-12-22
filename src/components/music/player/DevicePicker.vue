<script setup lang="ts">
import {
  Laptop,
  Monitor,
  RefreshCw,
  Smartphone,
  Speaker,
  Tablet,
  Trash2,
  Tv,
  Wifi,
  WifiOff,
  X,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, ref, toRef, watch } from 'vue'

import { useAppToast } from '@/composables/useAppToast'
import { useDeviceStore, useUserAuthStore } from '@/stores'

const visible = defineModel<boolean>('visible', { default: false })

const store = useDeviceStore()
const authStore = useUserAuthStore()
const toast = useAppToast()

const devices = computed(() => store.devices)
const currentDeviceId = computed(() => store.currentDeviceId)
const transfer = toRef(store, 'transfer')
const wsConnected = toRef(store, 'wsConnected')
const wsPolling = toRef(store, 'wsPolling')

const loading = ref(false)
const revokingId = ref<null | string>(null)

const currentDevice = computed(() => devices.value.find((d) => d.isCurrent) ?? null)
const otherDevices = computed(() => devices.value.filter((d) => !d.isCurrent))

watch(visible, async (isVisible) => {
  if (!isVisible) return
  await loadDevices()
})

function detectCurrentDeviceMeta(): {
  deviceId: string
  deviceName: string
  deviceType: 'desktop' | 'phone' | 'tablet'
} {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  const isMobile = /Android|iPhone|iPod/i.test(ua)
  const isTablet = /iPad|Tablet/i.test(ua)
  const deviceType = isTablet ? 'tablet' : isMobile ? 'phone' : 'desktop'
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
      ? 'Chrome'
      : /Firefox/i.test(ua)
        ? 'Firefox'
        : /Safari/i.test(ua)
          ? 'Safari'
          : 'مرورگر'
  const deviceId =
    authStore.deviceId ||
    currentDeviceId.value ||
    `web-${Math.random().toString(36).slice(2, 10)}`
  return {
    deviceId,
    deviceName: `${browser} (${deviceTypeLabel(deviceType)})`,
    deviceType,
  }
}

async function loadDevices() {
  if (!authStore.isAuthenticated) return
  loading.value = true
  try {
    await store.fetchDevices()
    if (!devices.value.some((d) => d.isCurrent)) {
      const meta = detectCurrentDeviceMeta()
      await store.registerDevice(meta.deviceId, meta.deviceName, meta.deviceType)
    }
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
      return 'گوشی'
    case 'speaker':
      return 'اسپیکر'
    case 'tablet':
      return 'تبلت'
    case 'tv':
      return 'تلویزیون'
    default:
      return 'دستگاه'
  }
}

function closePicker() {
  visible.value = false
}

async function refreshDevices() {
  await loadDevices()
}

async function removeDevice(deviceId: string, name: null | string) {
  if (revokingId.value) return
  revokingId.value = deviceId
  try {
    await store.revokeDevice(deviceId)
    toast.success(`دستگاه «${name || 'ناشناس'}» حذف شد`)
  } catch {
    toast.error('حذف دستگاه با خطا مواجه شد')
  } finally {
    revokingId.value = null
  }
}

async function selectDevice(deviceId: string) {
  if (transfer.value?.inProgress) return
  if (deviceId === currentDeviceId.value) {
    visible.value = false
    return
  }

  try {
    await store.transferPlayback(deviceId)
    visible.value = false
    toast.success('پخش به دستگاه انتخاب‌شده منتقل شد')
  } catch {
    toast.error(transfer.value?.error || 'خطا در انتقال پخش')
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="false"
    :draggable="false"
    styleClass="w-full max-w-[440px]"
    :pt="{
      root: { class: 'device-dialog rounded-3xl! border! border-border-default! shadow-2xl!' },
      header: { class: 'bg-transparent! border-0! p-0!' },
      content: { class: 'bg-transparent! p-0!' },
      mask: { class: 'bg-black/50! backdrop-blur-md!' },
    }"
  >
    <template #header>
      <div
        dir="rtl"
        class="border-border-subtle flex w-full items-center justify-between border-b px-5 pt-4 pb-3.5"
      >
        <div class="flex items-center gap-2.5">
          <span
            class="bg-accent-subtle text-accent flex h-8 w-8 items-center justify-center rounded-xl"
          >
            <Speaker class="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 class="text-primary text-sm font-bold">اتصال به دستگاه</h3>
            <p class="text-tertiary text-[11px]">دستگاه‌های واردشده به صورت خودکار شناسایی می‌شوند</p>
          </div>
        </div>

        <button
          type="button"
          class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
          aria-label="بستن"
          @click="closePicker"
        >
          <X class="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </template>

    <div dir="rtl" class="space-y-4 px-5 py-4">
      <!-- Connection status -->
      <div class="flex items-center justify-between gap-2">
        <div
          class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium"
          :class="
            wsConnected
              ? 'border-accent/30 bg-accent-subtle text-accent'
              : wsPolling
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                : 'border-border-default bg-surface-2 text-secondary'
          "
        >
          <Wifi v-if="wsConnected || wsPolling" class="h-3 w-3" aria-hidden="true" />
          <WifiOff v-else class="h-3 w-3" aria-hidden="true" />
          <span>
            {{
              wsConnected
                ? 'همگام‌سازی زنده فعال'
                : wsPolling
                  ? 'در حال بررسی اتصال...'
                  : 'حالت آفلاین / بدون همگام‌سازی'
            }}
          </span>
        </div>
      </div>

      <!-- Guest notice -->
      <div
        v-if="!authStore.isAuthenticated"
        class="border-border-default bg-surface-2 text-secondary rounded-2xl border p-5 text-center text-xs leading-6"
      >
        برای مشاهده و انتقال پخش بین دستگاه‌های خود، ابتدا وارد حساب کاربری شوید.
      </div>

      <template v-else>
        <!-- Current device card -->
        <div
          v-if="currentDevice"
          class="border-accent/40 bg-accent-subtle flex items-center justify-between gap-3 rounded-2xl border p-3.5"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="bg-accent/20 text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <component
                :is="deviceTypeIcon(currentDevice.deviceType)"
                class="h-5 w-5"
                aria-hidden="true"
              />
            </div>
            <div class="min-w-0">
              <p class="text-primary truncate text-sm font-semibold">
                {{ currentDevice.deviceName || 'همین دستگاه' }}
              </p>
              <p class="text-accent text-[11px]">
                در حال پخش روی این دستگاه · {{ deviceTypeLabel(currentDevice.deviceType) }}
              </p>
            </div>
          </div>

          <span
            class="bg-accent/20 text-accent inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold"
          >
            <span class="bg-accent h-1.5 w-1.5 rounded-full" aria-hidden="true" />
            فعال
          </span>
        </div>

        <div
          v-else-if="!loading"
          class="border-border-subtle bg-surface-2 text-tertiary rounded-2xl border py-4 text-center text-xs"
        >
          در حال شناسایی خودکار این دستگاه...
        </div>

        <!-- Other devices -->
        <div v-if="otherDevices.length > 0" class="max-h-64 space-y-2 overflow-y-auto pe-1">
          <div
            v-for="device in otherDevices"
            :key="device.deviceId"
            class="group border-border-subtle bg-surface-2 hover:bg-surface-active flex items-center justify-between gap-2 rounded-2xl border p-2.5 transition-colors"
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-start focus-visible:outline-none"
              :disabled="transfer?.inProgress"
              @click="selectDevice(device.deviceId)"
            >
              <div class="bg-surface-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <component
                  :is="deviceTypeIcon(device.deviceType)"
                  class="h-4 w-4"
                  :class="device.online ? 'text-accent' : 'text-tertiary'"
                  aria-hidden="true"
                />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-medium">
                  {{ device.deviceName || 'دستگاه ناشناس' }}
                </p>
                <p class="text-tertiary truncate text-[11px]">
                  {{ deviceTypeLabel(device.deviceType) }} ·
                  {{ device.online ? 'آنلاین — برای انتقال کلیک کنید' : 'آفلاین' }}
                </p>
              </div>
            </button>

            <div class="flex shrink-0 items-center gap-1.5">
              <span
                class="h-2 w-2 rounded-full"
                :class="device.online ? 'bg-accent' : 'bg-surface-active'"
                :title="device.online ? 'آنلاین' : 'آفلاین'"
              />
              <button
                type="button"
                class="text-tertiary hover:bg-danger-subtle hover:text-danger-hover flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-red-400/60 focus-visible:outline-none disabled:opacity-40"
                :disabled="revokingId === device.deviceId"
                :aria-label="`حذف ${device.deviceName || 'دستگاه'}`"
                title="حذف دستگاه"
                @click.stop="removeDevice(device.deviceId, device.deviceName)"
              >
                <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          v-else-if="!loading"
          class="border-border-subtle bg-surface-2 text-tertiary rounded-2xl border py-5 text-center text-xs"
        >
          دستگاه دیگری آنلاین نیست. با ورود به حساب کاربری در گوشی یا مرورگر دیگر، به‌صورت خودکار اینجا نمایش داده می‌شود.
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
        <span class="text-accent text-xs">در حال انتقال پخش...</span>
      </div>

      <!-- Transfer error -->
      <div
        v-if="transfer?.error"
        role="alert"
        class="border-danger/30 bg-danger-subtle text-danger flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
      >
        <span>{{ transfer.error }}</span>
      </div>

      <!-- Refresh button -->
      <button
        v-if="authStore.isAuthenticated"
        type="button"
        :disabled="loading"
        class="border-border-default bg-surface-2 text-accent hover:bg-surface-active focus-visible:ring-accent/60 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
        @click="refreshDevices"
      >
        <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': loading }" aria-hidden="true" />
        <span>{{ loading ? 'در حال به‌روزرسانی...' : 'به‌روزرسانی فهرست دستگاه‌ها' }}</span>
      </button>

      <!-- Quick navigation: Manage Devices & Listening Rooms (Jam) -->
      <div v-if="authStore.isAuthenticated" class="grid grid-cols-2 gap-2 pt-1">
        <RouterLink
          to="/settings"
          class="border-border-subtle bg-surface-2 text-secondary hover:bg-surface-active hover:text-primary flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition-colors"
          @click="visible = false"
        >
          <span>مدیریت دستگاه‌ها</span>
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
  background: color-mix(in srgb, var(--surface-dialog, var(--surface-1, #14151c)) 94%, transparent) !important;
  backdrop-filter: blur(20px);
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
}
</style>
