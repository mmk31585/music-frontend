<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6">
    <AdminSectionHeader
      eyebrow="کارایی و زیرساخت"
      title="مدیریت کش"
      description="پایش وضعیت اتصال، تعداد کلیدها، حافظه مصرفی و زمان فعالیت سرور Redis و پاک‌سازی کش."
    >
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          :loading="loading"
          aria-label="بروزرسانی وضعیت کش"
          class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11! rounded-xl! px-3.5! motion-reduce:transition-none"
          @click="fetchCacheStatus"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="{ 'animate-spin motion-reduce:animate-none': loading }"
          />
          <span class="hidden sm:inline">بروزرسانی</span>
        </Button>

        <Button
          type="button"
          severity="danger"
          :disabled="flushing || !cacheStatus.connected"
          :loading="flushing"
          class="bg-danger-subtle! text-danger! border-danger/25! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4! motion-reduce:transition-none"
          @click="flushDialogVisible = true"
        >
          <Trash2 aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>پاک‌سازی کامل کش</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <div
      v-if="loadError || (!loading && !cacheStatus.connected)"
      role="alert"
      class="border-warning/25 bg-warning-subtle text-warning mb-6 rounded-2xl border px-4 py-3.5 text-sm sm:px-5 sm:py-4"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <AlertTriangle aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" />
          <div class="min-w-0">
            <p class="font-semibold">
              {{ loadError ? 'خطا در دریافت وضعیت کش از سرور' : 'اتصال به سرور Redis برقرار نیست' }}
            </p>
            <p class="text-warning/85 mt-1 text-xs leading-relaxed">
              {{
                loadError
                  ? 'درخواست وضعیت کش ناموفق بود. لطفاً اتصال سرور را بررسی کنید و دوباره تلاش نمایید.'
                  : 'سرور پاسخ داد اما اتصال فعال به Redis گزارش نشد.'
              }}
            </p>
          </div>
        </div>

        <Button
          type="button"
          severity="warn"
          text
          :loading="loading"
          class="text-warning! hover:bg-warning/15! min-h-11! shrink-0! self-start! rounded-xl! px-3.5! sm:self-center!"
          @click="fetchCacheStatus"
        >
          تلاش مجدد
        </Button>
      </div>
    </div>

    <!-- Real Cache Stats (GET /admin/cache) -->
    <section
      aria-label="شاخص‌های سرور کش"
      class="mb-6 grid gap-3.5 sm:mb-8 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
    >
      <!-- Connection Status Card (matches AdminStatCard visual rhythm) -->
      <div
        class="glass-panel border-border-subtle hover:border-border-hover group relative overflow-hidden rounded-2xl border p-5 transition-colors duration-300 motion-reduce:transition-none"
      >
        <div class="relative flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-tertiary text-xs font-medium">
              وضعیت اتصال <span dir="ltr">Redis</span>
            </p>

            <div class="mt-2 flex items-center gap-2">
              <span
                v-if="loading"
                class="bg-surface-active inline-block h-8 w-20 animate-pulse rounded-lg motion-reduce:animate-none"
              />
              <template v-else>
                <span
                  aria-hidden="true"
                  class="h-2.5 w-2.5 shrink-0 rounded-full"
                  :class="cacheStatus.connected ? 'bg-success' : 'bg-danger'"
                />
                <p
                  class="text-2xl font-bold sm:text-3xl"
                  :class="cacheStatus.connected ? 'text-success' : 'text-danger'"
                >
                  {{ cacheStatus.connected ? 'متصل' : 'قطع' }}
                </p>
              </template>
            </div>

            <p class="text-tertiary mt-2 text-xs leading-relaxed">
              {{ cacheStatus.connected ? 'پاسخ‌گویی سالم سرور کش' : 'در دسترس نیست' }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
            :class="cacheStatus.connected ? 'bg-success-subtle' : 'bg-danger-subtle'"
          >
            <Server
              aria-hidden="true"
              class="h-4 w-4"
              :class="cacheStatus.connected ? 'text-success' : 'text-danger'"
            />
          </div>
        </div>
      </div>

      <AdminStatCard
        label="کلیدهای ذخیره‌شده"
        :value="cacheStatus.key_count"
        hint="تعداد کل کلیدها در پایگاه داده فعال"
        icon="pi pi-key"
        color="purple"
        :loading="loading"
      />

      <AdminStatCard
        label="حافظه مصرفی"
        :value="memoryStat.value"
        :hint="memoryStat.hint"
        icon="pi pi-database"
        color="blue"
        :loading="loading"
      />

      <AdminStatCard
        label="زمان فعالیت"
        :value="uptimeStat.value"
        :hint="uptimeStat.hint"
        icon="pi pi-clock"
        color="emerald"
        :loading="loading"
      />
    </section>

    <!-- Detail Panels -->
    <section class="grid gap-5 sm:gap-6 xl:grid-cols-2">
      <!-- Technical Details -->
      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <div class="border-border-subtle border-b px-4 py-3.5 sm:px-5 sm:py-4">
          <div class="flex items-center gap-3">
            <div class="bg-info-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Database aria-hidden="true" class="text-info h-4 w-4" />
            </div>
            <div>
              <h2 class="text-primary text-base font-semibold">جزئیات فنی سرور</h2>
              <p class="text-tertiary text-xs">
                اطلاعات زنده دریافت‌شده از <span dir="ltr">GET /admin/cache</span>
              </p>
            </div>
          </div>
        </div>

        <div v-if="loading" class="space-y-3.5 p-4 sm:p-5">
          <div
            v-for="i in 5"
            :key="i"
            class="bg-surface-active h-5 w-full animate-pulse rounded-lg motion-reduce:animate-none"
          />
        </div>

        <div v-else class="divide-border-subtle divide-y">
          <div class="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <span class="text-secondary text-sm">وضعیت <span dir="ltr">Redis</span></span>
            <div class="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                class="h-2 w-2 rounded-full"
                :class="cacheStatus.connected ? 'bg-success' : 'bg-danger'"
              />
              <span
                class="text-xs font-semibold"
                :class="cacheStatus.connected ? 'text-success' : 'text-danger'"
              >
                {{ cacheStatus.connected ? 'متصل و آماده' : 'قطع' }}
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <span class="text-secondary text-sm">تعداد کلیدها</span>
            <span class="text-primary text-xs font-medium tabular-nums">
              {{ formatNumberFa(cacheStatus.key_count) }} کلید
            </span>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <span class="text-secondary text-sm">حافظه مصرفی دقیق</span>
            <span class="text-primary text-xs font-medium tabular-nums">
              {{ exactMemoryLabel }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <span class="text-secondary text-sm">مدت زمان فعالیت</span>
            <span class="text-primary text-xs font-medium tabular-nums">
              {{ exactUptimeLabel }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <span class="text-secondary text-sm">آخرین بروزرسانی</span>
            <span class="text-tertiary text-xs tabular-nums">
              {{ lastUpdatedLabel }}
            </span>
          </div>
        </div>
      </div>

      <!-- Cache Actions -->
      <div class="glass-panel border-border-subtle flex flex-col overflow-hidden rounded-2xl border">
        <div class="border-border-subtle border-b px-4 py-3.5 sm:px-5 sm:py-4">
          <div class="flex items-center gap-3">
            <div class="bg-warning-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Zap aria-hidden="true" class="text-warning h-4 w-4" />
            </div>
            <div>
              <h2 class="text-primary text-base font-semibold">عملیات مدیریت کش</h2>
              <p class="text-tertiary text-xs">اجرای دستورات پشتیبانی‌شده توسط سرویس کش سرور</p>
            </div>
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between gap-5 p-4 sm:p-5">
          <div class="border-border-subtle bg-surface-1/50 rounded-xl border p-4">
            <h3 class="text-primary text-sm font-semibold">پاک‌سازی کامل پایگاه داده Redis</h3>
            <p class="text-secondary mt-1.5 text-xs leading-relaxed">
              با اجرای این عملیات (<span dir="ltr">FLUSHDB</span>)، تمام کلیدهای ذخیره‌شده در پایگاه داده فعلی کش حذف می‌شوند. این کار ممکن است باعث افزایش موقت بار روی پایگاه داده یا خروج نشست‌های وابسته به کش شود.
            </p>

            <div class="mt-4 flex flex-wrap gap-2.5">
              <Button
                type="button"
                severity="secondary"
                outlined
                :loading="loading"
                class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
                @click="fetchCacheStatus"
              >
                <RefreshCw
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0"
                  :class="{ 'animate-spin motion-reduce:animate-none': loading }"
                />
                <span>بروزرسانی وضعیت</span>
              </Button>

              <Button
                type="button"
                severity="danger"
                :disabled="flushing || !cacheStatus.connected"
                :loading="flushing"
                class="bg-danger-subtle! text-danger! border-danger/25! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4! motion-reduce:transition-none"
                @click="flushDialogVisible = true"
              >
                <Trash2 aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>پاک‌سازی کامل کش</span>
              </Button>
            </div>
          </div>

          <div class="border-border-subtle bg-surface-hover/50 flex items-start gap-2.5 rounded-xl border p-3.5">
            <Info aria-hidden="true" class="text-info mt-0.5 h-4 w-4 shrink-0" />
            <p class="text-secondary text-xs leading-relaxed">
              امکانات تفکیک گروه‌های کش، نرخ موفقیت (<span dir="ltr">Hit/Miss</span>) و پیش‌گرمایش خودکار کش هنوز توسط سرویس بک‌اند ارائه نشده‌اند.
            </p>
          </div>
        </div>
      </div>
    </section>

    <AdminDeleteConfirm
      v-model:visible="flushDialogVisible"
      cancel-label="انصراف"
      confirm-label="تأیید و پاک‌سازی"
      :deleting="flushing"
      title="تأیید پاک‌سازی کامل کش"
      description="آیا از حذف تمام کلیدهای کش Redis اطمینان دارید؟ این عملیات قابل بازگشت نیست و ممکن است موقتاً باعث کاهش سرعت پاسخ‌گویی یا بازنشانی برخی داده‌های موقت شود."
      @confirm="confirmFlushRedis"
    />
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle, Database, Info, RefreshCw, Server, Trash2, Zap } from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import { client } from '@/composables/useRequest'
import { toPersianDigits } from '@/utils/persian'

interface CacheStatusResponse {
  connected: boolean
  key_count: number
  memory_bytes: number
  uptime_seconds: number
}

const loading = ref(false)
const flushing = ref(false)
const loadError = ref(false)
const flushDialogVisible = ref(false)
const lastUpdatedAt = ref<Date | null>(null)

const toast = useToast()

const cacheStatus = ref<CacheStatusResponse>({
  connected: false,
  key_count: 0,
  memory_bytes: 0,
  uptime_seconds: 0,
})

const memoryStat = computed(() => {
  const bytes = Math.max(0, cacheStatus.value.memory_bytes)
  if (bytes >= 1073741824) {
    return {
      hint: 'گیگابایت حافظه مصرفی',
      value: Number((bytes / 1073741824).toFixed(1)),
    }
  }
  if (bytes >= 1048576) {
    return {
      hint: 'مگابایت حافظه مصرفی',
      value: Number((bytes / 1048576).toFixed(1)),
    }
  }
  if (bytes >= 1024) {
    return {
      hint: 'کیلوبایت حافظه مصرفی',
      value: Math.round(bytes / 1024),
    }
  }
  return {
    hint: 'بایت حافظه مصرفی',
    value: bytes,
  }
})

const exactMemoryLabel = computed(() => {
  const bytes = Math.max(0, cacheStatus.value.memory_bytes)
  if (bytes >= 1048576) {
    return `${toPersianDigits((bytes / 1048576).toFixed(2))} مگابایت (${formatNumberFa(bytes)} بایت)`
  }
  if (bytes >= 1024) {
    return `${toPersianDigits((bytes / 1024).toFixed(1))} کیلوبایت (${formatNumberFa(bytes)} بایت)`
  }
  return `${formatNumberFa(bytes)} بایت`
})

const exactUptimeLabel = computed(() => {
  const totalSeconds = Math.max(0, Math.floor(cacheStatus.value.uptime_seconds))
  if (totalSeconds === 0) return cacheStatus.value.connected ? 'کمتر از ۱ ثانیه' : '—'

  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${formatNumberFa(days)} روز`)
  if (hours > 0) parts.push(`${toPersianDigits(hours)} ساعت`)
  if (minutes > 0) parts.push(`${toPersianDigits(minutes)} دقیقه`)
  if (parts.length === 0 && seconds > 0) parts.push(`${toPersianDigits(seconds)} ثانیه`)

  return parts.join(' و ')
})

const uptimeStat = computed(() => {
  const totalSeconds = Math.max(0, Math.floor(cacheStatus.value.uptime_seconds))
  if (totalSeconds >= 86400) {
    return {
      hint: `روز (${exactUptimeLabel.value})`,
      value: Math.floor(totalSeconds / 86400),
    }
  }
  if (totalSeconds >= 3600) {
    return {
      hint: `ساعت (${exactUptimeLabel.value})`,
      value: Math.floor(totalSeconds / 3600),
    }
  }
  if (totalSeconds >= 60) {
    return {
      hint: `دقیقه (${exactUptimeLabel.value})`,
      value: Math.floor(totalSeconds / 60),
    }
  }
  return {
    hint: totalSeconds > 0 ? 'ثانیه از آخرین راه‌اندازی' : 'بدون داده فعالیت',
    value: totalSeconds,
  }
})

const lastUpdatedLabel = computed(() => {
  if (!lastUpdatedAt.value) return '—'
  return lastUpdatedAt.value.toLocaleTimeString('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

async function confirmFlushRedis(): Promise<void> {
  flushing.value = true
  try {
    await client.post('/admin/cache/flush')
    flushDialogVisible.value = false
    toast.add({
      detail: 'تمام کلیدهای پایگاه داده فعلی Redis پاک‌سازی شدند.',
      life: 3500,
      severity: 'success',
      summary: 'کش با موفقیت پاک‌سازی شد',
    })
    await fetchCacheStatus()
  } catch {
    toast.add({
      detail: 'اجرای عملیات پاک‌سازی کش با خطا مواجه شد.',
      life: 4000,
      severity: 'error',
      summary: 'خطا در پاک‌سازی کش',
    })
  } finally {
    flushing.value = false
  }
}

async function fetchCacheStatus(): Promise<void> {
  loading.value = true
  loadError.value = false
  try {
    const res = await client.get<CacheStatusResponse | { data?: CacheStatusResponse }>(
      '/admin/cache',
    )
    const body = res.data
    const payload =
      body && typeof body === 'object' && 'data' in body && body.data
        ? body.data
        : (body as CacheStatusResponse)

    cacheStatus.value = {
      connected: Boolean(payload?.connected),
      key_count: Number(payload?.key_count ?? 0),
      memory_bytes: Number(payload?.memory_bytes ?? 0),
      uptime_seconds: Number(payload?.uptime_seconds ?? 0),
    }
    lastUpdatedAt.value = new Date()
  } catch {
    loadError.value = true
    cacheStatus.value = {
      connected: false,
      key_count: 0,
      memory_bytes: 0,
      uptime_seconds: 0,
    }
    toast.add({
      detail: 'دریافت وضعیت کش از سرور انجام نشد.',
      life: 4500,
      severity: 'warn',
      summary: 'سرور کش در دسترس نیست',
    })
  } finally {
    loading.value = false
  }
}

function formatNumberFa(value: number): string {
  return toPersianDigits(value.toLocaleString('en-US').replace(/,/g, '٬'))
}

onMounted(() => {
  void fetchCacheStatus()
})
</script>
