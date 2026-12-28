<template>
  <div dir="rtl" class="relative min-h-full overflow-x-clip pb-12">
    <!-- Container-scoped ambient background derived from cover art -->
    <div
      class="ambient-mask pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden"
      aria-hidden="true"
    >
      <div
        class="ambient-layer absolute inset-0 transition-[background,opacity] duration-700 motion-reduce:transition-none"
        :style="ambientBg"
      />
      <div
        class="ambient-orb absolute -top-24 start-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl sm:h-[420px] sm:w-[420px]"
        :style="ambientOrbStyle"
      />
      <div class="ambient-grain absolute inset-0 opacity-[0.03]" />
    </div>

    <div class="relative z-10 mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
      <!-- Admin-only action pill (no back button clutter) -->
      <div v-if="track && isAdmin" class="mb-4 flex items-center justify-end sm:mb-6">
        <RouterLink
          :to="{ name: 'admin.track.detail', params: { id: trackId } }"
          class="muse-pressable inline-flex min-h-[44px] items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/12 px-4 text-xs font-bold text-amber-300 backdrop-blur-md transition-colors hover:bg-amber-500/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <Pencil aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
          <span>ویرایش آهنگ</span>
        </RouterLink>
      </div>

      <!-- Loading state -->
      <div v-if="loading" class="space-y-8 pt-2" aria-busy="true" aria-label="در حال بارگذاری آهنگ">
        <div class="flex flex-col items-center gap-6 md:flex-row md:items-end md:gap-10">
          <SkeletonLoader
            variant="card"
            class="h-60 w-60 shrink-0 rounded-3xl sm:h-72 sm:w-72 md:h-80 md:w-80"
          />
          <div class="w-full flex-1 space-y-4">
            <SkeletonLoader variant="lines" :lines="1" class="mx-auto max-w-20 md:mx-0" />
            <SkeletonLoader variant="lines" :lines="2" class="mx-auto max-w-md md:mx-0" />
            <SkeletonLoader variant="lines" :lines="1" class="mx-auto max-w-xs md:mx-0" />
            <div class="flex items-center justify-center gap-3 pt-3 md:justify-start">
              <SkeletonLoader variant="card" class="h-14 w-14 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-11 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-11 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-11 rounded-full" />
            </div>
          </div>
        </div>
        <SkeletonLoader variant="card" class="h-44 w-full rounded-3xl" />
        <div class="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          <SkeletonLoader v-for="i in 4" :key="i" variant="card" class="aspect-square rounded-2xl" />
        </div>
      </div>

      <!-- Error state -->
      <div
        v-else-if="error"
        class="glass-panel mx-auto my-14 flex max-w-md flex-col items-center gap-4 rounded-3xl px-6 py-14 text-center sm:px-10"
        role="alert"
      >
        <div
          class="bg-surface-2/80 ring-border-subtle flex h-16 w-16 items-center justify-center rounded-2xl ring-1"
        >
          <AlertCircle aria-hidden="true" class="text-tertiary h-8 w-8" />
        </div>
        <h1 class="text-primary text-xl font-black sm:text-2xl">آهنگ پیدا نشد</h1>
        <p class="text-secondary max-w-sm text-sm leading-7">
          ممکن است این آهنگ حذف شده باشد یا نشانی آن نادرست باشد.
        </p>
        <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            class="border-border-subtle bg-surface-2/70 text-primary hover:border-border-strong hover:bg-surface-3/80 inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors motion-reduce:transition-none"
            @click="retryLoad"
          >
            <RotateCcw aria-hidden="true" class="h-4 w-4" />
            <span>تلاش مجدد</span>
          </button>
          <RouterLink
            to="/"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-bold transition-colors motion-reduce:transition-none"
          >
            صفحه خانه
          </RouterLink>
        </div>
      </div>

      <!-- Track content -->
      <template v-else-if="track">
        <!-- ════════════════════════════════════════ -->
        <!-- HERO SECTION                           -->
        <!-- ════════════════════════════════════════ -->
        <section
          class="track-reveal flex flex-col items-center gap-6 md:flex-row md:items-end md:gap-10"
        >
          <!-- Cover artwork -->
          <div class="shrink-0">
            <div
              class="bg-surface-2/80 relative h-60 w-60 overflow-hidden rounded-3xl ring-1 ring-white/12 transition-[transform,box-shadow] duration-500 sm:h-72 sm:w-72 md:h-80 md:w-80 motion-reduce:transition-none"
              :class="isThisTrackPlaying ? 'cover-breathe' : ''"
              :style="coverGlowStyle"
            >
              <img
                v-if="track.cover_url"
                :src="track.cover_url"
                :alt="track.title"
                loading="eager"
                class="h-full w-full object-cover select-none"
                @error="onImgError"
              />
              <div v-else class="flex h-full items-center justify-center">
                <Disc3 aria-hidden="true" class="text-tertiary h-16 w-16" />
              </div>

              <!-- Playing bars overlay -->
              <div
                v-if="isThisTrackPlaying"
                class="pointer-events-none absolute inset-0 flex items-end justify-start bg-linear-to-t from-black/50 via-transparent to-transparent p-4"
                aria-hidden="true"
              >
                <span class="flex items-end gap-1 rounded-full bg-black/45 px-2.5 py-2 backdrop-blur-sm">
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                </span>
              </div>

              <div
                class="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-white/[0.08] ring-inset"
                aria-hidden="true"
              />
            </div>
          </div>

          <!-- Metadata & circular play/actions -->
          <div class="min-w-0 flex-1 text-center md:text-start">
            <div class="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span
                class="inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold"
                :style="eyebrowBadgeStyle"
              >
                آهنگ
              </span>
              <span
                v-if="track.explicit"
                class="border-border-strong bg-surface-2/80 text-primary inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                title="محتوای صریح"
              >
                ویژه
              </span>
              <span
                v-if="releaseYear"
                class="text-tertiary text-xs font-medium tabular-nums"
              >
                {{ releaseYear }}
              </span>
            </div>

            <h1
              class="text-primary mt-3 text-2xl leading-tight font-black tracking-tight sm:mt-4 sm:text-4xl lg:text-5xl"
            >
              <bdi>{{ track.title }}</bdi>
            </h1>

            <!-- Artists & album -->
            <div
              class="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-sm sm:mt-3.5 md:justify-start"
            >
              <template v-if="trackArtists.length > 0">
                <template v-for="(artist, index) in trackArtists" :key="artist.key">
                  <RouterLink
                    v-if="artist.artistId"
                    :to="`/artist/${artist.artistId}`"
                    class="text-primary hover:underline font-bold underline-offset-4 transition-colors"
                  >
                    <bdi>{{ artist.name }}</bdi>
                  </RouterLink>
                  <span v-else class="text-primary font-bold">
                    <bdi>{{ artist.name }}</bdi>
                  </span>
                  <span
                    v-if="artist.isFeatured"
                    class="bg-white/10 text-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  >
                    همراه
                  </span>
                  <span v-if="index < trackArtists.length - 1" class="text-tertiary">،</span>
                </template>
              </template>
              <span v-else-if="track.artist_name" class="text-primary font-bold">
                <bdi>{{ track.artist_name }}</bdi>
              </span>

              <template v-if="track.album_title">
                <span class="text-tertiary" aria-hidden="true">·</span>
                <RouterLink
                  v-if="track.album_id"
                  :to="`/album/${track.album_id}`"
                  class="text-secondary hover:text-primary transition-colors"
                >
                  <bdi>{{ track.album_title }}</bdi>
                </RouterLink>
                <span v-else class="text-secondary">
                  <bdi>{{ track.album_title }}</bdi>
                </span>
              </template>
            </div>

            <!-- Compact meta & genres -->
            <div
              class="text-tertiary mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-xs md:justify-start"
            >
              <span v-if="displayDuration > 0" class="inline-flex items-center gap-1 tabular-nums">
                <Clock aria-hidden="true" class="h-3.5 w-3.5" />
                {{ formatTimePersian(displayDuration) }}
              </span>
              <span
                v-if="displayDuration > 0 && track.play_count > 0"
                class="text-tertiary/60"
                aria-hidden="true"
              >
                ·
              </span>
              <span v-if="track.play_count > 0" class="inline-flex items-center gap-1 tabular-nums">
                <Play aria-hidden="true" class="h-3 w-3" />
                {{ formatCompactCount(track.play_count) }} پخش
              </span>
              <template v-for="genre in translatedGenres" :key="genre.key">
                <span
                  class="border-border-subtle bg-surface-2/55 text-secondary rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm"
                >
                  {{ genre.label }}
                </span>
              </template>
            </div>

            <!-- Circular Play button + minimal action controls -->
            <div
              class="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start"
            >
              <div class="relative inline-flex items-center justify-center">
                <span
                  v-if="isThisTrackPlaying"
                  class="play-ring pointer-events-none absolute inset-0 rounded-full"
                  :style="{ borderColor: accentColor }"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  :aria-label="isThisTrackPlaying ? 'توقف پخش' : 'پخش آهنگ'"
                  :title="isThisTrackPlaying ? 'توقف' : 'پخش'"
                  class="relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-2xl transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-16 sm:w-16 motion-reduce:transform-none motion-reduce:transition-none"
                  :style="playCircleStyle"
                  @click="togglePlay"
                >
                  <component
                    :is="isThisTrackPlaying ? Pause : Play"
                    aria-hidden="true"
                    class="h-6 w-6 fill-current sm:h-7 sm:w-7"
                    :class="isThisTrackPlaying ? '' : 'translate-x-[-1px]'"
                  />
                </button>
              </div>

              <button
                type="button"
                :aria-pressed="isLiked"
                :aria-label="isLiked ? 'حذف از علاقه‌مندی‌ها' : 'پسندیدن'"
                :title="isLiked ? 'پسندیده شد' : 'پسندیدن'"
                :disabled="likeLoading"
                class="muse-pressable inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4 disabled:opacity-60"
                :class="
                  isLiked
                    ? 'border-transparent'
                    : 'border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary'
                "
                :style="isLiked ? likedBtnStyle : undefined"
                @click="toggleLike"
              >
                <Heart
                  aria-hidden="true"
                  class="h-4.5 w-4.5 shrink-0"
                  :class="isLiked ? 'fill-current' : ''"
                />
                <span class="hidden sm:inline">{{ isLiked ? 'پسندیده شد' : 'پسندیدن' }}</span>
              </button>

              <button
                type="button"
                aria-label="افزودن به پلی‌لیست"
                title="افزودن به پلی‌لیست"
                class="muse-pressable border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4"
                @click="showAddToPlaylist = true"
              >
                <Plus aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
                <span class="hidden sm:inline">پلی‌لیست</span>
              </button>

              <button
                type="button"
                aria-label="شروع رادیو"
                title="شروع رادیو"
                class="muse-pressable border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4"
                @click="handleStartRadio"
              >
                <Radio aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
                <span class="hidden sm:inline">رادیو</span>
              </button>

              <button
                type="button"
                aria-label="اشتراک‌گذاری"
                title="اشتراک‌گذاری"
                class="muse-pressable border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4"
                @click="shareTrack"
              >
                <Share2 aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
                <span class="hidden sm:inline">اشتراک</span>
              </button>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- LYRICS SECTION (Plain / Clickable LRC) -->
        <!-- ════════════════════════════════════════ -->
        <section
          v-if="lyricsLoading || hasLyricsContent"
          class="track-reveal mt-10 sm:mt-14"
          style="--reveal-delay: 80ms"
        >
          <div class="mb-4 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="h-5 w-1 rounded-full" :style="{ background: accentColor }" aria-hidden="true" />
              <h2 class="text-primary text-lg font-extrabold sm:text-xl">متن آهنگ</h2>
              <span
                v-if="isSyncedLyrics"
                class="border-border-subtle bg-surface-2/60 text-secondary rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
              >
                هماهنگ (کلیک برای پخش)
              </span>
            </div>
          </div>

          <!-- Loading skeleton -->
          <div v-if="lyricsLoading" class="glass-panel space-y-3 rounded-3xl p-6">
            <SkeletonLoader v-for="i in 6" :key="i" variant="lines" :lines="1" />
          </div>

          <!-- Synced LRC interactive lines -->
          <div
            v-else-if="isSyncedLyrics"
            class="glass-panel rounded-3xl p-3 sm:p-5"
          >
            <div class="space-y-1">
              <button
                v-for="(line, index) in lrcLines"
                :key="line.id"
                type="button"
                class="group flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-start transition-all duration-200 hover:bg-white/[0.06] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transform-none motion-reduce:transition-none"
                :class="index === activeLrcIndex ? 'bg-white/[0.08]' : ''"
                :style="
                  index === activeLrcIndex
                    ? {
                        background: `color-mix(in srgb, ${accentColor} 14%, transparent)`,
                        color: accentColor,
                      }
                    : undefined
                "
                @click="onSelectLyricLine(line.timeSeconds)"
              >
                <span
                  dir="auto"
                  class="flex-1 text-base leading-8 transition-colors sm:text-lg"
                  :class="
                    index === activeLrcIndex
                      ? 'font-extrabold'
                      : 'text-primary/80 group-hover:text-primary font-medium'
                  "
                >
                  {{ line.text }}
                </span>
                <span
                  class="text-tertiary shrink-0 font-mono text-[11px] tabular-nums transition-opacity"
                  :class="
                    index === activeLrcIndex
                      ? 'opacity-100 font-bold'
                      : 'opacity-50 group-hover:opacity-90'
                  "
                  :style="index === activeLrcIndex ? { color: accentColor } : undefined"
                >
                  {{ formatTimePersian(line.timeSeconds) }}
                </span>
              </button>
            </div>
          </div>

          <!-- Plain text lyrics -->
          <div v-else class="glass-panel rounded-3xl p-5 sm:p-7">
            <div class="space-y-2.5">
              <p
                v-for="line in visiblePlainLines"
                :key="line.id"
                dir="auto"
                class="text-primary/90 text-base leading-8 font-medium sm:text-lg sm:leading-9"
              >
                {{ line.text }}
              </p>
            </div>
            <button
              v-if="plainLines.length > PLAIN_COLLAPSE_LIMIT"
              type="button"
              class="muse-pressable mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-5 text-xs font-bold text-white/85 transition-colors hover:bg-white/[0.09] hover:text-white"
              @click="plainExpanded = !plainExpanded"
            >
              <span>{{ plainExpanded ? 'بستن متن' : 'نمایش کامل متن' }}</span>
              <ChevronDown
                aria-hidden="true"
                class="h-4 w-4 transition-transform duration-200"
                :class="plainExpanded ? 'rotate-180' : ''"
              />
            </button>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- MINIMAL CREDITS & DETAILS              -->
        <!-- ════════════════════════════════════════ -->
        <section
          v-if="hasCreditsOrDetails"
          class="track-reveal mt-10 sm:mt-14"
          style="--reveal-delay: 140ms"
        >
          <div class="mb-4 flex items-center gap-3">
            <span class="h-5 w-1 rounded-full" :style="{ background: accentColor }" aria-hidden="true" />
            <h2 class="text-primary text-lg font-extrabold sm:text-xl">جزئیات و عوامل</h2>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="artist in trackArtists"
              :key="artist.key"
              class="glass-panel muse-card-lift flex items-center gap-3.5 rounded-2xl p-3.5"
            >
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black"
                :style="eyebrowBadgeStyle"
                aria-hidden="true"
              >
                {{ getInitial(artist.name) }}
              </div>
              <div class="min-w-0 flex-1">
                <RouterLink
                  v-if="artist.artistId"
                  :to="`/artist/${artist.artistId}`"
                  class="text-primary hover:underline block truncate text-sm font-bold"
                >
                  <bdi>{{ artist.name }}</bdi>
                </RouterLink>
                <p v-else class="text-primary truncate text-sm font-bold">
                  <bdi>{{ artist.name }}</bdi>
                </p>
                <p class="text-tertiary mt-0.5 text-xs">{{ artist.roleLabel }}</p>
              </div>
            </div>

            <div class="glass-panel flex flex-col justify-center gap-2 rounded-2xl p-4">
              <div v-if="track.album_title" class="flex items-center justify-between gap-3 text-xs">
                <span class="text-tertiary shrink-0">آلبوم</span>
                <RouterLink
                  v-if="track.album_id"
                  :to="`/album/${track.album_id}`"
                  class="text-primary hover:underline truncate font-semibold"
                >
                  <bdi>{{ track.album_title }}</bdi>
                </RouterLink>
                <span v-else class="text-primary truncate font-semibold">
                  <bdi>{{ track.album_title }}</bdi>
                </span>
              </div>
              <div v-if="displayDuration > 0" class="flex items-center justify-between gap-3 text-xs">
                <span class="text-tertiary shrink-0">مدت زمان</span>
                <span class="text-primary font-semibold tabular-nums">
                  {{ formatTimePersian(displayDuration) }}
                </span>
              </div>
              <div v-if="track.play_count > 0" class="flex items-center justify-between gap-3 text-xs">
                <span class="text-tertiary shrink-0">تعداد پخش</span>
                <span class="text-primary font-semibold tabular-nums">
                  {{ formatCompactCount(track.play_count) }} بار
                </span>
              </div>
              <div v-if="releaseYear" class="flex items-center justify-between gap-3 text-xs">
                <span class="text-tertiary shrink-0">سال انتشار</span>
                <span class="text-primary font-semibold tabular-nums">{{ releaseYear }}</span>
              </div>
              <div
                v-if="translatedGenres.length > 0"
                class="flex items-center justify-between gap-3 text-xs"
              >
                <span class="text-tertiary shrink-0">سبک</span>
                <span class="text-primary truncate font-semibold">
                  {{ translatedGenres.map((g) => g.label).join('، ') }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- RECOMMENDATION 1: SIMILAR TRACKS BLOCKS -->
        <!-- ════════════════════════════════════════ -->
        <section
          v-if="similarTracks.length > 0"
          class="track-reveal mt-12 sm:mt-14"
          style="--reveal-delay: 200ms"
          aria-live="polite"
        >
          <div class="mb-5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="h-5 w-1 rounded-full" :style="{ background: accentColor }" aria-hidden="true" />
              <div>
                <h2 class="text-primary text-lg font-extrabold sm:text-xl">آهنگ‌های مشابه</h2>
                <p class="text-tertiary text-xs">پیشنهاد شده بر اساس حال‌وهوای این آهنگ</p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            <article
              v-for="(item, index) in similarTracks"
              :key="item.id"
              class="glass-panel muse-card-lift group flex flex-col overflow-hidden rounded-2xl p-2.5 sm:rounded-3xl sm:p-3"
            >
              <div class="bg-surface-2 relative aspect-square w-full overflow-hidden rounded-xl sm:rounded-2xl">
                <img
                  v-if="item.cover_url"
                  :src="item.cover_url"
                  :alt="item.title"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <Disc3 aria-hidden="true" class="text-tertiary h-10 w-10" />
                </div>

                <!-- Playing badge -->
                <span
                  v-if="isCurrentRecTrack(item) && player.isPlaying.value"
                  class="absolute top-2.5 start-2.5 flex items-end gap-0.5 rounded-full bg-black/60 px-2 py-1.5 backdrop-blur-sm"
                  aria-hidden="true"
                >
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                  <span class="muse-eq-bar" :style="{ background: accentColor }" />
                </span>

                <!-- Floating circular play button -->
                <button
                  type="button"
                  :aria-label="`پخش ${item.title}`"
                  class="muse-pressable absolute end-2.5 bottom-2.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full shadow-xl transition-all duration-200 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 sm:opacity-0 sm:translate-y-1 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                  :class="isCurrentRecTrack(item) ? 'opacity-100! translate-y-0!' : ''"
                  :style="playCircleStyle"
                  @click="playRecommendationList(similarTracks, index, 'track_page_similar')"
                >
                  <component
                    :is="isCurrentRecTrack(item) && player.isPlaying.value ? Pause : Play"
                    aria-hidden="true"
                    class="h-4.5 w-4.5 fill-current"
                  />
                </button>
              </div>

              <div class="mt-2.5 min-w-0 px-0.5 sm:mt-3">
                <RouterLink
                  :to="`/track/${item.id}`"
                  class="block truncate text-sm font-bold transition-colors hover:underline"
                  :class="isCurrentRecTrack(item) ? '' : 'text-primary'"
                  :style="isCurrentRecTrack(item) ? { color: accentColor } : undefined"
                >
                  <bdi>{{ item.title }}</bdi>
                </RouterLink>
                <p v-if="item.artist_name" class="text-secondary mt-0.5 truncate text-xs">
                  <bdi>{{ item.artist_name }}</bdi>
                </p>
              </div>
            </article>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- RECOMMENDATION 2: MORE BY ARTIST       -->
        <!-- ════════════════════════════════════════ -->
        <section
          v-if="artistTracks.length > 0 && primaryArtist"
          class="track-reveal mt-12 sm:mt-14"
          style="--reveal-delay: 240ms"
        >
          <div class="mb-5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="h-5 w-1 rounded-full" :style="{ background: accentColor }" aria-hidden="true" />
              <h2 class="text-primary text-lg font-extrabold sm:text-xl">
                بیشتر از <bdi>{{ primaryArtist.name }}</bdi>
              </h2>
            </div>
            <RouterLink
              v-if="primaryArtist.artistId"
              :to="`/artist/${primaryArtist.artistId}`"
              class="inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 text-xs font-bold transition-opacity hover:opacity-80 sm:text-sm"
              :style="{ color: accentColor }"
            >
              <span>مشاهده هنرمند</span>
              <ChevronLeft aria-hidden="true" class="h-4 w-4" />
            </RouterLink>
          </div>

          <div
            class="scrollbar-hidden flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:snap-none sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-4"
          >
            <article
              v-for="(item, index) in artistTracks"
              :key="item.id"
              class="glass-panel muse-card-lift group w-[44vw] max-w-[220px] shrink-0 snap-start overflow-hidden rounded-2xl p-2.5 sm:w-auto sm:max-w-none sm:shrink sm:rounded-3xl sm:p-3"
            >
              <div class="bg-surface-2 relative aspect-square w-full overflow-hidden rounded-xl sm:rounded-2xl">
                <img
                  v-if="item.cover_url"
                  :src="item.cover_url"
                  :alt="item.title"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <Disc3 aria-hidden="true" class="text-tertiary h-10 w-10" />
                </div>

                <button
                  type="button"
                  :aria-label="`پخش ${item.title}`"
                  class="muse-pressable absolute end-2.5 bottom-2.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full shadow-xl transition-all duration-200 focus-visible:opacity-100 sm:opacity-0 sm:translate-y-1 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                  :class="isCurrentRecTrack(item) ? 'opacity-100! translate-y-0!' : ''"
                  :style="playCircleStyle"
                  @click="playRecommendationList(artistTracks, index, 'track_page_artist')"
                >
                  <component
                    :is="isCurrentRecTrack(item) && player.isPlaying.value ? Pause : Play"
                    aria-hidden="true"
                    class="h-4.5 w-4.5 fill-current"
                  />
                </button>
              </div>

              <div class="mt-2.5 min-w-0 px-0.5 sm:mt-3">
                <RouterLink
                  :to="`/track/${item.id}`"
                  class="block truncate text-sm font-bold transition-colors hover:underline"
                  :class="isCurrentRecTrack(item) ? '' : 'text-primary'"
                  :style="isCurrentRecTrack(item) ? { color: accentColor } : undefined"
                >
                  <bdi>{{ item.title }}</bdi>
                </RouterLink>
                <p v-if="item.album_title || item.artist_name" class="text-secondary mt-0.5 truncate text-xs">
                  <bdi>{{ item.album_title || item.artist_name }}</bdi>
                </p>
              </div>
            </article>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- RECOMMENDATION 3: SUGGESTED PLAYLISTS  -->
        <!-- ════════════════════════════════════════ -->
        <section
          v-if="suggestedPlaylists.length > 0"
          class="track-reveal mt-12 sm:mt-14"
          style="--reveal-delay: 280ms"
        >
          <div class="mb-5 flex items-center gap-3">
            <span class="h-5 w-1 rounded-full" :style="{ background: accentColor }" aria-hidden="true" />
            <div>
              <h2 class="text-primary text-lg font-extrabold sm:text-xl">پلی‌لیست‌های پیشنهادی</h2>
              <p class="text-tertiary text-xs">مجموعه‌هایی که ممکن است دوست داشته باشید</p>
            </div>
          </div>

          <div
            class="scrollbar-hidden flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-3"
          >
            <RouterLink
              v-for="pl in suggestedPlaylists"
              :key="pl.id"
              :to="`/playlist/${pl.id}`"
              class="glass-panel muse-card-lift group flex w-[76vw] max-w-[300px] shrink-0 snap-start items-center gap-3.5 overflow-hidden rounded-2xl p-3 sm:w-auto sm:max-w-none sm:shrink"
            >
              <div
                class="bg-surface-2 relative h-16 w-16 shrink-0 overflow-hidden rounded-xl"
                :style="!pl.cover_url ? playlistFallbackStyle : undefined"
              >
                <img
                  v-if="pl.cover_url"
                  :src="pl.cover_url"
                  :alt="pl.name"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <ListMusic aria-hidden="true" class="h-6 w-6 text-white/80" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-primary group-hover:text-accent truncate text-sm font-bold transition-colors">
                  <bdi>{{ pl.name }}</bdi>
                </p>
                <p class="text-tertiary mt-1 text-xs tabular-nums">
                  {{ toPersianDigits(pl.track_count) }} آهنگ
                </p>
              </div>
            </RouterLink>
          </div>
        </section>
      </template>
    </div>

    <!-- Add to Playlist Dialog -->
    <AddToPlaylistDialog
      v-model:visible="showAddToPlaylist"
      :track-id="trackId"
      :track-title="track?.title ?? ''"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  Clock,
  Disc3,
  Heart,
  ListMusic,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Share2,
} from 'lucide-vue-next'
import { computed, inject, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import type { Track } from '@/services/api/catalog/tracks'
import type { Lyrics } from '@/services/api/lyrics'
import type { PlaylistListItem } from '@/services/api/playlist/types'
import type { RecommendationTrack } from '@/services/api/recommendation'

import { SkeletonLoader } from '@/components/common'
import { AddToPlaylistDialog } from '@/components/music'
import { parseLRCLines, parsePlainLines } from '@/composables/lyrics'
import { usePlayer, useTrackLike } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { usePlaybackEvents } from '@/composables/usePlaybackEvents'
import { buildPlaybackTrack, mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useHistoryApi } from '@/services/api/history'
import { useLyricsApi } from '@/services/api/lyrics'
import { usePlaylistsApi } from '@/services/api/playlist'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useUserAuthStore } from '@/stores'
import { translateGenreName } from '@/utils/genre'
import { getTextColor, onImgError } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'
import { applySeoMeta, buildBreadcrumbSchema, buildMusicRecordingSchema } from '@/utils/seo'

