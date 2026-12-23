<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="کاتالوگ"
      title="آهنگ‌ها"
      description="آهنگ‌های کاتالوگ را ایجاد، ویرایش و حذف کنید."
    >
      <template #actions>
        <Button
          label="غنی‌سازی همه"
          icon="pi pi-sync"
          size="small"
          severity="secondary"
          :loading="enrichingAll"
          class="border-border-subtle! bg-surface-hover! hover:bg-surface-active! min-h-11! rounded-xl! border! px-4! text-purple-400!"
          @click="handleEnrichAll"
        />
        <Button
          label="افزودن آهنگ"
          icon="pi pi-plus"
          size="small"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="openCreate"
        />
      </template>
    </AdminSectionHeader>

    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ toPersianDigits(filteredTracks.length) }} آهنگ
        </span>

        <div class="bg-border-default hidden h-4 w-px sm:block" />

        <InputText
          v-model="searchQuery"
          placeholder="جستجوی آهنگ، هنرمند، آلبوم یا ژانر…"
          aria-label="جستجوی آهنگ‌ها"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! text-sm! sm:w-80!"
        />
      </div>

      <div class="flex items-center justify-end gap-2">
        <Button
          :icon="viewMode === 'table' ? 'pi pi-th-large' : 'pi pi-list'"
          text
          rounded
          size="small"
          :aria-label="viewMode === 'table' ? 'نمایش کارتی' : 'نمایش جدولی'"
          v-tooltip.top="viewMode === 'table' ? 'نمایش کارتی' : 'نمایش جدولی'"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
          @click="viewMode = viewMode === 'table' ? 'card' : 'table'"
        />
      </div>
    </div>

    <!-- Content -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <div v-if="loading" class="divide-border-subtle divide-y">
        <div v-for="i in 6" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div
            class="bg-surface-active h-11 w-11 shrink-0 animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <div class="flex-1 space-y-2">
            <div
              class="bg-surface-active h-4 w-40 animate-pulse rounded motion-reduce:animate-none"
            />
            <div
              class="bg-surface-hover h-3 w-56 animate-pulse rounded motion-reduce:animate-none"
            />
          </div>
          <div
            class="bg-surface-hover h-4 w-12 animate-pulse rounded motion-reduce:animate-none"
          />
        </div>
      </div>

      <AdminEmptyState
        v-else-if="filteredTracks.length === 0 && !searchQuery"
        icon="pi pi-play-circle"
        title="هنوز آهنگی ثبت نشده است"
        description="برای شروع، نخستین آهنگ خود را آپلود کنید."
      >
        <template #action>
          <Button
            label="افزودن آهنگ"
            icon="pi pi-plus"
            size="small"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <AdminEmptyState
        v-else-if="filteredTracks.length === 0 && searchQuery"
        icon="pi pi-search"
        title="نتیجه‌ای یافت نشد"
        :description="`هیچ آهنگی مطابق با «${searchQuery}» پیدا نشد.`"
      />

      <!-- Bulk selection bar -->
      <div
        v-if="selectedCount > 0"
        class="border-accent/25 bg-accent-subtle/60 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-5"
      >
        <div class="flex items-center gap-3">
          <input
            type="checkbox"
            :checked="isAllVisibleSelected"
            :indeterminate.prop="isSomeVisibleSelected"
            aria-label="انتخاب همه موارد این صفحه"
            class="accent-accent h-4 w-4 cursor-pointer rounded"
            @change="toggleAllVisible"
          />
          <span class="text-primary text-xs font-semibold tabular-nums">
            {{ toPersianDigits(selectedCount) }} آهنگ انتخاب شده
          </span>
          <button
            type="button"
            class="text-tertiary hover:text-primary text-xs underline-offset-4 hover:underline"
            @click="clearSelection"
          >
            لغو انتخاب
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <Button
            label="انتشار"
            icon="pi pi-send"
            size="small"
            outlined
            :loading="bulkWorking"
            class="border-accent/40! text-accent! min-h-9! rounded-xl! px-3!"
            @click="handleBulkPublish"
          />
          <Button
            label="تکمیل خودکار"
            icon="pi pi-sparkles"
            size="small"
            outlined
            :loading="bulkWorking"
            class="border-border-default! text-secondary! hover:text-primary! min-h-9! rounded-xl! px-3!"
            @click="handleBulkEnrich"
          />
          <Button
            label="حذف انتخاب‌شده‌ها"
            icon="pi pi-trash"
            size="small"
            severity="danger"
            outlined
            :loading="bulkWorking"
            class="min-h-9! rounded-xl! px-3!"
            @click="openBulkDeleteConfirm"
          />
        </div>
      </div>

      <!-- Table view -->
      <template v-if="!loading && filteredTracks.length > 0 && viewMode === 'table'">
        <!-- Mobile card fallback inside table mode for small screens -->
        <div class="divide-border-subtle divide-y md:hidden">
          <article
            v-for="track in paginatedTracks"
            :key="track.id"
            class="flex flex-col gap-3 p-4"
          >
            <div class="flex items-center gap-3">
              <input
                type="checkbox"
                :checked="isSelected(track.id)"
                :aria-label="`انتخاب ${track.title}`"
                class="accent-accent h-4 w-4 shrink-0 cursor-pointer rounded"
                @change="toggleItem(track.id)"
              />
              <button
                type="button"
                class="text-tertiary hover:bg-accent-subtle hover:text-accent flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 motion-reduce:transition-none"
                :disabled="isTrackLoading(track)"
                :aria-label="
                  isTrackPlaying(track) && player.isPlaying.value
                    ? `توقف ${track.title}`
                    : `پخش ${track.title}`
                "
                @click="handlePlayTrack(track)"
              >
                <Loader2
                  v-if="isTrackLoading(track)"
                  aria-hidden="true"
                  class="h-4 w-4 animate-spin motion-reduce:animate-none"
                />
                <Pause
                  v-else-if="isTrackPlaying(track) && player.isPlaying.value"
                  aria-hidden="true"
                  class="text-accent h-4 w-4"
                />
                <Play v-else aria-hidden="true" class="h-4 w-4" />
              </button>

              <div
                class="bg-surface-2 border-border-subtle h-11 w-11 shrink-0 overflow-hidden rounded-lg border"
              >
                <img
                  v-if="getTrackCoverUrl(track)"
                  :src="getTrackCoverUrl(track)"
                  :alt="track.title"
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <div v-else class="flex h-full w-full items-center justify-center">
                  <Headphones aria-hidden="true" class="text-tertiary h-4 w-4" />
                </div>
              </div>

              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-medium">{{ track.title }}</p>
                <p class="text-tertiary mt-0.5 truncate text-xs">
                  {{ getTrackArtistDisplay(track) }}
                </p>
                <p class="text-tertiary mt-0.5 truncate text-xs tabular-nums">
                  <span v-if="getTrackAlbumTitle(track) !== '—'">
                    {{ getTrackAlbumTitle(track) }} ·
                  </span>
                  {{ track.duration_seconds > 0 ? formatTimePersian(track.duration_seconds) : '—' }}
                </p>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2">
              <div class="flex flex-wrap gap-1.5">
                <span
                  class="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  :class="getTrackStatusMeta(track).className"
                >
                  {{ getTrackStatusMeta(track).label }}
                </span>
                <span
                  v-if="isExplicit(track)"
                  class="bg-surface-active text-secondary rounded-md px-2 py-0.5 text-[10px] font-semibold"
                >
                  صریح
                </span>
                <span
                  v-for="genre in getTrackGenreNames(track).slice(0, 2)"
                  :key="genre"
                  class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-2 py-0.5 text-[10px]"
                >
                  {{ genre }}
                </span>
              </div>

              <div class="flex shrink-0 items-center gap-1">
                <Button
                  v-if="getTrackStatus(track) !== 'published'"
                  icon="pi pi-send"
                  text
                  rounded
                  size="small"
                  :loading="publishingTrackId === String(track.id)"
                  aria-label="انتشار آهنگ"
                  v-tooltip.top="'انتشار'"
                  class="text-accent! hover:bg-accent-subtle! min-h-11! min-w-11!"
                  @click="handlePublishTrack(track)"
                />
                <Button
                  icon="pi pi-pencil"
                  text
                  rounded
                  size="small"
                  aria-label="ویرایش آهنگ"
                  class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                  @click="openEdit(track)"
                />
                <Button
                  icon="pi pi-trash"
                  text
                  rounded
                  size="small"
                  aria-label="حذف آهنگ"
                  class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                  @click="openDeleteConfirm(track)"
                />
              </div>
            </div>
          </article>
        </div>

        <!-- Desktop table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-200">
            <thead>
              <tr
                class="border-border-subtle bg-surface-hover/50 text-tertiary border-b text-start text-xs font-semibold"
              >
                <th class="w-10 px-4 py-3 text-start font-medium">
                  <input
                    type="checkbox"
                    :checked="isAllVisibleSelected"
                    :indeterminate.prop="isSomeVisibleSelected"
                    aria-label="انتخاب همه موارد این صفحه"
                    class="accent-accent h-4 w-4 cursor-pointer rounded"
                    @change="toggleAllVisible"
                  />
                </th>
                <th class="px-5 py-3 text-start font-medium">
                  <Play aria-hidden="true" class="h-3.5 w-3.5" />
                  <span class="sr-only">پخش</span>
                </th>
                <th class="px-5 py-3 text-start font-medium">عنوان</th>
                <th class="px-5 py-3 text-start font-medium">هنرمندان</th>
                <th class="hidden px-5 py-3 text-start font-medium lg:table-cell">آلبوم</th>
                <th class="px-5 py-3 text-start font-medium">وضعیت</th>
                <th class="hidden px-5 py-3 text-start font-medium xl:table-cell">ژانرها</th>
                <th class="px-5 py-3 text-end font-medium">
                  <Clock aria-hidden="true" class="ms-auto h-3.5 w-3.5" />
                  <span class="sr-only">مدت</span>
                </th>
                <th class="px-5 py-3 text-end font-medium">عملیات</th>
              </tr>
            </thead>

            <tbody class="divide-border-subtle divide-y">
              <tr
                v-for="track in paginatedTracks"
                :key="track.id"
                class="group hover:bg-surface-hover/60 transition-colors motion-reduce:transition-none"
              >
                <td class="px-4 py-3">
                  <input
                    type="checkbox"
                    :checked="isSelected(track.id)"
                    :aria-label="`انتخاب ${track.title}`"
                    class="accent-accent h-4 w-4 cursor-pointer rounded"
                    @change="toggleItem(track.id)"
                  />
                </td>
                <td class="px-5 py-3">
                  <button
                    type="button"
                    class="text-tertiary hover:bg-accent-subtle hover:text-accent flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors disabled:opacity-40 motion-reduce:transition-none"
                    :disabled="isTrackLoading(track)"
                    :aria-label="
                      isTrackPlaying(track) && player.isPlaying.value
                        ? `توقف ${track.title}`
                        : `پخش ${track.title}`
                    "
                    :title="isTrackPlaying(track) ? 'در حال پخش' : 'پخش آهنگ'"
                    @click="handlePlayTrack(track)"
                  >
                    <Loader2
                      v-if="isTrackLoading(track)"
                      aria-hidden="true"
                      class="h-4 w-4 animate-spin motion-reduce:animate-none"
                    />
                    <Pause
                      v-else-if="isTrackPlaying(track) && player.isPlaying.value"
                      aria-hidden="true"
                      class="text-accent h-4 w-4"
                    />
                    <Play v-else aria-hidden="true" class="h-4 w-4" />
                  </button>
                </td>

                <td class="px-5 py-3">
                  <div class="flex min-w-0 items-center gap-3">
                    <div
                      class="bg-surface-2 border-border-subtle h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
                    >
                      <img
                        v-if="getTrackCoverUrl(track)"
                        :src="getTrackCoverUrl(track)"
                        :alt="track.title"
                        loading="lazy"
                        class="h-full w-full object-cover"
                        @error="($event.target as HTMLImageElement).style.display = 'none'"
                      />
                      <div v-else class="flex h-full w-full items-center justify-center">
                        <Headphones aria-hidden="true" class="text-tertiary h-4 w-4" />
                      </div>
                    </div>

                    <div class="min-w-0">
                      <p class="text-primary truncate text-sm font-medium">
                        {{ track.title }}
                      </p>

                      <div class="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          v-if="isExplicit(track)"
                          class="bg-surface-active text-secondary rounded-sm px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          صریح
                        </span>

                        <span v-if="getTrackIsrc(track)" class="text-tertiary text-[11px]" dir="ltr">
                          {{ getTrackIsrc(track) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>

                <td class="px-5 py-3">
                  <div class="min-w-0">
                    <p class="text-secondary truncate text-sm">
                      {{ getTrackPrimaryArtistDisplay(track) }}
                    </p>

                    <p
                      v-if="getTrackFeaturedArtistDisplay(track)"
                      class="text-tertiary mt-0.5 truncate text-xs"
                    >
                      با حضور {{ getTrackFeaturedArtistDisplay(track) }}
                    </p>
                  </div>
                </td>

                <td class="hidden px-5 py-3 lg:table-cell">
                  <span class="text-tertiary truncate text-sm">
                    {{ getTrackAlbumTitle(track) }}
                  </span>
                </td>

                <td class="px-5 py-3">
                  <span
                    class="inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium"
                    :class="getTrackStatusMeta(track).className"
                  >
                    {{ getTrackStatusMeta(track).label }}
                  </span>
                </td>

                <td class="hidden px-5 py-3 xl:table-cell">
                  <div class="flex max-w-xs flex-wrap gap-1.5">
                    <span
                      v-for="genre in getTrackGenreNames(track).slice(0, 3)"
                      :key="genre"
                      class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-2 py-0.5 text-xs"
                    >
                      {{ genre }}
                    </span>

                    <span
                      v-if="getTrackGenreNames(track).length > 3"
                      class="border-border-subtle bg-surface-hover text-tertiary rounded-full border px-2 py-0.5 text-xs tabular-nums"
                    >
                      +{{ toPersianDigits(getTrackGenreNames(track).length - 3) }}
                    </span>

                    <span v-if="getTrackGenreNames(track).length === 0" class="text-tertiary text-sm">
                      —
                    </span>
                  </div>
                </td>

                <td class="text-secondary px-5 py-3 text-end text-sm tabular-nums">
                  {{ track.duration_seconds > 0 ? formatTimePersian(track.duration_seconds) : '—' }}
                </td>

                <td class="px-5 py-3">
                  <div
                    class="flex items-center justify-end gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100 motion-reduce:transition-none"
                  >
                    <Button
                      v-if="getTrackStatus(track) !== 'published'"
                      icon="pi pi-send"
                      text
                      rounded
                      size="small"
                      :loading="publishingTrackId === String(track.id)"
                      aria-label="انتشار آهنگ"
                      v-tooltip.top="'انتشار'"
                      class="text-accent! hover:bg-accent-subtle! min-h-11! min-w-11!"
                      @click="handlePublishTrack(track)"
                    />
                    <Button
                      icon="pi pi-sparkles"
                      text
                      rounded
                      size="small"
                      :loading="enrichingTrackId === String(track.id)"
                      aria-label="تکمیل خودکار اطلاعات و کاور آهنگ"
                      v-tooltip.top="'تکمیل خودکار'"
                      class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                      @click="handleEnrichTrack(track)"
                    />
                    <Button
                      icon="pi pi-pencil"
                      text
                      rounded
                      size="small"
                      aria-label="ویرایش آهنگ"
                      v-tooltip.top="'ویرایش'"
                      class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                      @click="openEdit(track)"
                    />

                    <Button
                      icon="pi pi-trash"
                      text
                      rounded
                      size="small"
                      aria-label="حذف آهنگ"
                      v-tooltip.top="'حذف'"
                      class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                      @click="openDeleteConfirm(track)"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- Card view -->
      <div
        v-else-if="!loading && filteredTracks.length > 0"
        class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      >
        <div
          v-for="track in paginatedTracks"
          :key="track.id"
          class="group hover-lift border-border-subtle bg-surface-1/60 relative rounded-xl border p-2.5 motion-reduce:transition-none"
        >
          <input
            type="checkbox"
            :checked="isSelected(track.id)"
            :aria-label="`انتخاب ${track.title}`"
            class="accent-accent absolute inset-s-4 top-4 z-10 h-4 w-4 cursor-pointer rounded"
            @change="toggleItem(track.id)"
          />
          <div
            class="border-border-subtle bg-surface-2 relative aspect-square overflow-hidden rounded-lg border"
          >
            <img
              v-if="getTrackCoverUrl(track)"
              :src="getTrackCoverUrl(track)"
              :alt="track.title"
              loading="lazy"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />

            <div v-else class="flex h-full w-full items-center justify-center">
              <Headphones aria-hidden="true" class="text-tertiary h-8 w-8" />
            </div>

            <div class="absolute top-2 inset-s-2 flex flex-wrap gap-1">
              <span
                class="rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm"
                :class="getTrackStatusMeta(track).className"
              >
                {{ getTrackStatusMeta(track).label }}
              </span>
              <span
                v-if="isExplicit(track)"
                class="bg-bg-overlay/80 text-primary rounded-sm px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-sm"
              >
                صریح
              </span>
            </div>

            <div
              class="bg-bg-overlay/50 absolute inset-0 flex items-center justify-center gap-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
            >
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover flex h-12 w-12 items-center justify-center rounded-full shadow-xl transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 motion-reduce:transition-none"
                :disabled="isTrackLoading(track)"
                :aria-label="
                  isTrackPlaying(track) && player.isPlaying.value
                    ? `توقف ${track.title}`
                    : `پخش ${track.title}`
                "
                @click="handlePlayTrack(track)"
              >
                <Loader2
                  v-if="isTrackLoading(track)"
                  aria-hidden="true"
                  class="h-5 w-5 animate-spin motion-reduce:animate-none"
                />
                <Pause
                  v-else-if="isTrackPlaying(track) && player.isPlaying.value"
                  aria-hidden="true"
                  class="h-5 w-5"
                />
                <Play v-else aria-hidden="true" class="h-5 w-5" />
              </button>
            </div>
          </div>

          <div class="mt-2.5 min-w-0">
            <p class="text-primary truncate text-sm font-medium">
              {{ track.title }}
            </p>

            <p class="text-tertiary mt-0.5 truncate text-xs">
              {{ getTrackArtistDisplay(track) }}
            </p>

            <p class="text-tertiary mt-0.5 truncate text-xs tabular-nums">
              <span v-if="getTrackAlbumTitle(track) !== '—'">
                {{ getTrackAlbumTitle(track) }}
              </span>
              <span v-if="getTrackAlbumTitle(track) !== '—' && track.duration_seconds"> · </span>
              <span v-if="track.duration_seconds">
                {{ formatTimePersian(track.duration_seconds) }}
              </span>
            </p>

            <div v-if="getTrackGenreNames(track).length" class="mt-1.5 flex flex-wrap gap-1">
              <span
                v-for="genre in getTrackGenreNames(track).slice(0, 2)"
                :key="genre"
                class="bg-surface-hover text-secondary rounded-full px-2 py-0.5 text-[10px]"
              >
                {{ genre }}
              </span>

              <span
                v-if="getTrackGenreNames(track).length > 2"
                class="bg-surface-hover text-tertiary rounded-full px-2 py-0.5 text-[10px] tabular-nums"
              >
                +{{ toPersianDigits(getTrackGenreNames(track).length - 2) }}
              </span>
            </div>

            <div class="mt-2 flex items-center justify-end gap-1">
              <Button
                v-if="getTrackStatus(track) !== 'published'"
                icon="pi pi-send"
                text
                rounded
                size="small"
                :loading="publishingTrackId === String(track.id)"
                aria-label="انتشار آهنگ"
                v-tooltip.top="'انتشار'"
                class="text-accent! hover:bg-accent-subtle! min-h-11! min-w-11!"
                @click="handlePublishTrack(track)"
              />
              <Button
                icon="pi pi-pencil"
                text
                rounded
                size="small"
                aria-label="ویرایش آهنگ"
                v-tooltip.top="'ویرایش'"
                class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                @click="openEdit(track)"
              />
              <Button
                icon="pi pi-trash"
                text
                rounded
                size="small"
                aria-label="حذف آهنگ"
                v-tooltip.top="'حذف'"
                class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                @click="openDeleteConfirm(track)"
              />
            </div>
          </div>
        </div>
      </div>

      <AdminPaginationBar
        v-if="!loading && filteredTracks.length > 0"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :range-end="rangeEnd"
        :range-start="rangeStart"
        :total-items="totalItems"
        :total-pages="totalPages"
      />
    </div>

    <TrackFormDialog
      v-model:visible="showForm"
      :mode="selectedTrack ? 'edit' : 'create'"
      :track="selectedTrack"
      :loading="saving"
      :artists-options="artistOptions"
      :albums-options="albumOptions"
      :genres-options="genreOptions"
      @submit="handleSubmit"
      @cancel="closeForm"
      @create-artist="handleCreateArtist"
      @create-album="handleCreateAlbum"
    />

    <ArtistFormDialog
      v-model="showArtistForm"
      :saving="artistSaving"
      :prefill-name="artistPrefill"
      @submit="handleArtistSubmit"
    />

    <AlbumFormDialog
      v-model="showAlbumForm"
      :saving="albumSaving"
      :prefill-title="albumPrefill"
      @submit="handleAlbumSubmit"
    />

    <AdminDeleteConfirm
      v-model="showDelete"
      :title="bulkDeleteMode ? 'حذف گروهی آهنگ‌ها' : 'حذف آهنگ'"
      :item-name="
        bulkDeleteMode
          ? `${toPersianDigits(selectedCount)} آهنگ انتخاب‌شده`
          : deleteTarget?.title
      "
      :deleting="deleting || bulkWorking"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Clock, Headphones, Loader2, Pause, Play } from 'lucide-vue-next'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import type { AlbumFormPayload } from '@/composables/admin/useAdminAlbums'
import type { ArtistFormPayload } from '@/composables/admin/useAdminArtists'
import type { Track, TrackStatus } from '@/services/api/catalog/tracks'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminPaginationBar from '@/components/admin/AdminPaginationBar.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AlbumFormDialog from '@/components/admin/AlbumFormDialog.vue'
import ArtistFormDialog from '@/components/admin/ArtistFormDialog.vue'
import TrackFormDialog from '@/components/admin/TrackFormDialog.vue'
import { useAdminAlbums } from '@/composables/admin/useAdminAlbums'
import { useAdminArtists } from '@/composables/admin/useAdminArtists'
import { useAdminGenres } from '@/composables/admin/useAdminGenres'
import { useListPagination, useMultiSelect } from '@/composables/admin/useAdminListPagination'
import { type TrackFormPayload, useAdminTracks } from '@/composables/admin/useAdminTracks'
import { usePlayer } from '@/composables/player'
import { buildPlaybackTrack as factoryBuildPlaybackTrack } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

interface AdminTrack extends Track {
  album?: { name?: string; title?: string }
  album_artist?: string | { name?: string }
  album_artist_name?: null | string
  album_cover_url?: null | string
  album_name?: null | string
  artist?: { name?: string }
  artists?: Array<{
    artist?: Record<string, unknown>
    artist_id: null | number | string
    is_primary?: boolean
    name: string
    role?: string
  }>
  composer?: null | string
  cover?: { url?: null | string }
  cover_media?: { url?: null | string }
  cover_media_url?: null | string
  credits?: Array<{
    artist?: Record<string, unknown>
    artist_name?: string
    name?: string
    role?: string
  }>
  featured_artists?: Array<Record<string, unknown>>
  genre?: null | string
  genre_name?: null | string
  genre_names?: string[]
  is_explicit?: boolean
  isrc?: null | string
  label?: null | string
  language?: null | string
  lyrics?: null | string
  lyrics_language?: null | string
  lyrics_type?: 'plain' | 'synced' | null
  media?: { cover_url?: null | string }
  primary_artist_name?: null | string
  primary_artists?: Array<Record<string, unknown>>
  release_date?: null | string
}

type CatalogId = number | string

type CatalogOption = {
  avatar_url?: null | string
  cover_url?: null | string
  id: CatalogId
  image_url?: null | string
  name: string
  slug?: string
}

const toast = useToast()

const {
  createTrack,
  deleteTrack,
  deleting,
  fetchTracks,
  loading,
  publishTrack,
  saving,
  tracks,
  updateTrack,
} = useAdminTracks()

const {
  artists: adminArtistsList,
  createArtist,
  fetchArtists,
  saving: artistSaving,
} = useAdminArtists()

const { albums: adminAlbumsList, createAlbum, fetchAlbums, saving: albumSaving } = useAdminAlbums()

const { fetchGenres, genres } = useAdminGenres()

const tracksApi = useTracksApi()
const { getTrackLyrics } = useLyricsApi()
const player = usePlayer()
const loadingTrackId = ref<null | string>(null)
const publishingTrackId = ref<null | string>(null)
const searchQuery = ref('')
const viewMode = ref<'card' | 'table'>('table')
const showForm = ref(false)
const showDelete = ref(false)
const enrichingAll = ref(false)
const enrichingTrackId = ref<null | string>(null)
const selectedTrack = ref<null | Track>(null)
const deleteTarget = ref<null | Track>(null)
const showArtistForm = ref(false)
const showAlbumForm = ref(false)
const artistPrefill = ref('')
const albumPrefill = ref('')

const TRACK_STATUS_META: Record<TrackStatus, { className: string; label: string }> = {
  approved: {
    className: 'border-info/30 bg-info-subtle text-info',
    label: 'تأیید شده',
  },
  draft: {
    className: 'border-border-subtle bg-surface-hover text-tertiary',
    label: 'پیش‌نویس',
  },
  needs_review: {
    className: 'border-warning/30 bg-warning-subtle text-warning',
    label: 'نیاز به بررسی',
  },
  published: {
    className: 'border-accent/25 bg-accent-subtle text-accent',
    label: 'منتشر شده',
  },
}

function buildPlaybackTrack(track: Track) {
  return factoryBuildPlaybackTrack({
    album_id: track.album_id ?? null,
    artist_id: track.artist_id ?? null,
    artist_name: getTrackPrimaryArtistDisplay(track) || 'هنرمند ناشناس',
    audio_url: track.audio_url ?? null,
    cover_url: getTrackCoverUrl(track),
    duration_seconds: track.duration_seconds ?? null,
    id: String(track.id),
    title: track.title || 'بدون عنوان',
  })
}

function getTrackStatus(track: Track): TrackStatus {
  return track.status ?? 'draft'
}

function getTrackStatusMeta(track: Track) {
  return TRACK_STATUS_META[getTrackStatus(track)] ?? TRACK_STATUS_META.draft
}

async function handlePublishTrack(track: Track) {
  publishingTrackId.value = String(track.id)
  try {
    await publishTrack(track.id)
    toast.add({
      detail: `آهنگ «${track.title}» منتشر شد.`,
      life: 2500,
      severity: 'success',
      summary: 'آهنگ منتشر شد',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'انتشار آهنگ ناموفق بود',
    })
  } finally {
    publishingTrackId.value = null
  }
}

async function handlePlayTrack(track: Track) {
  loadingTrackId.value = String(track.id)
  try {
    await player.toggleTrack(buildPlaybackTrack(track))
  } finally {
    loadingTrackId.value = null
  }
}

function isTrackLoading(track: Track): boolean {
  return loadingTrackId.value === String(track.id)
}

function isTrackPlaying(track: Track): boolean {
  return player.currentTrack.value?.id === String(track.id)
}

const artistOptions = computed(() => {
  return normalizeCatalogOptions(adminArtistsList.value).filter(Boolean) as CatalogOption[]
})

const albumOptions = computed(() => {
  return normalizeCatalogOptions(adminAlbumsList.value).filter(Boolean) as CatalogOption[]
})

const genreOptions = computed(() => {
  return normalizeCatalogOptions(genres.value).filter(Boolean) as CatalogOption[]
})

const filteredTracks = computed(() => {
  const q = normalizeSearch(searchQuery.value)
  if (!q) return tracks.value
  return tracks.value.filter((track) => getTrackSearchText(track).includes(q))
})

const {
  currentPage,
  pageSize,
  paginatedItems: paginatedTracks,
  rangeEnd,
  rangeStart,
  totalItems,
  totalPages,
} = useListPagination(filteredTracks, 20)

const {
  clearSelection,
  isAllVisibleSelected,
  isSelected,
  isSomeVisibleSelected,
  selectedCount,
  selectedIds,
  toggleAllVisible,
  toggleItem,
} = useMultiSelect(paginatedTracks)

const bulkWorking = ref(false)
const bulkDeleteMode = ref(false)

onMounted(async () => {
  await Promise.allSettled([fetchTracks(), fetchArtists(), fetchAlbums(), fetchGenres()])
})

function closeForm() {
  showForm.value = false
  selectedTrack.value = null
}

function compactStrings(values: (null | string | undefined)[]) {
  return values
    .filter((value) => value !== null && value !== undefined && String(value).trim().length > 0)
    .map((value) => String(value).trim())
}

function getTrackAlbumTitle(track: Track) {
  const t = track as AdminTrack
  return t.album_title ?? t.album?.title ?? t.album?.name ?? t.album_name ?? '—'
}

function getTrackArtistDisplay(track: Track) {
  const primary = getTrackPrimaryArtistDisplay(track)
  const featured = getTrackFeaturedArtistDisplay(track)
  if (!featured) return primary
  return `${primary} با حضور ${featured}`
}

function getTrackArtistNamesByRole(track: Track, roles: string[]) {
  const t = track as AdminTrack
  const normalizedRoles = roles.map((role) => role.toLowerCase())

  const fromArtists = Array.isArray(t.artists)
    ? t.artists
        .filter((item: Record<string, unknown>) => {
          const role = String(item.role ?? '').toLowerCase()
          if (normalizedRoles.includes('primary') && item.is_primary === true) return true
          return normalizedRoles.includes(role)
        })
        .map((item: Record<string, unknown>) => {
          const artist = item.artist as Record<string, unknown> | undefined
          return String(item.name ?? item.artist_name ?? artist?.name ?? artist?.title ?? '')
        })
    : []

  const fromCredits = Array.isArray(t.credits)
    ? t.credits
        .filter((item: Record<string, unknown>) =>
          normalizedRoles.includes(String(item.role ?? '').toLowerCase()),
        )
        .map((item: Record<string, unknown>) => {
          const artist = item.artist as Record<string, unknown> | undefined
          return String(item.name ?? item.artist_name ?? artist?.name ?? artist?.title ?? '')
        })
    : []

  return uniqStrings(compactStrings([...fromArtists, ...fromCredits]))
}

function getTrackCoverUrl(track: Track) {
  const t = track as AdminTrack
  return (
    t.cover_url ??
    t.cover?.url ??
    t.cover_media?.url ??
    t.cover_media_url ??
    t.media?.cover_url ??
    t.album_cover_url ??
    undefined
  )
}

function getTrackCreditNames(track: Track) {
  const t = track as AdminTrack
  if (!Array.isArray(t.credits)) return []
  return uniqStrings(
    compactStrings(
      t.credits.map((item: Record<string, unknown>) => {
        const artist = item.artist as Record<string, unknown> | undefined
        return String(item.name ?? item.artist_name ?? artist?.name ?? '')
      }),
    ),
  )
}

function getTrackFeaturedArtistDisplay(track: Track) {
  return getTrackFeaturedArtistNames(track).join('، ')
}

function getTrackFeaturedArtistNames(track: Track) {
  const t = track as AdminTrack
  const names = getTrackArtistNamesByRole(track, ['featured'])
  if (names.length) return names

  return uniqStrings(
    compactStrings([
      ...(Array.isArray(t.featured_artists)
        ? t.featured_artists.map((item: Record<string, unknown>) => {
            const artist = item.artist as Record<string, unknown> | undefined
            return String(item.name ?? item.artist_name ?? artist?.name ?? '')
          })
        : []),
    ]),
  )
}

function getTrackGenreNames(track: Track) {
  const t = track as AdminTrack
  const fromGenres = Array.isArray(t.genres)
    ? t.genres.map((item: Record<string, unknown>) => {
        const genre = item.genre as Record<string, unknown> | undefined
        return String(item.name ?? item.genre_name ?? genre?.name ?? '')
      })
    : []

  const fromGenreNames = Array.isArray(t.genre_names) ? t.genre_names : []
  const legacy = compactStrings([t.genre_name, String(t.genre ?? '')])

  return uniqStrings(compactStrings([...fromGenres, ...fromGenreNames, ...legacy]))
}

function getTrackIsrc(track: Track) {
  const t = track as AdminTrack
  return t.isrc ?? null
}

function getTrackPrimaryArtistDisplay(track: Track) {
  const names = getTrackPrimaryArtistNames(track)
  return names.length ? names.join('، ') : 'هنرمند ناشناس'
}

function getTrackPrimaryArtistNames(track: Track) {
  const t = track as AdminTrack
  const names = getTrackArtistNamesByRole(track, ['primary'])
  if (names.length) return names

  return uniqStrings(
    compactStrings([
      t.artist_name,
      t.primary_artist_name,
      String(t.artist?.name ?? ''),
      ...(Array.isArray(t.primary_artists)
        ? t.primary_artists.map((item: Record<string, unknown>) => {
            const artist = item.artist as Record<string, unknown> | undefined
            return String(item.name ?? item.artist_name ?? artist?.name ?? '')
          })
        : []),
    ]),
  )
}

function getTrackSearchText(track: Track) {
  const t = track as AdminTrack
  const parts = compactStrings([
    t.title,
    getTrackAlbumTitle(track),
    getTrackArtistDisplay(track),
    getTrackGenreNames(track).join(' '),
    getTrackCreditNames(track).join(' '),
    t.album_artist_name,
    typeof t.album_artist === 'object' && t.album_artist ? t.album_artist.name : t.album_artist,
    t.composer,
    t.isrc,
    t.label,
    t.language,
    t.release_date,
  ])

  return normalizeSearch(parts.join(' '))
}

async function handleAlbumSubmit(payload: AlbumFormPayload) {
  try {
    await createAlbum(payload)
    showAlbumForm.value = false
    albumPrefill.value = ''
    toast.add({ life: 2000, severity: 'success', summary: 'آلبوم ایجاد شد' })
    await fetchAlbums()
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'ایجاد آلبوم ناموفق بود',
    })
  }
}

