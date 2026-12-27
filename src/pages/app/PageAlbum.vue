<template>
  <div
    dir="rtl"
    class="album-page relative mx-auto w-full max-w-6xl overflow-x-clip px-3.5 pt-4 pb-36 sm:px-6 sm:pt-6 lg:px-8"
  >
    <!-- Back button -->
    <button
      type="button"
      class="text-secondary hover:bg-surface-2 hover:text-primary focus-visible:outline-accent mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:mb-6"
      @click="goBack"
    >
      <ArrowRight aria-hidden="true" class="h-4 w-4 shrink-0" />
      <span>بازگشت</span>
    </button>

    <!-- Loading skeleton -->
    <div
      v-if="loading"
      class="space-y-6"
      aria-busy="true"
      aria-label="در حال بارگذاری اطلاعات آلبوم"
    >
      <div class="glass-panel grid gap-8 rounded-2xl p-5 sm:rounded-3xl sm:p-8 md:grid-cols-[260px_1fr]">
        <SkeletonLoader variant="card" class="w-full" />
        <div class="flex flex-col justify-end space-y-4">
          <SkeletonLoader variant="lines" :lines="4" class="max-w-md" />
          <SkeletonLoader variant="lines" :lines="2" class="max-w-xs" />
        </div>
      </div>
      <div class="glass-panel space-y-2 rounded-2xl p-3 sm:rounded-3xl sm:p-4">
        <SkeletonLoader v-for="i in 6" :key="i" variant="track" />
      </div>
    </div>

    <!-- Error state -->
    <div
      v-else-if="error"
      class="glass-panel border-danger/20 mx-auto my-8 max-w-xl rounded-3xl px-5 py-6 sm:px-8 sm:py-10"
    >
      <AppEmptyState
        variant="error"
        icon="pi pi-exclamation-circle"
        title="آلبوم پیدا نشد"
        description="ممکن است این آلبوم حذف شده باشد یا لینک آن نامعتبر باشد."
      >
        <template #action>
          <RouterLink
            to="/"
            class="bg-accent hover:bg-accent-hover text-accent-text hover-lift focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Home aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>بازگشت به خانه</span>
          </RouterLink>
        </template>
      </AppEmptyState>
    </div>

    <!-- Album content -->
    <template v-else-if="album">
      <!-- Subtle ambient cover backdrop -->
      <div
        aria-hidden="true"
        class="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-700"
        :style="ambientBg"
      />

      <div class="space-y-10 sm:space-y-14">
        <!-- Album Hero -->
        <section
          class="glass-panel border-border-subtle relative overflow-hidden rounded-2xl p-5 sm:rounded-3xl sm:p-8 lg:p-10"
          :style="heroSurfaceStyle"
        >
          <div class="relative z-10 flex flex-col gap-6 sm:gap-8 md:flex-row md:items-end">
            <!-- Cover art -->
            <div class="group relative mx-auto shrink-0 md:mx-0">
              <div
                class="bg-surface-2 ring-border-default relative h-56 w-56 overflow-hidden rounded-2xl shadow-xl ring-1 transition-transform duration-500 group-hover:scale-[1.02] sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                :style="coverGlowStyle"
              >
                <img
                  v-if="album.cover_url"
                  :src="album.cover_url"
                  :alt="album.title"
                  loading="eager"
                  class="h-full w-full object-cover"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <Disc3 aria-hidden="true" class="text-tertiary h-14 w-14" />
                </div>
              </div>
            </div>

            <!-- Metadata & Actions -->
            <div class="min-w-0 flex-1 text-center md:text-start">
              <div class="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span
                  class="bg-accent-subtle text-accent border-accent/20 inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold"
                >
                  {{ releaseTypeLabel }}
                </span>
                <span
                  v-if="genreLabel"
                  class="bg-surface-2/80 text-secondary border-border-subtle inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
                >
                  {{ genreLabel }}
                </span>
              </div>

              <h1
                class="text-primary mt-3 text-3xl leading-tight font-black break-words sm:text-4xl lg:text-5xl"
              >
                <bdi>{{ album.title }}</bdi>
              </h1>

              <!-- Album artists -->
              <div
                v-if="heroArtists.length"
                class="text-secondary mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm sm:text-base md:justify-start"
              >
                <template v-for="(item, idx) in heroArtists" :key="String(item.key)">
                  <RouterLink
                    v-if="item.link"
                    :to="item.link"
                    class="text-primary hover:text-accent decoration-border-strong hover:decoration-accent font-bold underline underline-offset-4 transition-colors"
                  >
                    {{ item.name }}
                  </RouterLink>
                  <span v-else class="text-primary font-bold">{{ item.name }}</span>
                  <span v-if="idx < heroArtists.length - 1" class="text-tertiary">،</span>
                </template>
              </div>

              <!-- Quick stats row -->
              <div
                class="text-secondary mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-medium sm:text-sm md:justify-start"
              >
                <span v-if="releaseYear" class="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                  {{ toPersianDigits(releaseYear) }}
                </span>
                <span v-if="releaseYear && (trackCount > 0 || formattedDuration)" class="text-tertiary">•</span>
                <span v-if="trackCount > 0" class="inline-flex items-center gap-1.5 tabular-nums">
                  <Music aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                  {{ toPersianDigits(trackCount) }} آهنگ
                </span>
                <span v-if="trackCount > 0 && formattedDuration" class="text-tertiary">•</span>
                <span v-if="formattedDuration" class="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                  {{ formattedDuration }}
                </span>
              </div>

              <!-- Playability notice -->
              <p
                v-if="tracks.length > 0 && playableTracks.length === 0"
                class="bg-warning-subtle text-warning border-warning/25 mt-4 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              >
                <AlertCircle aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                <span>در حال حاضر هیچ‌یک از آهنگ‌های این آلبوم برای پخش در دسترس نیست.</span>
              </p>
              <p
                v-else-if="hasUnavailableTracks"
                class="bg-surface-2/80 text-secondary border-border-subtle mt-4 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium"
              >
                <AlertCircle aria-hidden="true" class="text-warning h-3.5 w-3.5 shrink-0" />
                <span>
                  {{ toPersianDigits(playableTracks.length) }} از
                  {{ toPersianDigits(tracks.length) }} آهنگ قابل پخش است
                </span>
              </p>

              <!-- Actions -->
              <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-8 sm:gap-3 md:justify-start">
                <button
                  type="button"
                  :disabled="!playableTracks.length"
                  class="bg-accent hover:bg-accent-hover text-accent-text hover-lift focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-7"
                  @click="handlePlayAll"
                >
                  <Play aria-hidden="true" class="h-4 w-4 fill-current" />
                  <span>پخش آلبوم</span>
                </button>

                <button
                  type="button"
                  :disabled="!playableTracks.length"
                  class="border-border-default bg-surface-2/80 text-primary hover:border-border-strong hover:bg-surface-3 focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
                  @click="handleShuffleAll"
                >
                  <Shuffle aria-hidden="true" class="h-4 w-4" />
                  <span>پخش تصادفی</span>
                </button>

                <button
                  type="button"
                  :disabled="!playableTracks.length"
                  class="border-border-default bg-surface-2/80 text-secondary hover:border-border-strong hover:bg-surface-3 hover:text-primary focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
                  @click="handleAddToQueue"
                >
                  <ListPlus aria-hidden="true" class="h-4 w-4" />
                  <span>افزودن به صف</span>
                </button>

                <button
                  type="button"
                  :aria-pressed="isLiked"
                  class="focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  :class="
                    isLiked
                      ? 'border-accent/40 bg-accent-subtle text-accent hover:bg-accent/20'
                      : 'border-border-default bg-surface-2/80 text-secondary hover:border-border-strong hover:bg-surface-3 hover:text-primary'
                  "
                  @click="toggleLike"
                >
                  <Heart
                    aria-hidden="true"
                    class="h-4 w-4"
                    :class="isLiked ? 'fill-current' : ''"
                  />
                  <span>{{ isLiked ? 'ذخیره شده' : 'ذخیره' }}</span>
                </button>

                <button
                  type="button"
                  class="border-border-default bg-surface-2/80 text-secondary hover:border-border-strong hover:bg-surface-3 hover:text-primary focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  @click="shareAlbum"
                >
                  <Share2 aria-hidden="true" class="h-4 w-4" />
                  <span>اشتراک‌گذاری</span>
                </button>

                <button
                  type="button"
                  aria-label="گزارش مشکل آلبوم"
                  class="text-tertiary hover:border-border-subtle hover:bg-surface-2/80 hover:text-primary focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-transparent px-3.5 py-2.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  @click="reportAlbum"
                >
                  <Flag aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>گزارش مشکل</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Tracklist -->
        <section aria-live="polite">
          <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-accent text-xs font-bold">آهنگ‌های آلبوم</p>
              <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">لیست آهنگ‌ها</h2>
            </div>
            <span
              v-if="tracks.length"
              class="border-border-subtle bg-surface-2/70 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
            >
              {{ toPersianDigits(tracks.length) }} آهنگ
            </span>
          </div>

          <div v-if="tracks.length" class="space-y-6">
            <div
              v-for="group in discGroups"
              :key="group.discNumber"
              class="glass-panel border-border-subtle overflow-hidden rounded-2xl p-2 sm:rounded-3xl sm:p-3"
            >
              <!-- Multi-disc header -->
              <div
                v-if="hasMultipleDiscs"
                class="border-border-subtle mb-2 flex items-center justify-between border-b px-3 pb-2.5 pt-1.5"
              >
                <div class="flex items-center gap-2">
                  <Disc3 aria-hidden="true" class="text-accent h-4 w-4" />
                  <h3 class="text-primary text-sm font-bold">
                    دیسک {{ toPersianDigits(group.discNumber) }}
                  </h3>
                </div>
                <span class="text-tertiary text-xs tabular-nums">
                  {{ toPersianDigits(group.tracks.length) }} آهنگ
                </span>
              </div>

              <div class="space-y-1">
                <div
                  v-for="(track, index) in group.tracks"
                  :key="String(track.id)"
                  role="button"
                  tabindex="0"
                  :aria-disabled="!isTrackPlayable(track)"
                  class="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition sm:gap-4 sm:rounded-2xl sm:px-4 sm:py-3"
                  :class="[
                    isTrackPlayable(track)
                      ? 'hover:bg-surface-2/90 focus-visible:outline-accent cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2'
                      : 'cursor-not-allowed opacity-60',
                    isCurrentTrack(track)
                      ? 'bg-accent-subtle ring-accent/25 ring-1 ring-inset'
                      : '',
                  ]"
                  @click="handlePlayTrack(track)"
                  @contextmenu.prevent="openContextMenu($event, track)"
                  @keydown.enter="handlePlayTrack(track)"
                  @keydown.space.prevent="handlePlayTrack(track)"
                >
                  <!-- Track number / equalizer / play indicator -->
                  <span
                    class="text-tertiary flex w-7 shrink-0 items-center justify-center text-sm tabular-nums sm:w-8"
                    :class="
                      isCurrentTrack(track)
                        ? 'hidden'
                        : isTrackPlayable(track)
                          ? 'group-hover:hidden'
                          : ''
                    "
                  >
                    {{ toPersianDigits(track.track_number ?? index + 1) }}
                  </span>
                  <span
                    v-if="isCurrentTrack(track) || isTrackPlayable(track)"
                    class="hidden w-7 shrink-0 items-center justify-center sm:w-8"
                    :class="
                      isCurrentTrack(track)
                        ? 'flex!'
                        : isTrackPlayable(track)
                          ? 'group-hover:flex'
                          : ''
                    "
                  >
                    <template v-if="isCurrentTrack(track)">
                      <span class="text-accent flex h-4 items-end gap-0.5">
                        <span class="eq-bar h-2" />
                        <span class="eq-bar animation-delay-150 h-4" />
                        <span class="eq-bar animation-delay-300 h-3" />
                      </span>
                    </template>
                    <Play v-else aria-hidden="true" class="text-primary h-3.5 w-3.5 fill-current" />
                  </span>

                  <!-- Thumbnail -->
                  <div
                    class="bg-surface-3 ring-border-subtle relative h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-1 sm:h-12 sm:w-12"
                  >
                    <img
                      v-if="track.cover_url || album.cover_url"
                      :src="track.cover_url ?? album.cover_url ?? undefined"
                      :alt="track.title"
                      class="h-full w-full object-cover"
                      loading="lazy"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
                    </div>
                  </div>

                  <!-- Track info -->
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <p
                        class="truncate text-sm font-semibold transition-colors"
                        :class="isCurrentTrack(track) ? 'text-accent' : 'text-primary'"
                      >
                        <bdi>{{ track.title }}</bdi>
                      </p>
                      <span
                        v-if="track.explicit"
                        class="bg-surface-3 text-tertiary border-border-subtle shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold leading-none"
                        title="محتوای صریح"
                      >
                        صریح
                      </span>
                      <span
                        v-if="!isTrackPlayable(track)"
                        class="bg-warning-subtle text-warning border-warning/25 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none"
                      >
                        ناموجود
                      </span>
                    </div>
                    <p class="text-secondary mt-0.5 truncate text-xs">
                      {{ track.artist_name || primaryArtistName || '' }}
                    </p>
                  </div>

                  <!-- Duration & menu button -->
                  <div class="flex shrink-0 items-center gap-1 sm:gap-2">
                    <span class="text-tertiary text-xs tabular-nums transition-colors group-hover:text-secondary">
                      {{ track.duration_seconds > 0 ? formatTimePersian(track.duration_seconds) : '—' }}
                    </span>
                    <button
                      type="button"
                      aria-label="گزینه‌های بیشتر"
                      class="text-tertiary hover:bg-surface-3 hover:text-primary focus-visible:outline-accent flex h-9 w-9 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      @click.stop="openContextMenu($event, track)"
                    >
                      <MoreVertical aria-hidden="true" class="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 sm:rounded-3xl">
            <AppEmptyState
              icon="pi pi-music"
              title="آهنگی در این آلبوم ثبت نشده است"
              description="پس از افزودن آهنگ‌ها، در این بخش نمایش داده می‌شوند."
            />
          </div>
        </section>

        <!-- Album Credits & Release Info -->
        <div
          class="grid gap-6"
          :class="albumArtists.length ? 'lg:grid-cols-[1.5fr_1fr]' : 'grid-cols-1'"
        >
          <!-- Album Credits -->
          <section
            v-if="albumArtists.length"
            class="glass-panel border-border-subtle rounded-2xl p-5 sm:rounded-3xl sm:p-6"
          >
            <div class="mb-5">
              <p class="text-accent text-xs font-bold">همکاران و سازندگان</p>
              <h2 class="text-primary mt-1 text-lg font-black sm:text-xl">عوامل آلبوم</h2>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                v-for="aa in albumArtists"
                :key="`${String(aa.artist_id)}-${aa.role || 'artist'}-${aa.position ?? 0}`"
                class="bg-surface-2/60 border-border-subtle hover:border-border-default hover:bg-surface-2 flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 transition"
              >
                <div
                  class="bg-accent-subtle text-accent ring-accent/20 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-1"
                >
                  {{ getInitial(aa.name) }}
                </div>
                <div class="min-w-0">
                  <RouterLink
                    v-if="canLinkArtist(aa.artist_id)"
                    :to="`/artist/${aa.artist_id}`"
                    class="text-primary hover:text-accent block truncate text-sm font-bold transition-colors"
                  >
                    {{ aa.name }}
                  </RouterLink>
                  <span v-else class="text-primary block truncate text-sm font-bold">
                    {{ aa.name }}
                  </span>
                  <p class="text-secondary mt-0.5 text-xs">
                    {{ translateArtistRole(aa.role) }}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <!-- Release Info -->
          <section
            class="glass-panel border-border-subtle rounded-2xl p-5 sm:rounded-3xl sm:p-6"
          >
            <div class="mb-5">
              <p class="text-accent text-xs font-bold">جزئیات</p>
              <h2 class="text-primary mt-1 text-lg font-black sm:text-xl">اطلاعات انتشار</h2>
            </div>

            <dl class="divide-border-subtle divide-y text-sm">
              <div class="flex items-center justify-between gap-4 py-3 first:pt-0">
                <dt class="text-secondary">نوع انتشار</dt>
                <dd class="text-primary font-semibold">{{ releaseTypeLabel }}</dd>
              </div>
              <div
                v-if="album.release_date"
                class="flex items-center justify-between gap-4 py-3"
              >
                <dt class="text-secondary">تاریخ انتشار</dt>
                <dd class="text-primary font-semibold tabular-nums">
                  <span>{{ formatJalaliDate(album.release_date) }}</span>
                  <span v-if="releaseYear" class="text-tertiary ms-1.5 text-xs">
                    ({{ toPersianDigits(releaseYear) }})
                  </span>
                </dd>
              </div>
              <div v-if="genreLabel" class="flex items-center justify-between gap-4 py-3">
                <dt class="text-secondary">ژانر</dt>
                <dd class="text-primary font-semibold">{{ genreLabel }}</dd>
              </div>
              <div v-if="album.label" class="flex items-center justify-between gap-4 py-3">
                <dt class="text-secondary">ناشر</dt>
                <dd class="text-primary font-semibold"><bdi>{{ album.label }}</bdi></dd>
              </div>
              <div class="flex items-center justify-between gap-4 py-3">
                <dt class="text-secondary">تعداد آهنگ‌ها</dt>
                <dd class="text-primary font-semibold tabular-nums">
                  {{ toPersianDigits(trackCount) }} آهنگ
                  <span
                    v-if="hasUnavailableTracks"
                    class="text-warning ms-1 text-xs font-medium"
                  >
                    ({{ toPersianDigits(playableTracks.length) }} قابل پخش)
                  </span>
                </dd>
              </div>
              <div
                v-if="formattedDuration"
                class="flex items-center justify-between gap-4 py-3 last:pb-0"
              >
                <dt class="text-secondary">مدت زمان کل</dt>
                <dd class="text-primary font-semibold tabular-nums">{{ formattedDuration }}</dd>
              </div>
            </dl>

            <p
              v-if="album.description"
              class="border-border-subtle text-secondary mt-4 border-t pt-4 text-xs leading-relaxed whitespace-pre-line"
            >
              <bdi>{{ album.description }}</bdi>
            </p>
          </section>
        </div>

        <!-- Related Albums -->
        <section v-if="relatedAlbums.length > 0">
          <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-accent text-xs font-bold">آثار دیگر از</p>
              <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">
                {{ primaryArtistName || 'این هنرمند' }}
              </h2>
            </div>
            <RouterLink
              v-if="artistLinkId"
              :to="`/artist/${artistLinkId}`"
              class="text-secondary hover:text-accent focus-visible:outline-accent inline-flex min-h-[40px] items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm"
            >
              <span>مشاهده هنرمند</span>
              <ChevronLeft aria-hidden="true" class="h-4 w-4" />
            </RouterLink>
          </div>

          <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            <RouterLink
              v-for="ra in relatedAlbums"
              :key="String(ra.id)"
              :to="`/album/${ra.id}`"
              class="group block space-y-2.5"
            >
              <div
                class="bg-surface-2 ring-border-subtle group-hover:ring-accent/50 relative aspect-square overflow-hidden rounded-2xl shadow-md ring-1 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg"
              >
                <img
                  v-if="ra.cover_url"
                  :src="ra.cover_url"
                  :alt="ra.title"
                  loading="lazy"
                  class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <Disc3 aria-hidden="true" class="text-tertiary h-8 w-8" />
                </div>
                <div
                  class="bg-bg-overlay/35 absolute inset-0 flex items-center justify-center opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  <div
                    class="bg-accent text-accent-text flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition-transform group-hover:scale-110"
                  >
                    <Play aria-hidden="true" class="h-5 w-5 fill-current" />
                  </div>
                </div>
              </div>
              <div class="space-y-0.5 px-0.5">
                <p class="text-primary group-hover:text-accent truncate text-sm font-bold transition-colors">
                  <bdi>{{ ra.title }}</bdi>
                </p>
                <p class="text-secondary truncate text-xs">
                  {{ formatRelatedSubtitle(ra) }}
                </p>
              </div>
            </RouterLink>
          </div>
        </section>
      </div>
    </template>

    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="{ x: menuX, y: menuY }"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronLeft,
  Clock,
  Disc3,
  Flag,
  Heart,
  Home,
  ListPlus,
  MoreVertical,
  Music,
  Play,
  Share2,
  Shuffle,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { AlbumTrackItem } from '@/composables/catalog/useAlbum'
