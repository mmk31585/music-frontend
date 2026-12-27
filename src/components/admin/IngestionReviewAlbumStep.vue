<template>
  <div dir="rtl">
    <div class="mb-6">
      <h2 class="text-primary text-lg font-semibold">آلبوم</h2>
      <p class="text-secondary mt-1 text-sm leading-relaxed">
        اطلاعات آلبوم را بررسی، تأیید یا ویرایش کنید.
      </p>
    </div>

    <div class="mb-6 flex flex-wrap gap-4 sm:gap-5">
      <button
        v-if="ctx.embeddedCover.value && !embeddedCoverFailed"
        aria-label="انتخاب کاور توکار فایل"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.embeddedCover.value)"
      >
        <span class="text-tertiary text-xs font-medium">کاور توکار</span>
        <img
          :src="ctx.embeddedCover.value"
          alt="کاور توکار فایل"
          class="h-28 w-28 rounded-xl object-cover shadow-md ring-2 sm:h-32 sm:w-32"
          :class="
            ctx.finalMetadata.album.coverUrl === ctx.embeddedCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
          @error="onEmbeddedCoverError"
        />
      </button>

      <button
        v-if="ctx.suggestedAlbumCover.value"
        aria-label="انتخاب کاور از Spotify"
        class="focus-visible:ring-accent/50 flex flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.suggestedAlbumCover.value)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Music2 aria-hidden="true" class="text-success h-3.5 w-3.5" />
          <span dir="ltr">Spotify</span>
        </span>
        <img
          :src="ctx.suggestedAlbumCover.value"
          alt="کاور آلبوم از Spotify"
          class="h-28 w-28 rounded-xl object-cover shadow-md ring-2 sm:h-32 sm:w-32"
          :class="
            ctx.finalMetadata.album.coverUrl === ctx.suggestedAlbumCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <button
        v-if="ctx.suggestedLastfmAlbumCover.value"
        aria-label="انتخاب کاور از Last.fm"
        class="focus-visible:ring-accent/50 flex shrink-0 flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(ctx.suggestedLastfmAlbumCover.value)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Star aria-hidden="true" class="text-warning h-3.5 w-3.5" />
          <span dir="ltr">Last.fm</span>
        </span>
        <img
          :src="ctx.suggestedLastfmAlbumCover.value"
          alt="کاور آلبوم از Last.fm"
          class="h-28 w-28 rounded-xl object-cover shadow-md ring-2 sm:h-32 sm:w-32"
          :class="
            ctx.finalMetadata.album.coverUrl === ctx.suggestedLastfmAlbumCover.value
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <button
        v-if="mlAlbumCoverUrl"
        aria-label="انتخاب کاور از سرور ML"
        class="focus-visible:ring-accent/50 flex shrink-0 flex-col items-start gap-2 rounded-xl p-1 text-start focus-visible:ring-2 focus-visible:outline-none"
        type="button"
        @click="selectCover(mlAlbumCoverUrl)"
      >
        <span class="text-tertiary flex items-center gap-1 text-xs font-medium">
          <Bot aria-hidden="true" class="text-info h-3.5 w-3.5" />
          <span>سرور <span dir="ltr">ML</span></span>
        </span>
        <img
          :src="mlAlbumCoverUrl"
          alt="کاور آلبوم از سرور ML"
          class="h-28 w-28 rounded-xl object-cover shadow-md ring-2 sm:h-32 sm:w-32"
          :class="
            ctx.finalMetadata.album.coverUrl === mlAlbumCoverUrl
              ? 'ring-accent'
              : 'ring-transparent hover:ring-border-strong'
          "
        />
      </button>

      <div v-if="isCustomCover" class="shrink-0 p-1">
        <p class="text-tertiary mb-2 text-xs font-medium">انتخاب‌شده</p>
        <img
          :src="ctx.finalMetadata.album.coverUrl"
          alt="کاور انتخاب‌شده آلبوم"
          class="ring-accent h-28 w-28 rounded-xl object-cover shadow-md ring-2 sm:h-32 sm:w-32"
          @error="hideBrokenImage"
        />
      </div>

      <div class="flex shrink-0 flex-col items-start gap-2 p-1">
        <p class="text-tertiary text-xs font-medium">بارگذاری کاور</p>
        <label
          class="border-border-default bg-surface-2/60 text-tertiary hover:border-accent/50 hover:text-accent flex h-28 w-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors sm:h-32 sm:w-32 motion-reduce:transition-none"
          for="upload-album-cover"
        >
          <Upload aria-hidden="true" class="h-5 w-5" />
          <span class="mt-1.5 text-xs">انتخاب تصویر</span>
          <input
            id="upload-album-cover"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            type="file"
            @change="ctx.uploadAlbumCover"
          />
        </label>
      </div>
    </div>

    <!-- Fetch album data -->
    <div class="mb-6">
      <Button
        :disabled="ctx.enriching.value"
        :loading="ctx.enrichingAlbum.value"
        aria-label="دریافت اطلاعات آلبوم از اینترنت"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-cloud-download"
        label="دریافت اطلاعات از اینترنت"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.fetchSection('album')"
      />
      <p class="text-tertiary mt-1.5 text-xs">
        دریافت کاور و اطلاعات آلبوم از <span dir="ltr">MusicBrainz</span>،
        <span dir="ltr">Last.fm</span> و <span dir="ltr">Spotify</span>.
      </p>
    </div>

    <!-- Smart suggestion when similar existing album is found -->
    <div
      v-if="ctx.finalMetadata.album.action === 'create' && ctx.albumSearchResults.value.length > 0"
      class="bg-info-subtle/40 border-info/25 mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs"
    >
      <span class="text-secondary">
        آلبوم مشابه موجود است:
        <strong class="text-primary">{{ ctx.albumSearchResults.value[0]!.title }}</strong>
        (برای جلوگیری از ساخت آلبوم تکراری می‌توانید به آن متصل کنید)
      </span>
      <Button
        class="min-h-8! rounded-lg! px-3! text-xs!"
        label="اتصال به این آلبوم"
        outlined
        severity="info"
        size="small"
        type="button"
        @click="ctx.selectExistingAlbum(ctx.albumSearchResults.value[0]!)"
      />
    </div>

    <div class="mb-6">
      <p class="text-tertiary mb-2.5 text-sm font-medium">عملیات آلبوم</p>
      <div class="flex flex-wrap gap-2.5">
        <Button
          :outlined="ctx.finalMetadata.album.action !== 'create'"
          :severity="ctx.finalMetadata.album.action === 'create' ? 'primary' : 'secondary'"
          class="min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          size="small"
          @click="setAlbumAction('create')"
        >
          <Plus aria-hidden="true" class="me-1.5 h-4 w-4" />
          <span>ایجاد جدید</span>
        </Button>
        <Button
          :outlined="ctx.finalMetadata.album.action !== 'link'"
          :severity="ctx.finalMetadata.album.action === 'link' ? 'primary' : 'secondary'"
          class="min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          size="small"
          @click="setAlbumAction('link')"
        >
          <LinkIcon aria-hidden="true" class="me-1.5 h-4 w-4" />
          <span>استفاده از موجود</span>
        </Button>
        <Button
          :outlined="ctx.finalMetadata.album.action !== 'skip'"
          :severity="ctx.finalMetadata.album.action === 'skip' ? 'primary' : 'secondary'"
          class="min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          size="small"
          @click="setAlbumAction('skip')"
        >
          <Ban aria-hidden="true" class="me-1.5 h-4 w-4" />
          <span>بدون آلبوم (تک‌آهنگ)</span>
        </Button>
      </div>
    </div>

    <Message v-if="ctx.finalMetadata.album.action === 'skip'" :closable="false" class="mb-6" severity="info">
      این قطعه بدون آلبوم و به‌عنوان تک‌آهنگ منتشر می‌شود.
    </Message>

    <div v-if="ctx.finalMetadata.album.action === 'link'" class="mb-6">
      <label class="text-tertiary mb-2 block text-xs font-medium" for="album-search-input">
        جستجوی آلبوم‌های موجود
      </label>
      <IconField>
        <InputIcon>
          <Search aria-hidden="true" class="h-4 w-4" />
        </InputIcon>
        <InputText
          id="album-search-input"
          :model-value="ctx.albumSearchQuery.value"
          class="min-h-11 w-full"
          dir="auto"
          placeholder="عنوان آلبوم را وارد کنید…"
          @update:model-value="onAlbumSearchUpdate"
        />
      </IconField>

      <div
        v-if="ctx.albumSearchResults.value.length > 0"
        class="border-border-subtle bg-surface-1 mt-2 max-h-52 overflow-y-auto rounded-xl border"
      >
        <button
          v-for="a in ctx.albumSearchResults.value"
          :key="a.id"
          :aria-label="`انتخاب آلبوم ${a.title}`"
          class="hover:bg-surface-hover flex min-h-12 w-full items-center gap-3 px-3 py-2 text-start text-sm transition-colors motion-reduce:transition-none"
          :class="{ 'bg-accent-subtle': ctx.selectedAlbumId.value === a.id }"
          type="button"
          @click="ctx.selectExistingAlbum(a)"
        >
          <img
            v-if="a.coverUrl"
            :src="a.coverUrl"
            :alt="`کاور ${a.title}`"
            class="h-9 w-9 shrink-0 rounded-lg object-cover"
          />
          <div
            v-else
            class="bg-surface-active text-tertiary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          >
            <Image aria-hidden="true" class="h-4 w-4" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-primary truncate font-medium">{{ a.title }}</p>
            <p v-if="a.artistName" class="text-tertiary truncate text-[11px]">
              {{ a.artistName }}
            </p>
          </div>
        </button>
      </div>
      <p
        v-else-if="ctx.albumSearchQuery.value && !ctx.albumSearching.value"
        class="text-tertiary mt-2 text-xs"
      >
        آلبوم مشابهی یافت نشد.
      </p>
    </div>

    <div
      v-if="ctx.finalMetadata.album.action !== 'skip'"
      class="glass-panel border-border-subtle space-y-4 rounded-2xl border p-4 sm:p-5"
    >
      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label
            class="text-tertiary mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium"
            for="album-title-input"
          >
            <span>عنوان آلبوم</span>
            <template v-if="albumSuggestion">
              <Badge
                :severity="ctx.sourceSeverity(albumSuggestion.source)"
                :value="ctx.sourceLabel(albumSuggestion.source)"
                size="small"
              />
              <Badge
                :severity="ctx.confidenceSeverity(albumSuggestion.confidence)"
                :value="ctx.confidenceLabel(albumSuggestion.confidence)"
                size="small"
              />
            </template>
          </label>
          <InputText
            id="album-title-input"
            v-model="ctx.finalMetadata.album.title"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="عنوان آلبوم"
          />
        </div>

        <div>
          <label
            class="text-tertiary mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium"
            for="album-year-input"
          >
            <span>سال انتشار</span>
            <template v-if="yearSuggestion">
              <Badge
                :severity="ctx.sourceSeverity(yearSuggestion.source)"
                :value="ctx.sourceLabel(yearSuggestion.source)"
                size="small"
              />
              <Badge
                :severity="ctx.confidenceSeverity(yearSuggestion.confidence)"
                :value="ctx.confidenceLabel(yearSuggestion.confidence)"
                size="small"
              />
            </template>
          </label>
          <InputNumber
            v-model="ctx.finalMetadata.album.releaseYear"
            :use-grouping="false"
            class="w-full"
            input-class="min-h-11 w-full"
            input-id="album-year-input"
            placeholder="۲۰۲۴"
          />
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="album-genre-input">
            ژانر
          </label>
          <InputText
            id="album-genre-input"
            v-model="ctx.finalMetadata.album.genre"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="ژانر آلبوم"
          />
        </div>

        <div>
          <label class="text-tertiary mb-1.5 block text-xs font-medium" for="album-cover-url">
            نشانی کاور
          </label>
          <InputText
            id="album-cover-url"
            v-model="ctx.finalMetadata.album.coverUrl"
            class="min-h-11 w-full font-mono text-xs"
            dir="ltr"
            placeholder="https://…"
          />
        </div>
      </div>

      <div v-if="albumMbid">
        <label class="text-tertiary mb-1.5 block text-xs font-medium" for="album-mbid-input">
          شناسه <span dir="ltr">MusicBrainz Release ID</span>
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <InputText
            id="album-mbid-input"
            :model-value="albumMbid"
            class="text-secondary min-h-11 min-w-0 flex-1 font-mono text-xs"
            dir="ltr"
            disabled
          />
          <Button
            v-if="ctx.finalMetadata.album.musicbrainzReleaseId !== albumMbid"
            aria-label="اعمال شناسه MusicBrainz Release"
            class="min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
            icon="pi pi-check"
            label="اعمال"
            severity="success"
            size="small"
            @click="applyAlbumMbid(albumMbid)"
          />
          <CheckCircle v-else aria-hidden="true" class="text-success h-5 w-5 shrink-0" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Ban, Bot, CheckCircle, Image, Link as LinkIcon, Music2, Plus, Search, Star, Upload } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import { useIngestionReviewContext } from '@/composables/useIngestionReviewContext'