interface NormalizedArtist {
  artistId: null | string
  isFeatured: boolean
  key: string
  name: string
  roleLabel: string
}

const PLAIN_COLLAPSE_LIMIT = 12

const ROLE_LABELS: Record<string, string> = {
  arranger: 'تنظیم‌کننده',
  composer: 'آهنگ‌ساز',
  feat: 'هنرمند مهمان',
  featured: 'هنرمند مهمان',
  lyricist: 'ترانه‌سرا',
  main: 'خواننده اصلی',
  primary: 'خواننده اصلی',
  producer: 'تهیه‌کننده',
}

const route = useRoute()

const tracksApi = useTracksApi()
const lyricsApi = useLyricsApi()
const recsApi = useRecommendationsApi()
const playlistsApi = usePlaylistsApi()
const historyApi = useHistoryApi()
const player = usePlayer()
const authStore = useUserAuthStore()
const playbackEvents = usePlaybackEvents()
useSocialShare()

const openRadio = inject<((trackId: string, seedLabel?: string) => void) | null>('openRadio', null)

const trackId = computed(() => String(route.params.id ?? ''))
const likeTrackId = computed<string | undefined>(() => trackId.value || undefined)

const { liked: isLiked, loading: likeLoading, toggleLike } = useTrackLike(likeTrackId)

