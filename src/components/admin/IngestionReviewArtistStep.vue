<template>
  <div dir="rtl">
    <!-- Section header -->
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 class="text-primary text-lg font-semibold">هنرمندان</h2>
        <p class="text-secondary mt-1 text-sm leading-relaxed">
          اگر هنرمند از قبل در کاتالوگ باشد، به‌صورت خودکار انتخاب می‌شود؛ در غیر این صورت می‌توانید
          او را به‌عنوان هنرمند جدید ایجاد کنید.
        </p>
      </div>

      <Button
        :disabled="ctx.enriching.value"
        :loading="ctx.enrichingArtist.value"
        aria-label="دریافت اطلاعات هنرمند از اینترنت"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! shrink-0! self-start! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-cloud-download"
        label="دریافت اطلاعات از اینترنت"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.fetchSection('artist')"
      />
    </div>

    <!-- Artist cards -->
    <div class="space-y-4">
      <section
        v-for="(artist, aIdx) in ctx.finalMetadata.artists"
        :key="aIdx"
        class="glass-panel overflow-hidden rounded-2xl border transition-colors duration-200 motion-reduce:transition-none"
        :class="
          artist.action === 'link' && artist.existingId
            ? 'border-success/40'
            : aIdx === 0
              ? 'border-accent/35'
              : 'border-border-subtle'
        "
      >
        <!-- Card header -->
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div class="flex min-w-0 items-center gap-3">
            <!-- Avatar / Order badge -->
            <div class="relative shrink-0">
              <img
                v-if="artist.imageUrl && !failedAvatarKeys.has(avatarKey(aIdx, artist.imageUrl))"
                :src="artist.imageUrl"
                :alt="`تصویر ${artist.name || 'هنرمند'}`"
                class="ring-border-subtle h-11 w-11 rounded-full object-cover ring-1"
                @error="markAvatarFailed(aIdx, artist.imageUrl)"
              />
              <div
                v-else
                class="flex h-11 w-11 items-center justify-center rounded-full"
                :class="
                  aIdx === 0
                    ? 'bg-accent-subtle text-accent'
                    : 'bg-surface-active text-tertiary'
                "
              >
                <User aria-hidden="true" class="h-5 w-5" />
              </div>
              <span
                class="bg-surface-1 border-border-subtle text-secondary absolute -inset-e-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold tabular-nums"
              >
                {{ toPersianDigits(aIdx + 1) }}
              </span>
            </div>

            <div class="min-w-0">
              <p class="text-primary truncate text-sm font-semibold">
                {{ artist.name || 'هنرمند بدون نام' }}
              </p>
              <div class="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="aIdx === 0 ? 'bg-accent-subtle text-accent' : 'bg-info-subtle text-info'"
                >
                  {{ aIdx === 0 ? 'هنرمند اصلی' : 'هنرمند مهمان' }}
                </span>

                <span
                  v-if="autoChecking[aIdx]"
                  class="bg-surface-active text-secondary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                >
                  <Loader2 aria-hidden="true" class="h-3 w-3 animate-spin motion-reduce:animate-none" />
                  در حال بررسی کاتالوگ…
                </span>
                <span
                  v-else-if="artist.action === 'link' && artist.existingId"
                  class="bg-success-subtle text-success inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                >
                  <CheckCircle aria-hidden="true" class="h-3 w-3" />
                  متصل به هنرمند موجود
                </span>
                <span
                  v-else-if="artist.action === 'link'"
                  class="bg-warning-subtle text-warning inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                >
                  <Search aria-hidden="true" class="h-3 w-3" />
                  نیاز به انتخاب
                </span>
                <span
                  v-else
                  class="bg-info-subtle text-info inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                >
                  <Plus aria-hidden="true" class="h-3 w-3" />
                  ایجاد جدید
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <!-- Segmented mode switch -->
            <div
              class="bg-surface-2 border-border-subtle inline-flex rounded-xl border p-0.5"
              role="group"
              :aria-label="`حالت ثبت ${artist.name || 'هنرمند'}`"
            >
              <button
                type="button"
                class="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors motion-reduce:transition-none"
                :class="
                  artist.action === 'link'
                    ? 'bg-surface-1 text-primary shadow-xs'
                    : 'text-tertiary hover:text-primary'
                "
                @click="setArtistAction(aIdx, 'link')"
              >
                <LinkIcon aria-hidden="true" class="h-3.5 w-3.5" />
                <span>موجود</span>
              </button>
              <button
                type="button"
                class="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors motion-reduce:transition-none"
                :class="
                  artist.action === 'create'
                    ? 'bg-surface-1 text-primary shadow-xs'
                    : 'text-tertiary hover:text-primary'
                "
                @click="setArtistAction(aIdx, 'create')"
              >
                <Plus aria-hidden="true" class="h-3.5 w-3.5" />
                <span>جدید</span>
              </button>
            </div>

            <!-- Reorder & remove controls (featured artists) -->
            <div v-if="aIdx > 0" class="flex items-center gap-0.5">
              <button
                :aria-label="`انتقال ${artist.name || 'هنرمند'} به بالا`"
                :disabled="aIdx <= 1"
                class="text-tertiary hover:bg-surface-hover hover:text-primary flex min-h-10 min-w-10 items-center justify-center rounded-xl transition-colors disabled:opacity-30 motion-reduce:transition-none"
                title="انتقال به بالا"
                type="button"
                @click="moveArtist(aIdx, -1)"
              >
                <ChevronUp aria-hidden="true" class="h-4 w-4" />
              </button>
              <button
                v-if="aIdx < ctx.finalMetadata.artists.length - 1"
                :aria-label="`انتقال ${artist.name || 'هنرمند'} به پایین`"
                class="text-tertiary hover:bg-surface-hover hover:text-primary flex min-h-10 min-w-10 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
                title="انتقال به پایین"
                type="button"
                @click="moveArtist(aIdx, 1)"
              >
                <ChevronDown aria-hidden="true" class="h-4 w-4" />
              </button>
              <button
                :aria-label="`حذف ${artist.name || 'هنرمند'}`"
                class="text-danger/80 hover:bg-danger-subtle hover:text-danger flex min-h-10 min-w-10 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
                title="حذف هنرمند"
                type="button"
                @click="removeArtist(aIdx)"
              >
                <Trash2 aria-hidden="true" class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <!-- Card body -->
        <div class="border-border-subtle border-t px-4 py-4 sm:px-5">
          <!-- MODE 1: Linked existing artist summary -->
          <div
            v-if="artist.action === 'link' && artist.existingId && !changingArtist[aIdx]"
            class="bg-success-subtle/60 border-success/25 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3.5">
              <img
                v-if="artist.imageUrl && !failedAvatarKeys.has(avatarKey(aIdx, artist.imageUrl))"
                :src="artist.imageUrl"
                :alt="`تصویر ${artist.name}`"
                class="ring-success/30 h-14 w-14 shrink-0 rounded-full object-cover ring-2"
                @error="markAvatarFailed(aIdx, artist.imageUrl)"
              />
              <div
                v-else
                class="bg-success/15 text-success flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
              >
                <User aria-hidden="true" class="h-6 w-6" />
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-primary truncate text-sm font-bold">{{ artist.name }}</p>
                  <span
                    v-if="artist.country"
                    class="bg-surface-1 text-secondary rounded-md px-1.5 py-0.5 font-mono text-[10px]"
                    dir="ltr"
                  >
                    {{ artist.country }}
                  </span>
                </div>
                <p
                  v-if="autoMatched[aIdx]"
                  class="text-success mt-1 flex items-center gap-1.5 text-xs font-medium"
                >
                  <CheckCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                  این هنرمند به‌صورت خودکار در کاتالوگ پیدا و انتخاب شد.
                </p>
                <p v-else class="text-secondary mt-1 text-xs">
                  این قطعه به این هنرمند موجود متصل می‌شود و پروفایل او تغییر نمی‌کند.
                </p>
                <p v-if="artist.bio" class="text-tertiary mt-1 line-clamp-2 text-xs leading-relaxed">
                  {{ artist.bio }}
                </p>
              </div>
            </div>

            <div class="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-10! rounded-xl! px-3! motion-reduce:transition-none"
                label="تغییر هنرمند"
                outlined
                severity="secondary"
                size="small"
                type="button"
                @click="openArtistSearch(aIdx)"
              />
              <Button
                class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-10! rounded-xl! px-3! motion-reduce:transition-none"
                label="ایجاد جدید"
                severity="secondary"
                size="small"
                text
                type="button"
                @click="setArtistAction(aIdx, 'create')"
              />
            </div>
          </div>

          <!-- MODE 2: Search existing artist (when linking & not yet selected or changing) -->
          <div v-else-if="artist.action === 'link'" class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <label
                :for="`artist-search-${aIdx}`"
                class="text-secondary text-xs font-medium"
              >
                جستجو و انتخاب هنرمند از کاتالوگ
              </label>
              <button
                v-if="artist.existingId && changingArtist[aIdx]"
                type="button"
                class="text-tertiary hover:text-primary cursor-pointer text-xs underline"
                @click="changingArtist[aIdx] = false"
              >
                انصراف
              </button>
            </div>

            <IconField>
              <InputIcon>
                <Search aria-hidden="true" class="h-4 w-4" />
              </InputIcon>
              <InputText
                :id="`artist-search-${aIdx}`"
                :model-value="artistSearchQuery[aIdx] ?? ''"
                class="min-h-11 w-full"
                dir="auto"
                placeholder="نام هنرمند را وارد کنید…"
                @update:model-value="(v) => onArtistSearchUpdate(aIdx, v)"
              />
            </IconField>

            <div
              v-if="artistSearching[aIdx]"
              class="text-tertiary flex items-center gap-2 py-2 text-xs"
            >
              <Loader2 aria-hidden="true" class="h-4 w-4 animate-spin motion-reduce:animate-none" />
              <span>در حال جستجو در کاتالوگ…</span>
            </div>

            <div
              v-else-if="(artistSearchResults[aIdx]?.length ?? 0) > 0"
              class="border-border-subtle bg-surface-1 divide-border-subtle max-h-56 divide-y overflow-y-auto rounded-xl border"
            >
              <button
                v-for="a in artistSearchResults[aIdx]"
                :key="a.id"
                :aria-label="`انتخاب ${a.name}`"
                class="hover:bg-surface-hover flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-start text-sm transition-colors motion-reduce:transition-none"
                :class="{
                  'bg-accent-subtle': (selectedArtistId[aIdx] ?? artist.existingId) === a.id,
                }"
                type="button"
                @click="selectArtist(a, aIdx)"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <img
                    v-if="a.imageUrl"
                    :src="a.imageUrl"
                    :alt="`تصویر ${a.name}`"
                    class="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                  <div
                    v-else
                    class="bg-surface-active text-tertiary flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  >
                    <User aria-hidden="true" class="h-4 w-4" />
                  </div>
                  <div class="min-w-0">
                    <p class="text-primary truncate font-medium">{{ a.name }}</p>
                    <p v-if="a.country" class="text-tertiary text-[11px]" dir="ltr">
                      {{ a.country }}
                    </p>
                  </div>
                </div>
                <span class="bg-accent-subtle text-accent shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium">
                  انتخاب
                </span>
              </button>
            </div>

            <div
              v-else-if="(artistSearchQuery[aIdx]?.trim().length ?? 0) >= 2"
              class="border-border-subtle bg-surface-2/60 flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="text-xs leading-relaxed">
                <p class="text-primary font-medium">
                  هنرمندی با نام «{{ artistSearchQuery[aIdx]?.trim() }}» در کاتالوگ پیدا نشد.
                </p>
                <p class="text-tertiary mt-0.5">
                  می‌توانید همین نام را به‌عنوان هنرمند جدید در کاتالوگ ایجاد کنید.
                </p>
              </div>
              <Button
                class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-10! shrink-0! rounded-xl! border-0! px-3.5! motion-reduce:transition-none"
                icon="pi pi-plus"
                label="ایجاد به‌عنوان جدید"
                size="small"
                type="button"
                @click="createFromSearch(aIdx)"
              />
            </div>

            <p v-else class="text-tertiary text-xs">
              برای جستجو حداقل ۲ حرف وارد کنید یا روی «جدید» بزنید تا هنرمند تازه ایجاد شود.
            </p>
          </div>

          <!-- MODE 3: Create new artist -->
          <div v-else class="space-y-4">
            <!-- Similar existing artist suggestions -->
            <div
              v-if="similarSuggestions(aIdx).length > 0"
              class="bg-info-subtle/60 border-info/25 rounded-xl border p-3.5"
            >
              <p class="text-info mb-2.5 flex items-center gap-1.5 text-xs font-semibold">
                <LinkIcon aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                هنرمندان مشابه در کاتالوگ پیدا شدند — آیا منظور شما یکی از این‌هاست؟
              </p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="cand in similarSuggestions(aIdx)"
                  :key="cand.id"
                  type="button"
                  class="bg-surface-1 border-border-subtle hover:border-accent/50 flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-colors motion-reduce:transition-none"
                  @click="selectArtist(cand, aIdx)"
                >
                  <img
                    v-if="cand.imageUrl"
                    :src="cand.imageUrl"
                    :alt="`تصویر ${cand.name}`"
                    class="h-6 w-6 rounded-full object-cover"
                  />
                  <User v-else aria-hidden="true" class="text-tertiary h-4 w-4" />
                  <span class="text-primary font-medium">{{ cand.name }}</span>
                  <span class="text-accent font-semibold">انتخاب</span>
                </button>
              </div>
            </div>

            <div
              v-else-if="autoChecked[aIdx] && (artist.name?.trim().length ?? 0) >= 2"
              class="text-tertiary flex items-center gap-1.5 text-xs"
            >
              <Plus aria-hidden="true" class="text-info h-3.5 w-3.5 shrink-0" />
              <span>این هنرمند در کاتالوگ موجود نیست و هنگام انتشار به‌عنوان هنرمند جدید ثبت می‌شود.</span>
            </div>

            <!-- Main fields + Image picker layout -->
            <div class="grid gap-5 lg:grid-cols-[1fr_auto]">
              <div class="space-y-3.5">
                <div class="grid gap-3.5 sm:grid-cols-[1fr_7.5rem]">
                  <div>
                    <label
                      :for="`artist-name-${aIdx}`"
                      class="text-tertiary mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium"
                    >
                      <span>نام هنرمند</span>
                      <Badge
                        v-if="aIdx === 0 && ctx.findSuggestion('artist')"
                        :severity="ctx.sourceSeverity(ctx.findSuggestion('artist')!.source)"
                        :value="ctx.sourceLabel(ctx.findSuggestion('artist')!.source)"
                        size="small"
                      />
                    </label>
                    <InputText
                      :id="`artist-name-${aIdx}`"
                      :model-value="artist.name"
                      :placeholder="aIdx === 0 ? 'نام هنرمند اصلی' : 'نام هنرمند مهمان'"
                      class="min-h-11 w-full"
                      dir="auto"
                      @update:model-value="(v) => updateArtistField(aIdx, 'name', v)"
                    />
                  </div>

                  <div>
                    <label
                      :for="`artist-country-${aIdx}`"
                      class="text-tertiary mb-1.5 block text-xs font-medium"
                    >
                      کد کشور
                    </label>
                    <InputText
                      :id="`artist-country-${aIdx}`"
                      :model-value="artist.country"
                      class="min-h-11 w-full uppercase"
                      dir="ltr"
                      maxlength="2"
                      placeholder="IR"
                      @update:model-value="(v) => updateArtistField(aIdx, 'country', v)"
                    />
                  </div>
                </div>

                <div>
                  <label
                    :for="`artist-bio-${aIdx}`"
                    class="text-tertiary mb-1.5 block text-xs font-medium"
                  >
                    زندگی‌نامه
                  </label>
                  <Textarea
                    :id="`artist-bio-${aIdx}`"
                    :auto-resize="true"
                    :model-value="artist.bio"
                    class="w-full"
                    dir="auto"
                    placeholder="زندگی‌نامه کوتاه هنرمند…"
                    rows="2"
                    @update:model-value="(v) => updateArtistField(aIdx, 'bio', v)"
                  />
                </div>
              </div>

              <!-- Compact Image Picker -->
              <div class="lg:w-48">
                <p class="text-tertiary mb-2 text-xs font-medium">تصویر هنرمند</p>
                <div class="flex flex-wrap items-start gap-2.5">
                  <label
                    :for="`upload-artist-${aIdx}`"
                    class="border-border-default bg-surface-2/60 text-tertiary hover:border-accent/50 hover:text-accent relative flex h-20 w-20 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors motion-reduce:transition-none"
                  >
                    <img
                      v-if="artist.imageUrl && !failedAvatarKeys.has(avatarKey(aIdx, artist.imageUrl))"
                      :src="artist.imageUrl"
                      alt="تصویر انتخاب‌شده هنرمند"
                      class="h-full w-full object-cover"
                      @error="markAvatarFailed(aIdx, artist.imageUrl)"
                    />
                    <template v-else>
                      <Upload aria-hidden="true" class="h-4 w-4" />
                      <span class="mt-1 text-[10px]">بارگذاری</span>
                    </template>
                    <input
                      :id="`upload-artist-${aIdx}`"
                      accept="image/jpeg,image/png,image/webp"
                      class="hidden"
                      type="file"
                      @change="ctx.uploadArtistImage($event, aIdx)"
                    />
                  </label>

                  <!-- Enrichment image options -->
                  <button
                    v-if="spotifyArtistImageUrl"
                    aria-label="انتخاب تصویر از Spotify"
                    class="flex flex-col items-center gap-1 rounded-xl p-0.5 transition-opacity hover:opacity-90 motion-reduce:transition-none"
                    type="button"
                    @click="setArtistImage(aIdx, spotifyArtistImageUrl)"
                  >
                    <img
                      :src="spotifyArtistImageUrl"
                      alt="تصویر هنرمند از Spotify"
                      class="h-14 w-14 rounded-lg object-cover ring-2"
                      :class="artist.imageUrl === spotifyArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                      @error="hideBrokenImage"
                    />
                    <span class="text-tertiary flex items-center gap-1 text-[10px]" dir="ltr">
                      <Music2 aria-hidden="true" class="text-success h-3 w-3" />
                      Spotify
                    </span>
                  </button>

                  <button
                    v-if="lastfmArtistImageUrl"
                    aria-label="انتخاب تصویر از Last.fm"
                    class="flex flex-col items-center gap-1 rounded-xl p-0.5 transition-opacity hover:opacity-90 motion-reduce:transition-none"
                    type="button"
                    @click="setArtistImage(aIdx, lastfmArtistImageUrl)"
                  >
                    <img
                      :src="lastfmArtistImageUrl"
                      alt="تصویر هنرمند از Last.fm"
                      class="h-14 w-14 rounded-lg object-cover ring-2"
                      :class="artist.imageUrl === lastfmArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                      @error="hideBrokenImage"
                    />
                    <span class="text-tertiary flex items-center gap-1 text-[10px]" dir="ltr">
                      <Star aria-hidden="true" class="text-warning h-3 w-3" />
                      Last.fm
                    </span>
                  </button>

                  <button
                    v-if="mlArtistImageUrl"
                    aria-label="انتخاب تصویر از سرور ML"
                    class="flex flex-col items-center gap-1 rounded-xl p-0.5 transition-opacity hover:opacity-90 motion-reduce:transition-none"
                    type="button"
                    @click="setArtistImage(aIdx, mlArtistImageUrl)"
                  >
                    <img
                      :src="mlArtistImageUrl"
                      alt="تصویر هنرمند از سرور ML"
                      class="h-14 w-14 rounded-lg object-cover ring-2"
                      :class="artist.imageUrl === mlArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                      @error="hideBrokenImage"
                    />
                    <span class="text-tertiary flex items-center gap-1 text-[10px]" dir="ltr">
                      <Bot aria-hidden="true" class="text-info h-3 w-3" />
                      ML
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Advanced metadata row -->
            <div class="grid gap-3.5 pt-1 md:grid-cols-2">
              <div>
                <label
                  :for="`artist-image-url-${aIdx}`"
                  class="text-tertiary mb-1.5 block text-xs font-medium"
                >
                  نشانی تصویر (اختیاری)
                </label>
                <InputText
                  :id="`artist-image-url-${aIdx}`"
                  :model-value="artist.imageUrl"
                  class="min-h-11 w-full font-mono text-xs"
                  dir="ltr"
                  placeholder="https://…"
                  @update:model-value="(v) => updateArtistField(aIdx, 'imageUrl', v)"
                />
              </div>

              <div v-if="aIdx === 0 && artistMbid">
                <label
                  :for="`artist-mbid-${aIdx}`"
                  class="text-tertiary mb-1.5 block text-xs font-medium"
                >
                  شناسه <span dir="ltr">MusicBrainz MBID</span>
                </label>
                <div class="flex items-center gap-2">
                  <InputText
                    :id="`artist-mbid-${aIdx}`"
                    :model-value="artistMbid"
                    class="text-secondary min-h-11 min-w-0 flex-1 font-mono text-xs"
                    dir="ltr"
                    disabled
                  />
                  <Button
                    v-if="artist.musicbrainzMbid !== artistMbid"
                    aria-label="اعمال شناسه MusicBrainz"
                    class="min-h-11! shrink-0! rounded-xl! px-3.5! motion-reduce:transition-none"
                    icon="pi pi-check"
                    label="اعمال"
                    outlined
                    severity="success"
                    size="small"
                    @click="applyArtistMbid(aIdx, artistMbid)"
                  />
                  <CheckCircle v-else aria-hidden="true" class="text-success h-5 w-5 shrink-0" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Add Featured Artist button -->
    <div class="mt-5 flex flex-wrap items-center gap-3">
      <Button
        aria-label="افزودن هنرمند مهمان"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-plus"
        label="افزودن هنرمند مهمان"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.addFeaturedArtist"
      />
      <p class="text-tertiary text-xs">
        برای آثار مشترک (همخوانی و همکاری)، هنرمندان مهمان را اضافه کنید.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Bot,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Link as LinkIcon,
  Loader2,
  Music2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  User,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { ArtistSearchResult } from '@/services/api/ingestion/types'

