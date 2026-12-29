<!-- TODO LOW: Contains enrichment detail panel with heavy logic. Consider extracting to DraftEnrichmentPanel.vue component. -->
<template>
  <div class="mx-auto w-full max-w-6xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      description="فایل‌های صوتی را بارگذاری کنید تا متادیتا استخراج و پیش‌نویس ورود به کاتالوگ ساخته شود."
      eyebrow="مدیریت محتوا"
      title="ورود و بارگذاری موسیقی"
    >
      <template #actions>
        <Button
          v-if="pendingReviewCount > 0"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! border-0! px-4! font-bold! motion-reduce:transition-none"
          icon="pi pi-play"
          :label="`شروع بررسی (${toPersianDigits(pendingReviewCount)})`"
          size="small"
          type="button"
          @click="openNextReview"
        />
      </template>
    </AdminSectionHeader>

    <!-- Workflow Pipeline Indicator -->
    <IngestionPipelineSteps
      :active-stage="listPipelineStage"
      :failed="Boolean(uploadError)"
      class="mb-4 sm:mb-5"
    />

    <!-- Upload Zone -->
    <section class="glass-panel border-border-subtle mb-5 overflow-hidden rounded-2xl border p-4 sm:mb-6 sm:p-5">
      <div
        :aria-label="uploading ? 'در حال بارگذاری و استخراج متادیتا' : 'فایل صوتی را بکشید و رها کنید یا برای انتخاب کلیک کنید'"
        class="relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 transition-colors sm:p-8 motion-reduce:transition-none"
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
        <div v-if="!uploading" class="flex flex-col items-center gap-2.5 text-center">
          <div class="bg-surface-2 flex h-14 w-14 items-center justify-center rounded-2xl">
            <CloudUpload aria-hidden="true" class="text-accent h-7 w-7" />
          </div>
          <div>
            <p class="text-primary text-sm font-semibold">فایل‌های صوتی را اینجا بکشید و رها کنید</p>
            <p class="text-tertiary mt-1 text-xs leading-relaxed">
              انتخاب چند فایل با آپلود مستقل و چک تکراری —
              <span dir="ltr">MP3, FLAC, OGG, M4A, AAC</span>
              (حداکثر {{ toPersianDigits(200) }} مگابایت برای هر فایل)
            </p>
          </div>
          <Button
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-10! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-folder-open"
            label="انتخاب فایل‌ها"
            outlined
            severity="secondary"
            size="small"
            type="button"
          />
        </div>

        <div v-else class="flex flex-col items-center gap-2.5 text-center">
          <div class="bg-accent-subtle flex h-14 w-14 items-center justify-center rounded-2xl">
            <Loader2
              aria-hidden="true"
              class="text-accent h-7 w-7 animate-spin motion-reduce:animate-none"
            />
          </div>
          <div>
            <p class="text-primary text-sm font-semibold">در حال پردازش و بارگذاری صف…</p>
            <p v-if="uploadProgress" class="text-tertiary mt-1 text-xs tabular-nums">
              {{ uploadProgress }}
            </p>
          </div>
          <Button
            class="text-danger! hover:bg-danger-subtle! min-h-10! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-times"
            label="لغو همه"
            severity="danger"
            size="small"
            text
            type="button"
            @click.stop="cancelAllUploads"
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

      <!-- Atomic Multi-Upload Queue -->
      <IngestionUploadQueue
        :items="batchQueue"
        :max-retries="MAX_UPLOAD_RETRIES"
        :uploading="uploading"
        @cancel-all="cancelAllUploads"
        @cancel-item="cancelSingleBatchItem"
        @clear="clearBatchQueue"
        @force-upload="forceUploadBatchItem"
        @remove-item="removeBatchItem"
        @retry-failed="retryFailedBatchItems"
        @retry-item="retrySingleBatchItem"
        @review-first="openFirstReadyBatchReview"
        @review-item="openBatchItemReview"
        @skip-item="skipBatchItem"
        @toggle-preview="toggleQueueItemPreview"
        @view-existing="viewExistingMatch"
      />

      <Transition name="fade">
        <div v-if="uploadError" class="mt-4">
          <Message :closable="true" severity="error" @close="uploadError = null">
            {{ uploadError }}
          </Message>
        </div>
      </Transition>
    </section>

    <!-- Review Tasks Banner -->
    <Transition name="fade">
      <section
        v-if="pendingReviewCount > 0"
        aria-label="در صف بررسی"
        class="border-accent/35 bg-accent-subtle/60 mb-5 flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-center gap-3">
          <div class="bg-accent/15 text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <ClipboardCheck aria-hidden="true" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-primary text-sm font-semibold">
              در صف بررسی
              <span class="text-accent ms-1.5 font-bold tabular-nums">
                ({{ toPersianDigits(pendingReviewCount) }})
              </span>
            </p>
            <p class="text-secondary mt-0.5 text-xs">
              {{ toPersianDigits(pendingReviewCount) }} پیش‌نویس آپلود‌شده منتظر بررسی و انتشار در کاتالوگ است.
            </p>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <Button
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-10! rounded-xl! border-0! px-4! font-bold! motion-reduce:transition-none"
            icon="pi pi-arrow-left"
            icon-pos="right"
            label="شروع بررسی"
            size="small"
            type="button"
            @click="openNextReview"
          />
        </div>
      </section>
    </Transition>

    <!-- Enrichment Progress -->
    <Transition name="fade">
      <section
        v-if="enrichPollActive"
        class="glass-panel border-border-subtle mb-5 rounded-2xl border p-4 sm:mb-6 sm:p-5"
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
        class="glass-panel border-border-subtle mb-5 rounded-2xl border p-4 sm:mb-6 sm:p-5"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="text-primary text-base font-semibold">نتایج استخراج متادیتا</h2>
            <Badge
              :severity="statusSeverity(uploadResult.status)"
              :value="statusLabel(uploadResult.status)"
            />
          </div>
          <div class="flex items-center gap-2">
            <Button
              v-if="uploadResult.status === 'pending' || uploadResult.status === 'enrichment_failed'"
              class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-10! rounded-xl! border! px-3.5! motion-reduce:transition-none"
              icon="pi pi-sparkles"
              label="غنی‌سازی الان"
              severity="info"
              size="small"
              type="button"
              @click="triggerEnrich(uploadResult.draftId)"
            />
            <Button
              class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-10! rounded-xl! border-0! px-3.5! font-semibold! motion-reduce:transition-none"
              icon="pi pi-eye"
              label="بررسی"
              size="small"
              type="button"
              @click="openReview(uploadResult.draftId)"
            />
          </div>
        </div>

        <!-- Enrichment Suggestions -->
        <div
          v-if="showSuggestions"
          class="bg-accent-subtle border-accent/25 mb-5 rounded-xl border p-4"
        >
          <h3 class="text-accent mb-3 flex items-center gap-2 text-sm font-semibold">
            <Wand2 aria-hidden="true" class="h-4 w-4" />
            پیشنهادهای غنی‌سازی
          </h3>

          <div
            v-if="uploadResult.coverArtUrl || spotifyAlbumCover || spotifyArtistImage || hasEmbeddedCover"
            class="mb-4 flex flex-wrap gap-3"
          >
            <div v-if="uploadResult.coverArtUrl">
              <p class="text-tertiary mb-1 text-[11px] font-medium">کاور توکار</p>
              <img
                :src="uploadResult.coverArtUrl"
                alt="کاور توکار فایل"
                class="ring-border-subtle h-20 w-20 rounded-xl object-cover ring-1"
                loading="lazy"
                @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
              />
            </div>
            <div v-else-if="hasEmbeddedCover">
              <p class="text-tertiary mb-1 text-[11px] font-medium">کاور توکار</p>
              <div
                class="border-border-default bg-surface-2 flex h-20 w-20 items-center justify-center rounded-xl border p-2 text-center"
              >
                <span class="text-tertiary text-[10px]">موجود در فایل</span>
              </div>
            </div>
            <div v-if="spotifyAlbumCover">
              <p class="text-tertiary mb-1 text-[11px] font-medium">
                کاور <span dir="ltr">Spotify</span>
              </p>
              <img
                :src="spotifyAlbumCover"
                alt="کاور آلبوم از Spotify"
                class="ring-success/50 h-20 w-20 rounded-xl object-cover ring-2"
                loading="lazy"
              />
            </div>
            <div v-if="spotifyArtistImage">
              <p class="text-tertiary mb-1 text-[11px] font-medium">تصویر هنرمند</p>
              <img
                :src="spotifyArtistImage"
                alt="تصویر هنرمند"
                class="ring-info/50 h-20 w-20 rounded-xl object-cover ring-2"
                loading="lazy"
              />
            </div>
          </div>

          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="suggestion in suggestions"
              :key="suggestion.field"
              class="bg-surface-1/75 flex items-center gap-2 rounded-xl px-3 py-2"
            >
              <span class="text-tertiary w-18 shrink-0 text-[11px] font-medium">
                {{ suggestionFieldLabel(suggestion.field) }}
              </span>
              <span class="text-primary min-w-0 flex-1 truncate text-xs font-semibold" dir="auto">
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
            class="border-accent/20 text-secondary mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t pt-3 text-xs"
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
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="(group, gIdx) in metadataGroups" :key="gIdx" class="space-y-2">
            <div v-for="field in group" :key="field.label" class="flex items-center gap-2">
              <span class="text-tertiary w-22 shrink-0 text-xs font-medium">
                {{ field.label }}
              </span>
              <span
                v-if="field.value"
                class="text-success inline-flex min-w-0 items-center gap-1.5 truncate text-xs"
                dir="auto"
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

        <div v-if="lyricsSnippet" class="border-border-subtle mt-4 border-t pt-4">
          <h3 class="text-secondary mb-2 text-xs font-semibold">بخشی از متن ترانه</h3>
          <pre
            class="bg-surface-2 text-secondary max-h-32 overflow-y-auto rounded-xl p-3 text-xs leading-relaxed break-words whitespace-pre-wrap"
            dir="auto"
          >{{ lyricsSnippet }}</pre>
        </div>
      </section>
    </Transition>

    <!-- Drafts List -->
    <section class="mt-5 sm:mt-6">
      <!-- Compact Status Summary Pills -->
      <div
        aria-label="خلاصه وضعیت پیش‌نویس‌ها"
        class="mb-3.5 flex flex-wrap items-center gap-1.5"
      >
        <button
          v-for="pill in summaryPills"
          :key="pill.value || 'all'"
          :aria-pressed="(statusFilter || '') === pill.value"
          class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
          :class="
            (statusFilter || '') === pill.value
              ? pill.activeClass
              : 'bg-surface-1/80 border-border-subtle text-secondary hover:border-border-strong hover:text-primary'
          "
          type="button"
          @click="selectStatusPill(pill.value)"
        >
          <span
            aria-hidden="true"
            class="h-1.5 w-1.5 shrink-0 rounded-full"
            :class="pill.dotClass"
          />
          <span>{{ pill.label }}</span>
          <span
            class="rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
            :class="
              (statusFilter || '') === pill.value
                ? 'bg-black/20 text-current'
                : 'bg-surface-2 text-tertiary'
            "
          >
            {{ toPersianDigits(pill.count) }}
          </span>
        </button>
      </div>

      <div class="mb-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <h2 class="text-primary text-base font-semibold sm:text-lg">
          پیش‌نویس‌ها
          <span v-if="totalItems > 0" class="text-tertiary ms-1.5 text-sm font-normal tabular-nums">
            ({{ toPersianDigits(totalItems) }})
          </span>
        </h2>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-full sm:w-52">
            <input
              v-model="searchQuery"
              aria-label="جستجوی پیش‌نویس‌ها"
              class="bg-surface-1/80 border-border-default text-primary placeholder:text-tertiary focus-visible:border-accent focus-visible:ring-accent/40 h-9 w-full rounded-xl border px-3 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
              dir="auto"
              placeholder="جستجوی عنوان، هنرمند یا فایل..."
              type="search"
            />
          </div>
          <label class="flex items-center gap-1.5 text-xs">
            <span class="text-tertiary shrink-0 font-medium">مرتب‌سازی:</span>
            <Select
              v-model="sortBy"
              :options="INGESTION_SORT_OPTIONS"
              aria-label="مرتب‌سازی پیش‌نویس‌ها"
              class="min-h-9 min-w-44 rounded-xl text-xs"
              option-label="label"
              option-value="value"
              @change="onSortChange"
            />
          </label>
          <Button
            v-if="enrichableDrafts.length > 0"
            class="border-accent/30! text-accent! hover:bg-accent-subtle! min-h-9! rounded-xl! px-3! motion-reduce:transition-none"
            icon="pi pi-sparkles"
            :label="`غنی‌سازی همه (${toPersianDigits(enrichableDrafts.length)})`"
            :loading="enrichingAll"
            outlined
            size="small"
            type="button"
            @click="enrichAllPending"
          />
        </div>
      </div>

      <!-- Shared Inline Audio Preview Bar -->
      <AdminInlinePreviewBar class="mb-3" />

      <Transition name="fade">
        <Message
          v-if="draftsError"
          :closable="true"
          class="mb-3"
          severity="error"
          @close="draftsError = null"
        >
          <div class="flex flex-wrap items-center gap-3 text-sm">
            <span>{{ draftsError }}</span>
            <Button
              class="text-danger! hover:bg-danger-subtle! min-h-9! rounded-xl! px-3! motion-reduce:transition-none"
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

      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <!-- Sticky Bulk Action Bar -->
        <Transition name="fade">
          <div
            v-if="selectedDraftIds.size > 0"
            aria-label="عملیات دسته‌ای روی پیش‌نویس‌های انتخاب‌شده"
            class="border-accent/30 bg-surface-1/95 sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2.5 border-b px-3 py-2.5 backdrop-blur-md sm:px-4"
            role="region"
          >
            <div class="flex flex-wrap items-center gap-2.5">
              <input
                :checked="allVisibleSelected"
                :indeterminate.prop="someVisibleSelected"
                aria-label="انتخاب همه پیش‌نویس‌های نمایش‌داده‌شده"
                class="accent-accent h-4 w-4 cursor-pointer rounded"
                type="checkbox"
                @change="toggleAllVisibleSelection"
              />
              <span class="text-primary text-xs font-semibold tabular-nums">
                {{ toPersianDigits(selectedDraftIds.size) }} مورد انتخاب شده
              </span>
              <button
                class="text-tertiary hover:text-primary cursor-pointer text-xs underline-offset-4 hover:underline"
                type="button"
                @click="clearSelection"
              >
                لغو انتخاب
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <Button
                :disabled="selectedReviewableIds.length === 0 || bulkDeleting"
                :label="
                  selectedReviewableIds.length > 0 &&
                  selectedReviewableIds.length !== selectedDraftIds.size
                    ? `بررسی انتخاب‌شده‌ها (${toPersianDigits(selectedReviewableIds.length)})`
                    : 'بررسی انتخاب‌شده‌ها'
                "
                :title="
                  selectedReviewableIds.length === 0
                    ? 'هیچ‌کدام از موارد انتخاب‌شده قابل بررسی نیستند'
                    : 'بررسی مرحله‌به‌مرحله پیش‌نویس‌های انتخاب‌شده'
                "
                class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-9! rounded-xl! border-0! px-3! text-xs! font-semibold! disabled:opacity-50! motion-reduce:transition-none"
                icon="pi pi-play"
                size="small"
                type="button"
                @click="reviewSelectedDrafts"
              />
              <Button
                :loading="bulkDeleting"
                class="border-danger/35! text-danger! hover:bg-danger-subtle! min-h-9! rounded-xl! px-3! text-xs! motion-reduce:transition-none"
                icon="pi pi-trash"
                label="حذف انتخاب‌شده‌ها"
                outlined
                severity="danger"
                size="small"
                type="button"
                @click="confirmBulkDelete"
              />
            </div>
          </div>
        </Transition>

        <!-- Mobile Card List (320px–767px) -->
        <div class="space-y-2.5 p-3 md:hidden">
          <div
            v-if="!loadingDrafts && filteredDrafts.length > 0"
            class="border-border-subtle flex items-center justify-between border-b pb-2"
          >
            <label class="text-secondary flex cursor-pointer items-center gap-2 text-xs">
              <input
                :checked="allVisibleSelected"
                :indeterminate.prop="someVisibleSelected"
                aria-label="انتخاب همه پیش‌نویس‌های نمایش‌داده‌شده"
                class="accent-accent h-4 w-4 cursor-pointer rounded"
                type="checkbox"
                @change="toggleAllVisibleSelection"
              />
              <span>انتخاب همه موارد نمایش‌داده‌شده</span>
            </label>
            <span class="text-tertiary text-[11px] tabular-nums">
              {{ toPersianDigits(filteredDrafts.length) }} مورد
            </span>
          </div>

          <template v-if="loadingDrafts">
            <div
              v-for="i in 4"
              :key="i"
              class="bg-surface-active h-24 w-full animate-pulse rounded-xl motion-reduce:animate-none"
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
            class="rounded-xl border p-3 transition-colors motion-reduce:transition-none"
            :class="
              isDraftSelected(draft.id)
                ? 'border-accent/45 bg-accent-subtle/25'
                : 'border-border-subtle bg-surface-1/70'
            "
          >
            <div class="flex items-start gap-2.5">
              <label class="flex min-h-8 min-w-6 shrink-0 cursor-pointer items-center justify-center pt-1">
                <input
                  :aria-label="`انتخاب پیش‌نویس ${draft.title || draft.originalFilename}`"
                  :checked="isDraftSelected(draft.id)"
                  class="accent-accent h-4 w-4 cursor-pointer rounded"
                  type="checkbox"
                  @change="toggleDraftSelection(draft.id)"
                />
              </label>
              <div class="relative shrink-0">
                <img
                  v-if="draft.coverArtUrl && !brokenCoverIds.has(draft.id)"
                  :alt="draft.title || draft.originalFilename"
                  :src="draft.coverArtUrl"
                  class="ring-border-subtle h-10 w-10 rounded-lg object-cover ring-1"
                  decoding="async"
                  loading="lazy"
                  @error="markCoverBroken(draft.id)"
                />
                <div
                  v-else
                  class="bg-surface-2 text-tertiary flex h-10 w-10 items-center justify-center rounded-lg"
                >
                  <Music aria-hidden="true" class="h-4 w-4" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-semibold" dir="auto">
                  {{ draft.title || draft.originalFilename }}
                </p>
                <p class="text-tertiary mt-0.5 truncate text-xs" dir="auto">
                  {{ draft.artist || draft.originalFilename }}
                </p>
              </div>
              <Badge
                :severity="statusSeverity(draft.status)"
                :value="statusLabel(draft.status)"
                class="shrink-0 text-[10px]!"
              />
            </div>

            <div class="text-secondary mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] tabular-nums">
              <span>{{ formatTimePersian(draft.durationSeconds) }}</span>
              <span class="uppercase" dir="ltr">{{ draft.format }}</span>
              <span>{{ formatDateFa(draft.createdAt) }}</span>
              <span
                v-if="isMetadataOnlyDraft(draft)"
                class="bg-warning-subtle text-warning border-warning/30 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              >
                متادیتا (بدون فایل صوتی)
              </span>
            </div>

            <div class="border-border-subtle mt-2.5 flex items-center gap-1.5 border-t pt-2.5">
              <button
                :aria-label="
                  isMetadataOnlyDraft(draft)
                    ? 'پخش غیرفعال: ابتدا فایل صوتی مجاز را بارگذاری کنید'
                    : isDraftPlaying(draft.id)
                      ? `توقف پیش‌نمایش ${draft.title || draft.originalFilename}`
                      : `پخش پیش‌نمایش ${draft.title || draft.originalFilename}`
                "
                :disabled="isMetadataOnlyDraft(draft)"
                :title="
                  isMetadataOnlyDraft(draft)
                    ? 'ابتدا فایل صوتی مجاز را بارگذاری کنید'
                    : undefined
                "
                class="flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
                :class="
                  isMetadataOnlyDraft(draft)
                    ? 'border-border-subtle bg-surface-2 text-tertiary cursor-not-allowed opacity-50'
                    : isDraftPlaying(draft.id)
                      ? 'border-accent bg-accent text-accent-text cursor-pointer'
                      : 'border-border-default bg-surface-2 text-secondary hover:border-accent/50 hover:text-primary cursor-pointer'
                "
                type="button"
                @click="toggleDraftPreview(draft)"
              >
                <Loader2
                  v-if="isDraftAudioLoading(draft.id)"
                  aria-hidden="true"
                  class="h-4 w-4 animate-spin motion-reduce:animate-none"
                />
                <Pause v-else-if="isDraftPlaying(draft.id)" aria-hidden="true" class="h-4 w-4" />
                <Play v-else aria-hidden="true" class="ms-0.5 h-4 w-4" />
              </button>
              <Button
                v-if="canReviewDraft(draft.status)"
                :icon="reviewActionIcon(draft.status)"
                :label="reviewActionLabel(draft.status)"
                class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-9! flex-1 rounded-xl! border! text-xs! motion-reduce:transition-none"
                severity="info"
                size="small"
                type="button"
                @click="openReview(draft.id)"
              />
              <Button
                aria-label="حذف پیش‌نویس"
                class="text-danger! hover:bg-danger-subtle! min-h-9! min-w-9! rounded-xl! motion-reduce:transition-none"
                icon="pi pi-trash"
                severity="danger"
                size="small"
                text
                type="button"
                @click="confirmDelete(draft)"
              />
            </div>
          </article>
        </div>

        <!-- Desktop Compact Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-[840px] border-collapse text-start text-xs">
            <thead>
              <tr class="border-border-subtle bg-surface-1/80 text-tertiary border-b text-[11px] font-semibold">
                <th class="w-10 px-2.5 py-2.5 text-center" scope="col">
                  <input
                    :checked="allVisibleSelected"
                    :indeterminate.prop="someVisibleSelected"
                    aria-label="انتخاب همه پیش‌نویس‌های نمایش‌داده‌شده"
                    class="accent-accent h-4 w-4 cursor-pointer rounded align-middle"
                    type="checkbox"
                    @change="toggleAllVisibleSelection"
                  />
                </th>
                <th class="w-10 px-2.5 py-2.5 text-center" scope="col">پخش</th>
                <th class="px-2.5 py-2.5 text-start" scope="col">فایل / عنوان</th>
                <th class="px-2.5 py-2.5 text-start" scope="col">هنرمند</th>
                <th class="w-16 px-2 py-2.5 text-start" scope="col">فرمت</th>
                <th class="w-18 px-2 py-2.5 text-start" scope="col">مدت</th>
                <th class="w-28 px-2 py-2.5 text-start" scope="col">وضعیت</th>
                <th class="w-32 px-2 py-2.5 text-start" scope="col">زمان</th>
                <th class="w-32 px-2.5 py-2.5 text-end" scope="col">عملیات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5">
              <template v-if="loadingDrafts">
                <tr v-for="i in 6" :key="i">
                  <td colspan="9" class="px-3 py-2">
                    <div class="bg-surface-active h-8 w-full animate-pulse rounded-lg motion-reduce:animate-none" />
                  </td>
                </tr>
              </template>
              <tr v-else-if="filteredDrafts.length === 0">
                <td colspan="9" class="px-4 py-10">
                  <AdminEmptyState
                    description="برای شروع، یک فایل صوتی بارگذاری کنید یا فیلتر را تغییر دهید."
                    icon="pi pi-cloud-upload"
                    title="پیش‌نویسی یافت نشد"
                  />
                </td>
              </tr>
              <tr
                v-for="draft in filteredDrafts"
                v-else
                :key="draft.id"
                class="hover:bg-surface-hover/40 transition-colors motion-reduce:transition-none"
                :class="
                  isDraftPlaying(draft.id)
                    ? 'bg-accent-subtle/40'
                    : isDraftSelected(draft.id)
                      ? 'bg-accent-subtle/25'
                      : ''
                "
              >
                <!-- Selection checkbox -->
                <td class="px-2 py-1.5 text-center">
                  <input
                    :aria-label="`انتخاب پیش‌نویس ${draft.title || draft.originalFilename}`"
                    :checked="isDraftSelected(draft.id)"
                    class="accent-accent h-4 w-4 cursor-pointer rounded align-middle"
                    type="checkbox"
                    @change="toggleDraftSelection(draft.id)"
                  />
                </td>

                <!-- Play preview button -->
                <td class="px-2 py-1.5 text-center">
                  <button
                    :aria-label="
                      isMetadataOnlyDraft(draft)
                        ? 'پخش غیرفعال: ابتدا فایل صوتی مجاز را بارگذاری کنید'
                        : isDraftPlaying(draft.id)
                          ? `توقف پیش‌نمایش ${draft.title || draft.originalFilename}`
                          : `پخش پیش‌نمایش ${draft.title || draft.originalFilename}`
                    "
                    :disabled="isMetadataOnlyDraft(draft)"
                    :title="
                      isMetadataOnlyDraft(draft)
                        ? 'ابتدا فایل صوتی مجاز را بارگذاری کنید'
                        : undefined
                    "
                    class="mx-auto flex h-8 w-8 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
                    :class="
                      isMetadataOnlyDraft(draft)
                        ? 'border-border-subtle bg-surface-2 text-tertiary cursor-not-allowed opacity-50'
                        : isDraftPlaying(draft.id)
                          ? 'border-accent bg-accent text-accent-text cursor-pointer'
                          : 'border-border-subtle bg-surface-2 text-secondary hover:border-accent/50 hover:text-primary cursor-pointer'
                    "
                    type="button"
                    @click="toggleDraftPreview(draft)"
                  >
                    <Loader2
                      v-if="isDraftAudioLoading(draft.id)"
                      aria-hidden="true"
                      class="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                    />
                    <Pause v-else-if="isDraftPlaying(draft.id)" aria-hidden="true" class="h-3.5 w-3.5" />
                    <Play v-else aria-hidden="true" class="ms-0.5 h-3.5 w-3.5" />
                  </button>
                </td>

                <!-- Cover + Title / Filename -->
                <td class="px-2.5 py-1.5">
                  <div class="flex min-w-0 items-center gap-2.5">
                    <img
                      v-if="draft.coverArtUrl && !brokenCoverIds.has(draft.id)"
                      :alt="draft.title || draft.originalFilename"
                      :src="draft.coverArtUrl"
                      class="ring-border-subtle h-8 w-8 shrink-0 rounded-md object-cover ring-1"
                      decoding="async"
                      loading="lazy"
                      @error="markCoverBroken(draft.id)"
                    />
                    <div
                      v-else
                      class="bg-surface-2 text-tertiary flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                    >
                      <Music aria-hidden="true" class="h-3.5 w-3.5" />
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <p
                          class="max-w-60 truncate font-medium"
                          :class="draft.title ? 'text-primary' : 'text-warning'"
                          dir="auto"
                        >
                          {{ draft.title || 'عنوان یافت نشد' }}
                        </p>
                        <span
                          v-if="isMetadataOnlyDraft(draft)"
                          class="bg-warning-subtle text-warning border-warning/30 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                        >
                          متادیتا (بدون فایل صوتی)
                        </span>
                      </div>
                      <p class="text-tertiary max-w-64 truncate text-[10px]" dir="ltr">
                        {{ draft.originalFilename }}
                      </p>
                    </div>
                  </div>
                </td>

                <!-- Artist -->
                <td class="px-2.5 py-1.5">
                  <span v-if="draft.artist" class="text-secondary inline-flex max-w-44 items-center gap-1" dir="auto">
                    <span class="truncate">{{ draft.artist }}</span>
                    <span
                      v-if="hasFeatArtists(draft.artist)"
                      class="bg-info-subtle text-info shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium"
                      dir="ltr"
                    >
                      feat.
                    </span>
                  </span>
                  <span v-else class="text-warning text-[11px]">یافت نشد</span>
                </td>

                <!-- Format -->
                <td class="text-tertiary px-2 py-1.5 uppercase" dir="ltr">
                  {{ draft.format }}
                </td>

                <!-- Duration -->
                <td class="text-secondary px-2 py-1.5 tabular-nums">
                  {{ formatTimePersian(draft.durationSeconds) }}
                </td>

                <!-- Status -->
                <td class="px-2 py-1.5">
                  <Badge
                    :severity="statusSeverity(draft.status)"
                    :value="statusLabel(draft.status)"
                    class="text-[10px]!"
                  />
                </td>

                <!-- Created At -->
                <td class="text-tertiary px-2 py-1.5 tabular-nums">
                  {{ formatDateFa(draft.createdAt) }}
                </td>

                <!-- Actions -->
                <td class="px-2.5 py-1.5">
                  <div class="flex items-center justify-end gap-1">
                    <Button
                      v-if="canReviewDraft(draft.status)"
                      :icon="reviewActionIcon(draft.status)"
                      :label="reviewActionLabel(draft.status)"
                      class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-8! rounded-lg! border! px-2.5! text-[11px]! motion-reduce:transition-none"
                      severity="info"
                      size="small"
                      type="button"
                      @click="openReview(draft.id)"
                    />
                    <Button
                      aria-label="حذف پیش‌نویس"
                      class="text-danger! hover:bg-danger-subtle! min-h-8! min-w-8! rounded-lg! motion-reduce:transition-none"
                      icon="pi pi-trash"
                      severity="danger"
                      size="small"
                      text
                      type="button"
                      @click="confirmDelete(draft)"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPaginationBar
          :current-page="currentPage"
          :page-size="pageSize"
          :page-size-options="pageSizeOptionsArray"
          :range-end="rangeEnd"
          :range-start="rangeStart"
          :total-items="totalItems"
          :total-pages="totalPages"
          @update:current-page="onPageChange"
          @update:page-size="onPageSizeChange"
        />
      </div>
    </section>

    <!-- Delete Confirmation Dialog -->
    <AdminDeleteConfirm
      v-model:visible="deleteDialogVisible"
      :deleting="deleting"
      :item-name="deleteTargetName || undefined"
      confirm-label="حذف پیش‌نویس"
      description="آیا از حذف این پیش‌نویس مطمئن هستید؟ این عمل قابل بازگشت نیست و فایل صوتی و تمام متادیتای مرتبط به‌طور دائمی حذف می‌شوند."
      title="حذف پیش‌نویس"
      @confirm="handleDelete"
    />

    <!-- Bulk Delete Confirmation Dialog -->
    <AdminDeleteConfirm
      v-model:visible="bulkDeleteDialogVisible"
      :confirm-label="`حذف ${toPersianDigits(selectedDraftIds.size)} پیش‌نویس`"
      :deleting="bulkDeleting"
      :description="`آیا از حذف ${toPersianDigits(selectedDraftIds.size)} پیش‌نویس انتخاب‌شده مطمئن هستید؟ این عمل قابل بازگشت نیست و فایل‌های صوتی و تمام متادیتای مرتبط به‌طور دائمی حذف می‌شوند.`"
      title="حذف دسته‌ای پیش‌نویس‌ها"
      @confirm="handleBulkDelete"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  Book,
  CheckCircle,
  ClipboardCheck,
  CloudUpload,
  Loader2,
  Music,
  Pause,
  Play,
  Star,
  Wand2,
} from 'lucide-vue-next'
import Select from 'primevue/select'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type {
  DraftListItem,
  EnrichmentResult,
  IngestionStats,
  UploadResponse,
} from '@/services/api/ingestion/types'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminInlinePreviewBar from '@/components/admin/AdminInlinePreviewBar.vue'
import AdminPaginationBar from '@/components/admin/AdminPaginationBar.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import IngestionPipelineSteps from '@/components/admin/IngestionPipelineSteps.vue'
import IngestionUploadQueue, {
  type IngestionQueueItem,
} from '@/components/admin/IngestionUploadQueue.vue'
import { useEnrichmentPolling } from '@/composables/admin'
import { useSharedAudioPreview } from '@/composables/admin/useSharedAudioPreview'
import { useTracksApi } from '@/services/api/catalog/tracks/routes'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import {
  buildReviewQueueIds,
  getSelectedReviewableIds,
  INGESTION_SORT_OPTIONS,
  type IngestionSortKey,
  isIngestionSortKey,
  isMetadataOnlyDraft,
  isReviewableDraftStatus,
  pruneSelectedDraftIds,
  sortIngestionDrafts,
  toBackendIngestionSort,
} from '@/utils/ingestionQueue'
import {
  batchFileKey,
  computeFileSha256,
  findCatalogDuplicate,
  findDraftDuplicate,
  formatMB,
  getRetryDelayMs,
  INGESTION_PAGE_SIZE_OPTIONS,
  isCancelUploadError,
  isDuplicateUploadError,
  isRetryableUploadError,
  parseArtistTitleFromFilename,
  parsePageQuery,
  persistIngestionPageSize,
  readPersistedIngestionPageSize,
} from '@/utils/ingestionUpload'
import { translateMessage } from '@/utils/message-translations'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

