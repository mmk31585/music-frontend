<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="مدیریت"
      title="ویدیوها"
      description="مدیریت تمام موزیک‌ویدیوها و ادیت‌های هواداری — تأیید، ویرایش یا حذف."
    >
      <template #actions>
        <Button
          label="آپلود ویدیو"
          icon="pi pi-plus"
          size="small"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="openUpload"
        />
      </template>
    </AdminSectionHeader>

    <!-- Search + stats bar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ toPersianDigits(filteredVideos.length) }} ویدیو
        </span>

        <div class="bg-border-default hidden h-4 w-px sm:block" />

        <InputText
          v-model="searchQuery"
          placeholder="جستجوی ویدیو بر اساس عنوان…"
          aria-label="جستجوی ویدیوها"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! text-sm! sm:w-72!"
        />
      </div>

      <div class="flex items-center justify-end gap-2">
        <Button
          icon="pi pi-refresh"
          text
          rounded
          size="small"
          aria-label="به‌روزرسانی فهرست ویدیوها"
          v-tooltip.top="'به‌روزرسانی'"
          :loading="loading"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
          @click="handleRefresh"
        />
      </div>
    </div>

    <!-- Loading state -->
    <div
      v-if="loading && !videos.length"
      class="glass-panel border-border-subtle overflow-hidden rounded-2xl border"
    >
      <div class="divide-border-subtle divide-y">
        <div v-for="i in 6" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div
            class="bg-surface-active h-12 w-9 shrink-0 animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <div class="flex-1 space-y-2">
            <div
              class="bg-surface-active h-4 w-40 animate-pulse rounded motion-reduce:animate-none"
            />
            <div
              class="bg-surface-hover h-3 w-24 animate-pulse rounded motion-reduce:animate-none"
            />
          </div>
          <div
            class="bg-surface-hover h-4 w-16 animate-pulse rounded motion-reduce:animate-none"
          />
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="filteredVideos.length === 0 && !searchQuery"
      class="glass-panel border-border-subtle rounded-2xl border"
    >
      <AdminEmptyState
        icon="pi pi-play-circle"
        title="هنوز ویدیویی ثبت نشده است"
        description="برای شروع، نخستین موزیک‌ویدیو را آپلود کنید."
      >
        <template #action>
          <Button
            label="آپلود ویدیو"
            icon="pi pi-plus"
            size="small"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openUpload"
          />
        </template>
      </AdminEmptyState>
    </div>

    <!-- No results state -->
    <div
      v-else-if="filteredVideos.length === 0 && searchQuery"
      class="glass-panel border-border-subtle rounded-2xl border"
    >
      <AdminEmptyState
        icon="pi pi-search"
        title="ویدیویی مطابق جستجو یافت نشد"
        description="عبارت جستجوی دیگری را امتحان کنید."
      />
    </div>

    <!-- Table -->
    <div v-else class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Table header (desktop) -->
      <div
        class="border-border-subtle bg-surface-hover/50 text-tertiary hidden border-b px-5 py-3 text-xs font-semibold md:grid md:grid-cols-[52px_1fr_104px_108px_124px_76px_76px_176px] md:items-center md:gap-2"
      >
        <span />
        <span>عنوان</span>
        <span>نوع</span>
        <span>وضعیت</span>
        <span>تأیید</span>
        <span>بازدید</span>
        <span>پسند</span>
        <span class="text-end">عملیات</span>
      </div>

      <!-- Table body -->
      <div class="divide-border-subtle divide-y">
        <div
          v-for="v in filteredVideos"
          :key="String(v.id)"
          class="hover:bg-surface-hover/60 grid grid-cols-1 gap-3 px-4 py-4 text-sm transition-colors md:grid-cols-[52px_1fr_104px_108px_124px_76px_76px_176px] md:items-center md:gap-2 md:px-5 md:py-3 motion-reduce:transition-none"
        >
          <!-- Thumbnail (desktop) -->
          <div class="hidden md:block">
            <button
              type="button"
              class="bg-surface-2 border-border-subtle hover:ring-info/50 flex h-12 w-9 items-center justify-center overflow-hidden rounded-md border transition hover:ring-2 motion-reduce:transition-none"
              :aria-label="`تماشای ${v.title}`"
              :title="`تماشای ${v.title}`"
              @click="watchVideo(v)"
            >
              <img
                v-if="v.thumbnail_url || v.thumbnail_path"
                :src="(v.thumbnail_url || v.thumbnail_path) ?? undefined"
                :alt="v.title"
                loading="lazy"
                class="h-full w-full object-cover"
                @error="($event.target as HTMLImageElement).style.display = 'none'"
              />
              <PlayCircle v-else aria-hidden="true" class="text-tertiary h-4 w-4" />
            </button>
          </div>

          <!-- Title + metadata (mobile) -->
          <div class="md:hidden">
            <div class="flex items-start gap-3">
              <button
                type="button"
                class="bg-surface-2 border-border-subtle hover:ring-info/50 flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border transition hover:ring-2 motion-reduce:transition-none"
                :aria-label="`تماشای ${v.title}`"
                :title="`تماشای ${v.title}`"
                @click="watchVideo(v)"
              >
                <img
                  v-if="v.thumbnail_url || v.thumbnail_path"
                  :src="(v.thumbnail_url || v.thumbnail_path) ?? undefined"
                  :alt="v.title"
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <PlayCircle v-else aria-hidden="true" class="text-tertiary h-5 w-5" />
              </button>
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate font-semibold">{{ v.title }}</p>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    :class="
                      v.type === 'official_mv'
                        ? 'bg-accent-subtle text-accent'
                        : 'bg-info-subtle text-info'
                    "
                  >
                    {{ typeLabel(v.type) }}
                  </span>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    :class="statusClass(v.status)"
                  >
                    {{ statusLabel(v.status) }}
                  </span>
                  <span class="text-tertiary text-[11px] tabular-nums">
                    {{ formatPersianCount(v.view_count) }} بازدید
                  </span>
                </div>
                <div class="text-tertiary mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                  <span :class="v.is_approved ? 'text-accent' : 'text-warning'">
                    {{ v.is_approved ? 'تأییدشده' : 'در انتظار تأیید' }}
                  </span>
                  <span :class="v.is_public ? 'text-secondary' : 'text-tertiary'">
                    {{ v.is_public ? 'عمومی' : 'خصوصی' }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Desktop columns -->
          <div class="hidden min-w-0 md:block">
            <p class="text-primary truncate font-medium">{{ v.title }}</p>
          </div>
          <div class="hidden md:block">
            <span
              class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold"
              :class="
                v.type === 'official_mv'
                  ? 'bg-accent-subtle text-accent'
                  : 'bg-info-subtle text-info'
              "
            >
              {{ typeLabel(v.type) }}
            </span>
          </div>
          <div class="hidden md:block">
            <span
              class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold"
              :class="statusClass(v.status)"
            >
              {{ statusLabel(v.status) }}
            </span>
          </div>
          <div class="hidden md:block">
            <button
              type="button"
              class="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none"
              :class="
                v.is_approved
                  ? 'bg-accent-subtle text-accent hover:bg-accent/20'
                  : 'bg-surface-hover text-secondary hover:bg-surface-active'
              "
              :disabled="saving"
              @click="handleToggleApprove(v)"
            >
              <component
                :is="v.is_approved ? CheckCircle : Clock"
                aria-hidden="true"
                class="h-3.5 w-3.5"
              />
              <span>{{ v.is_approved ? 'تأییدشده' : 'تأیید' }}</span>
            </button>
          </div>
          <div class="text-secondary hidden tabular-nums md:block">
            {{ formatPersianCount(v.view_count) }}
          </div>
          <div class="text-secondary hidden tabular-nums md:block">
            {{ formatPersianCount(v.like_count) }}
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-end gap-0.5">
            <Button
              icon="pi pi-eye"
              text
              rounded
              size="small"
              aria-label="تماشای ویدیو"
              v-tooltip.top="'تماشا'"
              class="text-info! hover:bg-info-subtle! min-h-11! min-w-11!"
              @click="watchVideo(v)"
            />
            <Button
              icon="pi pi-comments"
              text
              rounded
              size="small"
              aria-label="دیدگاه‌های ویدیو"
              v-tooltip.top="'دیدگاه‌ها'"
              class="text-info! hover:bg-info-subtle! min-h-11! min-w-11!"
              @click="openComments(v)"
            />
            <Button
              icon="pi pi-pencil"
              text
              rounded
              size="small"
              aria-label="ویرایش ویدیو"
              v-tooltip.top="'ویرایش'"
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
              @click="openEdit(v)"
            />
            <Button
              icon="pi pi-trash"
              text
              rounded
              size="small"
              aria-label="حذف ویدیو"
              v-tooltip.top="'حذف'"
              class="text-danger! hover:bg-danger-subtle! min-h-11! min-w-11!"
              @click="confirmDelete(v)"
            />
            <Button
              v-if="!v.is_approved"
              icon="pi pi-check"
              text
              rounded
              size="small"
              aria-label="تأیید ویدیو"
              v-tooltip.top="'تأیید'"
              :loading="saving"
              class="text-accent! hover:bg-accent-subtle! min-h-11! min-w-11! md:hidden!"
              @click="handleToggleApprove(v)"
            />
          </div>
        </div>
      </div>

      <!-- Load more -->
      <div v-if="hasMore" class="border-border-subtle flex justify-center border-t px-5 py-4">
        <Button
          label="بارگذاری بیشتر"
          icon="pi pi-chevron-down"
          text
          size="small"
          :loading="loading"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="loadMore"
        />
      </div>
    </div>

    <!-- Edit Dialog -->
    <Dialog
      v-model:visible="editDialogVisible"
      header="ویرایش ویدیو"
      :modal="true"
      :closable="!saving"
      :dismissable-mask="!saving"
      :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
      :pt="{
        root: {
          class:
            'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
        },
        header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3! text-primary!' },
        content: { class: 'bg-transparent! px-5! pt-0! pb-3!' },
        footer: { class: 'bg-transparent! border-0! px-5! pt-2! pb-5!' },
        mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
      }"
    >
      <div v-if="editingVideo" dir="rtl" class="space-y-4">
        <div class="flex items-center gap-3">
          <div
            class="bg-surface-2 border-border-subtle flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
          >
            <img
              v-if="editingVideo.thumbnail_url || editingVideo.thumbnail_path"
              :src="(editingVideo.thumbnail_url || editingVideo.thumbnail_path) ?? undefined"
              :alt="editingVideo.title"
              loading="lazy"
              class="h-full w-full object-cover"
            />
            <PlayCircle v-else aria-hidden="true" class="text-tertiary h-5 w-5" />
          </div>
          <div class="min-w-0">
            <p class="text-primary truncate font-semibold">{{ editingVideo.title }}</p>
            <p class="text-tertiary text-xs">
              {{ typeLabel(editingVideo.type) }}
            </p>
          </div>
        </div>

        <div class="space-y-3">
          <div>
            <label for="video-edit-title" class="text-secondary mb-1 block text-xs font-medium">
              عنوان
            </label>
            <InputText
              id="video-edit-title"
              v-model="editForm.title"
              placeholder="عنوان ویدیو"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! text-sm!"
            />
          </div>

          <div>
            <label
              for="video-edit-description"
              class="text-secondary mb-1 block text-xs font-medium"
            >
              توضیحات
            </label>
            <Textarea
              id="video-edit-description"
              v-model="editForm.description"
              rows="3"
              placeholder="توضیحات ویدیو"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! w-full! rounded-xl! text-sm!"
            />
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label for="video-edit-type" class="text-secondary mb-1 block text-xs font-medium">
                نوع ویدیو
              </label>
              <Select
                input-id="video-edit-type"
                aria-label="نوع ویدیو"
                v-model="editForm.type"
                :options="typeOptions"
                option-label="label"
                option-value="value"
                class="min-h-11! w-full!"
                :pt="{
                  root: {
                    class: 'rounded-xl! border-border-subtle! bg-surface-hover! text-primary!',
                  },
                  overlay: { class: 'bg-surface-popover! border-border-strong!' },
                }"
              />
            </div>

            <div>
              <label for="video-edit-status" class="text-secondary mb-1 block text-xs font-medium">
                وضعیت پردازش
              </label>
              <Select
                input-id="video-edit-status"
                aria-label="وضعیت پردازش"
                v-model="editForm.status"
                :options="statusOptions"
                option-label="label"
                option-value="value"
                class="min-h-11! w-full!"
                :pt="{
                  root: {
                    class: 'rounded-xl! border-border-subtle! bg-surface-hover! text-primary!',
                  },
                  overlay: { class: 'bg-surface-popover! border-border-strong!' },
                }"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-6 pt-1">
            <div class="flex items-center gap-2">
              <ToggleSwitch v-model="editForm.is_approved" input-id="edit-approved" />
              <label for="edit-approved" class="text-secondary text-sm">تأییدشده</label>
            </div>
            <div class="flex items-center gap-2">
              <ToggleSwitch v-model="editForm.is_public" input-id="edit-public" />
              <label for="edit-public" class="text-secondary text-sm">عمومی</label>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="flex items-center justify-end gap-2.5" dir="rtl">
          <Button
            label="انصراف"
            text
            size="small"
            :disabled="saving"
            class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
            @click="editDialogVisible = false"
          />
          <Button
            label="ذخیره تغییرات"
            icon="pi pi-check"
            size="small"
            :loading="saving"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="handleSaveEdit"
          />
        </div>
      </template>
    </Dialog>

    <!-- Delete Confirm Dialog -->
    <AdminDeleteConfirm
      v-model:visible="deleteDialogVisible"
      title="حذف ویدیو"
      :description="
        deleteTarget
          ? `آیا از حذف «${deleteTarget.title}» مطمئن هستید؟ این عمل قابل بازگشت نیست.`
          : ''
      "
      :loading="deleting"
      @confirm="handleDelete"
      @cancel="deleteDialogVisible = false"
    />

    <!-- Comments Dialog -->
    <Dialog
      v-model:visible="commentsDialogVisible"
      :header="commentsVideo ? `دیدگاه‌ها — ${commentsVideo.title}` : 'دیدگاه‌ها'"
      :modal="true"
      :dismissable-mask="true"
      :style="{ width: 'min(580px, calc(100vw - 2rem))' }"
      :pt="{
        root: {
          class:
            'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
        },
        header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3! text-primary!' },
        content: { class: 'bg-transparent! px-5! pt-0! pb-5!' },
        mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
      }"
    >
      <div v-if="loadingComments" dir="rtl" class="space-y-4 py-4">
        <div v-for="i in 4" :key="i" class="flex animate-pulse gap-3 motion-reduce:animate-none">
          <div class="bg-surface-active h-8 w-8 shrink-0 rounded-full" />
          <div class="flex-1 space-y-2">
            <div class="bg-surface-active h-3 w-24 rounded" />
            <div class="bg-surface-hover h-4 w-3/4 rounded" />
          </div>
        </div>
      </div>

      <div
        v-else-if="commentItems.length === 0"
        dir="rtl"
        class="flex flex-col items-center py-12 text-center"
      >
        <MessageCircle aria-hidden="true" class="text-tertiary mb-3 h-8 w-8" />
        <p class="text-tertiary text-sm">هیچ دیدگاهی برای این ویدیو ثبت نشده است.</p>
      </div>

      <div v-else dir="rtl" class="max-h-[60vh] space-y-3 overflow-y-auto">
        <div
          v-for="cm in commentItems"
          :key="cm.id"
          class="border-border-subtle bg-surface-hover/40 hover:bg-surface-hover rounded-xl border p-4 transition-colors motion-reduce:transition-none"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div
                class="bg-surface-active text-secondary flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              >
                {{ cm.author_name.charAt(0).toUpperCase() }}
              </div>
              <div class="min-w-0">
                <span class="text-primary text-sm font-semibold">{{ cm.author_name }}</span>
                <span class="text-tertiary ms-2 text-[11px]">
                  {{ formatRelativeTimeAgo(cm.created_at) }}
                </span>
              </div>
            </div>
            <div class="flex shrink-0 gap-1">
              <Button
                icon="pi pi-pencil"
                text
                rounded
                size="small"
                aria-label="ویرایش دیدگاه"
                v-tooltip.top="'ویرایش'"
                class="text-secondary! hover:bg-surface-active! hover:text-primary! min-h-10! min-w-10!"
                @click="startEditComment(cm)"
              />
              <Button
                icon="pi pi-trash"
                text
                rounded
                size="small"
                aria-label="حذف دیدگاه"
                v-tooltip.top="'حذف'"
                :loading="deletingCommentId === cm.id"
                class="text-danger! hover:bg-danger-subtle! min-h-10! min-w-10!"
                @click="handleDeleteComment(cm.id)"
              />
            </div>
          </div>

          <div v-if="editingCommentId === cm.id" class="mt-3">
            <Textarea
              v-model="editingCommentContent"
              aria-label="متن دیدگاه"
              class="border-border-subtle! bg-surface-1! text-primary! focus:border-accent! w-full! rounded-xl! text-sm!"
              rows="2"
              maxlength="1000"
            />
            <div class="mt-2 flex justify-end gap-2">
              <Button
                label="انصراف"
                text
                size="small"
                class="text-secondary! min-h-10! rounded-lg! px-3! text-xs!"
                @click="editingCommentId = null"
              />
              <Button
                label="ذخیره"
                icon="pi pi-check"
                size="small"
                :loading="savingComment"
                :disabled="!editingCommentContent.trim()"
                class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-10! rounded-lg! px-3! text-xs!"
                @click="handleSaveComment(cm.id)"
              />
            </div>
          </div>
          <p v-else class="text-secondary mt-2 text-sm leading-relaxed break-words">
            {{ cm.content }}
          </p>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { CheckCircle, Clock, MessageCircle, PlayCircle } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'