const track = ref<null | Track>(null)
const lyrics = ref<Lyrics | null>(null)
const similarTracks = ref<RecommendationTrack[]>([])
const artistTracks = ref<RecommendationTrack[]>([])
const suggestedPlaylists = ref<PlaylistListItem[]>([])

const loading = ref(true)
const lyricsLoading = ref(false)
const error = ref(false)
const showAddToPlaylist = ref(false)
const plainExpanded = ref(false)

const isAdmin = computed(() => authStore.isAdmin)

// ── Playback state scoped to this track ──
const isCurrentTrack = computed(
  () => Boolean(trackId.value) && player.currentTrack.value?.id === trackId.value,
)
const isThisTrackPlaying = computed(() => isCurrentTrack.value && player.isPlaying.value)
const displayDuration = computed(() => {
  if (isCurrentTrack.value && player.duration.value > 0) return player.duration.value
  return track.value?.duration_seconds ?? 0
})

// ── Normalized artists, genres & release year ──
const trackArtists = computed<NormalizedArtist[]>(() => {
  const list = track.value?.artists ?? []
  return list.map((artist, index) => {
    const rawRole = (artist.role ?? '').trim().toLowerCase()
    const isFeatured = Boolean(rawRole) && !['main', 'primary'].includes(rawRole)
    const roleLabel =
      (rawRole && ROLE_LABELS[rawRole]) || (isFeatured ? 'هنرمند مهمان' : 'خواننده اصلی')
    return {
      artistId: artist.artist_id != null ? String(artist.artist_id) : null,
      isFeatured,
      key: `${artist.artist_id ?? 'artist'}-${index}`,
      name: artist.name,
      roleLabel,
    }
  })
})

