<template>
  <div class="py-10 text-center sm:py-12" dir="rtl">
    <div
      class="bg-success-subtle border-success/25 mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border"
    >
      <CheckCircle aria-hidden="true" class="text-success h-8 w-8" />
    </div>

    <h2 class="text-primary mb-2 text-2xl font-bold">در کاتالوگ منتشر شد</h2>
    <p class="text-secondary mx-auto mb-8 max-w-md text-sm leading-relaxed">
      فایل <span class="text-primary font-medium" dir="ltr">{{ filename }}</span> با موفقیت در کاتالوگ منتشر شد.
    </p>

    <div class="mx-auto mb-8 grid max-w-md gap-3">
      <RouterLink
        v-if="publishResult.artistId"
        :to="{ name: 'admin.artist.detail', params: { id: publishResult.artistId } }"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex min-h-14 items-center gap-3.5 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
      >
        <img
          v-if="finalMetadata.artists[0]?.imageUrl"
          :src="finalMetadata.artists[0].imageUrl"
          :alt="finalMetadata.artists[0]?.name || 'تصویر هنرمند'"
          class="h-11 w-11 shrink-0 rounded-full object-cover"
          @error="hideBrokenImage"
        />
        <div
          v-else
          class="bg-accent-subtle flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <User aria-hidden="true" class="text-accent h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-primary text-sm font-semibold">مشاهده هنرمند در کاتالوگ</p>
          <p class="text-tertiary mt-0.5 truncate text-xs">
            {{ finalMetadata.artists[0]?.name || 'هنرمند' }}
          </p>
        </div>
      </RouterLink>

      <RouterLink
        v-if="publishResult.albumId"
        :to="{ name: 'admin.album.detail', params: { id: publishResult.albumId } }"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex min-h-14 items-center gap-3.5 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
      >
        <img
          v-if="finalMetadata.album.coverUrl"
          :src="finalMetadata.album.coverUrl"
          :alt="finalMetadata.album.title || 'کاور آلبوم'"
          class="h-11 w-11 shrink-0 rounded-lg object-cover"
          @error="hideBrokenImage"
        />
        <div
          v-else
          class="bg-accent-subtle flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        >
          <Book aria-hidden="true" class="text-accent h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-primary text-sm font-semibold">مشاهده آلبوم در کاتالوگ</p>
          <p class="text-tertiary mt-0.5 truncate text-xs">
            {{ finalMetadata.album.title || 'آلبوم' }}
          </p>
        </div>
      </RouterLink>

      <RouterLink
        v-if="publishResult.trackId"
        :to="{ name: 'admin.track.detail', params: { id: publishResult.trackId } }"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex min-h-14 items-center gap-3.5 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
      >
        <img
          v-if="finalMetadata.track.coverUrl"
          :src="finalMetadata.track.coverUrl"
          :alt="finalMetadata.track.title || 'کاور قطعه'"
          class="h-11 w-11 shrink-0 rounded-lg object-cover"
          @error="hideBrokenImage"
        />
        <div
          v-else
          class="bg-accent-subtle flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        >
          <Music aria-hidden="true" class="text-accent h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-primary text-sm font-semibold">مشاهده قطعه در کاتالوگ</p>
          <p class="text-tertiary mt-0.5 truncate text-xs">
            {{ finalMetadata.track.title || 'قطعه' }}
          </p>
        </div>
      </RouterLink>

      <a
        :href="publishResult.audioUrl"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex min-h-14 items-center gap-3.5 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
        rel="noopener noreferrer"
        target="_blank"
      >
        <div
          class="bg-info-subtle flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
        >
          <ExternalLink aria-hidden="true" class="text-info h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-primary text-sm font-semibold">نشانی فایل صوتی</p>
          <p class="text-tertiary mt-0.5 truncate text-xs" dir="ltr">
            {{ publishResult.audioUrl }}
          </p>
        </div>
      </a>
    </div>

    <div class="flex flex-wrap justify-center gap-3">
      <Button
        v-if="hasNext"
        :aria-label="nextLabel || 'بررسی بعدی'"
        :label="nextLabel || 'بررسی بعدی'"
        class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! border-0! px-5! font-bold! motion-reduce:transition-none"
        icon="pi pi-chevron-left"
        icon-pos="right"
        @click="emit('next')"
      />
      <Button
        aria-label="بازگشت به پیش‌نویس‌ها"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-arrow-right"
        label="بازگشت به پیش‌نویس‌ها"
        outlined
        severity="secondary"
        @click="goBack"
      />
      <Button
        aria-label="بارگذاری فایل جدید"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-upload"
        label="بارگذاری فایل جدید"
        outlined
        severity="secondary"
        @click="uploadAnother"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Book, CheckCircle, ExternalLink, Music, User } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

import type { FinalizeResult, SaveFinalMetadataRequest } from '@/services/api/ingestion/types'

defineProps<{
  filename: string
  finalMetadata: SaveFinalMetadataRequest
  hasNext?: boolean
  nextLabel?: string
  publishResult: FinalizeResult
}>()

const emit = defineEmits<{
  back: []
  next: []
}>()

const router = useRouter()

function goBack() {
  emit('back')
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}

function uploadAnother() {
  router.push({ name: 'admin.ingestion' })
}
</script>
