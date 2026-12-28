<!-- TODO LOW: Contains enrichment detail panel with heavy logic. Consider extracting to DraftEnrichmentPanel.vue component. -->
<template>
  <div class="mx-auto w-full max-w-6xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      description="فایل‌های صوتی را بارگذاری کنید تا متادیتا استخراج و پیش‌نویس ورود به کاتالوگ ساخته شود."
      eyebrow="مدیریت محتوا"
      title="ورود و بارگذاری موسیقی"
    />

    <!-- Upload Zone -->
    <section class="glass-panel border-border-subtle mb-6 overflow-hidden rounded-2xl border p-4 sm:mb-8 sm:p-5">
      <div
        :aria-label="uploading ? 'در حال بارگذاری و استخراج متادیتا' : 'فایل صوتی را بکشید و رها کنید یا برای انتخاب کلیک کنید'"
        class="relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 transition-colors sm:p-10 motion-reduce:transition-none"
        :class="
          isDragOver
            ? 'border-accent/60 bg-accent-subtle'
            : 'border-border-default hover:border-accent/40 hover:bg-surface-hover/50'
        "
        role="button"
        tabindex="0"
        @click="triggerFileInput"
        @dragleave.prevent="isDragOver = false"
        @dragover.prevent="isDragOver = true"
        @drop.prevent="handleDrop"
        @keydown.enter="triggerFileInput"
        @keydown.space.prevent="triggerFileInput"
      >
        <div v-if="!uploading" class="flex flex-col items-center gap-3 text-center">
          <div class="bg-surface-2 flex h-16 w-16 items-center justify-center rounded-2xl">
            <CloudUpload aria-hidden="true" class="text-tertiary h-8 w-8" />
          </div>
          <div>
            <p class="text-primary text-sm font-semibold">فایل‌های صوتی را اینجا بکشید و رها کنید</p>
            <p class="text-tertiary mt-1.5 text-xs leading-relaxed">
              امکان انتخاب چند فایل هم‌زمان —
              <span dir="ltr">MP3, FLAC, OGG, M4A, AAC</span>
              (حداکثر {{ toPersianDigits(200) }} مگابایت برای هر فایل)
            </p>
          </div>
          <Button
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-folder-open"
            label="انتخاب فایل‌ها"
            outlined
            severity="secondary"
            size="small"
            type="button"
          />
        </div>

        <div v-else class="flex flex-col items-center gap-3 text-center">
          <div class="bg-accent-subtle flex h-16 w-16 items-center justify-center rounded-2xl">
            <Loader2
              aria-hidden="true"
              class="text-accent h-8 w-8 animate-spin motion-reduce:animate-none"
            />
          </div>
          <div>
            <p class="text-primary text-sm font-semibold">در حال بارگذاری و استخراج متادیتا…</p>
            <p v-if="uploadProgress" class="text-tertiary mt-1 text-xs tabular-nums">
              {{ uploadProgress }}
            </p>
          </div>
          <Button
            class="text-danger! hover:bg-danger-subtle! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-times"
            label="لغو بارگذاری"
            severity="danger"
            size="small"
            text
            type="button"
            @click.stop="cancelUpload"
          />
        </div>

        <input
          ref="fileInputRef"
          accept=".mp3,.flac,.ogg,.m4a,.aac,audio/mpeg,audio/flac,audio/ogg,audio/mp4,audio/aac"
          aria-label="انتخاب فایل‌های صوتی"
          class="hidden"
          multiple
          type="file"
          @change="handleFileSelect"
        />
      </div>

      <!-- Batch Upload Queue -->
      <Transition name="fade">
        <div v-if="batchQueue.length > 0" class="mt-4 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-secondary text-xs font-semibold">
              صف بارگذاری دسته‌ای:
              {{ toPersianDigits(batchCompletedCount) }} از {{ toPersianDigits(batchQueue.length) }} فایل
              <span v-if="batchErrorCount > 0" class="text-danger ms-1">
                ({{ toPersianDigits(batchErrorCount) }} خطا)
              </span>
            </p>
            <div class="flex items-center gap-1.5">
              <Button
                v-if="!uploading && batchErrorCount > 0"
                class="min-h-8! rounded-lg! px-3! text-xs!"
                icon="pi pi-refresh"
                :label="`تلاش مجدد (${toPersianDigits(batchErrorCount)})`"
                outlined
                severity="warn"
                size="small"
                type="button"
                @click="retryFailedBatchItems"
              />
              <Button
                v-if="!uploading && firstReadyBatchDraftId"
                class="min-h-8! rounded-lg! px-3! text-xs!"
                icon="pi pi-arrow-left"
                icon-pos="right"
                label="شروع بررسی اولین قطعه"
                severity="success"
                size="small"
                type="button"
                @click="openReview(firstReadyBatchDraftId, readyBatchDraftIds)"
              />
              <Button
                v-if="!uploading"
                class="text-tertiary! hover:text-primary! min-h-8! rounded-lg! px-2.5! text-xs!"
                icon="pi pi-trash"
                label="پاک کردن لیست"
                severity="secondary"
                size="small"
                text
                type="button"
                @click="clearBatchQueue"
              />
            </div>
          </div>

          <ProgressBar
            v-if="batchQueue.length > 1"
            :show-value="false"
            :value="Math.round((batchCompletedCount / batchQueue.length) * 100)"
            class="h-1.5"
          />

          <ul class="border-border-subtle bg-surface-1/60 max-h-64 divide-y divide-white/5 overflow-y-auto rounded-xl border">
            <li
              v-for="item in batchQueue"
              :key="item.localId"
              class="flex flex-col gap-1.5 px-3.5 py-2.5"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-primary min-w-0 flex-1 truncate text-xs font-medium" dir="ltr">
                  {{ item.file.name }}
                </span>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge
                    :severity="batchItemSeverity(item.status)"
                    :value="
                      item.status === 'retrying' && item.retryCount
                        ? `تلاش مجدد (${toPersianDigits(item.retryCount)}/${toPersianDigits(MAX_UPLOAD_RETRIES)})`
                        : batchItemLabel(item.status)
                    "
                    class="shrink-0 text-[10px]!"
                  />
                  <Button
                    v-if="!uploading && item.status === 'error'"
                    class="min-h-7! rounded-lg! px-2.5! text-[11px]!"
                    icon="pi pi-refresh"
                    label="تلاش مجدد"
                    outlined
                    severity="warn"
                    size="small"
                    type="button"
                    @click="retrySingleBatchItem(item)"
                  />
                  <Button
                    v-if="item.draftId && item.status === 'done'"
                    class="min-h-7! rounded-lg! px-2.5! text-[11px]!"
                    label="بررسی"
                    outlined
                    severity="info"
                    size="small"
                    type="button"
                    @click="openReview(item.draftId, readyBatchDraftIds)"
                  />
                </div>
              </div>
              <ProgressBar
                v-if="item.status === 'uploading'"
                :show-value="false"
                :value="item.progress"
                class="h-1"
              />
              <p v-if="item.error" class="text-danger text-[11px] leading-relaxed">
                {{ item.error }}
              </p>
            </li>
          </ul>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="uploadError" class="mt-4">
          <Message :closable="true" severity="error" @close="uploadError = null">
            {{ uploadError }}
          </Message>
        </div>
      </Transition>
    </section>

    <!-- Enrichment Progress -->
    <Transition name="fade">
      <section
        v-if="enrichPollActive"
        class="glass-panel border-border-subtle mb-6 rounded-2xl border p-4 sm:mb-8 sm:p-5"
      >
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-3">
            <Loader2
              aria-hidden="true"
              class="text-info h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none"
            />
            <div>
              <p class="text-primary text-sm font-semibold">در حال غنی‌سازی متادیتا</p>
              <p class="text-tertiary mt-0.5 text-xs">
                در حال جستجو در <span dir="ltr">MusicBrainz</span>، <span dir="ltr">Last.fm</span> و
                <span dir="ltr">Spotify</span>…
              </p>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-3">
            <ProgressBar :show-value="false" :value="enrichPercent" class="h-1.5 w-32 sm:w-48" />
            <span class="text-tertiary w-14 text-end text-xs tabular-nums">
              {{ toPersianDigits(enrichAttempt) }}/{{ toPersianDigits(enrichMaxAttempts) }}
            </span>
          </div>
        </div>
      </section>
    </Transition>

    <!-- Extraction Results -->
    <Transition name="fade">
      <section
        v-if="uploadResult"
        class="glass-panel border-border-subtle mb-6 rounded-2xl border p-4 sm:mb-8 sm:p-6"
      >
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="text-primary text-lg font-semibold">نتایج استخراج متادیتا</h2>
            <Badge
              :severity="statusSeverity(uploadResult.status)"
              :value="statusLabel(uploadResult.status)"
            />
          </div>
          <Button
            v-if="uploadResult.status === 'pending' || uploadResult.status === 'enrichment_failed'"
            class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-11! rounded-xl! border! px-4! motion-reduce:transition-none"
            icon="pi pi-sparkles"
            label="غنی‌سازی الان"
            severity="info"
            size="small"
            type="button"
            @click="triggerEnrich(uploadResult.draftId)"
          />
        </div>

        <!-- Enrichment Suggestions -->
        <div
          v-if="showSuggestions"
          class="bg-accent-subtle border-accent/25 mb-6 rounded-xl border p-4 sm:p-5"
        >
          <h3 class="text-accent mb-4 flex items-center gap-2 text-sm font-semibold">
            <Wand2 aria-hidden="true" class="h-4 w-4" />
            پیشنهادهای غنی‌سازی
          </h3>

          <div
            v-if="uploadResult.coverArtUrl || spotifyAlbumCover || spotifyArtistImage || hasEmbeddedCover"
            class="mb-4 flex flex-wrap gap-4"
          >
            <div v-if="uploadResult.coverArtUrl">
              <p class="text-tertiary mb-1.5 text-xs font-medium">کاور توکار</p>
              <img
                :src="uploadResult.coverArtUrl"
                alt="کاور توکار فایل"
                class="ring-border-subtle h-24 w-24 rounded-xl object-cover shadow-xs ring-1"
                loading="lazy"
                @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
              />
            </div>
            <div v-else-if="hasEmbeddedCover">
              <p class="text-tertiary mb-1.5 text-xs font-medium">کاور توکار</p>
              <div
                class="border-border-default bg-surface-2 flex h-24 w-24 items-center justify-center rounded-xl border p-2 text-center"
              >
                <span class="text-tertiary text-[11px]">موجود در فایل</span>
              </div>
            </div>
            <div v-if="spotifyAlbumCover">
              <p class="text-tertiary mb-1.5 text-xs font-medium">
                کاور <span dir="ltr">Spotify</span>
              </p>
              <img
                :src="spotifyAlbumCover"
                alt="کاور آلبوم از Spotify"
                class="ring-success/50 h-24 w-24 rounded-xl object-cover shadow-xs ring-2"
                loading="lazy"
              />
            </div>
            <div v-if="spotifyArtistImage">
              <p class="text-tertiary mb-1.5 text-xs font-medium">تصویر هنرمند</p>
              <img
                :src="spotifyArtistImage"
                alt="تصویر هنرمند"
                class="ring-info/50 h-24 w-24 rounded-xl object-cover shadow-xs ring-2"
                loading="lazy"
              />
            </div>
          </div>

          <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="suggestion in suggestions"
              :key="suggestion.field"
              class="bg-surface-1/75 flex items-center gap-2 rounded-xl px-3 py-2.5"
            >
              <span class="text-tertiary w-20 shrink-0 text-xs font-medium">
                {{ suggestionFieldLabel(suggestion.field) }}
              </span>
              <span class="text-primary min-w-0 flex-1 truncate text-xs font-semibold">
                {{ suggestion.value }}
              </span>
              <div class="ms-auto flex shrink-0 items-center gap-1">
                <Badge
                  :severity="sourceSeverity(suggestion.source)"
                  :value="sourceLabel(suggestion.source)"
                  size="small"
                />
                <Badge
                  :severity="confidenceSeverity(suggestion.confidence)"
                  :value="confidenceLabel(suggestion.confidence)"
                  size="small"
                />
              </div>
            </div>
          </div>

          <div
            v-if="musicBrainzInfo || lastFmInfo"
            class="border-accent/20 text-secondary mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t pt-4 text-xs"
          >
            <span v-if="musicBrainzInfo" class="inline-flex items-center gap-1.5">
              <Book aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
              {{ musicBrainzInfo }}
            </span>
            <span v-if="lastFmInfo" class="inline-flex items-center gap-1.5">
              <Star aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
              {{ lastFmInfo }}
            </span>
          </div>
        </div>

        <!-- Extracted Metadata -->
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="(group, gIdx) in metadataGroups" :key="gIdx" class="space-y-2.5">
            <div v-for="field in group" :key="field.label" class="flex items-center gap-2">
              <span class="text-tertiary w-24 shrink-0 text-xs font-medium">
                {{ field.label }}
              </span>
              <span
                v-if="field.value"
                class="text-success inline-flex min-w-0 items-center gap-1.5 truncate text-xs"
              >
                <CheckCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                <span class="truncate">{{ field.value }}</span>
              </span>
              <span v-else class="text-warning inline-flex items-center gap-1.5 text-xs">
                <AlertCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                یافت نشد
              </span>
            </div>
          </div>
        </div>

        <div v-if="lyricsSnippet" class="border-border-subtle mt-5 border-t pt-5">
          <h3 class="text-secondary mb-2 text-sm font-medium">بخشی از متن ترانه</h3>
          <pre
            class="bg-surface-2 text-secondary max-h-36 overflow-y-auto rounded-xl p-3.5 text-xs leading-relaxed break-words whitespace-pre-wrap"
            dir="auto"
          >{{ lyricsSnippet }}</pre>
        </div>
      </section>
    </Transition>

    <!-- Drafts List -->
    <section class="mt-6 sm:mt-8">
      <div class="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 class="text-primary text-lg font-semibold">
          پیش‌نویس‌ها
          <span v-if="totalItems > 0" class="text-tertiary ms-1.5 text-sm font-normal tabular-nums">
            ({{ toPersianDigits(totalItems) }})
          </span>
        </h2>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="relative w-full sm:w-56">
            <input
              v-model="searchQuery"
              type="search"
              placeholder="جستجوی عنوان، هنرمند یا فایل..."
              class="bg-surface-1/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent h-10 w-full rounded-xl border px-3 text-xs outline-none transition-colors"
            />
          </div>
          <Button
            v-if="enrichableDrafts.length > 0"
            class="border-accent/30! text-accent! hover:bg-accent-subtle! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-sparkles"
            :label="`غنی‌سازی همه (${toPersianDigits(enrichableDrafts.length)})`"
            :loading="enrichingAll"
            outlined
            size="small"
            type="button"
            @click="enrichAllPending"
          />
          <Button
            v-if="bulkReviewHint"
            class="border-info/30! text-info! hover:bg-info-subtle! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-list"
            label="بررسی همه موارد آماده"
            outlined
            severity="info"
            size="small"
            type="button"
            @click="goBulkReview"
          />
          <div class="w-full overflow-x-auto sm:w-auto">
            <SelectButton
              v-model="statusFilter"
              :allow-empty="true"
              :options="statusOptions"
              class="text-xs whitespace-nowrap"
              option-label="label"
              option-value="value"
              @change="onFilterChange"
            />
          </div>
        </div>
      </div>

      <Transition name="fade">
        <Message v-if="bulkReviewHint" :closable="true" class="mb-4" severity="info">
          <div class="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Info aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>
              <strong>{{ toPersianDigits(draftsInReview) }}</strong>
              پیش‌نویس آماده بررسی دارید.
              <button
                aria-label="بررسی همه پیش‌نویس‌های آماده"
                class="cursor-pointer font-semibold underline"
                type="button"
                @click="goBulkReview"
              >
                شروع بررسی متوالی
              </button>
            </span>
          </div>
        </Message>
      </Transition>

      <Transition name="fade">
        <Message
          v-if="draftsError"
          :closable="true"
          class="mb-4"
          severity="error"
          @close="draftsError = null"
        >
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <span>{{ draftsError }}</span>
            <Button
              class="text-danger! hover:bg-danger-subtle! min-h-11! rounded-xl! px-3! motion-reduce:transition-none"
              icon="pi pi-refresh"
              label="تلاش مجدد"
              severity="danger"
              size="small"
              text
              type="button"
              @click="loadDrafts"
            />
          </div>
        </Message>
      </Transition>

      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border p-3 sm:p-4">
        <!-- Mobile Card List (320px–767px) -->
        <div class="space-y-3 md:hidden">
          <template v-if="loadingDrafts">
            <div
              v-for="i in 3"
              :key="i"
              class="bg-surface-active h-28 w-full animate-pulse rounded-xl motion-reduce:animate-none"
            />
          </template>

          <AdminEmptyState
            v-else-if="filteredDrafts.length === 0"
            description="برای شروع، یک فایل صوتی بارگذاری کنید یا فیلتر را تغییر دهید."
            icon="pi pi-cloud-upload"
            title="پیش‌نویسی یافت نشد"
          />

          <article
            v-for="draft in filteredDrafts"
            v-else
            :key="draft.id"
            class="border-border-subtle bg-surface-1/70 rounded-xl border p-3.5"
          >
            <div class="flex items-start justify-between gap-2.5">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <Circle
                    aria-hidden="true"
                    class="h-2.5 w-2.5 shrink-0"
                    :class="draft.hasCoverArt ? 'fill-success text-success' : 'fill-warning text-warning'"
                  />
                  <p class="text-primary truncate text-sm font-semibold">
                    {{ draft.title || draft.originalFilename }}
                  </p>
                </div>
                <p class="text-tertiary mt-0.5 truncate text-xs" dir="ltr">
                  {{ draft.originalFilename }}
                </p>
              </div>
              <Badge
                :severity="statusSeverity(draft.status)"
                :value="statusLabel(draft.status)"
                class="shrink-0"
              />
            </div>

            <div class="text-secondary mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              <p class="truncate">
                <span class="text-tertiary">هنرمند:</span>
                {{ draft.artist || 'یافت نشد' }}
              </p>
              <p class="tabular-nums">
                <span class="text-tertiary">مدت:</span>
                {{ formatTimePersian(draft.durationSeconds) }}
              </p>
              <p>
                <span class="text-tertiary">فرمت:</span>
                <span dir="ltr">{{ draft.format }}</span>
              </p>
              <p class="tabular-nums">
                <span class="text-tertiary">تاریخ:</span>
                {{ formatDateFa(draft.createdAt) }}
              </p>
            </div>

            <div class="border-border-subtle mt-3 flex items-center gap-2 border-t pt-3">
              <Button
                v-if="canReviewDraft(draft.status)"
                :icon="reviewActionIcon(draft.status)"
                :label="reviewActionLabel(draft.status)"
                class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-11! flex-1 rounded-xl! border! motion-reduce:transition-none"
                severity="info"
                size="small"
                type="button"
                @click="openReview(draft.id)"
              />
              <Button
                aria-label="حذف پیش‌نویس"
                class="text-danger! hover:bg-danger-subtle! min-h-11! min-w-11! rounded-xl! motion-reduce:transition-none"
                icon="pi pi-trash"
                severity="danger"
                size="small"
                text
                type="button"
                @click="confirmDelete(draft.id)"
              />
            </div>
          </article>
        </div>

        <!-- Desktop DataTable -->
        <div class="hidden overflow-x-auto md:block">
          <DataTable
            :empty-message="
              loadingDrafts ? ' ' : 'پیش‌نویسی یافت نشد. برای شروع یک فایل صوتی بارگذاری کنید.'
            "
            :loading="loadingDrafts"
            :value="filteredDrafts"
            class="w-full min-w-[760px]"
            size="small"
            striped-rows
          >
            <Column field="originalFilename" header="نام فایل" sortable>
              <template #body="{ data }">
                <div class="flex items-center gap-2">
                  <Circle
                    aria-hidden="true"
                    class="h-2.5 w-2.5 shrink-0"
                    :class="data.hasCoverArt ? 'fill-success text-success' : 'fill-warning text-warning'"
                  />
                  <span class="max-w-48 truncate" dir="ltr">{{ data.originalFilename }}</span>
                </div>
              </template>
            </Column>

            <Column field="title" header="عنوان" sortable>
              <template #body="{ data }">
                <span v-if="data.title" class="text-success inline-flex items-center gap-1.5">
                  <CheckCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                  {{ data.title }}
                </span>
                <span v-else class="text-warning inline-flex items-center gap-1.5">
                  <AlertCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                  یافت نشد
                </span>
              </template>
            </Column>

            <Column field="artist" header="هنرمند">
              <template #body="{ data }">
                <span v-if="data.artist" class="text-success inline-flex items-center gap-1.5">
                  <CheckCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                  <span>{{ data.artist }}</span>
                  <span
                    v-if="hasFeatArtists(data.artist)"
                    class="bg-info-subtle text-info ms-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                    dir="ltr"
                  >
                    feat.
                  </span>
                </span>
                <span v-else class="text-warning inline-flex items-center gap-1.5">
                  <AlertCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                  یافت نشد
                </span>
              </template>
            </Column>

            <Column class="w-20" field="format" header="فرمت">
              <template #body="{ data }">
                <span dir="ltr">{{ data.format }}</span>
              </template>
            </Column>

            <Column field="durationSeconds" header="مدت زمان">
              <template #body="{ data }">
                <span class="tabular-nums">{{ formatTimePersian(data.durationSeconds) }}</span>
              </template>
            </Column>

            <Column class="w-32" field="status" header="وضعیت">
              <template #body="{ data }">
                <Badge
                  :severity="statusSeverity(data.status)"
                  :value="statusLabel(data.status)"
                />
              </template>
            </Column>

            <Column class="w-36" field="createdAt" header="زمان بارگذاری">
              <template #body="{ data }">
                <span class="tabular-nums">{{ formatDateFa(data.createdAt) }}</span>
              </template>
            </Column>

            <Column class="w-36" header="عملیات">
              <template #body="{ data }">
                <div class="flex items-center gap-1">
                  <Button
                    v-if="canReviewDraft(data.status)"
                    :icon="reviewActionIcon(data.status)"
                    :label="reviewActionLabel(data.status)"
                    class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-11! rounded-xl! border! px-3! motion-reduce:transition-none"
                    severity="info"
                    size="small"
                    type="button"
                    @click="openReview(data.id)"
                  />
                  <Button
                    aria-label="حذف پیش‌نویس"
                    class="text-danger! hover:bg-danger-subtle! min-h-11! min-w-11! rounded-xl! motion-reduce:transition-none"
                    icon="pi pi-trash"
                    severity="danger"
                    size="small"
                    text
                    type="button"
                    @click="confirmDelete(data.id)"
                  />
                </div>
              </template>
            </Column>
          </DataTable>
        </div>

        <Paginator
          v-if="totalItems > 0"
          :first="(currentPage - 1) * pageSize"
          :rows="pageSize"
          :total-records="totalItems"
          class="mt-4"
          @page="handlePageChange"
        />
      </div>
    </section>

    <!-- Delete Confirmation Dialog -->
    <AdminDeleteConfirm
      v-model:visible="deleteDialogVisible"
      :deleting="deleting"
      confirm-label="حذف پیش‌نویس"
      description="آیا از حذف این پیش‌نویس مطمئن هستید؟ این عمل قابل بازگشت نیست و فایل صوتی و تمام متادیتای مرتبط به‌طور دائمی حذف می‌شوند."
      title="حذف پیش‌نویس"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  Book,
  CheckCircle,
  Circle,
  CloudUpload,
  Info,
  Loader2,
  Star,
  Wand2,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type {
  DraftListItem,
  EnrichmentResult,
  UploadResponse,
} from '@/services/api/ingestion/types'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import { useEnrichmentPolling } from '@/composables/admin'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const ingestionApi = useIngestionApi()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragOver = ref(false)
const MAX_UPLOAD_RETRIES = 3
const BATCH_UPLOAD_PACING_MS = 650