const primaryArtist = computed(() => trackArtists.value[0] ?? null)

const translatedGenres = computed(() => {
  const raw = track.value?.genres ?? []
  const seen = new Set<string>()
  const result: Array<{ key: string; label: string }> = []

  raw.forEach((item, index) => {
    const slug = typeof item === 'string' ? item : item?.slug ?? null
    const name = typeof item === 'string' ? item : item?.name ?? null
    const label = translateGenreName(slug, name)
    if (!label || seen.has(label)) return
    seen.add(label)
    const key =
      typeof item === 'object' && item?.id != null ? String(item.id) : `${label}-${index}`
    result.push({ key, label })
  })

  return result
})

const releaseYear = computed(() => {
  const rawDate = track.value?.published_at || track.value?.created_at
  if (!rawDate) return ''
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return ''
  return toPersianDigits(parsed.getFullYear())
})

const hasCreditsOrDetails = computed(
  () =>
    trackArtists.value.length > 0 ||
    Boolean(track.value?.album_title) ||
    displayDuration.value > 0 ||
    (track.value?.play_count ?? 0) > 0 ||
    Boolean(releaseYear.value) ||
    translatedGenres.value.length > 0,
)

// ── Lyrics parsing (LRC clickable vs Plain text) ──
const lrcLines = computed(() => {
  const content = lyrics.value?.content?.trim()
  if (!content) return []
  return parseLRCLines(content)
})