import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { Album } from '@/services/api/catalog/albums'

import { AppEmptyState, SkeletonLoader } from '@/components/common'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { useAlbum } from '@/composables/catalog/useAlbum'
import { usePlayer } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { useReportDialog } from '@/composables/useReportDialog'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { translateGenreName } from '@/utils/genre'
import { onImgError } from '@/utils/helpers'
import { applySeoMeta, buildBreadcrumbSchema, buildMusicAlbumSchema } from '@/utils/seo'
import { formatJalaliDate, formatTimePersian, toPersianDigits } from '@/utils/persian'

const RELEASE_TYPE_LABELS: Record<string, string> = {
  album: 'آلبوم',
  compilation: 'گردآوری‌شده',
  ep: 'EP',
  live: 'اجرای زنده',
  lp: 'آلبوم کامل',
  mixtape: 'میکس‌تیپ',
  single: 'تک‌آهنگ',
  soundtrack: 'موسیقی متن',
}

const ARTIST_ROLE_LABELS: Record<string, string> = {
  arranger: 'تنظیم‌کننده',
  composer: 'آهنگساز',
  featured: 'هنرمند مهمان',
  featuring: 'هنرمند مهمان',
  lyricist: 'ترانه‌سرا',
  main: 'هنرمند اصلی',
  mix: 'میکس و مسترینگ',
  mixer: 'میکس و مسترینگ',
  performer: 'اجراکننده',
  primary: 'هنرمند اصلی',
  producer: 'تهیه‌کننده',
  remixer: 'ریمیکس',
  vocalist: 'خواننده',
  writer: 'نویسنده',
}