type BatchItemStatus = 'done' | 'duplicate' | 'enriching' | 'error' | 'queued' | 'retrying' | 'uploading'

interface BatchUploadItem {
  draftId?: string
  error?: string
  file: File
  localId: string
  progress: number
  retryCount?: number
  status: BatchItemStatus
}

const batchQueue = ref<BatchUploadItem[]>([])
const enrichingAll = ref(false)

const batchCompletedCount = computed(
  () => batchQueue.value.filter((i) => i.status === 'done' || i.status === 'enriching').length,
)
const batchErrorCount = computed(() => batchQueue.value.filter((i) => i.status === 'error').length)
const firstReadyBatchDraftId = computed(
  () => batchQueue.value.find((i) => i.status === 'done' && Boolean(i.draftId))?.draftId ?? null,
)
const readyBatchDraftIds = computed(() =>
  batchQueue.value
    .filter((i) => i.status === 'done' && Boolean(i.draftId))
    .map((i) => i.draftId as string),
)
const enrichableDrafts = computed(() =>
  drafts.value.filter((d) => d.status === 'pending' || d.status === 'enrichment_failed'),
)

const uploading = ref(false)
let uploadAbort: AbortController | null = null
const uploadProgress = ref('')
const uploadError = ref<null | string>(null)
const uploadResult = ref<null | UploadResponse>(null)