const plainLines = computed(() => {
  const content = lyrics.value?.content?.trim()
  if (!content) return []
  return parsePlainLines(content)
})

const isSyncedLyrics = computed(() => lrcLines.value.length > 0)
const hasLyricsContent = computed(() => lrcLines.value.length > 0 || plainLines.value.length > 0)

const visiblePlainLines = computed(() =>
  plainExpanded.value ? plainLines.value : plainLines.value.slice(0, PLAIN_COLLAPSE_LIMIT),
)

const activeLrcIndex = computed(() => {
  if (!isCurrentTrack.value || !isSyncedLyrics.value) return -1
  const now = player.currentTime.value
  let found = -1
  for (let i = 0; i < lrcLines.value.length; i++) {
    if (lrcLines.value[i]!.timeSeconds <= now + 0.15) {
      found = i
    } else {
      break
    }
  }
  return found
})

// ── Dynamic cover-derived colors & visual styles ──
const coverUrl = computed(() => track.value?.cover_url || null)
const { palette } = useAlbumColors(coverUrl, likeTrackId)
const accentColor = computed(() => palette.value.vibrant || '#2dd4bf')

const playCircleStyle = computed(() => {
  const bg = accentColor.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#08090c'
  return {
    background: bg,
    boxShadow: `0 10px 30px color-mix(in srgb, ${bg} 42%, transparent)`,
    color: fg,
  }
})

