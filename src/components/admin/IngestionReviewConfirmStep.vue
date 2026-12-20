<template>
  <div dir="rtl">
    <div class="mb-6">
      <h2 class="text-primary text-lg font-semibold">تأیید و انتشار</h2>
      <p class="text-secondary mt-1 text-sm leading-relaxed">
        پیش از انتشار نهایی در کاتالوگ، اطلاعات انتخاب‌شده را بررسی کنید.
      </p>
    </div>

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
          class="mb-3 h-24 w-24 rounded-xl object-cover"
          @error="hideBrokenImage"
        />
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
          class="mb-3 h-24 w-24 rounded-xl object-cover"
          @error="hideBrokenImage"
        />
        <div class="space-y-1.5 text-xs leading-relaxed">
          <p class="text-primary">
            <span class="text-tertiary">عنوان:</span>
            {{ finalMetadata.track.title || '(خالی)' }}
          </p>
          <p class="text-primary tabular-nums">
            <span class="text-tertiary">مدت زمان:</span>
            {{ formatTimePersian(finalMetadata.track.durationSeconds) }}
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
import { Book, Music, User, Users } from 'lucide-vue-next'

import type { SaveFinalMetadataRequest } from '@/services/api/ingestion/types'

import { formatTimePersian, toPersianDigits } from '@/utils/persian'

defineProps<{
  finalMetadata: SaveFinalMetadataRequest
  publishingError: null | string
}>()

function albumActionLabel(action: string): string {
  if (action === 'link') return 'اتصال به آلبوم موجود'
  if (action === 'skip') return 'بدون آلبوم (تک‌آهنگ)'
  return 'ایجاد آلبوم جدید'
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}
</script>
