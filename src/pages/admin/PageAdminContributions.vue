<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="محتوای ارسالی کاربران"
      title="مشارکت‌ها"
      description="بررسی، تأیید، رد و اعمال مشارکت‌های کاربران در اطلاعات آهنگ‌ها، آلبوم‌ها و هنرمندان."
    >
      <template #actions>
        <span
          class="bg-warning-subtle text-warning border-warning/25 inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tabular-nums"
        >
          {{ toPersianDigits(pendingTotal) }} در انتظار
        </span>
        <Button
          :loading="loading"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! rounded-xl! border! px-4! text-sm!"
          aria-label="بروزرسانی فهرست مشارکت‌ها"
          @click="refreshAll"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="loading ? 'animate-spin motion-reduce:animate-none' : ''"
          />
          <span class="hidden sm:inline">{{ loading ? 'در حال بروزرسانی…' : 'بروزرسانی' }}</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <!-- Summary Stats -->
    <section
      aria-label="آمار مشارکت‌ها"
      class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
    >
      <AdminStatCard
        color="amber"
        icon="pi pi-inbox"
        label="در انتظار بررسی"
        :loading="loading"
        :value="pendingTotal"
      />
      <AdminStatCard
        color="emerald"
        icon="pi pi-check-circle"
        label="تأیید‌شده"
        :loading="loading"
        :value="approvedTotal"
      />
      <AdminStatCard
        color="purple"
        icon="pi pi-times-circle"
        label="رد‌شده"
        :loading="loading"
        :value="rejectedTotal"
      />
    </section>

    <!-- Tabs -->
    <div
      role="tablist"
      aria-label="وضعیت مشارکت‌ها"
      class="glass-panel border-border-subtle mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border p-1.5"
    >
      <button
        v-for="tab in tabs"
        :key="tab.key"
        role="tab"
        type="button"
        :aria-selected="activeTab === tab.key"
        class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="
          activeTab === tab.key
            ? 'bg-accent-subtle text-accent border border-accent/25 font-semibold'
            : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
        "
        @click="activeTab = tab.key"
      >
        <i aria-hidden="true" :class="tab.icon" class="text-xs" />
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.badge > 0"
          class="bg-surface-active text-primary rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
        >
          {{ toPersianDigits(tab.badge) }}
        </span>
      </button>
    </div>

    <!-- Search & Type Filter -->
    <div
      class="glass-panel border-border-subtle mb-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
    >
      <div class="relative flex-1">
        <Search
          aria-hidden="true"
          class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3.5 h-4 w-4 -translate-y-1/2"
        />
        <InputText
          v-model="searchQuery"
          placeholder="جستجو بر اساس خلاصه یا نام کاربری مشارکت‌کننده…"
          aria-label="جستجوی مشارکت‌ها"
          class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! focus:border-accent/50! min-h-11! w-full! rounded-xl! border! ps-10! pe-4! text-sm!"
          @input="onSearchInput"
        />
      </div>

      <select
        v-model="typeFilter"
        aria-label="فیلتر نوع مشارکت"
        class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none sm:w-52"
        @change="onFilterChange"
      >
        <option value="" class="bg-surface-2 text-primary">همه نوع‌های مشارکت</option>
        <option
          v-for="opt in contributionTypeOptions"
          :key="opt.value"
          :value="opt.value"
          class="bg-surface-2 text-primary"
        >
          {{ opt.label }}
        </option>
      </select>
    </div>

    <!-- === TAB: PENDING === -->
    <section v-show="activeTab === 'pending'" class="space-y-3">
      <div v-if="loading" class="space-y-3">
        <div
          v-for="i in 5"
          :key="i"
          class="glass-panel border-border-subtle h-28 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="pendingItems.length === 0"
        icon="pi pi-check-circle"
        title="مشارکتی در انتظار بررسی نیست"
        description="تمام مشارکت‌های ثبت‌شده بررسی شده‌اند."
      />

      <template v-else>
        <article
          v-for="c in pendingItems"
          :key="c.id"
          class="glass-panel border-border-subtle hover:border-border-hover rounded-2xl border p-4 transition-colors motion-reduce:transition-none sm:p-5"
        >
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0 flex-1 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  :class="contributionTypeClass(c.contribution_type)"
                >
                  {{ contributionTypeLabel(c.contribution_type) }}
                </span>
                <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                  {{ targetLabel(c.target_type) }}
                </span>
                <router-link
                  :to="targetRoute(c)"
                  class="text-info hover:text-info-hover font-mono text-[11px] underline-offset-2 hover:underline"
                  dir="ltr"
                >
                  #{{ shortId(c.target_id) }}
                </router-link>
                <span
                  v-if="c.status === 'needs_review'"
                  class="bg-warning-subtle text-warning rounded-full px-2 py-0.5 text-[10px] font-semibold"
                >
                  نیازمند بازبینی
                </span>
              </div>

              <p class="text-primary/90 line-clamp-2 text-sm leading-relaxed">
                {{ c.summary || `مشارکت ${contributionTypeLabel(c.contribution_type)}` }}
              </p>

              <p class="text-tertiary text-xs">
                توسط
                <span class="text-secondary font-medium">
                  {{ c.contributor_username || `#${shortId(c.contributor_id)}` }}
                </span>
                <span class="mx-1.5">·</span>
                {{ timeAgo(c.created_at) }}
                <template v-if="c.ai_verdict">
                  <span class="mx-1.5">·</span>
                  ارزیابی هوش مصنوعی:
                  <span :class="aiVerdictClass(c.ai_verdict)" class="font-semibold">
                    {{ aiVerdictLabel(c.ai_verdict) }}
                  </span>
                  <span v-if="c.ai_confidence != null" class="tabular-nums">
                    ({{ toPersianDigits(Math.round(c.ai_confidence * 100)) }}٪)
                  </span>
                </template>
              </p>
            </div>

            <div class="flex shrink-0 items-center justify-end gap-2">
              <button
                type="button"
                title="مشاهده جزئیات"
                :aria-label="`مشاهده جزئیات مشارکت ${shortId(c.id)}`"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                @click="viewDetails(c)"
              >
                <Eye aria-hidden="true" class="h-4 w-4" />
              </button>
              <button
                v-if="reviewingId !== c.id"
                type="button"
                title="بررسی و تصمیم‌گیری"
                :aria-label="`بررسی مشارکت ${shortId(c.id)}`"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-accent-subtle hover:text-accent hover:border-accent/25 flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                @click="startReview(c.id)"
              >
                <CheckCircle aria-hidden="true" class="h-4 w-4" />
                <span>بررسی</span>
              </button>
            </div>
          </div>

          <!-- Inline review form -->
          <div
            v-if="reviewingId === c.id"
            class="border-border-subtle mt-3 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center"
          >
            <InputText
              v-model="reviewNote"
              placeholder="یادداشت ناظر (اختیاری)…"
              class="border-border-default! bg-surface-1/80! text-primary! placeholder:text-tertiary! min-h-11! flex-1! rounded-xl! border! px-3.5! text-xs!"
              @keyup.esc="reviewingId = null"
            />
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                :disabled="reviewBusy"
                class="bg-success-subtle text-success border-success/25 hover:bg-success/20 min-h-11 rounded-xl border px-4 text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none"
                @click="doReview(c.id, 'approve')"
              >
                تأیید
              </button>
              <button
                type="button"
                :disabled="reviewBusy"
                class="bg-danger-subtle text-danger border-danger/25 hover:bg-danger/20 min-h-11 rounded-xl border px-4 text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none"
                @click="doReview(c.id, 'reject')"
              >
                رد
              </button>
              <button
                type="button"
                class="text-tertiary hover:text-primary min-h-11 rounded-xl px-3 text-xs font-medium"
                @click="reviewingId = null"
              >
                انصراف
              </button>
            </div>
          </div>
        </article>

        <div v-if="pendingTotal > pendingItems.length" class="flex justify-center pt-2">
          <Button
            label="بارگذاری موارد بیشتر"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-6! text-xs!"
            @click="loadMorePending"
          />
        </div>
      </template>
    </section>

    <!-- === TAB: APPROVED === -->
    <section v-show="activeTab === 'approved'" class="space-y-3">
      <div v-if="loading" class="space-y-3">
        <div
          v-for="i in 3"
          :key="i"
          class="glass-panel border-border-subtle h-24 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="approvedItems.length === 0"
        icon="pi pi-check"
        title="مشارکت تأیید‌شده‌ای وجود ندارد"
        description="مشارکت‌های تأیید‌شده در این بخش نمایش داده می‌شوند."
      />

      <div v-else class="space-y-3">
        <article
          v-for="c in approvedItems"
          :key="c.id"
          class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-5"
        >
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0 flex-1 space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="bg-success-subtle text-success rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                  تأیید‌شده
                </span>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  :class="contributionTypeClass(c.contribution_type)"
                >
                  {{ contributionTypeLabel(c.contribution_type) }}
                </span>
                <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                  {{ targetLabel(c.target_type) }}
                </span>
                <router-link
                  :to="targetRoute(c)"
                  class="text-info hover:text-info-hover font-mono text-[11px] hover:underline"
                  dir="ltr"
                >
                  #{{ shortId(c.target_id) }}
                </router-link>
              </div>
              <p v-if="c.summary" class="text-secondary line-clamp-1 text-xs">{{ c.summary }}</p>
              <p class="text-tertiary text-xs">
                توسط {{ c.contributor_username || `#${shortId(c.contributor_id)}` }}
                <span class="mx-1.5">·</span>
                {{ timeAgo(c.created_at) }}
              </p>
            </div>

            <div class="flex shrink-0 items-center justify-end gap-2">
              <span
                v-if="c.applied_at"
                class="bg-info-subtle text-info inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
              >
                <Check aria-hidden="true" class="h-3.5 w-3.5" />
                اعمال‌شده
              </span>
              <Button
                v-else
                label="اعمال روی هدف"
                :loading="applyingId === c.id"
                class="bg-accent-subtle! text-accent! border-accent/30! hover:bg-accent/20! min-h-11! rounded-xl! border! px-4! text-xs! font-semibold!"
                @click="doApply(c.id)"
              />
              <button
                type="button"
                title="مشاهده جزئیات"
                :aria-label="`مشاهده جزئیات مشارکت ${shortId(c.id)}`"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 items-center justify-center rounded-xl border transition-colors motion-reduce:transition-none"
                @click="viewDetails(c)"
              >
                <Eye aria-hidden="true" class="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- === TAB: REJECTED === -->
    <section v-show="activeTab === 'rejected'" class="space-y-3">
      <div v-if="loading" class="space-y-3">
        <div
          v-for="i in 3"
          :key="i"
          class="glass-panel border-border-subtle h-20 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="rejectedItems.length === 0"
        icon="pi pi-times"
        title="مشارکت رد‌شده‌ای وجود ندارد"
        description="مشارکت‌های رد‌شده در این بخش نمایش داده می‌شوند."
      />

      <div v-else class="space-y-3">
        <article
          v-for="c in rejectedItems"
          :key="c.id"
          class="glass-panel border-border-subtle flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="bg-danger-subtle text-danger rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                رد‌شده
              </span>
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="contributionTypeClass(c.contribution_type)"
              >
                {{ contributionTypeLabel(c.contribution_type) }}
              </span>
              <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                {{ targetLabel(c.target_type) }}
              </span>
            </div>
            <p v-if="c.summary" class="text-secondary line-clamp-1 text-xs">{{ c.summary }}</p>
            <p class="text-tertiary text-xs">
              توسط {{ c.contributor_username || `#${shortId(c.contributor_id)}` }}
              <span class="mx-1.5">·</span>
              {{ timeAgo(c.created_at) }}
              <span v-if="c.moderator_note">
                <span class="mx-1.5">·</span>
                یادداشت: <span class="text-secondary">{{ c.moderator_note }}</span>
              </span>
            </p>
          </div>

          <button
            type="button"
            title="مشاهده جزئیات"
            :aria-label="`مشاهده جزئیات مشارکت ${shortId(c.id)}`"
            class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-xl border transition-colors sm:self-center motion-reduce:transition-none"
            @click="viewDetails(c)"
          >
            <Eye aria-hidden="true" class="h-4 w-4" />
          </button>
        </article>
      </div>
    </section>

    <!-- Detail Dialog -->
    <Dialog
      v-model:visible="showDetail"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(540px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-warning-subtle border-warning/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <SquarePen aria-hidden="true" class="text-warning h-4.5 w-4.5" />
          </div>
          <div>
            <h3 class="text-primary text-base font-semibold">جزئیات مشارکت</h3>
            <p class="text-tertiary text-xs">بررسی داده‌ها و وضعیت اعمال</p>
          </div>
        </div>
      </template>

      <div v-if="selected" class="space-y-3.5 py-2 text-sm" dir="rtl">
        <dl class="space-y-3">
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">نوع مشارکت</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="contributionTypeClass(selected.contribution_type)"
              >
                {{ contributionTypeLabel(selected.contribution_type) }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">هدف</dt>
            <dd>
              <router-link
                :to="targetRoute(selected)"
                class="text-info hover:text-info-hover text-xs font-medium hover:underline"
                @click="showDetail = false"
              >
                {{ targetLabel(selected.target_type) }}
                <span class="font-mono" dir="ltr">#{{ shortId(selected.target_id) }}</span>
              </router-link>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">مشارکت‌کننده</dt>
            <dd class="text-secondary text-xs">
              {{ selected.contributor_username || shortId(selected.contributor_id) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">وضعیت</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="statusClass(selected.status)"
              >
                {{ statusLabel(selected.status) }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">تاریخ ثبت</dt>
            <dd class="text-secondary text-xs tabular-nums">
              {{ formatDateTime(selected.created_at) }}
            </dd>
          </div>
          <div v-if="selected.applied_at" class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">تاریخ اعمال</dt>
            <dd class="text-success text-xs tabular-nums">
              {{ formatDateTime(selected.applied_at) }}
            </dd>
          </div>
          <div v-if="selected.ai_verdict" class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">ارزیابی هوش مصنوعی</dt>
            <dd :class="aiVerdictClass(selected.ai_verdict)" class="text-xs font-semibold">
              {{ aiVerdictLabel(selected.ai_verdict) }}
              <span v-if="selected.ai_confidence != null" class="tabular-nums">
                ({{ toPersianDigits(Math.round(selected.ai_confidence * 100)) }}٪ اطمینان)
              </span>
            </dd>
          </div>
          <div v-if="selected.moderator_note" class="flex items-start justify-between gap-4">
            <dt class="text-tertiary shrink-0">یادداشت ناظر</dt>
            <dd class="text-secondary text-end text-xs leading-relaxed">
              {{ selected.moderator_note }}
            </dd>
          </div>
        </dl>

        <div>
          <p class="text-tertiary mb-1.5 text-xs font-medium">داده پیشنهادی (JSON)</p>
          <pre
            dir="ltr"
            class="border-border-subtle bg-surface-0/80 text-secondary max-h-56 overflow-auto rounded-xl border p-3.5 text-start font-mono text-xs leading-relaxed"
          >{{ formatJSON(selected.data) }}</pre>
        </div>
      </div>

      <template #footer>
        <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4" dir="rtl">
          <Button
            label="بستن"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-4!"
            @click="showDetail = false"
          />
          <Button
            v-if="selected?.status === 'approved' && !selected?.applied_at"
            label="اعمال فوری"
            icon="pi pi-check"
            :loading="applyingId === selected?.id"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! font-semibold!"
            @click="selected && doApply(selected.id)"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { Check, CheckCircle, Eye, RefreshCw, Search, SquarePen } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { Contribution } from '@/services/api/contribution'

import { AdminEmptyState, AdminSectionHeader, AdminStatCard } from '@/components/admin'
import { useContributionApi } from '@/services/api/contribution'
import { dateUtil } from '@/utils/date'
import { formatRelativeTimeAgo, toPersianDigits } from '@/utils/persian'

const dialogPt = {
  content: { class: 'bg-transparent! pt-0! px-5! pb-4!' },
  footer: { class: 'bg-transparent! border-0! px-5! pb-5! pt-0!' },
  header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const contributionTypeOptions = [
  { label: 'متن آهنگ', value: 'lyrics' },
  { label: 'ترجمه', value: 'translation' },
  { label: 'عوامل اثر', value: 'credits' },
  { label: 'متادیتا', value: 'metadata' },
  { label: 'کاور آلبوم', value: 'album_art' },
  { label: 'بیوگرافی', value: 'bio' },
]

const TYPE_LABELS: Record<string, string> = Object.fromEntries(
  contributionTypeOptions.map((o) => [o.value, o.label]),
)

const TARGET_LABELS: Record<string, string> = {
  album: 'آلبوم',
  artist: 'هنرمند',
  track: 'آهنگ',
}

const TARGET_ROUTE_NAMES: Record<string, string> = {
  album: 'admin.album.detail',
  artist: 'admin.artist.detail',
  track: 'admin.track.detail',
}

const STATUS_LABELS: Record<string, string> = {
  approved: 'تأیید‌شده',
  needs_review: 'نیازمند بازبینی',
  pending: 'در انتظار بررسی',
  rejected: 'رد‌شده',
}

const api = useContributionApi()
const toast = useToast()

const activeTab = ref<'approved' | 'pending' | 'rejected'>('pending')
const loading = ref(true)
const reviewBusy = ref(false)
const reviewingId = ref<null | string>(null)
const reviewNote = ref('')
const applyingId = ref<null | string>(null)
const selected = ref<Contribution | null>(null)
const showDetail = ref(false)

const searchQuery = ref('')
const typeFilter = ref('')
let searchTimer: null | ReturnType<typeof setTimeout> = null

const pendingItems = ref<Contribution[]>([])
const pendingPage = ref(1)
const pendingTotal = ref(0)

const approvedItems = ref<Contribution[]>([])
const approvedTotal = ref(0)

const rejectedItems = ref<Contribution[]>([])
const rejectedTotal = ref(0)

const tabs = computed(() => [
  { badge: pendingTotal.value, icon: 'pi pi-inbox', key: 'pending' as const, label: 'در انتظار' },
  { badge: approvedTotal.value, icon: 'pi pi-check', key: 'approved' as const, label: 'تأیید‌شده' },
  { badge: rejectedTotal.value, icon: 'pi pi-times', key: 'rejected' as const, label: 'رد‌شده' },
])

function aiVerdictClass(verdict: string): string {
  const v = verdict.toLowerCase()
  if (v === 'approved' || v === 'approve' || v === 'pass') return 'text-success'
  if (v === 'rejected' || v === 'reject' || v === 'fail') return 'text-danger'
  return 'text-warning'
}

function aiVerdictLabel(verdict: string): string {
  const v = verdict.toLowerCase()
  if (v === 'approved' || v === 'approve' || v === 'pass') return 'قابل‌قبول'
  if (v === 'rejected' || v === 'reject' || v === 'fail') return 'مردود'
  return 'نیازمند بررسی'
}

function contributionTypeClass(type: string): string {
  const map: Record<string, string> = {
    album_art: 'bg-warning-subtle text-warning',
    bio: 'bg-success-subtle text-success',
    credits: 'bg-info-subtle text-info',
    lyrics: 'bg-purple-500/12 text-purple-300',
    metadata: 'bg-accent-subtle text-accent',
    translation: 'bg-info-subtle text-info',
  }
  return map[type] || 'bg-surface-hover text-secondary'
}

function contributionTypeLabel(type: string): string {
  return TYPE_LABELS[type] || type
}

async function doApply(id: string) {
  applyingId.value = id
  try {
    await api.apply(id)
    toast.add({ life: 3000, severity: 'success', summary: 'مشارکت با موفقیت روی هدف اعمال شد' })
    await Promise.all([fetchPending(), fetchApproved()])
    if (selected.value?.id === id) {
      showDetail.value = false
      selected.value = null
    }
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'اعمال مشارکت روی هدف ناموفق بود' })
  } finally {
    applyingId.value = null
  }
}

async function doReview(id: string, action: 'approve' | 'reject') {
  reviewBusy.value = true
  try {
    await api.review(id, { action, note: reviewNote.value.trim() || undefined })
    reviewingId.value = null
    reviewNote.value = ''
    toast.add({
      life: 3000,
      severity: 'success',
      summary: action === 'approve' ? 'مشارکت تأیید شد' : 'مشارکت رد شد',
    })
    pendingPage.value = 1
    await Promise.all([fetchPending(), fetchApproved(), fetchRejected()])
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ثبت نتیجه بررسی ناموفق بود' })
  } finally {
    reviewBusy.value = false
  }
}

async function fetchApproved() {
  try {
    const params: { page: number; page_size: number; q?: string; status: string; type?: string } = {
      page: 1,
      page_size: 50,
      status: 'approved',
    }
    if (typeFilter.value) params.type = typeFilter.value
    if (searchQuery.value.trim()) params.q = searchQuery.value.trim()
    const res = await api.adminListContributions(params)
    approvedItems.value = res.data
    approvedTotal.value = res.meta.total
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت مشارکت‌های تأیید‌شده' })
  }
}

async function fetchPending() {
  try {
    const params: { page: number; page_size: number; q?: string; type?: string } = {
      page: pendingPage.value,
      page_size: 20,
    }
    if (typeFilter.value) params.type = typeFilter.value
    if (searchQuery.value.trim()) params.q = searchQuery.value.trim()
    const res = await api.listPending(params)
    if (pendingPage.value === 1) {
      pendingItems.value = res.data
    } else {
      pendingItems.value = [...pendingItems.value, ...res.data]
    }
    pendingTotal.value = res.meta.total
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت مشارکت‌های در انتظار' })
  }
}

async function fetchRejected() {
  try {
    const params: { page: number; page_size: number; q?: string; status: string; type?: string } = {
      page: 1,
      page_size: 50,
      status: 'rejected',
    }
    if (typeFilter.value) params.type = typeFilter.value
    if (searchQuery.value.trim()) params.q = searchQuery.value.trim()
    const res = await api.adminListContributions(params)
    rejectedItems.value = res.data
    rejectedTotal.value = res.meta.total
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت مشارکت‌های رد‌شده' })
  }
}

function formatDateTime(dateStr: string): string {
  return dateUtil.toPersianDateTime(dateStr)
}

function formatJSON(data: unknown): string {
  try {
    const obj = typeof data === 'string' ? JSON.parse(data) : data
    return JSON.stringify(obj, null, 2)
  } catch {
    return String(data)
  }
}

async function loadMorePending() {
  pendingPage.value++
  await fetchPending()
}

function onFilterChange() {
  pendingPage.value = 1
  refreshAll()
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    pendingPage.value = 1
    refreshAll()
  }, 300)
}

async function refreshAll() {
  loading.value = true
  await Promise.all([fetchPending(), fetchApproved(), fetchRejected()])
  loading.value = false
}

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id
}

function startReview(id: string) {
  reviewingId.value = id
  reviewNote.value = ''
}

function statusClass(status: string): string {
  if (status === 'approved') return 'bg-success-subtle text-success'
  if (status === 'rejected') return 'bg-danger-subtle text-danger'
  return 'bg-warning-subtle text-warning'
}

function statusLabel(status: string): string {
  return STATUS_LABELS[status] || status
}

function targetLabel(target: string): string {
  return TARGET_LABELS[target] || target
}

function targetRoute(c: Contribution) {
  return {
    name: TARGET_ROUTE_NAMES[c.target_type] || 'admin.catalog',
    params: { id: c.target_id },
  }
}

function timeAgo(dateStr: string): string {
  return formatRelativeTimeAgo(dateStr)
}

function viewDetails(c: Contribution) {
  selected.value = c
  showDetail.value = true
}

onMounted(refreshAll)

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