async function handleArtistSubmit(payload: ArtistFormPayload) {
  try {
    await createArtist(payload)
    showArtistForm.value = false
    artistPrefill.value = ''
    toast.add({ life: 2000, severity: 'success', summary: 'هنرمند ایجاد شد' })
    await fetchArtists()
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'ایجاد هنرمند ناموفق بود',
    })
  }
}

function handleCreateAlbum(title: string) {
  albumPrefill.value = title
  showAlbumForm.value = true
}

function handleCreateArtist(name: string) {
  artistPrefill.value = name
  showArtistForm.value = true
}

function openBulkDeleteConfirm() {
  if (selectedCount.value === 0) return
  bulkDeleteMode.value = true
  deleteTarget.value = null
  showDelete.value = true
}

async function handleBulkPublish() {
  if (selectedIds.value.size === 0) return
  bulkWorking.value = true
  try {
    const ids = Array.from(selectedIds.value)
    for (const id of ids) {
      await publishTrack(id).catch(() => {})
    }
    toast.add({
      life: 2500,
      severity: 'success',
      summary: `${toPersianDigits(ids.length)} آهنگ منتشر شد`,
    })
    clearSelection()
    await fetchTracks()
  } finally {
    bulkWorking.value = false
  }
}

async function handleBulkEnrich() {
  if (selectedIds.value.size === 0) return
  bulkWorking.value = true
  try {
    const ids = Array.from(selectedIds.value)
    for (const id of ids) {
      await tracksApi.adminEnrichTrack(id).catch(() => {})
    }
    toast.add({
      life: 3000,
      severity: 'success',
      summary: `تکمیل خودکار ${toPersianDigits(ids.length)} آهنگ انجام شد`,
    })
    clearSelection()
    await fetchTracks()
  } finally {
    bulkWorking.value = false
  }
}