defineOptions({ name: 'PageAdminIngestion' })

const route = useRoute()
const router = useRouter()
const toast = useToast()
const ingestionApi = useIngestionApi()
const tracksApi = useTracksApi()
const sharedPreview = useSharedAudioPreview()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragOver = ref(false)
const MAX_UPLOAD_RETRIES = 3
const BATCH_UPLOAD_PACING_MS = 500
const PROGRESS_THROTTLE_MS = 75

const pageSizeOptionsArray = [...INGESTION_PAGE_SIZE_OPTIONS]

const batchQueue = ref<IngestionQueueItem[]>([])
const itemAbortControllers = new Map<string, AbortController>()
const loadingDraftAudioIds = ref<Set<string>>(new Set())
const draftAudioUrlCache = new Map<string, string>()
const brokenCoverIds = ref<Set<string>>(new Set())
let batchCanceled = false
let paceAbortController: AbortController | null = null
const enrichingAll = ref(false)

const enrichableDrafts = computed(() =>
  drafts.value.filter((d) => d.status === 'pending' || d.status === 'enrichment_failed'),
)

const uploading = ref(false)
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

const statusFilter = ref<string>(
  typeof route.query.status === 'string' ? route.query.status : '',
)
const sortBy = ref<IngestionSortKey>(
  isIngestionSortKey(route.query.sort) ? route.query.sort : 'review_first',
)
const searchQuery = ref('')
const ingestionStats = ref<IngestionStats | null>(null)