const route = useRoute()
const router = useRouter()
const player = usePlayer()
const toast = useAppToast()
const { openShareStudio } = useSocialShare()
const { openContentReport } = useReportDialog()

const albumId = computed(() => String(route.params.id ?? ''))
const {
  addAlbumToQueue,
  album,
  albumArtists,
  artist,
  discGroups,
  error,
  fetchAlbum,
  formattedDuration,
  hasMultipleDiscs,
  isLiked,
  isTrackPlayable,
  loading,
  mainArtist,
  playableTracks,
  playAlbum,
  relatedAlbums,
  releaseType,
  releaseYear,
  shuffleAlbum,
  toggleLike,
  tracks,
} = useAlbum(albumId)

const coverUrl = computed(() => album.value?.cover_url || null)

watch(
  album,
  (al) => {
    if (!al?.id || !al.title) return
    const artistLabel = al.artist_name || ''
    applySeoMeta({
      canonicalPath: `/album/${al.id}`,
      description: artistLabel
        ? `آلبوم «${al.title}» از ${artistLabel} را با لیست کامل آهنگ‌ها در پلتفرم موسیقی میوز بشنوید.`
        : `آلبوم «${al.title}» را در پلتفرم موسیقی میوز بشنوید.`,
      image: al.cover_url || undefined,
      ogType: 'music.album',
      schema: [
        buildMusicAlbumSchema({
          artistName: artistLabel || undefined,
          image: al.cover_url || undefined,
          path: `/album/${al.id}`,
          releaseDate: al.release_date || undefined,
          title: al.title,
        }),
        buildBreadcrumbSchema([
          { name: 'میوز', path: '/' },
          { name: al.title, path: `/album/${al.id}` },
        ]),
      ],
      title: artistLabel ? `آلبوم ${al.title} از ${artistLabel} | MUSE` : `آلبوم ${al.title} | MUSE`,
    })
  },
  { immediate: true },
)
const { palette } = useAlbumColors(coverUrl)