async function handleDelete() {
  if (bulkDeleteMode.value) {
    bulkWorking.value = true
    try {
      const ids = Array.from(selectedIds.value)
      let deleted = 0
      let failed = 0
      for (const id of ids) {
        try {
          await deleteTrack(id)
          deleted++
        } catch {
          failed++
        }
      }
      if (deleted > 0) {
        toast.add({
          life: 2500,
          severity: 'success',
          summary: `${toPersianDigits(deleted)} آهنگ حذف شد`,
        })
      }
      if (failed > 0) {
        toast.add({
          life: 3000,
          severity: 'warn',
          summary: `حذف ${toPersianDigits(failed)} آهنگ ناموفق بود`,
        })
      }
      showDelete.value = false
      bulkDeleteMode.value = false
      clearSelection()
      await fetchTracks()
    } finally {
      bulkWorking.value = false
    }
    return
  }

  if (!deleteTarget.value) return
  try {
    await deleteTrack(deleteTarget.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'آهنگ حذف شد' })
    showDelete.value = false
    deleteTarget.value = null
    await fetchTracks()
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'حذف آهنگ ناموفق بود',
    })
  }
}

async function handleEnrichTrack(track: Track) {
  const id = String(track.id)
  enrichingTrackId.value = id
  try {
    await tracksApi.adminEnrichTrack(id)
    toast.add({
      detail: 'اطلاعات، کاور و متن آهنگ بررسی و ذخیره شد.',
      life: 3000,
      severity: 'success',
      summary: 'تکمیل خودکار انجام شد',
    })
    await fetchTracks()
  } catch {
    toast.add({
      detail: 'تکمیل خودکار آهنگ انجام نشد.',
      life: 3000,
      severity: 'error',
      summary: 'خطا در غنی‌سازی',
    })
  } finally {
    enrichingTrackId.value = null
  }
}