// Use shallowRef so frequent upload progress ticks never deeply traverse draft rows.
const drafts = shallowRef<DraftListItem[]>([])
const loadingDrafts = ref(false)
const draftsError = ref<null | string>(null)
const currentPage = ref(parsePageQuery(route.query.page))
const pageSize = ref<number>(readPersistedIngestionPageSize())
const totalItems = ref(0)

const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value)))
const rangeStart = computed(() => {
  if (totalItems.value === 0) return 0
  return (currentPage.value - 1) * pageSize.value + 1
})
const rangeEnd = computed(() => Math.min(totalItems.value, currentPage.value * pageSize.value))

const sortedDrafts = computed(() => sortIngestionDrafts(drafts.value, sortBy.value))

const filteredDrafts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return sortedDrafts.value
  return sortedDrafts.value.filter((d) => {
    const hay = `${d.title ?? ''} ${d.artist ?? ''} ${d.album ?? ''} ${d.originalFilename ?? ''}`.toLowerCase()
    return hay.includes(q)
  })
})

const reviewQueueIds = computed(() => buildReviewQueueIds(filteredDrafts.value, sortBy.value))

function statusCount(keys: string[]): number {
  const byStatus = ingestionStats.value?.byStatus
  if (byStatus) {
    return keys.reduce((acc, k) => acc + (byStatus[k] ?? 0), 0)
  }
  return drafts.value.filter((d) => keys.includes(d.status)).length
}