import { useIngestionReviewContext } from '@/composables/useIngestionReviewContext'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { toPersianDigits } from '@/utils/persian'

interface ArtistDraftSnapshot {
  bio: string
  country: string
  imageUrl: string
  musicbrainzMbid: string
  name: string
}

const ctx = useIngestionReviewContext()
const ingestionApi = useIngestionApi()

const artistSearchQuery = ref<Record<number, string>>({})
const artistSearchResults = ref<Record<number, ArtistSearchResult[]>>({})
const artistSearching = ref<Record<number, boolean>>({})
const selectedArtistId = ref<Record<number, string | undefined>>({})
const autoChecking = ref<Record<number, boolean>>({})
const autoChecked = ref<Record<number, boolean>>({})
const autoMatched = ref<Record<number, boolean>>({})
const changingArtist = ref<Record<number, boolean>>({})
const createBackup: Record<number, ArtistDraftSnapshot> = {}
const failedAvatarKeys = ref<Set<string>>(new Set())

const artistSearchTimers: Record<number, ReturnType<typeof setTimeout>> = {}
const artistSearchSeq: Record<number, number> = {}

const artistMbid = computed(() => ctx.enrichment.value?.musicbrainz?.artistMbid || '')
const lastfmArtistImageUrl = computed(() => ctx.enrichment.value?.lastfm?.artistImageUrl || '')
const mlArtistImageUrl = computed(() => ctx.enrichment.value?.ml?.artistImageUrl || '')
const spotifyArtistImageUrl = computed(() => ctx.enrichment.value?.spotify?.artistImageUrl || '')