const likedBtnStyle = computed(() => {
  const color = accentColor.value
  return {
    background: `color-mix(in srgb, ${color} 18%, transparent)`,
    borderColor: `color-mix(in srgb, ${color} 45%, transparent)`,
    color,
  }
})

const eyebrowBadgeStyle = computed(() => {
  const color = accentColor.value
  return {
    background: `color-mix(in srgb, ${color} 14%, transparent)`,
    borderColor: `color-mix(in srgb, ${color} 32%, transparent)`,
    color,
  }
})

const playlistFallbackStyle = computed(() => ({
  background: `linear-gradient(135deg, ${palette.value.dominant || '#1a1a2e'} 0%, ${accentColor.value} 100%)`,
}))

const ambientBg = computed(() => {
  const color = accentColor.value
  const dom = palette.value.dominant || '#1a1a2e'
  const dark = palette.value.dark || '#0a0a0a'
  if (!coverUrl.value) {
    return {
      background:
        'radial-gradient(ellipse 75% 60% at 50% 0%, color-mix(in srgb, var(--accent) 14%, transparent) 0%, transparent 72%)',
    }
  }
  return {
    background: `
      radial-gradient(ellipse 80% 60% at 50% -8%, color-mix(in srgb, ${color} 28%, transparent) 0%, transparent 70%),
      radial-gradient(ellipse 50% 45% at 85% 22%, color-mix(in srgb, ${dom} 42%, transparent) 0%, transparent 68%),
      linear-gradient(180deg, color-mix(in srgb, ${dark} 60%, transparent) 0%, transparent 100%)
    `,
  }
})

const ambientOrbStyle = computed(() => ({
  background: `radial-gradient(circle, color-mix(in srgb, ${accentColor.value} 30%, transparent) 0%, transparent 70%)`,
}))

const coverGlowStyle = computed(() => {
  if (!coverUrl.value) return {}
  const color = accentColor.value
  return {
    boxShadow: `0 24px 68px color-mix(in srgb, ${color} 34%, transparent), 0 10px 28px rgba(0, 0, 0, 0.56)`,
  }
})