const pendingReviewCount = computed(() => {
  if (typeof ingestionStats.value?.pendingReview === 'number') {
    return ingestionStats.value.pendingReview
  }
  return statusCount(['review', 'needs_review', 'accepted', 'approved'])
})

const listPipelineStage = computed(() => {
  if (uploading.value) return 0
  if (enrichPollActive.value) return 1
  if (uploadResult.value || pendingReviewCount.value > 0) return 2
  return 0
})

const summaryPills = computed(() => [
  {
    activeClass: 'bg-accent-subtle border-accent/50 text-accent',
    count: ingestionStats.value?.totalDrafts ?? totalItems.value,
    dotClass: 'bg-accent',
    label: 'همه',
    value: '',
  },
  {
    activeClass: 'bg-warning-subtle border-warning/45 text-warning',
    count: statusCount(['pending']),
    dotClass: 'bg-warning',
    label: 'در انتظار',
    value: 'pending',
  },
  {
    activeClass: 'bg-info-subtle border-info/45 text-info',
    count: statusCount(['enriching', 'refetching']),
    dotClass: 'bg-info',
    label: 'در حال پردازش',
    value: 'enriching',
  },
  {
    activeClass: 'bg-accent-subtle border-accent/50 text-accent',
    count: statusCount(['review', 'needs_review']),
    dotClass: 'bg-accent',
    label: 'آماده بررسی',
    value: 'review',
  },
  {
    activeClass: 'bg-danger-subtle border-danger/45 text-danger',
    count: statusCount(['enrichment_failed']),
    dotClass: 'bg-danger',
    label: 'خطا',
    value: 'enrichment_failed',
  },
  {
    activeClass: 'bg-success-subtle border-success/45 text-success',
    count: statusCount(['published']),
    dotClass: 'bg-success',
    label: 'منتشر‌شده',
    value: 'published',
  },
])