const enrichMaxAttempts = 30
const {
  attempts: enrichAttempt,
  polling: enrichPollActive,
  start: startPolling,
  stop: stopPolling,
} = useEnrichmentPolling()

const enrichmentResult = ref<EnrichmentResult | null>(null)

const statusOptions = [
  { label: 'همه', value: '' },
  { label: 'در انتظار', value: 'pending' },
  { label: 'در حال غنی‌سازی', value: 'enriching' },
  { label: 'آماده بررسی', value: 'review' },
  { label: 'تأیید‌شده', value: 'accepted' },
  { label: 'رد‌شده', value: 'rejected' },
  { label: 'منتشر‌شده', value: 'published' },
  { label: 'خطای غنی‌سازی', value: 'enrichment_failed' },
]
const statusFilter = ref<null | string>(
  typeof route.query.status === 'string' ? route.query.status : '',
)
const searchQuery = ref('')

const filteredDrafts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return drafts.value
  return drafts.value.filter((d) => {
    const hay = `${d.title ?? ''} ${d.artist ?? ''} ${d.album ?? ''} ${d.originalFilename ?? ''}`.toLowerCase()
    return hay.includes(q)
  })
})
const drafts = ref<DraftListItem[]>([])
const loadingDrafts = ref(false)
const draftsError = ref<null | string>(null)
const currentPage = ref(1)
const pageSize = ref(20)
const totalItems = ref(0)