function applyArtistMbid(index: number, mbid: string) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist) return
  artist.musicbrainzMbid = mbid
  ctx.hasUnsavedChanges.value = true
}

function avatarKey(index: number, url?: string): string {
  return `${index}:${url ?? ''}`
}

function clearTimer(index: number) {
  if (artistSearchTimers[index]) {
    clearTimeout(artistSearchTimers[index])
    delete artistSearchTimers[index]
  }
}

function createFromSearch(index: number) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist) return
  const queryName = artistSearchQuery.value[index]?.trim()
  setArtistAction(index, 'create')
  if (queryName) {
    artist.name = queryName
    ctx.hasUnsavedChanges.value = true
  }
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}

function markAvatarFailed(index: number, url?: string) {
  const next = new Set(failedAvatarKeys.value)
  next.add(avatarKey(index, url))
  failedAvatarKeys.value = next
}

function moveArtist(fromIndex: number, direction: -1 | 1) {
  const toIndex = fromIndex + direction
  if (toIndex < 1 || toIndex >= ctx.finalMetadata.artists.length) return
  clearTimer(fromIndex)
  clearTimer(toIndex)
  swapRecordEntries(artistSearchQuery.value, fromIndex, toIndex)
  swapRecordEntries(artistSearchResults.value, fromIndex, toIndex)
  swapRecordEntries(artistSearching.value, fromIndex, toIndex)
  swapRecordEntries(selectedArtistId.value, fromIndex, toIndex)
  swapRecordEntries(autoChecking.value, fromIndex, toIndex)
  swapRecordEntries(autoChecked.value, fromIndex, toIndex)
  swapRecordEntries(autoMatched.value, fromIndex, toIndex)
  swapRecordEntries(changingArtist.value, fromIndex, toIndex)
  swapRecordEntries(createBackup, fromIndex, toIndex)
  ctx.moveFeaturedArtist(fromIndex, direction)
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

function onArtistSearchUpdate(index: number, value: string | undefined) {
  if (value === undefined) return
  artistSearchQuery.value[index] = value
  clearTimer(index)

  const q = value.trim()
  if (q.length < 2) {
    artistSearchResults.value[index] = []
    artistSearching.value[index] = false
    return
  }

  artistSearchTimers[index] = setTimeout(() => {
    void runArtistLookup(index, q, false)
  }, 280)
}

function openArtistSearch(index: number) {
  const artist = ctx.finalMetadata.artists[index]
  changingArtist.value[index] = true
  const seed = artistSearchQuery.value[index] || artist?.name || ''
  artistSearchQuery.value[index] = seed
  if (seed.trim().length >= 2) {
    void runArtistLookup(index, seed, false)
  }
}

function removeArtist(index: number) {
  if (index === 0) return
  clearTimer(index)
  shiftRecordAfterRemoval(artistSearchQuery.value, index)
  shiftRecordAfterRemoval(artistSearchResults.value, index)
  shiftRecordAfterRemoval(artistSearching.value, index)
  shiftRecordAfterRemoval(selectedArtistId.value, index)
  shiftRecordAfterRemoval(autoChecking.value, index)
  shiftRecordAfterRemoval(autoChecked.value, index)
  shiftRecordAfterRemoval(autoMatched.value, index)
  shiftRecordAfterRemoval(changingArtist.value, index)
  shiftRecordAfterRemoval(createBackup, index)
  ctx.removeFeaturedArtist(index)
}

function restoreCreateBackup(index: number) {
  const artist = ctx.finalMetadata.artists[index]
  const snap = createBackup[index]
  if (!artist || !snap) return
  artist.name = snap.name
  artist.country = snap.country
  artist.bio = snap.bio
  artist.imageUrl = snap.imageUrl
  artist.musicbrainzMbid = snap.musicbrainzMbid
}

async function runArtistLookup(index: number, query: string, allowAutoLink: boolean) {
  const q = query.trim()
  if (q.length < 2) {
    artistSearchResults.value[index] = []
    artistSearching.value[index] = false
    autoChecking.value[index] = false
    return
  }

  const seq = (artistSearchSeq[index] ?? 0) + 1
  artistSearchSeq[index] = seq
  artistSearching.value[index] = true
  if (allowAutoLink) autoChecking.value[index] = true

  try {
    const res = await ingestionApi.searchArtists(q)
    if (artistSearchSeq[index] !== seq) return
    const list = Array.isArray(res) ? res : []
    artistSearchResults.value[index] = list
    autoChecked.value[index] = true

    if (allowAutoLink) {
      const artist = ctx.finalMetadata.artists[index]
      if (artist && artist.action !== 'link' && !artist.existingId) {
        const targetName = normalizeName(artist.name)
        const exact = list.find((item) => normalizeName(item.name) === targetName)
        if (exact) {
          saveCreateBackup(index)
          artist.action = 'link'
          selectedArtistId.value[index] = exact.id
          autoMatched.value[index] = true
          ctx.selectExistingArtist(exact, index)
        }
      }
    }
  } catch (err) {
    if (artistSearchSeq[index] !== seq) return
    console.error('Artist search failed:', err)
    artistSearchResults.value[index] = []
  } finally {
    if (artistSearchSeq[index] === seq) {
      artistSearching.value[index] = false
      autoChecking.value[index] = false
    }
  }
}

function saveCreateBackup(index: number) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || artist.action === 'link') return
  createBackup[index] = {
    bio: artist.bio || '',
    country: artist.country || '',
    imageUrl: artist.imageUrl || '',
    musicbrainzMbid: artist.musicbrainzMbid || '',
    name: artist.name || '',
  }
}