const ctx = useIngestionReviewContext()

const albumMbid = computed(() => ctx.enrichment.value?.musicbrainz?.albumMbid || '')
const albumSuggestion = computed(() => ctx.findSuggestion('album'))
const mlAlbumCoverUrl = computed(() => ctx.enrichment.value?.ml?.albumCoverUrl || '')
const yearSuggestion = computed(() => ctx.findSuggestion('year'))
const embeddedCoverFailed = ref(false)

watch(
  () => ctx.embeddedCover.value,
  () => {
    embeddedCoverFailed.value = false
  },
)

function onEmbeddedCoverError() {
  embeddedCoverFailed.value = true
  if (ctx.finalMetadata.album.coverUrl === ctx.embeddedCover.value) {
    ctx.finalMetadata.album.coverUrl =
      ctx.suggestedAlbumCover.value || ctx.suggestedLastfmAlbumCover.value || mlAlbumCoverUrl.value || ''
  }
}

const isCustomCover = computed(() => {
  const url = ctx.finalMetadata.album.coverUrl
  if (!url) return false
  return (
    url !== ctx.embeddedCover.value &&
    url !== ctx.suggestedAlbumCover.value &&
    url !== ctx.suggestedLastfmAlbumCover.value &&
    url !== mlAlbumCoverUrl.value
  )
})

function applyAlbumMbid(mbid: string) {
  ctx.finalMetadata.album.musicbrainzReleaseId = mbid
  ctx.hasUnsavedChanges.value = true
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}

function onAlbumSearchUpdate(value: string | undefined) {
  if (value === undefined) return
  ctx.albumSearchQuery.value = value
  ctx.debouncedAlbumSearch()
}

function selectCover(url: null | string) {
  if (!url) return
  ctx.finalMetadata.album.coverUrl = url
  ctx.hasUnsavedChanges.value = true
}

function setAlbumAction(action: 'create' | 'link' | 'skip') {
  ctx.finalMetadata.album.action = action
  if (action !== 'link') {
    ctx.finalMetadata.album.existingId = undefined
  }
  ctx.hasUnsavedChanges.value = true
}
</script>
