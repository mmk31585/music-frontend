<script setup lang="ts">
import { Monitor, Smartphone, Speaker, Tablet } from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, toRef, watch } from 'vue'

import { useAppToast } from '@/composables/useAppToast'
import { useDeviceStore } from '@/stores'

const visible = defineModel<boolean>('visible', { default: false })

const store = useDeviceStore()
const toast = useAppToast()

const devices = computed(() => store.devices)
const currentDeviceId = computed(() => store.currentDeviceId)
const transfer = toRef(store, 'transfer')
const wsConnected = toRef(store, 'wsConnected')
const wsPolling = toRef(store, 'wsPolling')

// Fetch devices when the dialog opens
watch(
  visible,
  async (isVisible) => {
    if (isVisible) {
      await store.fetchDevices()
    }
  },
)

const deviceTypeIcon = (type: string | undefined) => {
  switch (type) {
    case 'desktop':
      return Monitor
    case 'phone':
      return Smartphone
    case 'speaker':
      return Speaker
    case 'tablet':
      return Tablet
    case 'tv':
      return Monitor
    default:
      return Smartphone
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
  await store.fetchDevices()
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
    toast.success('پخش به دستگاه هدف منتقل شد')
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
    styleClass="w-full md:w-[420px]"
    :pt="{
      root: { class: 'border-white/6! bg-surface-raised! rounded-2xl! shadow-2xl!' },
      header: { class: 'bg-transparent! border-0! pb-2!' },
      content: { class: 'bg-transparent! p-0!' },
      mask: { class: 'surface-card!' },
    }"
  >
    <template #header>
      <div class="flex items-center justify-between px-6 pt-4 pb-2">
        <h3 class="text-lg font-bold text-white">{{ $t('device.picker.title') }}</h3>
        <button
          type="button"
          class="text-white/40 hover:text-white transition"
          @click="closePicker"
          :aria-label="$t('device.picker.close')"
        >
          <span class="h-4 w-4" aria-hidden="true">✕</span>
        </button>
      </div>
    </template>

    <div class="px-6 pb-4">
      <!-- Connection status -->
      <div
        class="flex items-center gap-2 mb-4 px-2 py-2 rounded-lg"
        :class="[
          wsConnected.value
            ? 'bg-surface-low border border-white/6'
            : 'bg-red-500/10 border border-red-500/20',
        ]"
      >
        <span
          class="h-2 w-2 rounded-full"
          :class="wsConnected.value ? 'bg-green-500' : 'bg-red-500'"
          aria-hidden="true"
        />
        <span class="text-xs font-medium">
          {{
            wsConnected.value
              ? $t('device.picker.connected')
              : wsPolling.value
                ? $t('device.picker.polling')
                : $t('device.picker.disconnected')
          }}
        </span>
      </div>

      <!-- Device list -->
      <div
        v-if="devices.length > 0"
        class="space-y-2 max-h-[400px] overflow-y-auto pr-1"
      >
        <div
          v-for="device in devices"
          :key="device.deviceId"
          class="flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition"
          :class="[
            device.isCurrent
              ? 'border-spotify/50 bg-white/5'
              : 'border-white/6 hover:bg-white/3',
            transfer.value?.inProgress && transfer.value?.targetDeviceId === device.deviceId
              ? 'bg-spotify/10 border-spotify'
              : '',
          ]"
          role="button"
          tabindex="0"
          :aria-label="`${device.deviceName}, ${deviceTypeLabel(device.deviceType)}, ${device.online ? $t('device.picker.online') : $t('device.picker.offline')}`"
          @click="selectDevice(device.deviceId)"
          @keydown.enter="selectDevice(device.deviceId)"
          @keydown.space.prevent="selectDevice(device.deviceId)"
        >
          <div class="flex items-center gap-3 flex-1 min-w-0">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 shrink-0"
            >
              <component :is="deviceTypeIcon(device.deviceType)" class="text-spotify/60 h-5 w-5" />
            </div>
            <div class="flex flex-col min-w-0">
              <span class="text-sm font-medium text-white truncate">
                {{ device.deviceName || $t('device.picker.unknown_device') }}
              </span>
              <span class="text-xs text-slate-400 truncate">
                {{ deviceTypeLabel(device.deviceType) }}
              </span>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium"
              :class="
                device.isCurrent
                  ? 'border-spotify/30 bg-spotify/10 text-spotify'
                  : device.online
                    ? 'border-green-500/30 bg-green-500/10 text-green-400'
                    : 'border-red-500/30 bg-red-500/10 text-red-400'
              "
            >
              <span
                v-if="device.isCurrent"
                class="h-2 w-2 rounded-full bg-spotify" aria-hidden="true"
              />
              <span class="text-[10px]">
                {{
                  device.isCurrent
                    ? $t('device.picker.current')
                    : device.online
                      ? $t('device.picker.online')
                      : $t('device.picker.offline')
                }}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-8 text-sm text-slate-400">
        {{ $t('device.picker.no_devices') }}
      </div>

      <!-- Transfer status -->
      <div
        v-if="transfer.value?.inProgress"
        class="mt-4 flex items-center gap-2 px-2 py-2 rounded-lg bg-spotify/10 border border-spotify/30"
      >
        <span class="h-3 w-3 animate-pulse rounded-full bg-spotify" aria-hidden="true" />
        <span class="text-xs text-spotify">{{ $t('device.picker.transferring') }}</span>
      </div>

      <!-- Refresh button -->
      <button
        type="button"
        class="mt-4 w-full flex items-center justify-center gap-2 text-xs font-medium text-spotify hover:text-spotify-hover underline"
        @click="refreshDevices"
      >
        <span class="h-4 w-4" aria-hidden="true">↻</span>
        {{ $t('device.picker.refresh') }}
      </button>
    </div>
  </Dialog>
</template>