import { useToast } from 'primevue/usetoast'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { VideoItem } from '@/services/api/video/types'

import { AdminDeleteConfirm, AdminEmptyState, AdminSectionHeader } from '@/components/admin'
import { useAdminVideos } from '@/composables/admin'
import { useVideoApi } from '@/services/api/video'
import { formatRelativeTimeAgo, toPersianDigits } from '@/utils/persian'

const router = useRouter()
const toast = useToast()
const videoApi = useVideoApi()
const {
  approveVideo,
  deleteVideo,
  deleting,
  fetchVideos,
  hasMore,
  loading,
  loadMore,
  saving,
  updateVideo,
  videos,
} = useAdminVideos()

const searchQuery = ref('')

const filteredVideos = computed(() => {
  if (!searchQuery.value.trim()) return videos.value
  const q = searchQuery.value.toLowerCase().trim()
  return videos.value.filter((v) => v.title.toLowerCase().includes(q))
})

const editDialogVisible = ref(false)
const editingVideo = ref<null | VideoItem>(null)
const editForm = reactive({
  description: '',
  is_approved: false,
  is_public: false,
  status: 'ready' as string,
  title: '',
  type: 'official_mv' as string,
})

const typeOptions = [
  { label: 'موزیک‌ویدیو رسمی', value: 'official_mv' },
  { label: 'ادیت هواداری', value: 'user_edit' },
]