const enrichPercent = computed(() => (enrichAttempt.value / enrichMaxAttempts) * 100)

// ── Multi-selection & bulk actions ──
const selectedDraftIds = ref<Set<string>>(new Set())
const bulkDeleteDialogVisible = ref(false)
const bulkDeleting = ref(false)

const visibleDraftIds = computed(() => filteredDrafts.value.map((d) => d.id))
const selectedVisibleCount = computed(
  () => visibleDraftIds.value.filter((id) => selectedDraftIds.value.has(id)).length,
)
const allVisibleSelected = computed(
  () => visibleDraftIds.value.length > 0 && selectedVisibleCount.value === visibleDraftIds.value.length,
)
const someVisibleSelected = computed(
  () => selectedVisibleCount.value > 0 && selectedVisibleCount.value < visibleDraftIds.value.length,
)
const selectedReviewableIds = computed(() =>
  getSelectedReviewableIds(filteredDrafts.value, selectedDraftIds.value, sortBy.value),
)

watch(visibleDraftIds, () => {
  pruneSelection()
})

// ── Delete draft ──
const deleteDialogVisible = ref(false)
const deleteTargetId = ref<null | string>(null)
const deleteTargetName = ref<null | string>(null)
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

function cancelAllUploads() {
  batchCanceled = true
  if (paceAbortController) {
    paceAbortController.abort()
    paceAbortController = null
  }
  for (const [id, controller] of itemAbortControllers) {
    controller.abort()
    itemAbortControllers.delete(id)
  }
  for (const item of batchQueue.value) {
    if (
      item.status === 'queued' ||
      item.status === 'checking' ||
      item.status === 'uploading' ||
      item.status === 'retrying'
    ) {
      item.status = 'canceled'
      item.error = 'بارگذاری لغو شد.'
      item.speedBytesPerSec = 0
    }
  }
  uploading.value = false
  uploadProgress.value = ''
  enrichPollingStop()
}

function cancelSingleBatchItem(item: IngestionQueueItem) {
  const controller = itemAbortControllers.get(item.localId)
  if (controller) {
    controller.abort()
    itemAbortControllers.delete(item.localId)
  }
  if (
    item.status === 'queued' ||
    item.status === 'checking' ||
    item.status === 'uploading' ||
    item.status === 'retrying'
  ) {
    item.status = 'canceled'
    item.error = 'بارگذاری این فایل لغو شد.'
    item.speedBytesPerSec = 0
  }
}

// ── Queue lifecycle actions ──
function canReviewDraft(status: string): boolean {
  return isReviewableDraftStatus(status)
}

async function checkCatalogForDuplicate(file: File): Promise<ReturnType<typeof findCatalogDuplicate>> {
  const parsed = parseArtistTitleFromFilename(file.name)
  if (!parsed.artist || parsed.title.length < 3) return null
  try {
    const tracks = await tracksApi.adminGetTracks({
      params: { limit: 10, search: parsed.title },
      silent: true,
    })
    if (!Array.isArray(tracks) || tracks.length === 0) return null
    return findCatalogDuplicate(
      parsed,
      tracks.map((t) => ({
        artistName:
          (t as unknown as { artist?: { name?: string }; artistName?: string }).artistName ??
          (t as unknown as { artist?: { name?: string } }).artist?.name,
        artists: (t as unknown as { artists?: Array<{ name?: string }> }).artists,
        id: t.id,
        title: t.title,
      })),
    )
  } catch {
    return null
  }
}

function clearBatchQueue() {
  for (const item of batchQueue.value) {
    sharedPreview.stopIfMatches(`queue:${item.localId}`)
    revokeObjectUrlSafe(item.previewUrl)
  }
  batchQueue.value = []
}

function clearSelection() {
  if (selectedDraftIds.value.size === 0) return
  selectedDraftIds.value = new Set()
}

// ── Labels & formatting ──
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

function confirmBulkDelete() {
  if (selectedDraftIds.value.size === 0 || bulkDeleting.value) return
  bulkDeleteDialogVisible.value = true
}

function confirmDelete(draft: DraftListItem) {
  deleteTargetId.value = draft.id
  deleteTargetName.value = draft.title || draft.originalFilename || null
  deleteDialogVisible.value = true
}

// ── Shared Audio Preview helpers ──
function createObjectUrlSafe(file: File): null | string {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null
  try {
    return URL.createObjectURL(file)
  } catch {
    return null
  }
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
    await Promise.all([loadDrafts(), loadStats()])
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
      void loadDrafts()
      void loadStats()
    },
    onTimeout: () => {
      uploadError.value = `زمان غنی‌سازی پس از ${toPersianDigits(60)} ثانیه به پایان رسید.`
    },
  })
}

function enrichPollingStop() {
  stopPolling()
}

async function fetchKnownDraftsForDedupe(): Promise<DraftListItem[]> {
  try {
    const res = await ingestionApi.listDrafts({ limit: 100, page: 1, sort: 'newest' })
    const fetched = res?.items || []
    const byId = new Map<string, DraftListItem>()
    for (const d of drafts.value) byId.set(d.id, d)
    for (const d of fetched) byId.set(d.id, d)
    return Array.from(byId.values())
  } catch {
    return [...drafts.value]
  }
}