const enrichPercent = computed(() => (enrichAttempt.value / enrichMaxAttempts) * 100)

const draftsInReview = computed(
  () => drafts.value.filter((d) => d.status === 'review' || d.status === 'needs_review').length,
)
const bulkReviewHint = computed(() => draftsInReview.value >= 10)

// ── Delete draft ──
const deleteDialogVisible = ref(false)
const deleteTargetId = ref<null | string>(null)
const deleting = ref(false)

const lyricsSnippet = computed(() => {
  const lyrics = uploadResult.value?.extractedMetadata?.lyrics
  if (!lyrics) return ''
  return lyrics.split('\n').slice(0, 5).join('\n')
})

const metadataGroups = computed(() => [
  [
    { label: 'عنوان', value: uploadResult.value?.extractedMetadata?.title },
    { label: 'هنرمند', value: uploadResult.value?.extractedMetadata?.artist },
    { label: 'آلبوم', value: uploadResult.value?.extractedMetadata?.album },
    { label: 'هنرمند آلبوم', value: uploadResult.value?.extractedMetadata?.albumArtist },
  ],
  [
    {
      label: 'سال',
      value: uploadResult.value?.extractedMetadata?.year
        ? toPersianDigits(uploadResult.value.extractedMetadata.year)
        : '',
    },
    { label: 'ژانر', value: uploadResult.value?.extractedMetadata?.genre },
    {
      label: 'شماره قطعه',
      value: formatTrack(
        uploadResult.value?.extractedMetadata?.trackNumber,
        uploadResult.value?.extractedMetadata?.trackTotal,
      ),
    },
    {
      label: 'شماره دیسک',
      value: formatTrack(
        uploadResult.value?.extractedMetadata?.discNumber,
        uploadResult.value?.extractedMetadata?.discTotal,
      ),
    },
  ],
  [
    {
      label: 'مدت زمان',
      value: uploadResult.value?.durationSeconds
        ? formatTimePersian(uploadResult.value.durationSeconds)
        : '',
    },
    {
      label: 'بیت‌ریت',
      value: uploadResult.value?.bitrate
        ? `${toPersianDigits(uploadResult.value.bitrate)} کیلوبیت`
        : '',
    },
    { label: 'فرمت', value: uploadResult.value?.format },
    { label: 'آهنگساز', value: uploadResult.value?.extractedMetadata?.composer },
  ],
])