const statusOptions = [
  { label: 'آماده', value: 'ready' },
  { label: 'در حال پردازش', value: 'processing' },
  { label: 'ناموفق', value: 'failed' },
]

function formatPersianCount(count?: null | number): string {
  const n = count ?? 0
  if (n >= 1_000_000) {
    return `${toPersianDigits((n / 1_000_000).toFixed(1).replace(/\.0$/, ''))} میلیون`
  }
  if (n >= 1_000) {
    return `${toPersianDigits((n / 1_000).toFixed(1).replace(/\.0$/, ''))} هزار`
  }
  return toPersianDigits(n)
}

async function handleSaveEdit() {
  if (!editingVideo.value) return
  try {
    await updateVideo(String(editingVideo.value.id), {
      description: editForm.description,
      is_approved: editForm.is_approved,
      is_public: editForm.is_public,
      status: editForm.status,
      title: editForm.title,
      type: editForm.type,
    })
    toast.add({ life: 2500, severity: 'success', summary: 'ویدیو به‌روزرسانی شد' })
    editDialogVisible.value = false
    editingVideo.value = null
  } catch {
    // Toast handled by API layer
  }
}

function openEdit(v: VideoItem) {
  editingVideo.value = v
  editForm.title = v.title
  editForm.description = v.description || ''
  editForm.type = v.type
  editForm.status = v.status || 'ready'
  editForm.is_approved = v.is_approved ?? false
  editForm.is_public = v.is_public ?? false
  editDialogVisible.value = true
}