async function handleEnrichAll() {
  enrichingAll.value = true
  try {
    await tracksApi.adminEnrichAllTracks()
    toast.add({
      detail: 'غنی‌سازی تمام آهنگ‌ها در پس‌زمینه آغاز شد.',
      life: 4000,
      severity: 'success',
      summary: 'غنی‌سازی آغاز شد',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'آغاز غنی‌سازی ناموفق بود',
    })
  } finally {
    enrichingAll.value = false
  }
}

async function handleSubmit(payload: TrackFormPayload) {
  try {
    if (selectedTrack.value) {
      await updateTrack(selectedTrack.value.id, payload, selectedTrack.value)
      toast.add({
        detail: payload.lyrics
          ? 'آهنگ و متن آن با موفقیت به‌روزرسانی شد.'
          : 'آهنگ با موفقیت به‌روزرسانی شد.',
        life: 2500,
        severity: 'success',
        summary: 'آهنگ به‌روزرسانی شد',
      })
    } else {
      await createTrack(payload)
      toast.add({
        detail: payload.lyrics
          ? 'آهنگ و متن آن با موفقیت ایجاد شد.'
          : 'آهنگ با موفقیت ایجاد شد.',
        life: 2500,
        severity: 'success',
        summary: 'آهنگ ایجاد شد',
      })
    }

    showForm.value = false
    selectedTrack.value = null
    await fetchTracks()
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: selectedTrack.value ? 'به‌روزرسانی ناموفق بود' : 'ایجاد آهنگ ناموفق بود',
    })
  }
}