const suggestions = computed(() => enrichmentResult.value?.suggestions || [])
const showSuggestions = computed(() => suggestions.value.length > 0)

const spotifyAlbumCover = computed(() => enrichmentResult.value?.spotify?.albumCoverUrl || null)
const spotifyArtistImage = computed(() => enrichmentResult.value?.spotify?.artistImageUrl || null)

const hasEmbeddedCover = computed(() => uploadResult.value?.extractedMetadata?.hasCoverArt || false)

const musicBrainzInfo = computed(() => {
  const mb = enrichmentResult.value?.musicbrainz
  if (!mb) return null
  if (!mb.artistName && !mb.albumName && !mb.releaseYear) return null
  const parts: string[] = []
  if (mb.artistName) parts.push(`هنرمند: ${mb.artistName}`)
  if (mb.albumName) parts.push(`آلبوم: ${mb.albumName}`)
  if (mb.releaseYear) parts.push(`سال: ${toPersianDigits(mb.releaseYear)}`)
  if (mb.genres?.length) parts.push(`ژانرها: ${mb.genres.slice(0, 4).join('، ')}`)
  return parts.join(' \u00B7 ')
})

const lastFmInfo = computed(() => {
  const lf = enrichmentResult.value?.lastfm
  if (!lf) return null
  if (!lf.playCount && !lf.listenerCount && !lf.tags?.length) return null
  const parts: string[] = []
  if (lf.playCount) parts.push(`${toPersianDigits(lf.playCount.toLocaleString('en-US'))} پخش`)
  if (lf.listenerCount) {
    parts.push(`${toPersianDigits(lf.listenerCount.toLocaleString('en-US'))} شنونده`)
  }
  if (lf.tags?.length) parts.push(`برچسب‌ها: ${lf.tags.slice(0, 4).join('، ')}`)
  return parts.join(' \u00B7 ')
})

function batchItemLabel(status: BatchItemStatus): string {
  switch (status) {
    case 'done':
      return 'انجام شد'
    case 'duplicate':
      return 'تکراری'
    case 'enriching':
      return 'در حال غنی‌سازی'
    case 'error':
      return 'خطا'
    case 'queued':
      return 'در صف'
    case 'retrying':
      return 'تلاش مجدد'
    case 'uploading':
      return 'در حال بارگذاری'
  }
}

function batchItemSeverity(status: BatchItemStatus) {
  switch (status) {
    case 'done':
      return 'success'
    case 'duplicate':
      return 'warn'
    case 'enriching':
    case 'uploading':
      return 'info'
    case 'error':
      return 'danger'
    case 'queued':
    case 'retrying':
      return 'warn'
  }
}

function cancelUpload() {
  uploadAbort?.abort()
  uploadAbort = null
  uploading.value = false
  uploadProgress.value = ''
  enrichPollingStop()
}

function canReviewDraft(status: string): boolean {
  return (
    status === 'pending' ||
    status === 'review' ||
    status === 'needs_review' ||
    status === 'enrichment_failed' ||
    status === 'accepted' ||
    status === 'approved'
  )
}

function clearBatchQueue() {
  batchQueue.value = []
}

function confidenceLabel(confidence: string): string {
  switch (confidence) {
    case 'exact_match':
      return 'دقیق'
    case 'fallback':
      return 'جایگزین'
    case 'fuzzy':
      return 'تقریبی'
    default:
      return confidence
  }
}

function confidenceSeverity(confidence: string) {
  switch (confidence) {
    case 'exact_match':
      return 'success'
    case 'fallback':
      return 'danger'
    case 'fuzzy':
      return 'warn'
    default:
      return undefined
  }
}

function confirmDelete(draftId: string) {
  deleteTargetId.value = draftId
  deleteDialogVisible.value = true
}