function statusLabel(status?: string): string {
  switch (status) {
    case 'failed':
      return 'ناموفق'
    case 'processing':
      return 'در حال پردازش'
    case 'ready':
      return 'آماده'
    default:
      return '—'
  }
}

function typeLabel(type?: string): string {
  return type === 'official_mv' ? 'موزیک‌ویدیو رسمی' : 'ادیت هواداری'
}

const deleteDialogVisible = ref(false)
const deleteTarget = ref<null | VideoItem>(null)

interface AdminCommentItem {
  author_name: string
  content: string
  created_at: string
  id: string
  updated_at: string
  user_id: string
  video_id: string
}

function confirmDelete(v: VideoItem) {
  deleteTarget.value = v
  deleteDialogVisible.value = true
}

async function handleDelete() {
  if (!deleteTarget.value) return
  try {
    await deleteVideo(String(deleteTarget.value.id))
    toast.add({ life: 2500, severity: 'success', summary: 'ویدیو حذف شد' })
    deleteDialogVisible.value = false
    deleteTarget.value = null
  } catch {
    // Toast handled by API layer
  }
}

function handleRefresh() {
  void fetchVideos(true)
}

async function handleToggleApprove(v: VideoItem) {
  try {
    if (v.is_approved) {
      await updateVideo(String(v.id), { is_approved: false })
      toast.add({ life: 2500, severity: 'info', summary: 'تأیید ویدیو لغو شد' })
    } else {
      await approveVideo(String(v.id))
      toast.add({ life: 2500, severity: 'success', summary: 'ویدیو تأیید شد' })
    }
  } catch {
    // Toast handled by API layer
  }
}