async function forceUploadBatchItem(item: IngestionQueueItem) {
  if (uploading.value || item.duplicate?.hard) return
  item.status = 'queued'
  item.error = undefined
  item.duplicate = undefined
  item.progress = 0
  item.loadedBytes = 0
  item.speedBytesPerSec = 0
  await runBatchItems([item], false, true)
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

async function handleBulkDelete() {
  const ids = Array.from(selectedDraftIds.value)
  if (ids.length === 0 || bulkDeleting.value) return
  bulkDeleting.value = true
  const deletedIds: string[] = []
  let failedCount = 0

  try {
    for (const id of ids) {
      try {
        await ingestionApi.deleteDraft(id)
        sharedPreview.stopIfMatches(`draft:${id}`)
        draftAudioUrlCache.delete(id)
        deletedIds.push(id)
      } catch (err: unknown) {
        const rawMsg =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message?: unknown }).message ?? '')
            : err instanceof Error
              ? err.message
              : ''
        const isNotFound =
          rawMsg.toLowerCase().includes('not found') ||
          (typeof err === 'object' &&
            err !== null &&
            'response' in err &&
            (err as { response?: { status?: number } }).response?.status === 404)
        if (isNotFound) {
          sharedPreview.stopIfMatches(`draft:${id}`)
          draftAudioUrlCache.delete(id)
          deletedIds.push(id)
        } else {
          failedCount += 1
        }
      }
    }

    if (deletedIds.length > 0) {
      const deletedSet = new Set(deletedIds)
      drafts.value = drafts.value.filter((d) => !deletedSet.has(d.id))
      totalItems.value = Math.max(0, totalItems.value - deletedIds.length)
      const nextSelected = new Set(selectedDraftIds.value)
      for (const id of deletedIds) nextSelected.delete(id)
      selectedDraftIds.value = nextSelected
    }

    bulkDeleteDialogVisible.value = false

    if (failedCount === 0) {
      toast.add({
        detail: `${toPersianDigits(deletedIds.length)} پیش‌نویس به‌طور دائمی حذف شد.`,
        life: 3500,
        severity: 'success',
        summary: 'حذف دسته‌ای انجام شد',
      })
    } else if (deletedIds.length > 0) {
      toast.add({
        detail: `${toPersianDigits(deletedIds.length)} مورد حذف شد · ${toPersianDigits(failedCount)} مورد با خطا مواجه شد.`,
        life: 5000,
        severity: 'warn',
        summary: 'حذف دسته‌ای با خطای جزئی',
      })
    } else {
      toast.add({
        detail: `حذف ${toPersianDigits(failedCount)} پیش‌نویس با خطا مواجه شد.`,
        life: 5000,
        severity: 'error',
        summary: 'خطا در حذف دسته‌ای',
      })
    }

    if (drafts.value.length === 0 && currentPage.value > 1) {
      currentPage.value -= 1
      syncQueryParams()
    }
    await Promise.all([loadDrafts(), loadStats()])
  } finally {
    bulkDeleting.value = false
  }
}