async function enrichAllPending() {
  const targets = enrichableDrafts.value
  if (targets.length === 0 || enrichingAll.value) return
  enrichingAll.value = true
  let started = 0
  let failed = 0
  try {
    for (const draft of targets) {
      try {
        await ingestionApi.enrichDraft(draft.id)
        started++
      } catch {
        failed++
      }
    }
    if (started > 0) {
      toast.add({
        detail: `${toPersianDigits(started)} پیش‌نویس برای غنی‌سازی ارسال شد.`,
        life: 3500,
        severity: 'success',
        summary: 'غنی‌سازی دسته‌ای شروع شد',
      })
    }
    if (failed > 0) {
      toast.add({
        detail: `شروع غنی‌سازی برای ${toPersianDigits(failed)} پیش‌نویس با خطا مواجه شد.`,
        life: 4500,
        severity: 'warn',
        summary: 'خطای جزئی در غنی‌سازی',
      })
    }
    await loadDrafts()
  } finally {
    enrichingAll.value = false
  }
}

function enrichPollingStart(draftId: string) {
  startPolling(draftId, {
    maxAttempts: enrichMaxAttempts,
    onComplete: (detail) => {
      if (detail.enrichedMetadata?.enrichment_attempted) {
        enrichmentResult.value = detail.enrichedMetadata
      }
      if (uploadResult.value) {
        uploadResult.value = { ...uploadResult.value, status: detail.status }
      }
      loadDrafts()
    },
    onTimeout: () => {
      uploadError.value = `زمان غنی‌سازی پس از ${toPersianDigits(60)} ثانیه به پایان رسید.`
    },
  })
}

function enrichPollingStop() {
  stopPolling()
}

function formatDateFa(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return dateStr
    return toPersianDigits(
      new Intl.DateTimeFormat('fa-IR', {
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        month: 'short',
      }).format(d),
    )
  } catch {
    return dateStr
  }
}

function formatTrack(num?: number, total?: number): string {
  if (!num && !total) return ''
  if (num && total) return `${toPersianDigits(num)} از ${toPersianDigits(total)}`
  if (num) return toPersianDigits(num)
  return ''
}

function goBulkReview() {
  const reviewId = drafts.value.find(
    (d) => d.status === 'review' || d.status === 'needs_review',
  )?.id
  if (reviewId) {
    router.push({ name: 'admin.ingestion.review', params: { id: reviewId } })
  }
}

async function handleDelete() {
  if (!deleteTargetId.value) return
  deleting.value = true
  try {
    await ingestionApi.deleteDraft(deleteTargetId.value)
    drafts.value = drafts.value.filter((d) => d.id !== deleteTargetId.value)
    totalItems.value = Math.max(0, totalItems.value - 1)
    toast.add({
      detail: 'پیش‌نویس با موفقیت و به‌طور دائمی حذف شد.',
      life: 3000,
      severity: 'success',
      summary: 'پیش‌نویس حذف شد',
    })
    deleteDialogVisible.value = false
    deleteTargetId.value = null
  } catch (err: unknown) {
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    toast.add({
      detail: msg || 'حذف پیش‌نویس با خطا مواجه شد.',
      life: 5000,
      severity: 'error',
      summary: 'خطا در حذف',
    })
  } finally {
    deleting.value = false
  }
}

function handleDrop(e: DragEvent) {
  isDragOver.value = false
  if (uploading.value) return
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    uploadFiles(Array.from(files))
  }
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    uploadFiles(Array.from(files))
  }
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

function handlePageChange(event: { first: number; rows: number }) {
  currentPage.value = Math.floor(event.first / event.rows) + 1
  pageSize.value = event.rows
  loadDrafts()
}

function hasFeatArtists(artist: string): boolean {
  if (!artist) return false
  return (
    /[[(]\s*(?:feat\.?|ft\.?|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور)\s+/i.test(artist) ||
    /\s+(?:feat\.|ft\.)\s*|\s+(?:feat|ft|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور|and|x|×|و)\s+|[,،&;/+]/i.test(
      artist,
    )
  )
}

function inferAudioMimeType(file: File): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'aac':
      return 'audio/aac'
    case 'flac':
      return 'audio/flac'
    case 'm4a':
      return 'audio/mp4'
    case 'mp3':
      return 'audio/mpeg'
    case 'ogg':
      return 'audio/ogg'
    default:
      return 'application/octet-stream'
  }
}

function isSupportedAudioFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return (
    ['aac', 'flac', 'm4a', 'mp3', 'ogg'].includes(ext) ||
    file.type.startsWith('audio/')
  )
}

async function loadDrafts() {
  loadingDrafts.value = true
  draftsError.value = null
  try {
    const response = await ingestionApi.listDrafts({
      limit: pageSize.value,
      page: currentPage.value,
      status: statusFilter.value || undefined,
    })
    drafts.value = response.items || []
    totalItems.value = response.total || 0
  } catch (err) {
    console.error('Failed to load drafts:', err)
    drafts.value = []
    totalItems.value = 0
    draftsError.value = 'بارگذاری فهرست پیش‌نویس‌ها با خطا مواجه شد.'
  } finally {
    loadingDrafts.value = false
  }
}

function onFilterChange() {
  currentPage.value = 1
  void router.replace({
    query: statusFilter.value ? { ...route.query, status: statusFilter.value } : { ...route.query, status: undefined },
  })
  loadDrafts()
}

function openReview(id: string, queueIds?: string[]) {
  router.push({
    name: 'admin.ingestion.review',
    params: { id },
    query: queueIds && queueIds.length > 1 ? { queue: queueIds.join(',') } : undefined,
  })
}

function reviewActionIcon(status: string): string {
  return status === 'accepted' || status === 'approved' ? 'pi pi-check-circle' : 'pi pi-eye'
}

function reviewActionLabel(status: string): string {
  return status === 'accepted' || status === 'approved' ? 'بررسی و انتشار' : 'بررسی'
}

function sourceLabel(source: string): string {
  switch (source) {
    case 'file':
      return 'فایل'
    case 'lastfm':
      return 'Last.fm'
    case 'lrclib':
      return 'LRCLIB'
    case 'ml':
      return 'ML'
    case 'musicbrainz':
      return 'MusicBrainz'
    case 'spotify':
      return 'Spotify'
    default:
      return source
  }
}