const accentColor = computed(() => palette.value.vibrant || 'var(--accent)')

const ambientBg = computed(() => {
  if (!coverUrl.value) return {}
  return {
    background: `radial-gradient(ellipse 75% 45% at 50% 0%, color-mix(in oklch, ${accentColor.value} 14%, transparent) 0%, transparent 70%)`,
  }
})

const heroSurfaceStyle = computed(() => {
  if (!coverUrl.value) {
    return {
      background:
        'linear-gradient(135deg, color-mix(in oklch, var(--accent) 10%, var(--surface-1)) 0%, var(--surface-1) 60%, var(--surface-2) 100%)',
    }
  }
  return {
    background: `linear-gradient(155deg, color-mix(in oklch, ${palette.value.dominant} 24%, var(--surface-1)) 0%, color-mix(in oklch, ${palette.value.muted} 16%, var(--surface-1)) 55%, var(--surface-1) 100%)`,
  }
})

const coverGlowStyle = computed(() => {
  if (!coverUrl.value) return {}
  return {
    boxShadow: `0 18px 48px -18px color-mix(in oklch, ${accentColor.value} 45%, transparent)`,
  }
})

const releaseTypeLabel = computed(() => {
  const key = releaseType.value?.trim().toLowerCase()
  if (!key) return 'آلبوم'
  return RELEASE_TYPE_LABELS[key] || releaseType.value || 'آلبوم'
})