// ── User event tracking (feeds recommendation & history) ──
function trackInteraction(
  type: 'completed' | 'error' | 'paused' | 'resumed' | 'skipped' | 'started',
  targetTrackId: string,
  sourceSection: string,
  durationSeconds?: number,
) {
  if (!targetTrackId) return
  try {
    playbackEvents.enqueue({
      duration_ms: durationSeconds ? Math.round(durationSeconds * 1000) : null,
      position_ms: isCurrentTrack.value ? Math.round(player.currentTime.value * 1000) : 0,
      source_section: sourceSection,
      track_id: targetTrackId,
      type,
    })
  } catch {
    // Non-blocking
  }
  if (type === 'started' && authStore.isAuthenticated) {
    void historyApi
      .recordPlay({
        completed: false,
        duration: 0,
        track_duration_ms: durationSeconds ? Math.round(durationSeconds * 1000) : undefined,
        track_id: targetTrackId,
      })
      .catch(() => {})
  }
}

// ── Data fetching with stale-request guard ──
let activeFetchGen = 0

function formatCompactCount(count?: null | number): string {
  const value = Number(count ?? 0)
  if (!Number.isFinite(value) || value <= 0) return '۰'
  if (value >= 1_000_000) {
    return `${toPersianDigits((value / 1_000_000).toFixed(1).replace(/\.0$/, ''))} میلیون`
  }
  if (value >= 1_000) {
    return `${toPersianDigits((value / 1_000).toFixed(1).replace(/\.0$/, ''))} هزار`
  }
  return toPersianDigits(Math.floor(value))
}

function getInitial(name: string): string {
  const trimmed = name.trim()
  return trimmed ? trimmed.charAt(0).toUpperCase() : '♪'
}

function handleStartRadio() {
  if (!track.value) return
  trackInteraction('started', trackId.value, 'track_page_radio', track.value.duration_seconds)
  openRadio?.(String(track.value.id), track.value.title)
}

function isCurrentRecTrack(item: RecommendationTrack): boolean {
  return player.currentTrack.value?.id === String(item.id)
}

