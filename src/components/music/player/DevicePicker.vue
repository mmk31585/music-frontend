<script setup lang="ts">
import {
  Check,
  Laptop,
  Monitor,
  Plus,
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
import { useAuthApi } from '@/services/api/auth'
import { useDeviceStore, useUserAuthStore } from '@/stores'

const visible = defineModel<boolean>('visible', { default: false })

const store = useDeviceStore()
const authStore = useUserAuthStore()
const authApi = useAuthApi()
const toast = useAppToast()

const devices = computed(() => store.devices)
const currentDeviceId = computed(() => store.currentDeviceId)
const transfer = toRef(store, 'transfer')
const wsConnected = toRef(store, 'wsConnected')
const wsPolling = toRef(store, 'wsPolling')

const loading = ref(false)
const revokingId = ref<null | string>(null)
const showAddForm = ref(false)
const adding = ref(false)
const newDeviceName = ref('')
const newDeviceType = ref<'desktop' | 'phone' | 'speaker' | 'tablet' | 'tv'>('speaker')

const currentDevice = computed(() => devices.value.find((d) => d.isCurrent) ?? null)
const otherDevices = computed(() => devices.value.filter((d) => !d.isCurrent))

const deviceTypes: Array<{ label: string; value: 'desktop' | 'phone' | 'speaker' | 'tablet' | 'tv' }> = [
  { label: 'اسپیکر', value: 'speaker' },
  { label: 'دسکتاپ', value: 'desktop' },
  { label: 'گوشی', value: 'phone' },
  { label: 'تبلت', value: 'tablet' },
  { label: 'تلویزیون', value: 'tv' },
]

watch(visible, async (isVisible) => {
  if (!isVisible) {
    showAddForm.value = false
    return
  }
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

async function addCustomDevice() {
  const name = newDeviceName.value.trim()
  if (!name || adding.value || !authStore.isAuthenticated) return
  adding.value = true
  try {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    await authApi.registerDevice({
      deviceId: id,
      deviceName: name,
      deviceType: newDeviceType.value,
    })
    await store.fetchDevices()
    newDeviceName.value = ''
    showAddForm.value = false
    toast.success('دستگاه جدید اضافه شد')
  } catch {
    toast.error('افزودن دستگاه ناموفق بود')
  } finally {
    adding.value = false
  }
}

function closePicker() {
  visible.value = false
}

async function refreshDevices() {
  await loadDevices()
}

async function registerThisDevice() {
  if (!authStore.isAuthenticated || adding.value) return
  adding.value = true
  try {
    const meta = detectCurrentDeviceMeta()
    await store.registerDevice(meta.deviceId, meta.deviceName, meta.deviceType)
    toast.success('این دستگاه با موفقیت ثبت شد')
  } catch {
    toast.error('ثبت دستگاه با خطا مواجه شد')
  } finally {
    adding.value = false
  }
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
            <p class="text-tertiary text-[11px]">انتخاب، افزودن یا مدیریت دستگاه‌های پخش</p>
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
      <!-- Connection status + quick add toggle -->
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

        <button
          v-if="authStore.isAuthenticated"
          type="button"
          class="border-border-default bg-surface-2 text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          @click="showAddForm = !showAddForm"
        >
          <Plus class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ showAddForm ? 'انصراف' : 'افزودن دستگاه' }}</span>
        </button>
      </div>

      <!-- Inline add device form -->
      <Transition name="fade-slide">
        <form
          v-if="showAddForm && authStore.isAuthenticated"
          class="border-border-default bg-surface-2 space-y-3 rounded-2xl border p-3.5"
          @submit.prevent="addCustomDevice"
        >
          <div class="space-y-1.5">
            <label for="new-device-name" class="text-secondary block text-[11px] font-medium">
              نام دستگاه
            </label>
            <input
              id="new-device-name"
              v-model="newDeviceName"
              type="text"
              maxlength="60"
              placeholder="مثلاً اسپیکر اتاق یا مک‌بوک"
              class="border-border-default bg-surface-1 text-primary placeholder:text-tertiary focus:border-accent w-full rounded-xl border px-3 py-2 text-xs focus:outline-none"
            />
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="dt in deviceTypes"
              :key="dt.value"
              type="button"
              class="cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
              :class="
                newDeviceType === dt.value
                  ? 'border-accent/50 bg-accent-subtle text-accent'
                  : 'border-border-default bg-surface-1 text-secondary hover:text-primary'
              "
              @click="newDeviceType = dt.value"
            >
              {{ dt.label }}
            </button>
          </div>

          <button
            type="submit"
            :disabled="!newDeviceName.trim() || adding"
            class="bg-accent text-accent-text hover:bg-accent-hover flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{ adding ? 'در حال ثبت...' : 'ثبت دستگاه' }}</span>
          </button>
        </form>
      </Transition>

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

        <button
          v-else-if="!loading"
          type="button"
          :disabled="adding"
          class="border-accent/40 bg-accent-subtle text-accent hover:bg-accent/15 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed py-3 text-xs font-medium transition-colors disabled:opacity-50"
          @click="registerThisDevice"
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          <span>{{ adding ? 'در حال ثبت...' : 'افزودن این دستگاه به فهرست پخش' }}</span>
        </button>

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
          دستگاه دیگری متصل نیست — از «افزودن دستگاه» می‌توانید دستگاه جدیدی ثبت کنید.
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