const genreLabel = computed(() => {
  const raw = album.value?.genre
  if (!raw) return ''
  return translateGenreName(raw, raw)
})

const trackCount = computed(() => tracks.value.length || album.value?.track_count || 0)

const hasUnavailableTracks = computed(
  () => tracks.value.length > 0 && playableTracks.value.length > 0 && playableTracks.value.length < tracks.value.length,
)

const primaryArtistName = computed(
  () => artist.value?.name || mainArtist.value?.name || album.value?.artist_name || '',
)

const artistLinkId = computed(
  () => artist.value?.id ?? mainArtist.value?.artist_id ?? album.value?.artist_id ?? null,
)

const heroArtists = computed<Array<{ key: string; link: null | string; name: string }>>(() => {
  const primaries = albumArtists.value.filter(
    (a) => !a.role || a.role === 'main' || a.role === 'primary',
  )
  const source = primaries.length > 0 ? primaries : albumArtists.value.slice(0, 1)

  if (source.length > 0) {
    return source.map((a) => ({
      key: `${String(a.artist_id)}-${a.name}`,
      link: canLinkArtist(a.artist_id) ? `/artist/${a.artist_id}` : null,
      name: a.name,
    }))
  }

  if (artist.value) {
    return [{ key: String(artist.value.id), link: `/artist/${artist.value.id}`, name: artist.value.name }]
  }

  if (album.value?.artist_name) {
    return [
      {
        key: String(album.value.artist_id ?? album.value.artist_name),
        link: album.value.artist_id ? `/artist/${album.value.artist_id}` : null,
        name: album.value.artist_name,
      },
    ]
  }

  return []
})