function selectArtist(a: ArtistSearchResult, index: number) {
  saveCreateBackup(index)
  const artist = ctx.finalMetadata.artists[index]
  if (artist) {
    artist.action = 'link'
  }
  selectedArtistId.value[index] = a.id
  changingArtist.value[index] = false
  autoMatched.value[index] = false
  ctx.selectExistingArtist(a, index)
}

function setArtistAction(index: number, action: 'create' | 'link') {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist) return
  if (action === 'link') {
    saveCreateBackup(index)
    artist.action = 'link'
    changingArtist.value[index] = !artist.existingId
    const seed = artistSearchQuery.value[index] || artist.name || ''
    artistSearchQuery.value[index] = seed
    if (!artist.existingId && seed.trim().length >= 2) {
      void runArtistLookup(index, seed, false)
    }
  } else {
    artist.action = 'create'
    artist.existingId = undefined
    selectedArtistId.value[index] = undefined
    autoMatched.value[index] = false
    changingArtist.value[index] = false
    restoreCreateBackup(index)
  }
  ctx.hasUnsavedChanges.value = true
}

function setArtistImage(index: number, url: string) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || !url) return
  artist.imageUrl = url
  ctx.hasUnsavedChanges.value = true
}

function shiftRecordAfterRemoval<T>(record: Record<number, T>, removedIndex: number) {
  const maxKey = Math.max(-1, ...Object.keys(record).map(Number))
  delete record[removedIndex]
  for (let i = removedIndex + 1; i <= maxKey; i++) {
    if (i in record) {
      record[i - 1] = record[i]!
      delete record[i]
    }
  }
}