async function loadTrack(id: string) {
  const gen = ++activeFetchGen
  loading.value = true
  lyricsLoading.value = true
  error.value = false
  plainExpanded.value = false
  track.value = null
  lyrics.value = null
  similarTracks.value = []
  artistTracks.value = []
  suggestedPlaylists.value = []

  let loadedTrack: null | Track = null
  try {
    const trackData = await tracksApi.getTrack(id)
    if (gen !== activeFetchGen) return
    if (!trackData) {
      error.value = true
      lyricsLoading.value = false
      return
    }
    loadedTrack = trackData
    track.value = trackData
    const artistLabel = trackData.artist_name || trackData.artists?.[0]?.name || ''
    const pageTitle = artistLabel
      ? `پخش آنلاین ${trackData.title} از ${artistLabel} | MUSE`
      : `پخش آنلاین ${trackData.title} | MUSE`
    const pageDesc = artistLabel
      ? `آهنگ «${trackData.title}» از ${artistLabel} را به‌صورت آنلاین در پلتفرم موسیقی میوز بشنوید.`
      : `آهنگ «${trackData.title}» را به‌صورت آنلاین در میوز بشنوید.`
    applySeoMeta({
      canonicalPath: `/track/${trackData.id}`,
      description: pageDesc,
      image: trackData.cover_url || undefined,
      ogType: 'music.song',
      schema: [
        buildMusicRecordingSchema({
          artistName: artistLabel || undefined,
          durationSeconds: trackData.duration_seconds ?? undefined,
          image: trackData.cover_url || undefined,
          path: `/track/${trackData.id}`,
          title: trackData.title,
        }),
        buildBreadcrumbSchema([
          { name: 'میوز', path: '/' },
          { name: trackData.title, path: `/track/${trackData.id}` },
        ]),
      ],
      title: pageTitle,
    })
  } catch {
    if (gen !== activeFetchGen) return
    error.value = true
    lyricsLoading.value = false
    return
  } finally {
    if (gen === activeFetchGen) loading.value = false
  }

  // Secondary sections load non-blocking in parallel
  void lyricsApi
    .getTrackLyrics(id)
    .then((data) => {
      if (gen === activeFetchGen) lyrics.value = data
    })
    .catch(() => {
      if (gen === activeFetchGen) lyrics.value = null
    })
    .finally(() => {
      if (gen === activeFetchGen) lyricsLoading.value = false
    })

  // Recommendations: similar → genre/popular fallback
  const firstGenre = (() => {
    const raw = loadedTrack.genres?.[0]
    if (!raw) return ''
    return typeof raw === 'string' ? raw : raw.slug || raw.name || ''
  })()

  void (async () => {
    let items: RecommendationTrack[] = []
    try {
      const res = await recsApi.getSimilar(id, { limit: 12 })
      items = (res?.items || []).filter((item) => String(item.id) !== id)
    } catch {
      items = []
    }
    if (items.length < 4 && firstGenre) {
      try {
        const res = await recsApi.getByGenre(firstGenre, { limit: 12 })
        const seen = new Set(items.map((x) => String(x.id)))
        for (const item of res?.items || []) {
          if (String(item.id) !== id && !seen.has(String(item.id))) {
            seen.add(String(item.id))
            items.push(item)
          }
        }
      } catch {
        // silent
      }
    }
    if (items.length === 0) {
      try {
        const res = await recsApi.getPopular({ limit: 12 })
        items = (res?.items || []).filter((item) => String(item.id) !== id)
      } catch {
        items = []
      }
    }
    if (gen === activeFetchGen) {
      similarTracks.value = items.slice(0, 8)
    }

    // More by primary artist (exclude current & already shown in similar)
    const artistId =
      loadedTrack.artists?.[0]?.artist_id != null
        ? String(loadedTrack.artists[0].artist_id)
        : loadedTrack.artist_id != null
          ? String(loadedTrack.artist_id)
          : ''
    if (artistId) {
      try {
        const res = await recsApi.getByArtist(artistId, { limit: 8 })
        const similarIds = new Set(similarTracks.value.map((x) => String(x.id)))
        const filtered = (res?.items || []).filter(
          (item) => String(item.id) !== id && !similarIds.has(String(item.id)),
        )
        if (gen === activeFetchGen) {
          artistTracks.value = filtered.slice(0, 8)
        }
      } catch {
        if (gen === activeFetchGen) artistTracks.value = []
      }
    }
  })()

  // Suggested public playlists prioritized by artist/genre keywords + track count
  const artistNameLower = (loadedTrack.artist_name || loadedTrack.artists?.[0]?.name || '').toLowerCase()
  const genreLabels = translatedGenres.value.map((g) => g.label.toLowerCase())
  void playlistsApi
    .listPublicPlaylists()
    .then((res) => {
      if (gen !== activeFetchGen) return
      const list: PlaylistListItem[] = Array.isArray(res) ? res : []
      const scored = [...list]
        .filter((pl) => pl.track_count > 0)
        .map((pl) => {
          const hay = `${pl.name} ${pl.description ?? ''}`.toLowerCase()
          let score = Math.min(pl.track_count, 50)
          if (artistNameLower && hay.includes(artistNameLower)) score += 100
          if (firstGenre && hay.includes(firstGenre.toLowerCase())) score += 60
          for (const g of genreLabels) {
            if (g && hay.includes(g)) score += 60
          }
          return { pl, score }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((x) => x.pl)
      suggestedPlaylists.value = scored
    })
    .catch(() => {
      if (gen === activeFetchGen) suggestedPlaylists.value = []
    })
}

async function onSelectLyricLine(seconds: number) {
  if (!track.value) return
  const targetId = trackId.value
  trackInteraction('resumed', targetId, 'track_page_lyrics', track.value.duration_seconds)
  if (!isCurrentTrack.value) {
    const playbackTrack = buildPlaybackTrack({
      album_title: track.value.album_title || null,
      artist_name: track.value.artist_name || 'نامشخص',
      audio_url: track.value.audio_url || undefined,
      cover_url: track.value.cover_url || null,
      duration_seconds: track.value.duration_seconds ?? null,
      id: targetId,
      title: track.value.title,
    })
    await player.playTrack(playbackTrack)
    if (trackId.value === targetId) {
      player.seek(seconds)
    }
    return
  }
  player.seek(seconds)
  if (!player.isPlaying.value) {
    void player.resume()
  }
}

function playRecommendationList(
  list: RecommendationTrack[],
  index: number,
  sourceSection: string,
) {
  const clicked = list[index]
  if (clicked) {
    trackInteraction('started', String(clicked.id), sourceSection, clicked.duration_seconds ?? undefined)
  }
  const queue = mapToPlaybackTracks(
    list.map((item) => ({
      ...item,
      audio_url: item.audio_url || undefined,
    })),
  ).map((t, i) => {
    const rawUrl = list[i]?.audio_url
    const hasResolvedStream =
      typeof rawUrl === 'string' &&
      (rawUrl.includes('/stream') || rawUrl.includes('/public/media/audio/'))
    return hasResolvedStream ? t : { ...t, streamUrl: '' }
  })
  void player.setQueueAndPlay(queue, index)
}

function retryLoad() {
  if (trackId.value) void loadTrack(trackId.value)
}

async function shareTrack() {
  if (!track.value) return
  const { openShareStudio } = useSocialShare()
  const lyricLines = (lyrics.value?.content || '')
    .split('\n')
    .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim())
    .filter(Boolean)
    .slice(0, 4)
  openShareStudio({
    artistName: track.value.artist_name,
    coverUrl: track.value.cover_url,
    id: trackId.value,
    lyricLines,
    title: track.value.title,
    type: 'track',
  })
}

function togglePlay() {
  if (!track.value) return
  if (isThisTrackPlaying.value) {
    trackInteraction('paused', trackId.value, 'track_page', track.value.duration_seconds)
    player.pause()
    return
  }
  if (isCurrentTrack.value) {
    trackInteraction('resumed', trackId.value, 'track_page', track.value.duration_seconds)
    void player.resume()
    return
  }
  trackInteraction('started', trackId.value, 'track_page', track.value.duration_seconds)
  const playbackTrack = buildPlaybackTrack({
    album_title: track.value.album_title || null,
    artist_name: track.value.artist_name || 'نامشخص',
    audio_url: track.value.audio_url || undefined,
    cover_url: track.value.cover_url || null,
    duration_seconds: track.value.duration_seconds ?? null,
    id: trackId.value,
    title: track.value.title,
  })
  void player.playTrack(playbackTrack)
}

watch(
  [() => route.name, trackId],
  ([name, id]) => {
    if (name !== 'track.detail' || !id) return
    void loadTrack(id)
  },
  { immediate: true },
)
</script>

<style scoped>
.ambient-mask {
  mask-image: linear-gradient(180deg, #000 0%, #000 45%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 45%, transparent 100%);
}

.ambient-grain {
  background-image: repeating-radial-gradient(
    circle at 50% 50%,
    transparent 0,
    transparent 2px,
    rgba(255, 255, 255, 0.05) 2px,
    rgba(255, 255, 255, 0.05) 3px
  );
  background-size: 6px 6px;
}

.ambient-orb {
  animation: ambient-float 9s ease-in-out infinite;
  will-change: transform, opacity;
}

@keyframes ambient-float {
  0%,
  100% {
    opacity: 0.72;
    transform: translateX(-50%) scale(1);
  }
  50% {
    opacity: 1;
    transform: translateX(-50%) scale(1.08);
  }
}

.cover-breathe {
  animation: cover-breathe 5.5s ease-in-out infinite;
  will-change: transform;
}

@keyframes cover-breathe {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.022);
  }
}

.play-ring {
  animation: play-ring-pulse 2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  border: 2px solid transparent;
}

@keyframes play-ring-pulse {
  0% {
    opacity: 0.65;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(1.42);
  }
}

.track-reveal {
  animation: track-reveal 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--reveal-delay, 0ms);
}

@keyframes track-reveal {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.scrollbar-hidden {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hidden::-webkit-scrollbar {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .ambient-orb,
  .cover-breathe,
  .play-ring,
  .track-reveal {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>