function canLinkArtist(id: null | number | string | undefined): boolean {
  if (id == null) return false
  const str = String(id).trim()
  return Boolean(str && str !== 'undefined' && str !== 'null')
}

function formatRelatedSubtitle(ra: Album): string {
  const parts: string[] = []
  const year = ra.release_date?.match(/\d{4}/)?.[0]
  if (year) parts.push(toPersianDigits(year))
  const typeKey = (ra.release_type || ra.album_type || '').trim().toLowerCase()
  if (typeKey && RELEASE_TYPE_LABELS[typeKey]) {
    parts.push(RELEASE_TYPE_LABELS[typeKey])
  } else if (ra.artist_name) {
    parts.push(ra.artist_name)
  }
  return parts.join(' • ') || ra.artist_name || 'آلبوم'
}

function getInitial(name?: null | string): string {
  return name?.trim().charAt(0).toUpperCase() || '؟'
}

function goBack() {
  router.back()
}

function handleAddToQueue() {
  const added = addAlbumToQueue()
  if (added) {
    toast.success(`${toPersianDigits(playableTracks.value.length)} آهنگ به صف پخش اضافه شد.`)
  } else {
    toast.warn('آهنگ قابل پخشی برای افزودن به صف وجود ندارد.')
  }
}

function handlePlayAll() {
  const started = playAlbum()
  if (!started) {
    toast.warn('آهنگ قابل پخشی در این آلبوم وجود ندارد.')
  }
}