function sourceSeverity(source: string) {
  switch (source) {
    case 'file':
      return 'info'
    case 'lastfm':
      return 'help'
    case 'musicbrainz':
      return 'warn'
    case 'spotify':
      return 'success'
    default:
      return undefined
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case 'accepted':
    case 'approved':
      return 'تأیید‌شده'
    case 'enriching':
      return 'در حال غنی‌سازی'
    case 'enrichment_failed':
      return 'خطای غنی‌سازی'
    case 'needs_review':
      return 'نیازمند بررسی'
    case 'pending':
      return 'در انتظار'
    case 'published':
      return 'منتشر‌شده'
    case 'refetching':
      return 'در حال دریافت مجدد'
    case 'rejected':
      return 'رد‌شده'
    case 'review':
      return 'آماده بررسی'
    default:
      return status
  }
}

function statusSeverity(status: string) {
  switch (status) {
    case 'accepted':
    case 'approved':
      return 'success'
    case 'enriching':
      return 'info'
    case 'enrichment_failed':
      return 'danger'
    case 'needs_review':
      return 'info'
    case 'pending':
      return 'warn'
    case 'published':
      return 'success'
    case 'refetching':
      return 'info'
    case 'rejected':
      return 'danger'
    case 'review':
      return 'info'
    default:
      return undefined
  }
}

function suggestionFieldLabel(field: string): string {
  const map: Record<string, string> = {
    album: 'آلبوم',
    album_cover_url: 'کاور آلبوم',
    album_cover_url_lastfm: 'کاور آلبوم',
    artist: 'هنرمند',
    artist_bio: 'زندگی‌نامه',
    artist_image_url: 'تصویر هنرمند',
    genre: 'ژانر',
    lyrics: 'متن ترانه',
    lyrics_type: 'نوع متن',
    title: 'عنوان',
    year: 'سال انتشار',
  }
  return map[field] || field
}

async function triggerEnrich(draftId: string) {
  try {
    await ingestionApi.enrichDraft(draftId)
    enrichPollingStart(draftId)
  } catch (err) {
    console.error('Failed to start enrichment:', err)
    uploadError.value = 'شروع غنی‌سازی متادیتا با خطا مواجه شد.'
  }
}

function triggerFileInput() {
  if (!uploading.value) {
    fileInputRef.value?.click()
  }
}

function isRetryableUploadError(err: unknown): boolean {
  const e = err as null | {
    code?: string
    message?: string
    response?: { status?: number }
    status?: number
  }
  const status = e?.response?.status ?? e?.status
  if (status === 429 || status === 408 || (typeof status === 'number' && status >= 500 && status <= 504)) {
    return true
  }
  const code = (e?.code || '').toUpperCase()
  if (code === 'ERR_NETWORK' || code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
    return true
  }
  const msg = (e?.message || '').toLowerCase()
  return msg.includes('too many requests') || msg.includes('rate limit') || msg.includes('network error') || msg.includes('429')
}