async function handleDelete() {
  const targetId = deleteTargetId.value
  if (!targetId) return
  deleting.value = true
  try {
    await ingestionApi.deleteDraft(targetId)
    sharedPreview.stopIfMatches(`draft:${targetId}`)
    draftAudioUrlCache.delete(targetId)
    drafts.value = drafts.value.filter((d) => d.id !== targetId)
    totalItems.value = Math.max(0, totalItems.value - 1)
    toast.add({
      detail: 'پیش‌نویس با موفقیت و به‌طور دائمی حذف شد.',
      life: 3000,
      severity: 'success',
      summary: 'پیش‌نویس حذف شد',
    })
    deleteDialogVisible.value = false
    deleteTargetId.value = null
    deleteTargetName.value = null
    if (drafts.value.length === 0 && currentPage.value > 1) {
      currentPage.value -= 1
      syncQueryParams()
      await loadDrafts()
    }
    void loadStats()
  } catch (err: unknown) {
    const rawMsg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : err instanceof Error
          ? err.message
          : ''
    const isNotFound =
      rawMsg.toLowerCase().includes('not found') ||
      (typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        (err as { response?: { status?: number } }).response?.status === 404)
    if (isNotFound) {
      drafts.value = drafts.value.filter((d) => d.id !== targetId)
      totalItems.value = Math.max(0, totalItems.value - 1)
      deleteDialogVisible.value = false
      deleteTargetId.value = null
      deleteTargetName.value = null
      void loadStats()
    }
    const translated = translateMessage(rawMsg) || rawMsg
    toast.add({
      detail: translated || 'حذف پیش‌نویس با خطا مواجه شد.',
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
    void uploadFiles(Array.from(files))
  }
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    void uploadFiles(Array.from(files))
  }
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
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

function isDraftAudioLoading(draftId: string): boolean {
  return loadingDraftAudioIds.value.has(draftId) || sharedPreview.isItemLoading(`draft:${draftId}`)
}

function isDraftPlaying(draftId: string): boolean {
  return sharedPreview.isItemPlaying(`draft:${draftId}`)
}

function isDraftSelected(draftId: string): boolean {
  return selectedDraftIds.value.has(draftId)
}

function isSupportedAudioFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return ['aac', 'flac', 'm4a', 'mp3', 'ogg'].includes(ext) || file.type.startsWith('audio/')
}

async function loadDrafts() {
  loadingDrafts.value = true
  draftsError.value = null
  try {
    const response = await ingestionApi.listDrafts({
      limit: pageSize.value,
      page: currentPage.value,
      sort: toBackendIngestionSort(sortBy.value),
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

async function loadStats() {
  try {
    ingestionStats.value = await ingestionApi.getIngestionStats()
  } catch {
    // Non-blocking: pills fall back to loaded page counts
  }
}

function markCoverBroken(id: string) {
  if (brokenCoverIds.value.has(id)) return
  const next = new Set(brokenCoverIds.value)
  next.add(id)
  brokenCoverIds.value = next
}

function onFilterChange() {
  currentPage.value = 1
  syncQueryParams()
  void loadDrafts()
}

function onPageChange(nextPage: number) {
  if (nextPage === currentPage.value) return
  currentPage.value = nextPage
  syncQueryParams()
  void loadDrafts()
}

function onPageSizeChange(nextSize: number) {
  pageSize.value = persistIngestionPageSize(nextSize)
  currentPage.value = 1
  syncQueryParams()
  void loadDrafts()
}

function onSortChange() {
  currentPage.value = 1
  syncQueryParams()
  void loadDrafts()
}

function openBatchItemReview(item: IngestionQueueItem) {
  if (!item.draftId) return
  openReview(item.draftId, readyBatchDraftIds())
}

function openFirstReadyBatchReview() {
  const ids = readyBatchDraftIds()
  if (ids[0]) {
    openReview(ids[0], ids)
  }
}

async function openNextReview() {
  const queue = reviewQueueIds.value
  const firstId = queue[0]
  if (firstId) {
    openReview(firstId, queue)
    return
  }
  try {
    const res = await ingestionApi.listDrafts({ limit: 50, page: 1, sort: 'review' })
    const fallbackQueue = buildReviewQueueIds(res.items || [], 'review_first')
    if (fallbackQueue[0]) {
      openReview(fallbackQueue[0], fallbackQueue)
    }
  } catch {
    toast.add({
      detail: 'دریافت صف بررسی با خطا مواجه شد.',
      life: 4000,
      severity: 'error',
      summary: 'خطا',
    })
  }
}

function openReview(id: string, queueIds?: string[]) {
  const effectiveQueue =
    queueIds && queueIds.length > 0
      ? queueIds
      : reviewQueueIds.value.includes(id)
        ? reviewQueueIds.value
        : undefined
  void router.push({
    name: 'admin.ingestion.review',
    params: { id },
    query: {
      ...(effectiveQueue && effectiveQueue.length > 1 ? { queue: effectiveQueue.join(',') } : {}),
      ...(sortBy.value !== 'review_first' ? { sort: sortBy.value } : {}),
    },
  })
}

async function processBatchItem(
  item: IngestionQueueItem,
  displayIndex: number,
  totalCount: number,
  isSingle: boolean,
  options: {
    knownDrafts: DraftListItem[]
    seenHashes: Set<string>
    skipDuplicateCheck?: boolean
  },
): Promise<'canceled' | 'duplicate' | 'error' | 'ok'> {
  if (batchCanceled || item.status === 'skipped' || item.status === 'canceled') {
    return 'canceled'
  }

  const controller = new AbortController()
  itemAbortControllers.set(item.localId, controller)
  const signal = controller.signal

  item.error = undefined
  item.duplicate = undefined
  item.retryCount = 0
  item.speedBytesPerSec = 0

  try {
    // Stage 1: client-side SHA-256 & server draft/catalog duplicate pre-check
    if (!options.skipDuplicateCheck) {
      item.status = 'checking'
      uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)} — در حال چک تکراری…`

      const sha256 = item.sha256 === undefined ? await computeFileSha256(item.file) : item.sha256
      item.sha256 = sha256

      if (signal.aborted || batchCanceled) {
        item.status = 'canceled'
        item.error = 'بارگذاری این فایل لغو شد.'
        return 'canceled'
      }

      if (sha256 && options.seenHashes.has(sha256)) {
        item.status = 'duplicate'
        item.duplicate = { hard: true, kind: 'batch', reason: 'تکراری در صف' }
        item.error = 'این فایل با محتوای یکسان در همین صف انتخاب شده است.'
        return 'duplicate'
      }

      const draftMatch = findDraftDuplicate(item.file, sha256, options.knownDrafts)
      if (draftMatch) {
        item.status = 'duplicate'
        item.duplicate = draftMatch
        item.error = `از قبل در پیش‌نویس‌ها موجود است${draftMatch.existingTitle ? `: ${draftMatch.existingTitle}` : ''}`
        return 'duplicate'
      }

      const catalogMatch = await checkCatalogForDuplicate(item.file)
      if (signal.aborted || batchCanceled) {
        item.status = 'canceled'
        item.error = 'بارگذاری این فایل لغو شد.'
        return 'canceled'
      }
      if (catalogMatch) {
        item.status = 'duplicate'
        item.duplicate = catalogMatch
        item.error = `از قبل در کاتالوگ منتشر شده است: ${catalogMatch.existingTitle ?? item.file.name}`
        return 'duplicate'
      }

      if (sha256) {
        options.seenHashes.add(sha256)
      }
    }

    // Stage 2: atomic upload with throttled real-time byte progress + retry backoff
    for (let attempt = 0; attempt <= MAX_UPLOAD_RETRIES; attempt++) {
      if (signal.aborted || batchCanceled) {
        item.status = 'canceled'
        item.error = 'بارگذاری این فایل لغو شد.'
        return 'canceled'
      }

      const uploadStartedAt = Date.now()
      let lastTickAt = 0

      if (attempt > 0) {
        item.status = 'retrying'
        item.retryCount = attempt
        uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)} — تلاش مجدد ${toPersianDigits(attempt)}/${toPersianDigits(MAX_UPLOAD_RETRIES)}...`
      } else {
        item.status = 'uploading'
        item.progress = 0
        item.loadedBytes = 0
        item.totalBytes = item.file.size
        uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)}: ${item.file.name}`
      }

      try {
        const result = await uploadSingleAudioFile(
          item.file,
          (pct, loaded, total) => {
            const now = Date.now()
            const shouldFlush = pct === 0 || pct >= 100 || now - lastTickAt >= PROGRESS_THROTTLE_MS
            if (!shouldFlush) return
            lastTickAt = now
            const elapsedSec = Math.max(0.05, (now - uploadStartedAt) / 1000)
            item.progress = pct
            item.loadedBytes = loaded
            item.totalBytes = total || item.file.size
            item.speedBytesPerSec = loaded / elapsedSec
            uploadProgress.value = `فایل ${toPersianDigits(displayIndex)} از ${toPersianDigits(totalCount)} — ${toPersianDigits(pct)}٪ (${formatMB(loaded)} / ${formatMB(item.totalBytes)} مگابایت)`
          },
          signal,
        )

        item.draftId = result.draftId
        item.progress = 100
        item.loadedBytes = item.file.size
        item.totalBytes = item.file.size
        item.speedBytesPerSec = 0
        item.retryCount = 0

        // Track newly created draft immediately for duplicate checks of later files in the same batch
        options.knownDrafts.unshift({
          album: result.extractedMetadata?.album,
          artist: result.extractedMetadata?.artist,
          coverArtUrl: result.coverArtUrl,
          createdAt: result.createdAt,
          durationSeconds: result.durationSeconds,
          fileHash: item.sha256 ?? undefined,
          fileSize: result.fileSize,
          format: result.format,
          hasCoverArt: result.extractedMetadata?.hasCoverArt,
          id: result.draftId,
          originalFilename: result.originalFilename,
          status: result.status,
          title: result.extractedMetadata?.title,
        })

        if (isSingle) {
          uploadResult.value = result
        }

        // Stage 3: processing / auto-enrich (best-effort)
        if (result.status === 'pending' || result.status === 'enrichment_failed') {
          item.status = 'processing'
          try {
            await sleepAbortable(200, signal)
            if (!signal.aborted) {
              await ingestionApi.enrichDraft(result.draftId, undefined, { silent: true })
            }
            item.status = 'done'
            if (isSingle && !signal.aborted) {
              enrichPollingStart(result.draftId)
            }
          } catch {
            // Upload succeeded atomically even if auto-enrich could not be queued right now
            item.status = 'done'
          }
        } else {
          item.status =
            result.status === 'enriching' || result.status === 'refetching' ? 'processing' : 'done'
          if (isSingle && (result.status === 'enriching' || result.status === 'refetching')) {
            enrichPollingStart(result.draftId)
          }
        }
        return 'ok'
      } catch (err) {
        if (isCancelUploadError(err, signal) || batchCanceled) {
          item.status = 'canceled'
          item.error = 'بارگذاری این فایل لغو شد.'
          item.speedBytesPerSec = 0
          return 'canceled'
        }

        if (isDuplicateUploadError(err)) {
          item.status = 'duplicate'
          item.duplicate = { hard: true, kind: 'draft', reason: 'از قبل موجود است' }
          item.error = 'این فایل قبلاً در کاتالوگ یا صف بررسی ثبت شده است.'
          item.speedBytesPerSec = 0
          return 'duplicate'
        }

        const errObj = err as null | { message?: string; response?: { status?: number } }
        const canRetry = attempt < MAX_UPLOAD_RETRIES && isRetryableUploadError(err)
        if (canRetry) {
          const delayMs = getRetryDelayMs(err, attempt + 1)
          item.status = 'retrying'
          item.retryCount = attempt + 1
          item.speedBytesPerSec = 0
          item.error =
            errObj?.response?.status === 429
              ? `محدودیت درخواست سرور (429) — تلاش مجدد پس از ${toPersianDigits(Math.ceil(delayMs / 1000))} ثانیه...`
              : `خطای موقت — تلاش مجدد پس از ${toPersianDigits(Math.ceil(delayMs / 1000))} ثانیه...`
          await sleepAbortable(delayMs, signal)
          continue
        }

        item.status = 'error'
        item.speedBytesPerSec = 0
        item.error =
          errObj?.response?.status === 429
            ? 'تعداد درخواست‌ها بیش از حد مجاز بود. چند لحظه صبر کنید و «تلاش مجدد» را بزنید.'
            : translateMessage(errObj?.message || '') || errObj?.message || 'بارگذاری فایل ناموفق بود.'
        return 'error'
      }
    }
    return 'error'
  } finally {
    itemAbortControllers.delete(item.localId)
  }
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
      const total = ev.lengthComputable && ev.total > 0 ? ev.total : file.size
      if (total > 0) {
        onProgress(Math.min(100, Math.round((ev.loaded / total) * 100)), ev.loaded, total)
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
      const err = new Error(
        'خطای شبکه در آپلود مستقیم به فضای ذخیره‌سازی (لطفاً CORS یا اتصال اینترنت را بررسی کنید)',
      ) as Error & { code?: string }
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

function readyBatchDraftIds(): string[] {
  return batchQueue.value
    .filter((i) => (i.status === 'done' || i.status === 'processing') && Boolean(i.draftId))
    .map((i) => i.draftId as string)
}

function removeBatchItem(item: IngestionQueueItem) {
  itemAbortControllers.get(item.localId)?.abort()
  itemAbortControllers.delete(item.localId)
  sharedPreview.stopIfMatches(`queue:${item.localId}`)
  revokeObjectUrlSafe(item.previewUrl)
  batchQueue.value = batchQueue.value.filter((i) => i.localId !== item.localId)
}

async function retryFailedBatchItems() {
  if (uploading.value) return
  const failed = batchQueue.value.filter((i) => i.status === 'error' || i.status === 'canceled')
  if (failed.length === 0) return
  for (const item of failed) {
    item.status = 'queued'
    item.error = undefined
    item.progress = 0
    item.loadedBytes = 0
    item.speedBytesPerSec = 0
  }
  await runBatchItems(failed, false)
}

async function retrySingleBatchItem(item: IngestionQueueItem) {
  if (uploading.value) return
  item.status = 'queued'
  item.error = undefined
  item.progress = 0
  item.loadedBytes = 0
  item.speedBytesPerSec = 0
  await runBatchItems([item], false)
}

function reviewActionIcon(status: string): string {
  return status === 'accepted' || status === 'approved' ? 'pi pi-check-circle' : 'pi pi-eye'
}

function reviewActionLabel(status: string): string {
  return status === 'accepted' || status === 'approved' ? 'بررسی و انتشار' : 'بررسی'
}

function revokeObjectUrlSafe(url: null | string | undefined) {
  if (!url) return
  if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return
  try {
    URL.revokeObjectURL(url)
  } catch {
    // Ignore revoke errors
  }
}

async function runBatchItems(
  items: IngestionQueueItem[],
  isSingle: boolean,
  skipDuplicateCheck = false,
) {
  uploading.value = true
  batchCanceled = false
  uploadError.value = null

  const knownDrafts = skipDuplicateCheck ? [...drafts.value] : await fetchKnownDraftsForDedupe()
  const seenHashes = new Set<string>()
  for (const existing of batchQueue.value) {
    if (existing.sha256 && (existing.status === 'done' || existing.status === 'processing')) {
      seenHashes.add(existing.sha256)
    }
  }

  let successCount = 0
  let failCount = 0
  let duplicateCount = 0

  try {
    for (let i = 0; i < items.length; i++) {
      if (batchCanceled) break
      const current = items[i]!
      const outcome = await processBatchItem(current, i + 1, items.length, isSingle, {
        knownDrafts,
        seenHashes,
        skipDuplicateCheck,
      })
      if (outcome === 'ok') successCount++
      else if (outcome === 'duplicate') duplicateCount++
      else if (outcome === 'error') failCount++

      if (i < items.length - 1 && !batchCanceled) {
        const paceController = new AbortController()
        paceAbortController = paceController
        await sleepAbortable(BATCH_UPLOAD_PACING_MS, paceController.signal)
        if (paceAbortController === paceController) {
          paceAbortController = null
        }
      }
    }

    await Promise.all([loadDrafts(), loadStats()])

    if (!isSingle && (successCount > 0 || failCount > 0 || duplicateCount > 0)) {
      const parts: string[] = []
      if (successCount > 0) parts.push(`${toPersianDigits(successCount)} فایل آماده بررسی`)
      if (duplicateCount > 0) parts.push(`${toPersianDigits(duplicateCount)} تکراری`)
      if (failCount > 0) parts.push(`${toPersianDigits(failCount)} خطا`)
      toast.add({
        detail: parts.join(' · '),
        life: 4500,
        severity: failCount > 0 ? 'warn' : duplicateCount > 0 && successCount === 0 ? 'info' : 'success',
        summary: 'پردازش صف بارگذاری کامل شد',
      })
    } else if (isSingle && failCount > 0) {
      uploadError.value = items[0]?.error || 'بارگذاری فایل ناموفق بود. لطفاً دوباره تلاش کنید.'
    }
  } finally {
    uploading.value = false
    uploadProgress.value = ''
  }
}

function selectStatusPill(value: string) {
  statusFilter.value = value
  onFilterChange()
}

function skipBatchItem(item: IngestionQueueItem) {
  item.status = 'skipped'
  item.error = undefined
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
    case 'published':
      return 'success'
    case 'enriching':
    case 'needs_review':
    case 'refetching':
    case 'review':
      return 'info'
    case 'enrichment_failed':
    case 'rejected':
      return 'danger'
    case 'pending':
      return 'warn'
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

function pruneSelection() {
  const next = pruneSelectedDraftIds(selectedDraftIds.value, visibleDraftIds.value)
  if (next.size !== selectedDraftIds.value.size) {
    selectedDraftIds.value = next
  }
}

function reviewSelectedDrafts() {
  const ids = selectedReviewableIds.value
  const firstId = ids[0]
  if (!firstId) return
  openReview(firstId, ids)
}

function syncQueryParams() {
  void router.replace({
    query: {
      ...route.query,
      page: currentPage.value > 1 ? String(currentPage.value) : undefined,
      sort: sortBy.value === 'review_first' ? undefined : sortBy.value,
      status: statusFilter.value || undefined,
    },
  })
}

function toggleAllVisibleSelection() {
  if (allVisibleSelected.value) {
    clearSelection()
    return
  }
  selectedDraftIds.value = new Set(visibleDraftIds.value)
}

async function toggleDraftPreview(draft: DraftListItem) {
  if (isMetadataOnlyDraft(draft)) return
  const previewKey = `draft:${draft.id}`
  const cached = draftAudioUrlCache.get(draft.id)
  if (cached) {
    void sharedPreview.togglePreview({
      id: previewKey,
      src: cached,
      subtitle: draft.artist || draft.originalFilename,
      title: draft.title || draft.originalFilename,
    })
    return
  }

  const nextLoading = new Set(loadingDraftAudioIds.value)
  nextLoading.add(draft.id)
  loadingDraftAudioIds.value = nextLoading
  try {
    const detail = await ingestionApi.getDraftDetail(draft.id)
    const audioUrl = detail?.assets?.find((a) => a.assetType === 'audio')?.url
    if (!audioUrl) {
      toast.add({
        detail: 'فایل صوتی برای پیش‌نمایش این پیش‌نویس یافت نشد.',
        life: 3500,
        severity: 'warn',
        summary: 'پیش‌نمایش در دسترس نیست',
      })
      return
    }
    draftAudioUrlCache.set(draft.id, audioUrl)
    await sharedPreview.togglePreview({
      id: previewKey,
      src: audioUrl,
      subtitle: draft.artist || draft.originalFilename,
      title: draft.title || draft.originalFilename,
    })
  } catch {
    toast.add({
      detail: 'دریافت نشانی پیش‌نمایش صوتی با خطا مواجه شد.',
      life: 4000,
      severity: 'error',
      summary: 'خطا در پیش‌نمایش',
    })
  } finally {
    const afterLoading = new Set(loadingDraftAudioIds.value)
    afterLoading.delete(draft.id)
    loadingDraftAudioIds.value = afterLoading
  }
}

function toggleDraftSelection(draftId: string) {
  const next = new Set(selectedDraftIds.value)
  if (next.has(draftId)) {
    next.delete(draftId)
  } else {
    next.add(draftId)
  }
  selectedDraftIds.value = next
}

function toggleQueueItemPreview(item: IngestionQueueItem) {
  if (!item.previewUrl) return
  const parsed = parseArtistTitleFromFilename(item.file.name)
  void sharedPreview.togglePreview({
    id: `queue:${item.localId}`,
    src: item.previewUrl,
    subtitle: parsed.artist || 'پیش‌نمایش فایل محلی',
    title: parsed.title || item.file.name,
  })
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
  for (const existing of batchQueue.value) {
    if (existing.status !== 'skipped' && existing.status !== 'canceled' && existing.status !== 'error') {
      seenKeys.add(batchFileKey(existing.file))
    }
  }

  const nowTs = Date.now()
  const newItems: IngestionQueueItem[] = audioFiles.map((file, idx) => {
    const key = batchFileKey(file)
    const isDuplicateInBatch = seenKeys.has(key)
    seenKeys.add(key)
    return {
      duplicate: isDuplicateInBatch
        ? { hard: true, kind: 'batch', reason: 'تکراری در صف' }
        : undefined,
      error: isDuplicateInBatch ? 'این فایل تکراری در همین صف انتخاب شده است.' : undefined,
      file,
      loadedBytes: 0,
      localId: `${nowTs}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      previewUrl: createObjectUrlSafe(file),
      progress: 0,
      retryCount: 0,
      speedBytesPerSec: 0,
      status: isDuplicateInBatch ? 'duplicate' : 'queued',
      totalBytes: file.size,
    }
  })

  // Replace queue if all previous items are finished/settled, otherwise append
  const hasUnsettled = batchQueue.value.some(
    (i) => i.status === 'queued' || i.status === 'checking' || i.status === 'uploading' || i.status === 'retrying',
  )
  if (!hasUnsettled) {
    clearBatchQueue()
  }
  batchQueue.value = [...batchQueue.value, ...newItems]

  const queuedItems = newItems.filter((item) => item.status === 'queued')
  if (queuedItems.length === 0) return
  await runBatchItems(queuedItems, queuedItems.length === 1)
}