function handlePlayTrack(track: AlbumTrackItem) {
  if (!isTrackPlayable(track)) {
    toast.warn('این آهنگ در حال حاضر قابل پخش نیست.')
    return
  }
  playAlbum(track)
}

function handleShuffleAll() {
  const started = shuffleAlbum()
  if (!started) {
    toast.warn('آهنگ قابل پخشی در این آلبوم وجود ندارد.')
  }
}

function isCurrentTrack(track: AlbumTrackItem): boolean {
  return player.currentTrack.value?.id === String(track.id)
}

function reportAlbum() {
  if (!album.value) return
  openContentReport({
    entityId: String(album.value.id),
    entityTitle: album.value.title,
    entityType: 'album',
  })
}

function shareAlbum() {
  if (!album.value) return
  const subtitleParts: string[] = []
  if (releaseYear.value) subtitleParts.push(toPersianDigits(releaseYear.value))
  if (trackCount.value) subtitleParts.push(`${toPersianDigits(trackCount.value)} آهنگ`)

  openShareStudio({
    artistName: primaryArtistName.value || null,
    coverUrl: album.value.cover_url,
    id: album.value.id,
    subtitle: subtitleParts.join(' • ') || undefined,
    title: album.value.title,
    type: 'album',
  })
}

function translateArtistRole(role?: null | string): string {
  if (!role) return 'هنرمند'
  const normalized = role.trim().toLowerCase()
  return ARTIST_ROLE_LABELS[normalized] || role
}

// ── Context menu ──────────────────────────────────────────────────
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: AlbumTrackItem) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = {
    album_id: track.album_id ?? album.value?.id ?? null,
    album_title: track.album_title ?? album.value?.title ?? null,
    artist_id: track.artist_id ?? artistLinkId.value,
    artist_name: track.artist_name ?? primaryArtistName.value ?? null,
    cover_url: track.cover_url ?? album.value?.cover_url ?? null,
    duration_seconds: track.duration_seconds,
    id: track.id,
    title: track.title,
  }
  menuVisible.value = true
}

const { header, sections } = useTrackContextMenu(computed(() => contextTrack.value))

watch(
  albumId,
  () => {
    menuVisible.value = false
    contextTrack.value = null
    void fetchAlbum()
  },
  { immediate: true },
)
</script>

<style scoped>
.eq-bar {
  width: 3px;
  border-radius: 999px;
  background: currentColor;
  animation: equalizer 850ms ease-in-out infinite alternate;
}
.animation-delay-150 {
  animation-delay: 150ms;
}
.animation-delay-300 {
  animation-delay: 300ms;
}
@keyframes equalizer {
  from {
    transform: scaleY(0.45);
    opacity: 0.6;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .album-page :deep(*) {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
