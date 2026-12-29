<template>
  <div dir="rtl">
    <div class="mb-5">
      <h2 class="text-primary text-lg font-semibold">تأیید و انتشار</h2>
      <p class="text-secondary mt-1 text-sm leading-relaxed">
        پیش از انتشار نهایی در کاتالوگ، چک‌لیست آمادگی و اطلاعات انتخاب‌شده را بررسی کنید.
      </p>
    </div>

    <!-- Pre-publish Validation Checklist -->
    <section
      aria-label="چک‌لیست آمادگی انتشار"
      class="glass-panel mb-5 rounded-2xl border p-4 sm:p-5"
      :class="hasBlockingIssue ? 'border-danger/35' : 'border-success/30'"
    >
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-primary flex items-center gap-2 text-sm font-semibold">
          <ClipboardCheck aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
          چک‌لیست پیش از انتشار
        </h3>
        <span
          class="rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums"
          :class="
            hasBlockingIssue
              ? 'bg-danger-subtle text-danger'
              : 'bg-success-subtle text-success'
          "
        >
          {{
            hasBlockingIssue
              ? `${toPersianDigits(blockingCount)} مورد الزامی باقی‌مانده`
              : 'آماده انتشار در کاتالوگ'
          }}
        </span>
      </div>

      <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="item in checklist"
          :key="item.key"
          class="flex items-start gap-2 rounded-xl border px-3 py-2 text-xs"
          :class="checklistItemClass(item)"
        >
          <CheckCircle2
            v-if="item.ok"
            aria-hidden="true"
            class="text-success mt-0.5 h-4 w-4 shrink-0"
          />
          <XCircle
            v-else-if="item.required"
            aria-hidden="true"
            class="text-danger mt-0.5 h-4 w-4 shrink-0"
          />
          <AlertCircle
            v-else
            aria-hidden="true"
            class="text-warning mt-0.5 h-4 w-4 shrink-0"
          />
          <div class="min-w-0 flex-1">
            <p class="text-primary font-semibold">
              {{ item.label }}
              <span v-if="item.required" class="text-tertiary ms-1 text-[10px] font-normal">
                (الزامی)
              </span>
            </p>
            <p class="text-tertiary mt-0.5 truncate text-[11px]">{{ item.detail }}</p>
          </div>
        </li>
      </ul>
    </section>

    <div class="mb-6 grid gap-4 sm:gap-5 md:grid-cols-3">
      <!-- Artists -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-5">
        <h3 class="text-primary mb-3 flex items-center gap-2 text-sm font-semibold">
          <Users aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
          هنرمندان
        </h3>
        <div class="space-y-2">
          <div
            v-for="(a, i) in finalMetadata.artists"
            :key="i"
            class="bg-surface-2/70 flex items-center gap-2.5 rounded-xl p-2.5"
          >
            <div v-if="a.imageUrl" class="h-9 w-9 shrink-0 overflow-hidden rounded-full">
              <img
                :src="a.imageUrl"
                :alt="a.name || 'تصویر هنرمند'"
                class="h-full w-full object-cover"
                @error="hideBrokenImage"
              />
            </div>
            <div
              v-else
              class="bg-surface-active text-tertiary flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <User aria-hidden="true" class="h-4 w-4" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-xs font-semibold">
                {{ a.name || '(خالی)' }}
              </p>
              <div class="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="
                    i === 0 ? 'bg-accent-subtle text-accent' : 'bg-info-subtle text-info'
                  "
                >
                  {{ i === 0 ? 'اصلی' : 'مهمان' }}
                </span>
                <span class="text-tertiary text-[10px]">
                  {{ a.action === 'link' ? 'موجود' : 'جدید' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Album -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-5">
        <h3 class="text-primary mb-3 flex items-center gap-2 text-sm font-semibold">
          <Book aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
          آلبوم
        </h3>
        <img
          v-if="finalMetadata.album.coverUrl"
          :src="finalMetadata.album.coverUrl"
          :alt="finalMetadata.album.title || 'کاور آلبوم'"
          class="ring-border-subtle mb-3 h-24 w-24 rounded-xl object-cover ring-1"
          @error="hideBrokenImage"
        />
        <div
          v-else
          class="bg-surface-2 border-border-subtle text-tertiary mb-3 flex h-24 w-24 items-center justify-center rounded-xl border"
        >
          <Book aria-hidden="true" class="h-6 w-6" />
        </div>
        <div class="space-y-1.5 text-xs leading-relaxed">
          <p class="text-primary">
            <span class="text-tertiary">عملیات:</span>
            {{ albumActionLabel(finalMetadata.album.action) }}
          </p>
          <p v-if="finalMetadata.album.action !== 'skip'" class="text-primary">
            <span class="text-tertiary">عنوان:</span>
            {{ finalMetadata.album.title || '(خالی)' }}
          </p>
          <p
            v-if="finalMetadata.album.action !== 'skip' && finalMetadata.album.releaseYear"
            class="text-primary tabular-nums"
          >
            <span class="text-tertiary">سال انتشار:</span>
            {{ toPersianDigits(finalMetadata.album.releaseYear) }}
          </p>
        </div>
      </section>

      <!-- Track -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-5">
        <h3 class="text-primary mb-3 flex items-center gap-2 text-sm font-semibold">
          <Music aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
          قطعه
        </h3>
        <img
          v-if="finalMetadata.track.coverUrl"
          :src="finalMetadata.track.coverUrl"
          :alt="finalMetadata.track.title || 'کاور قطعه'"
          class="ring-border-subtle mb-3 h-24 w-24 rounded-xl object-cover ring-1"
          @error="hideBrokenImage"
        />
        <div
          v-else
          class="bg-surface-2 border-border-subtle text-tertiary mb-3 flex h-24 w-24 items-center justify-center rounded-xl border"
        >
          <Music aria-hidden="true" class="h-6 w-6" />
        </div>
        <div class="space-y-1.5 text-xs leading-relaxed">
          <p class="text-primary">
            <span class="text-tertiary">عنوان:</span>
            {{ finalMetadata.track.title || '(خالی)' }}
          </p>
          <p class="text-primary tabular-nums">
            <span class="text-tertiary">مدت زمان:</span>
            {{ formatTimePersian(finalMetadata.track.durationSeconds) }}
          </p>
          <p v-if="finalMetadata.track.genre" class="text-primary">
            <span class="text-tertiary">ژانر:</span>
            {{ finalMetadata.track.genre }}
          </p>
          <p class="text-primary">
            <span class="text-tertiary">محتوای صریح:</span>
            {{ finalMetadata.track.explicit ? 'بله' : 'خیر' }}
          </p>
          <p v-if="finalMetadata.track.language" class="text-primary">
            <span class="text-tertiary">زبان متن ترانه:</span>
            <span dir="ltr">{{ finalMetadata.track.language }}</span>
          </p>
        </div>
      </section>
    </div>

    <Message v-if="publishingError" :closable="false" class="mb-4" severity="error">
      {{ publishingError }}
    </Message>
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  Book,
  CheckCircle2,
  ClipboardCheck,
  Music,
  User,
  Users,
  XCircle,
} from 'lucide-vue-next'
import { computed } from 'vue'

import type { SaveFinalMetadataRequest } from '@/services/api/ingestion/types'

import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const props = defineProps<{
  finalMetadata: SaveFinalMetadataRequest
  publishingError: null | string
}>()

interface ChecklistItem {
  detail: string
  key: string
  label: string
  ok: boolean
  required: boolean
}

const checklist = computed<ChecklistItem[]>(() => {
  const m = props.finalMetadata
  const primaryArtist = m.artists[0]
  const artistsLinked = m.artists.every((a) => a.action !== 'link' || Boolean(a.existingId))
  const artistOk = Boolean(primaryArtist?.name?.trim()) && artistsLinked

  const albumOk =
    m.album.action === 'skip' ||
    (m.album.title.trim().length > 0 && (m.album.action !== 'link' || Boolean(m.album.existingId)))

  const titleOk = m.track.title.trim().length > 0
  const durationOk = (m.track.durationSeconds || 0) > 0
  const coverOk = Boolean(m.track.coverUrl?.trim() || m.album.coverUrl?.trim())
  const genreOk = Boolean(m.track.genre?.trim())
  const lyricsOk = Boolean(m.track.lyrics?.trim())

  return [
    {
      detail: artistOk
        ? primaryArtist?.name || 'تأیید‌شده'
        : !primaryArtist?.name?.trim()
          ? 'نام هنرمند اصلی خالی است'
          : 'هنرمند موجود انتخاب نشده است',
      key: 'artist',
      label: 'هنرمند',
      ok: artistOk,
      required: true,
    },
    {
      detail: albumOk
        ? m.album.action === 'skip'
          ? 'تک‌آهنگ (بدون آلبوم)'
          : m.album.title
        : m.album.action === 'link'
          ? 'آلبوم موجود انتخاب نشده است'
          : 'عنوان آلبوم خالی است',
      key: 'album',
      label: 'آلبوم',
      ok: albumOk,
      required: true,
    },
    {
      detail: titleOk ? m.track.title : 'عنوان قطعه وارد نشده است',
      key: 'title',
      label: 'عنوان قطعه',
      ok: titleOk,
      required: true,
    },
    {
      detail: durationOk ? formatTimePersian(m.track.durationSeconds) : 'مدت زمان نامشخص',
      key: 'duration',
      label: 'مدت زمان',
      ok: durationOk,
      required: false,
    },
    {
      detail: coverOk ? 'کاور انتخاب شده است' : 'پیشنهاد می‌شود کاور انتخاب شود',
      key: 'cover',
      label: 'کاور قطعه یا آلبوم',
      ok: coverOk,
      required: false,
    },
    {
      detail: genreOk ? m.track.genre || '' : 'برای کشف بهتر، ژانر را وارد کنید',
      key: 'genre',
      label: 'ژانر',
      ok: genreOk,
      required: false,
    },
    {
      detail: lyricsOk ? 'متن ترانه موجود است' : 'بدون متن ترانه منتشر می‌شود',
      key: 'lyrics',
      label: 'متن ترانه',
      ok: lyricsOk,
      required: false,
    },
  ]
})

const blockingCount = computed(() => checklist.value.filter((i) => i.required && !i.ok).length)
const hasBlockingIssue = computed(() => blockingCount.value > 0)

function albumActionLabel(action: string): string {
  if (action === 'link') return 'اتصال به آلبوم موجود'
  if (action === 'skip') return 'بدون آلبوم (تک‌آهنگ)'
  return 'ایجاد آلبوم جدید'
}

function checklistItemClass(item: ChecklistItem): string {
  if (item.ok) return 'border-success/20 bg-success-subtle/35'
  if (item.required) return 'border-danger/30 bg-danger-subtle/50'
  return 'border-warning/25 bg-warning-subtle/35'
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}
</script>