function similarSuggestions(index: number): ArtistSearchResult[] {
  const results = artistSearchResults.value[index] ?? []
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || artist.action === 'link') return []
  return results.slice(0, 4)
}

function swapRecordEntries<T>(record: Record<number, T>, a: number, b: number) {
  const hasA = a in record
  const hasB = b in record
  const valA = record[a]
  const valB = record[b]
  if (hasB) record[a] = valB!
  else delete record[a]
  if (hasA) record[b] = valA!
  else delete record[b]
}

function updateArtistField(
  index: number,
  field: 'bio' | 'country' | 'imageUrl' | 'name',
  value: string | undefined,
) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || value === undefined) return
  artist[field] = value
  ctx.hasUnsavedChanges.value = true

  if (field === 'name' && artist.action === 'create') {
    clearTimer(index)
    autoChecked.value[index] = false
    const q = value.trim()
    if (q.length >= 2) {
      artistSearchQuery.value[index] = value
      artistSearchTimers[index] = setTimeout(() => {
        void runArtistLookup(index, q, false)
      }, 400)
    } else {
      artistSearchResults.value[index] = []
    }
  }
}

onMounted(() => {
  ctx.finalMetadata.artists.forEach((artist, idx) => {
    if (artist.existingId && artist.action === 'link') {
      selectedArtistId.value[idx] = artist.existingId
      return
    }
    const name = artist.name?.trim() || ''
    if (name.length >= 2) {
      artistSearchQuery.value[idx] = name
      void runArtistLookup(idx, name, true)
    }
  })
})

onUnmounted(() => {
  for (const key of Object.keys(artistSearchTimers)) {
    clearTimer(Number(key))
  }
})
</script>