function openUpload() {
  void router.push('/admin/video-upload')
}

function watchVideo(v: VideoItem) {
  window.open(`/music-video/${v.id}`, '_blank', 'noopener,noreferrer')
}

const commentsDialogVisible = ref(false)
const commentsVideo = ref<null | VideoItem>(null)
const commentItems = ref<AdminCommentItem[]>([])
const loadingComments = ref(false)
const editingCommentId = ref<null | string>(null)
const editingCommentContent = ref('')
const savingComment = ref(false)
const deletingCommentId = ref<null | string>(null)

async function handleDeleteComment(commentId: string) {
  deletingCommentId.value = commentId
  try {
    await videoApi.adminDeleteComment(commentId)
    commentItems.value = commentItems.value.filter((c) => c.id !== commentId)
    toast.add({ life: 3000, severity: 'success', summary: 'دیدگاه حذف شد' })
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف دیدگاه ناموفق بود' })
  } finally {
    deletingCommentId.value = null
  }
}

async function handleSaveComment(commentId: string) {
  const trimmed = editingCommentContent.value.trim()
  if (!trimmed) return
  savingComment.value = true
  try {
    await videoApi.adminUpdateComment(commentId, { content: trimmed })
    const idx = commentItems.value.findIndex((c) => c.id === commentId)
    if (idx !== -1) commentItems.value[idx]!.content = trimmed
    editingCommentId.value = null
    toast.add({ life: 3000, severity: 'success', summary: 'دیدگاه به‌روزرسانی شد' })
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'به‌روزرسانی دیدگاه ناموفق بود' })
  } finally {
    savingComment.value = false
  }
}

async function openComments(v: VideoItem) {
  commentsVideo.value = v
  commentsDialogVisible.value = true
  editingCommentId.value = null
  loadingComments.value = true
  try {
    const res = await videoApi.adminGetVideoComments(String(v.id))
    commentItems.value = res?.items || []
  } catch {
    commentItems.value = []
  } finally {
    loadingComments.value = false
  }
}

function startEditComment(cm: AdminCommentItem) {
  editingCommentId.value = cm.id
  editingCommentContent.value = cm.content
}

function statusClass(status?: string): string {
  switch (status) {
    case 'failed':
      return 'bg-danger-subtle text-danger'
    case 'processing':
      return 'bg-warning-subtle text-warning'
    case 'ready':
      return 'bg-accent-subtle text-accent'
    default:
      return 'bg-surface-active text-tertiary'
  }
}

void fetchVideos(true)
</script>