function isExplicit(track: Track) {
  const t = track as AdminTrack
  return Boolean(t.explicit ?? t.is_explicit)
}

function normalizeCatalogOptions(items: Array<Record<string, unknown>> | null | undefined) {
  if (!Array.isArray(items)) return []

  return items.map((item) => {
    const id = item.id ?? item.artist_id ?? item.album_id ?? item.genre_id
    const name = item.name ?? item.title ?? item.artist_name ?? item.album_title ?? item.genre_name
    if (id === undefined || id === null || !name) return null

    const opt: CatalogOption = {
      avatar_url: (item.avatar_url as null | string | undefined) ?? null,
      cover_url: (item.cover_url as null | string | undefined) ?? null,
      id: id as CatalogId,
      image_url: (item.image_url as null | string | undefined) ?? null,
      name: name as string,
      slug: (item.slug as string | undefined) ?? undefined,
    }
    return opt
  })
}

function normalizeSearch(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, ' ')
}

function openCreate() {
  selectedTrack.value = null
  showForm.value = true
}

function openDeleteConfirm(track: Track) {
  deleteTarget.value = track
  showDelete.value = true
}

async function openEdit(track: Track) {
  const augmented: AdminTrack = { ...track }
  try {
    const lyrics = await getTrackLyrics(track.id, undefined, { silent: true })
    if (lyrics?.content) {
      augmented.lyrics = lyrics.content
      augmented.lyrics_language = lyrics.language || 'fa'
      augmented.lyrics_type =
        lyrics.type === 'lrc' || lyrics.type === 'synced' ? 'synced' : 'plain'
    }
  } catch {
    // Proceed without lyrics if unavailable
  }

  selectedTrack.value = augmented as Track
  showForm.value = true
}

function uniqStrings(values: string[]) {
  const seen = new Set<string>()
  return values.filter((value) => {
    const key = normalizeSearch(value)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
</script>