async function uploadSingleAudioFile(
  file: File,
  onProgress: (pct: number, loadedBytes: number, totalBytes: number) => void,
  signal: AbortSignal,
): Promise<UploadResponse> {
  const contentType = inferAudioMimeType(file)
  const LARGE_FILE_THRESHOLD = 4 * 1024 * 1024

  const onUploadProgress = (progressEvent: { loaded: number; total?: number }) => {
    const total =
      progressEvent.total && progressEvent.total > 0 ? progressEvent.total : file.size
    if (total > 0) {
      const pct = Math.min(100, Math.round((progressEvent.loaded / total) * 100))
      onProgress(pct, progressEvent.loaded, total)
    }
  }

  if (file.size > LARGE_FILE_THRESHOLD) {
    const prepared = await ingestionApi.prepareUpload(
      file.name,
      contentType,
      file.size,
      { silent: true },
      { signal },
    )

    // For files > 4MB, never fall back to the serverless multipart endpoint
    // (Vercel hard limit is 4.5MB and returns 413 before reaching Go).
    await putFileWithProgress(prepared.uploadUrl, file, contentType, onProgress, signal)
    return ingestionApi.completeUpload(prepared.draftId, prepared.key, { silent: true }, { signal })
  }

  return ingestionApi.uploadAudio(file, { silent: true }, { onUploadProgress, signal })
}

function viewExistingMatch(item: IngestionQueueItem) {
  const match = item.duplicate
  if (!match?.existingId) return
  if (match.kind === 'catalog') {
    void router.push({
      name: 'admin.track.detail',
      params: { id: match.existingId },
    })
    return
  }
  openReview(match.existingId)
}

onMounted(() => {
  void loadDrafts()
  void loadStats()
})

onUnmounted(() => {
  enrichPollingStop()
  cancelAllUploads()
  clearBatchQueue()
  sharedPreview.stop()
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