function getRetryDelayMs(err: unknown, attempt: number): number {
  const e = err as null | {
    response?: { headers?: Record<string, string | undefined>; status?: number }
  }
  const retryAfterHeader = e?.response?.headers?.['retry-after'] ?? e?.response?.headers?.['Retry-After']
  if (retryAfterHeader) {
    const secs = Number(retryAfterHeader)
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(20_000, Math.round(secs * 1000))
    }
  }
  const base = 1500 * Math.pow(2, attempt - 1)
  const jitter = Math.round(Math.random() * 400)
  return Math.min(15_000, base + jitter)
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      resolve()
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function processBatchItem(
  item: BatchUploadItem,
  displayIndex: number,
  totalCount: number,
  signal: AbortSignal,
  isSingle: boolean,
): Promise<boolean> {
  item.error = undefined
  item.retryCount = 0

  for (let attempt = 0; attempt <= MAX_UPLOAD_RETRIES; attempt++) {
    if (signal.aborted) return false
    if (attempt > 0) {
      item.status = 'retrying'
      item.retryCount = attempt
      uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)} — تلاش مجدد ${toPersianDigits(attempt)}/${toPersianDigits(MAX_UPLOAD_RETRIES)}...`
    } else {
      item.status = 'uploading'
      item.progress = 0
      uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)}: ${item.file.name}`
    }

    try {
      const result = await uploadSingleAudioFile(
        item.file,
        (pct, loaded, total) => {
          item.progress = pct
          const mbLoaded = (loaded / 1024 / 1024).toFixed(1)
          const mbTotal = (total / 1024 / 1024).toFixed(1)
          uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)} — ${toPersianDigits(pct)}٪ (${toPersianDigits(mbLoaded)} از ${toPersianDigits(mbTotal)} مگابایت)`
        },
        signal,
      )

      item.draftId = result.draftId
      item.progress = 100
      item.retryCount = 0

      if (isSingle) {
        uploadResult.value = result
      }

      // Automatically trigger enrichment if not already running (best-effort with gentle delay)
      if (result.status === 'pending' || result.status === 'enrichment_failed') {
        item.status = 'enriching'
        try {
          await sleepAbortable(250, signal)
          await ingestionApi.enrichDraft(result.draftId)
          item.status = 'done'
          if (isSingle) {
            enrichPollingStart(result.draftId)
          }
        } catch {
          // Upload succeeded even if auto-enrich could not be queued immediately
          item.status = 'done'
        }
      } else {
        item.status = result.status === 'enriching' || result.status === 'refetching' ? 'enriching' : 'done'
        if (isSingle && (result.status === 'enriching' || result.status === 'refetching')) {
          enrichPollingStart(result.draftId)
        }
      }
      return true
    } catch (err) {
      const errObj = err as null | {
        code?: string
        message?: string
        response?: { status?: number }
        status?: number
      }
      if (errObj?.code === 'ERR_CANCELED' || errObj?.message === 'canceled' || signal.aborted) {
        item.status = 'error'
        item.error = 'بارگذاری لغو شد.'
        return false
      }

      const httpStatus = errObj?.response?.status ?? errObj?.status
      const errMsg = (errObj?.message || '').toLowerCase()
      if (
        httpStatus === 409 ||
        errMsg.includes('already exists') ||
        errMsg.includes('duplicate')
      ) {
        item.status = 'duplicate'
        item.error = 'این فایل قبلاً در کاتالوگ یا صف بررسی ثبت شده است.'
        return false
      }

      const canRetry = attempt < MAX_UPLOAD_RETRIES && isRetryableUploadError(err)
      if (canRetry) {
        const delayMs = getRetryDelayMs(err, attempt + 1)
        item.status = 'retrying'
        item.retryCount = attempt + 1
        item.error =
          errObj?.response?.status === 429
            ? `محدودیت درخواست سرور (429) — تلاش مجدد پس از ${toPersianDigits(Math.ceil(delayMs / 1000))} ثانیه...`
            : `خطای موقت — تلاش مجدد پس از ${toPersianDigits(Math.ceil(delayMs / 1000))} ثانیه...`
        await sleepAbortable(delayMs, signal)
        continue
      }

      item.status = 'error'
      item.error =
        errObj?.response?.status === 429
          ? 'تعداد درخواست‌ها بیش از حد مجاز بود. چند لحظه صبر کنید و «تلاش مجدد» را بزنید.'
          : errObj?.message || 'بارگذاری فایل ناموفق بود.'
      return false
    }
  }
  return false
}

async function runBatchItems(items: BatchUploadItem[], isSingle: boolean) {
  uploading.value = true
  uploadError.value = null
  uploadAbort = new AbortController()
  const signal = uploadAbort.signal

  let successCount = 0
  let failCount = 0

  try {
    for (let i = 0; i < items.length; i++) {
      if (signal.aborted) break
      const ok = await processBatchItem(items[i]!, i + 1, items.length, signal, isSingle)
      if (ok) successCount++
      else failCount++

      // Pace consecutive uploads to avoid tripping backend rate limiters (HTTP 429)
      if (i < items.length - 1 && !signal.aborted) {
        await sleepAbortable(BATCH_UPLOAD_PACING_MS, signal)
      }
    }

    await loadDrafts()

    if (!isSingle && (successCount > 0 || failCount > 0)) {
      toast.add({
        detail:
          failCount > 0
            ? `${toPersianDigits(successCount)} فایل با موفقیت بارگذاری شد (${toPersianDigits(failCount)} خطا — می‌توانید دوباره تلاش کنید).`
            : `${toPersianDigits(successCount)} فایل با موفقیت بارگذاری و برای غنی‌سازی ارسال شد.`,
        life: 4500,
        severity: failCount > 0 ? 'warn' : 'success',
        summary: 'بارگذاری دسته‌ای انجام شد',
      })
    } else if (failCount > 0 && isSingle) {
      uploadError.value = items[0]?.error || 'بارگذاری فایل ناموفق بود. لطفاً دوباره تلاش کنید.'
    }
  } finally {
    uploading.value = false
    uploadProgress.value = ''
    uploadAbort = null
  }
}

async function retrySingleBatchItem(item: BatchUploadItem) {
  if (uploading.value) return
  item.status = 'queued'
  item.error = undefined
  item.progress = 0
  await runBatchItems([item], false)
}

async function retryFailedBatchItems() {
  if (uploading.value) return
  const failed = batchQueue.value.filter((i) => i.status === 'error')
  if (failed.length === 0) return
  for (const item of failed) {
    item.status = 'queued'
    item.error = undefined
    item.progress = 0
  }
  await runBatchItems(failed, false)
}

async function uploadFiles(rawFiles: File[]) {
  const audioFiles = rawFiles.filter(isSupportedAudioFile)
  const skipped = rawFiles.length - audioFiles.length
  if (skipped > 0) {
    toast.add({
      detail: `${toPersianDigits(skipped)} فایل پشتیبانی‌نشده نادیده گرفته شد.`,
      life: 4000,
      severity: 'warn',
      summary: 'فرمت نامعتبر',
    })
  }
  if (audioFiles.length === 0) return

  enrichPollingStop()
  uploadResult.value = null
  enrichmentResult.value = null
  uploadProgress.value = ''

  const seenKeys = new Set<string>()
  const items: BatchUploadItem[] = audioFiles.map((file, idx) => {
    const fileKey = `${file.name.toLowerCase()}::${file.size}`
    const isDuplicateInBatch = seenKeys.has(fileKey)
    seenKeys.add(fileKey)
    return {
      error: isDuplicateInBatch ? 'این فایل تکراری در همین صف انتخاب شده است.' : undefined,
      file,
      localId: `${Date.now()}-${idx}-${file.name}`,
      progress: 0,
      retryCount: 0,
      status: isDuplicateInBatch ? 'duplicate' : 'queued',
    }
  })
  batchQueue.value = items
  const queuedItems = items.filter((item) => item.status === 'queued')
  if (queuedItems.length === 0) return
  await runBatchItems(queuedItems, queuedItems.length === 1)
}

function putFileWithProgress(
  url: string,
  file: File,
  contentType: string,
  onProgress: (pct: number, loadedBytes: number, totalBytes: number) => void,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url, true)
    xhr.setRequestHeader('Content-Type', contentType)

    const onAbort = () => xhr.abort()
    signal.addEventListener('abort', onAbort, { once: true })

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.round((ev.loaded / ev.total) * 100), ev.loaded, ev.total)
      }
    }

    xhr.onload = () => {
      signal.removeEventListener('abort', onAbort)
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      const err = new Error(
        `آپلود مستقیم به فضای ذخیره‌سازی ناموفق بود (HTTP ${xhr.status}${xhr.statusText ? ` ${xhr.statusText}` : ''})`,
      ) as Error & { status?: number }
      err.status = xhr.status
      reject(err)
    }

    xhr.onerror = () => {
      signal.removeEventListener('abort', onAbort)
      const err = new Error('خطای شبکه در آپلود مستقیم به فضای ذخیره‌سازی (لطفاً CORS یا اتصال اینترنت را بررسی کنید)') as Error & {
        code?: string
      }
      err.code = 'ERR_NETWORK'
      reject(err)
    }

    xhr.onabort = () => {
      signal.removeEventListener('abort', onAbort)
      const err = new Error('canceled') as Error & { code?: string }
      err.code = 'ERR_CANCELED'
      reject(err)
    }

    xhr.send(file)
  })
}

async function uploadSingleAudioFile(
  file: File,
  onProgress: (pct: number, loadedBytes: number, totalBytes: number) => void,
  signal: AbortSignal,
): Promise<UploadResponse> {
  const contentType = inferAudioMimeType(file)
  const LARGE_FILE_THRESHOLD = 4 * 1024 * 1024

  const onUploadProgress = (progressEvent: { loaded: number; total?: number }) => {
    if (progressEvent.total) {
      const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100)
      onProgress(pct, progressEvent.loaded, progressEvent.total)
    }
  }

  if (file.size > LARGE_FILE_THRESHOLD) {
    const prepared = await ingestionApi.prepareUpload(
      file.name,
      contentType,
      file.size,
      undefined,
      { signal },
    )

    // For files > 4MB, never fall back to the serverless multipart endpoint
    // (Vercel hard limit is 4.5MB and returns 413 before reaching Go).
    await putFileWithProgress(prepared.uploadUrl, file, contentType, onProgress, signal)
    return ingestionApi.completeUpload(prepared.draftId, prepared.key, undefined, { signal })
  }

  return ingestionApi.uploadAudio(file, undefined, {
    onUploadProgress,
    signal,
  })
}

onMounted(() => {
  loadDrafts()
})

onUnmounted(() => {
  enrichPollingStop()
  uploadAbort?.abort()
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
