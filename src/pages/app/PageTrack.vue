<template>
  <div dir="rtl" class="relative min-h-full overflow-x-clip pb-6">
    <!-- Container-scoped ambient background derived from cover art -->
    <div
      class="ambient-mask pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden"
      aria-hidden="true"
    >
      <div
        class="ambient-layer absolute inset-0 transition-[background,opacity] duration-700 motion-reduce:transition-none"
        :style="ambientBg"
      />
      <div class="ambient-grain absolute inset-0 opacity-[0.025]" />
    </div>

    <div class="relative z-10 mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 md:pt-6 lg:px-8">
      <!-- Top navigation bar -->
      <div class="mb-5 flex items-center justify-between gap-3 sm:mb-7">
        <button
          type="button"
          class="border-border-subtle bg-surface-1/60 text-secondary hover:border-border-strong hover:bg-surface-2/80 hover:text-primary inline-flex min-h-[44px] items-center gap-2 rounded-full border ps-3 pe-4 text-sm font-semibold backdrop-blur-md transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
          @click="goBack"
        >
          <ArrowRight aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>بازگشت</span>
        </button>

        <RouterLink
          v-if="track && isAdmin"
          :to="{ name: 'admin.track.detail', params: { id: trackId } }"
          class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-4 text-xs font-bold text-amber-300 backdrop-blur-md transition-colors hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 motion-reduce:transition-none"
        >
          <Pencil aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
          <span>مدیریت آهنگ</span>
        </RouterLink>
      </div>

      <!-- Loading state -->
      <div v-if="loading" class="space-y-8" aria-busy="true" aria-label="در حال بارگذاری آهنگ">
        <div class="flex flex-col items-center gap-7 md:flex-row md:items-end md:gap-10">
          <SkeletonLoader
            variant="card"
            class="h-56 w-56 shrink-0 rounded-2xl sm:h-72 sm:w-72 sm:rounded-3xl md:h-80 md:w-80"
          />
          <div class="w-full flex-1 space-y-4">
            <SkeletonLoader variant="lines" :lines="1" class="mx-auto max-w-24 md:mx-0" />
            <SkeletonLoader variant="lines" :lines="2" class="mx-auto max-w-md md:mx-0" />
            <SkeletonLoader variant="lines" :lines="1" class="mx-auto max-w-xs md:mx-0" />
            <div class="flex flex-wrap justify-center gap-2.5 pt-3 md:justify-start">
              <SkeletonLoader variant="card" class="h-11 w-28 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-24 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-28 rounded-full" />
              <SkeletonLoader variant="card" class="h-11 w-24 rounded-full" />
            </div>
          </div>
        </div>
        <SkeletonLoader variant="card" class="h-24 w-full rounded-2xl" />
        <div class="space-y-2">
          <SkeletonLoader v-for="i in 5" :key="i" variant="track" />
        </div>
      </div>

      <!-- Error state -->
      <div
        v-else-if="error"
        class="glass-panel mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-3xl px-6 py-16 text-center sm:px-10"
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
            بازگشت به خانه
          </RouterLink>
        </div>
      </div>

      <!-- Track content -->
      <template v-else-if="track">
        <!-- ════════════════════════════════════════ -->
        <!-- HERO SECTION                           -->
        <!-- ════════════════════════════════════════ -->
        <section class="flex flex-col items-center gap-7 md:flex-row md:items-end md:gap-10">
          <!-- Cover art -->
          <div class="group shrink-0">
            <div
              class="bg-surface-2/80 relative h-56 w-56 overflow-hidden rounded-2xl ring-1 ring-white/10 transition-transform duration-500 sm:h-72 sm:w-72 sm:rounded-3xl md:h-80 md:w-80 motion-reduce:transition-none"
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
                <Disc3 aria-hidden="true" class="text-tertiary h-14 w-14" />
              </div>

              <!-- Playing indicator overlay (scoped to this track only) -->
              <div
                v-if="isThisTrackPlaying"
                class="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[1px]"
                aria-hidden="true"
              >
                <div class="flex items-end gap-1">
                  <span class="now-playing-bar h-5 w-1 rounded-full bg-white" />
                  <span
                    class="now-playing-bar h-9 w-1 rounded-full bg-white"
                    style="animation-delay: 0.15s"
                  />
                  <span
                    class="now-playing-bar h-6 w-1 rounded-full bg-white"
                    style="animation-delay: 0.3s"
                  />
                  <span
                    class="now-playing-bar h-4 w-1 rounded-full bg-white"
                    style="animation-delay: 0.45s"
                  />
                  <span
                    class="now-playing-bar h-7 w-1 rounded-full bg-white"
                    style="animation-delay: 0.2s"
                  />
                </div>
              </div>

              <!-- Inner sleeve highlight ring -->
              <div
                class="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/[0.06] ring-inset sm:rounded-3xl"
                aria-hidden="true"
              />
            </div>
          </div>

          <!-- Metadata & primary actions -->
          <div class="min-w-0 flex-1 text-center md:text-start">
            <!-- Eyebrow badges -->
            <div class="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span
                class="border-accent/25 bg-accent-subtle text-accent inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold"
              >
                آهنگ
              </span>
              <span
                v-if="track.explicit"
                class="border-border-strong bg-surface-2/80 text-primary inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold"
                title="محتوای صریح"
              >
                ویژه
              </span>
              <span
                v-if="isAdmin"
                class="inline-flex items-center rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-300"
              >
                مدیر
              </span>
            </div>

            <!-- Track title -->
            <h1
              class="text-primary mt-3 text-2xl leading-tight font-black tracking-tight sm:mt-4 sm:text-4xl lg:text-5xl"
            >
              <bdi>{{ track.title }}</bdi>
            </h1>

            <!-- Artists & album line -->
            <div
              class="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-sm sm:mt-4 md:justify-start"
            >
              <template v-if="trackArtists.length > 0">
                <template v-for="(artist, index) in trackArtists" :key="String(artist.key)">
                  <RouterLink
                    v-if="artist.artistId"
                    :to="`/artist/${artist.artistId}`"
                    class="text-primary decoration-border-strong hover:text-accent hover:decoration-accent font-bold underline underline-offset-4 transition-colors motion-reduce:transition-none"
                  >
                    <bdi>{{ artist.name }}</bdi>
                  </RouterLink>
                  <span v-else class="text-primary font-bold">
                    <bdi>{{ artist.name }}</bdi>
                  </span>
                  <span
                    v-if="artist.isFeatured"
                    class="border-accent/20 bg-accent-muted text-accent rounded-full border px-2 py-0.5 text-[10px] font-semibold"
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
                  class="text-secondary hover:text-primary transition-colors motion-reduce:transition-none"
                >
                  <bdi>{{ track.album_title }}</bdi>
                </RouterLink>
                <span v-else class="text-secondary">
                  <bdi>{{ track.album_title }}</bdi>
                </span>
              </template>
            </div>

            <!-- Genre pills -->
            <div
              v-if="translatedGenres.length > 0"
              class="mt-4 flex flex-wrap items-center justify-center gap-1.5 md:justify-start"
            >
              <span
                v-for="genre in translatedGenres"
                :key="genre.key"
                class="border-border-subtle bg-surface-2/60 text-secondary hover:border-accent/30 hover:text-primary rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition-colors motion-reduce:transition-none"
              >
                {{ genre.label }}
              </span>
            </div>

            <!-- Quick numeric meta -->
            <div
              class="text-tertiary mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs md:justify-start"
            >
              <span v-if="track.play_count > 0" class="inline-flex items-center gap-1 tabular-nums">
                <Play aria-hidden="true" class="h-3 w-3" />
                {{ formatCompactCount(track.play_count) }} پخش
              </span>
              <span
                v-if="track.play_count > 0 && displayDuration > 0"
                class="text-tertiary/60"
                aria-hidden="true"
              >
                ·
              </span>
              <span v-if="displayDuration > 0" class="inline-flex items-center gap-1 tabular-nums">
                <Clock aria-hidden="true" class="h-3 w-3" />
                {{ formatTimePersian(displayDuration) }}
              </span>
            </div>

            <!-- Action buttons -->
            <div
              class="mt-6 flex flex-wrap items-center justify-center gap-2.5 md:justify-start"
            >
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover shadow-elevated inline-flex min-h-[44px] items-center gap-2 rounded-full px-7 text-sm font-bold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none motion-reduce:transition-none"
                @click="togglePlay"
              >
                <component :is="isThisTrackPlaying ? Pause : Play" aria-hidden="true" class="h-4 w-4 fill-current" />
                <span>{{ isThisTrackPlaying ? 'توقف' : 'پخش' }}</span>
              </button>

              <!-- Compact previous / next transport -->
              <div
                dir="ltr"
                class="border-border-subtle bg-surface-1/70 inline-flex items-center rounded-full border p-0.5 backdrop-blur-md"
              >
                <button
                  type="button"
                  aria-label="آهنگ قبلی"
                  title="آهنگ قبلی"
                  class="text-secondary hover:bg-surface-2 hover:text-primary flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                  @click="player.playPrevious"
                >
                  <SkipBack aria-hidden="true" class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="آهنگ بعدی"
                  title="آهنگ بعدی"
                  class="text-secondary hover:bg-surface-2 hover:text-primary flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                  @click="player.playNext"
                >
                  <SkipForward aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                :aria-pressed="isLiked"
                :disabled="likeLoading"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 motion-reduce:transition-none"
                :class="
                  isLiked
                    ? 'border-accent/35 bg-accent-subtle text-accent'
                    : 'border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary'
                "
                @click="toggleLike"
              >
                <Heart
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0"
                  :class="isLiked ? 'fill-current' : ''"
                />
                <span>{{ isLiked ? 'پسندیده شد' : 'پسندیدن' }}</span>
              </button>

              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                @click="showAddToPlaylist = true"
              >
                <Plus aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>افزودن به پلی‌لیست</span>
              </button>

              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:border-accent/40 hover:bg-accent-muted hover:text-accent inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                @click="handleStartRadio"
              >
                <Radio aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>شروع رادیو</span>
              </button>

              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                @click="shareTrack"
              >
                <Share2 aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>اشتراک‌گذاری</span>
              </button>

              <button
                type="button"
                :disabled="downloadProgress?.status === 'downloading'"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                :class="
                  isTrackDownloaded
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary'
                "
                @click="toggleOfflineDownload"
              >
                <CheckCircle2 v-if="isTrackDownloaded" aria-hidden="true" class="h-4 w-4 shrink-0" />
                <Download v-else aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span v-if="downloadProgress?.status === 'downloading'">
                  در حال دانلود ({{ downloadProgress.progress }}٪)
                </span>
                <span v-else-if="isTrackDownloaded">آماده پخش آفلاین</span>
                <span v-else>دانلود آفلاین</span>
              </button>

              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-primary inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                @click="goToCreateEdit"
              >
                <VideoIcon aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>ساخت ویدیو</span>
              </button>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- PLAYBACK PROGRESS & QUEUE STRIP        -->
        <!-- ════════════════════════════════════════ -->
        <section class="glass-panel mt-7 rounded-2xl p-4 sm:mt-8 sm:rounded-3xl sm:px-6 sm:py-4">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <!-- Range slider (reuses global RTL-aware .player-range from main.css) -->
            <div class="flex flex-1 items-center gap-3">
              <span class="text-tertiary min-w-10 text-start text-xs font-medium tabular-nums">
                {{ formatTimePersian(displayCurrentTime) }}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="0.1"
                :disabled="!isCurrentTrack"
                aria-label="جستجو در زمان پخش"
                :title="isCurrentTrack ? 'جستجو در زمان پخش' : 'برای جابه‌جایی زمان، ابتدا این آهنگ را پخش کنید'"
                class="player-range flex-1"
                :style="{ '--range-progress': `${displayProgressPercent}%` }"
                :value="displayProgressPercent"
                @input="onSeek"
              />
              <span class="text-tertiary min-w-10 text-end text-xs font-medium tabular-nums">
                {{ formatTimePersian(displayDuration) }}
              </span>
            </div>

            <!-- Secondary playback toggles -->
            <div class="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end">
              <button
                type="button"
                :aria-pressed="isShuffleEnabled"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                :class="
                  isShuffleEnabled
                    ? 'bg-accent-subtle text-accent'
                    : 'text-secondary hover:bg-surface-2/80 hover:text-primary'
                "
                @click="player.toggleShuffle"
              >
                <Shuffle aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>تصادفی</span>
              </button>

              <button
                type="button"
                :aria-label="repeatLabel"
                :title="repeatLabel"
                class="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                :class="
                  repeatMode !== 'off'
                    ? 'bg-accent-subtle text-accent'
                    : 'text-secondary hover:bg-surface-2/80 hover:text-primary'
                "
                @click="player.toggleRepeat"
              >
                <component
                  :is="repeatMode === 'one' ? Repeat1 : Repeat"
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0"
                />
                <span>{{ repeatShortLabel }}</span>
              </button>

              <button
                type="button"
                class="text-secondary hover:bg-surface-2/80 hover:text-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                @click="showQueue = true"
              >
                <List aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>صف پخش</span>
              </button>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- WAVEFORM VISUALIZER                    -->
        <!-- ════════════════════════════════════════ -->
        <section class="mt-8 sm:mt-10" aria-label="نمایش موج صدا">
          <div
            class="glass-panel group relative h-24 overflow-hidden rounded-2xl sm:h-28 sm:rounded-3xl"
          >
            <div
              class="flex h-full items-end justify-center gap-[2px] px-3 pb-3 sm:gap-[3px] sm:px-6"
              aria-hidden="true"
            >
              <div
                v-for="barIndex in barHeights.length"
                :key="barIndex"
                class="visualizer-bar w-[2px] rounded-t-full sm:w-[3px]"
                :class="isThisTrackPlaying ? 'visualizer-bar--active bg-accent/65' : 'bg-white/10'"
                :style="{
                  animationDelay: isThisTrackPlaying ? `${(barIndex % 16) * 0.06}s` : '0s',
                  height: isThisTrackPlaying ? `${getBarHeight(barIndex - 1)}%` : `${Math.max(10, getBarHeight(barIndex - 1) * 0.32)}%`,
                }"
              />
            </div>

            <button
              type="button"
              :aria-label="isThisTrackPlaying ? 'توقف پخش آهنگ' : 'پخش آهنگ'"
              class="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity duration-200 hover:bg-black/20 hover:opacity-100 focus-visible:bg-black/20 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
              @click="togglePlay"
            >
              <span
                class="bg-accent text-accent-text shadow-elevated flex h-12 w-12 items-center justify-center rounded-full"
              >
                <component
                  :is="isThisTrackPlaying ? Pause : Play"
                  aria-hidden="true"
                  class="h-5 w-5 fill-current"
                />
              </span>
            </button>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- MUSIC VIDEOS SECTION                   -->
        <!-- ════════════════════════════════════════ -->
        <section v-if="trackVideos.length > 0" class="mt-12 sm:mt-14">
          <div class="mb-5 flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <span class="bg-accent h-5 w-1 rounded-full" aria-hidden="true" />
              <h2 class="text-primary text-lg font-extrabold sm:text-xl">موزیک ویدیوها</h2>
            </div>
            <RouterLink
              to="/videos"
              class="text-accent hover:text-accent-hover inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 text-xs font-bold transition-colors sm:text-sm motion-reduce:transition-none"
            >
              <span>مشاهده همه</span>
              <ChevronLeft aria-hidden="true" class="h-4 w-4" />
            </RouterLink>
          </div>

          <div
            class="scrollbar-hidden flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:snap-none sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pb-0 md:grid-cols-4 lg:grid-cols-5"
          >
            <RouterLink
              v-for="video in trackVideos"
              :key="String(video.id)"
              :to="`/music-video/${video.id}`"
              class="glass-panel hover-lift group w-[48vw] max-w-[200px] shrink-0 snap-start overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-auto sm:max-w-none sm:shrink motion-reduce:transform-none motion-reduce:transition-none"
            >
              <div class="bg-surface-2/80 relative aspect-9/16 w-full overflow-hidden">
                <img
                  v-if="video.thumbnail_url || video.thumbnail_path || video.track_cover_url"
                  :src="
                    (video.thumbnail_url || video.thumbnail_path || video.track_cover_url) ??
                    undefined
                  "
                  :alt="video.title"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
                  @error="onVideoImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <VideoIcon aria-hidden="true" class="text-tertiary h-8 w-8" />
                </div>

                <div
                  class="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent"
                  aria-hidden="true"
                />

                <span
                  class="absolute top-2.5 inset-e-2.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md"
                  :class="
                    video.type === 'official_mv'
                      ? 'border-accent/35 bg-accent/20 text-accent'
                      : 'border-sky-400/30 bg-sky-500/20 text-sky-300'
                  "
                >
                  {{ video.type === 'official_mv' ? 'رسمی' : 'ادیت' }}
                </span>

                <div class="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 text-[11px] font-medium text-white/85 tabular-nums">
                    <span class="inline-flex items-center gap-1">
                      <Eye aria-hidden="true" class="h-3 w-3" />
                      {{ formatCompactCount(video.view_count) }}
                    </span>
                    <span class="inline-flex items-center gap-1">
                      <Heart aria-hidden="true" class="h-3 w-3" />
                      {{ formatCompactCount(video.like_count) }}
                    </span>
                  </div>
                  <span
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
                    aria-hidden="true"
                  >
                    <Play class="h-3.5 w-3.5 fill-current" />
                  </span>
                </div>
              </div>
              <div class="p-3">
                <p class="text-primary truncate text-xs font-bold sm:text-sm">
                  <bdi>{{ video.title }}</bdi>
                </p>
                <p v-if="video.uploader" class="text-tertiary mt-0.5 truncate text-[11px]">
                  <bdi>{{ video.uploader.username }}</bdi>
                </p>
              </div>
            </RouterLink>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- LYRICS SECTION                         -->
        <!-- ════════════════════════════════════════ -->
        <section class="mt-12 sm:mt-14">
          <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="bg-accent h-5 w-1 rounded-full" aria-hidden="true" />
              <h2 class="text-primary text-lg font-extrabold sm:text-xl">متن آهنگ</h2>
            </div>

            <button
              v-if="lyrics?.content"
              type="button"
              :aria-pressed="karaokeActive"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-accent sm:text-sm motion-reduce:transition-none"
              :class="
                karaokeActive
                  ? 'border-accent/35 bg-accent-subtle text-accent'
                  : 'border-border-subtle bg-surface-1/70 text-secondary hover:border-border-strong hover:text-primary'
              "
              @click="karaokeActive = !karaokeActive"
            >
              <Mic aria-hidden="true" class="h-4 w-4 shrink-0" />
              <span>حالت کارائوکه</span>
            </button>
          </div>

          <div
            v-if="karaokeActive && lyrics?.content"
            class="glass-panel h-[380px] overflow-hidden rounded-2xl sm:h-[420px] sm:rounded-3xl"
          >
            <KaraokeLyrics
              :content="lyrics.content"
              :current-time="isCurrentTrack ? player.currentTime.value : 0"
              :karaoke="true"
              :language="lyrics.language || 'fa'"
              :loading="lyricsLoading"
              :type="lyrics.type || 'plain'"
              @seek="onLyricsSeek"
            />
          </div>
          <div v-else class="glass-panel rounded-2xl p-5 sm:rounded-3xl sm:p-7">
            <LyricsDisplay :error="false" :loading="lyricsLoading" :lyrics="lyrics" />
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- CREDITS & DETAILS SECTION              -->
        <!-- ════════════════════════════════════════ -->
        <section v-if="hasCreditsOrDetails" class="mt-12 sm:mt-14">
          <div class="mb-5 flex items-center gap-3">
            <span class="bg-accent h-5 w-1 rounded-full" aria-hidden="true" />
            <h2 class="text-primary text-lg font-extrabold sm:text-xl">عوامل و جزئیات</h2>
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <!-- Track artists -->
            <div
              v-for="artist in trackArtists"
              :key="artist.key"
              class="glass-panel hover-lift group flex items-center gap-3.5 rounded-2xl p-4 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <div
                class="bg-accent-subtle text-accent ring-accent/20 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black ring-1"
                aria-hidden="true"
              >
                {{ getInitial(artist.name) }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <RouterLink
                    v-if="artist.artistId"
                    :to="`/artist/${artist.artistId}`"
                    class="text-primary group-hover:text-accent block truncate text-sm font-bold transition-colors motion-reduce:transition-none"
                  >
                    <bdi>{{ artist.name }}</bdi>
                  </RouterLink>
                  <p v-else class="text-primary truncate text-sm font-bold">
                    <bdi>{{ artist.name }}</bdi>
                  </p>
                  <span
                    v-if="artist.isFeatured"
                    class="bg-accent-muted text-accent shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  >
                    همراه
                  </span>
                </div>
                <p class="text-tertiary mt-0.5 text-xs">{{ artist.roleLabel }}</p>
              </div>
            </div>

            <!-- Extra track details card -->
            <div class="glass-panel flex flex-col justify-center gap-2 rounded-2xl p-4">
              <div v-if="track.album_title" class="flex items-center justify-between gap-3 text-xs">
                <span class="text-tertiary shrink-0">آلبوم</span>
                <RouterLink
                  v-if="track.album_id"
                  :to="`/album/${track.album_id}`"
                  class="text-primary hover:text-accent truncate font-semibold transition-colors"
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
        <!-- SIMILAR TRACKS                         -->
        <!-- ════════════════════════════════════════ -->
        <section v-if="similarTracks.length > 0" class="mt-12 sm:mt-14" aria-live="polite">
          <div class="mb-5 flex items-center gap-3">
            <span class="bg-accent h-5 w-1 rounded-full" aria-hidden="true" />
            <h2 class="text-primary text-lg font-extrabold sm:text-xl">آهنگ‌های مشابه</h2>
          </div>

          <div class="glass-panel rounded-2xl p-2 sm:rounded-3xl sm:p-3">
            <ul class="space-y-1">
              <li
                v-for="(similar, index) in similarTracks"
                :key="similar.id"
                class="group grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-white/[0.045] sm:gap-4 sm:px-3 motion-reduce:transition-none"
              >
                <button
                  type="button"
                  :aria-label="`پخش ${similar.title}`"
                  class="bg-surface-2 relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-white transition-transform duration-150 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transform-none motion-reduce:transition-none"
                  :class="isCurrentSimilarTrack(similar) ? 'ring-accent/60 ring-2' : ''"
                  @click="playSimilar(index)"
                >
                  <img
                    v-if="similar.cover_url"
                    :src="similar.cover_url"
                    :alt="similar.title"
                    loading="lazy"
                    class="absolute inset-0 h-full w-full object-cover opacity-75 transition-opacity group-hover:opacity-40 motion-reduce:transition-none"
                    @error="onImgError"
                  />
                  <span
                    class="relative z-10 flex h-full w-full items-center justify-center transition-colors"
                    :class="
                      isCurrentSimilarTrack(similar)
                        ? 'bg-accent/80 text-accent-text'
                        : 'bg-black/25 group-hover:bg-black/40'
                    "
                  >
                    <template v-if="isCurrentSimilarTrack(similar) && player.isPlaying.value">
                      <span class="flex h-4 items-end gap-0.5" aria-hidden="true">
                        <span class="similar-eq-bar h-2" />
                        <span class="similar-eq-bar animation-delay-150 h-4" />
                        <span class="similar-eq-bar animation-delay-300 h-3" />
                      </span>
                    </template>
                    <Play v-else aria-hidden="true" class="h-4 w-4 fill-current" />
                  </span>
                </button>

                <div class="min-w-0">
                  <RouterLink
                    :to="`/track/${similar.id}`"
                    class="block truncate text-sm font-bold transition-colors hover:underline motion-reduce:transition-none"
                    :class="isCurrentSimilarTrack(similar) ? 'text-accent' : 'text-primary'"
                  >
                    <bdi>{{ similar.title }}</bdi>
                  </RouterLink>
                  <p v-if="similar.artist_name" class="text-secondary mt-0.5 truncate text-xs">
                    <bdi>{{ similar.artist_name }}</bdi>
                  </p>
                </div>

                <span v-if="similar.duration_seconds && similar.duration_seconds > 0" class="text-tertiary ps-2 text-xs font-medium tabular-nums">
                  {{ formatTimePersian(similar.duration_seconds) }}
                </span>
              </li>
            </ul>
          </div>
        </section>
      </template>
    </div>

    <!-- Queue Panel -->
    <QueuePanel v-model:visible="showQueue" />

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
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Disc3,
  Download,
  Eye,
  Heart,
  List,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  RotateCcw,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Video as VideoIcon,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Track } from '@/services/api/catalog/tracks'
import type { Lyrics } from '@/services/api/lyrics'
import type { RecommendationTrack } from '@/services/api/recommendation'
import type { VideoItem } from '@/services/api/video/types'

import { SkeletonLoader } from '@/components/common'
import { AddToPlaylistDialog, KaraokeLyrics, LyricsDisplay, QueuePanel } from '@/components/music'
import { usePlayer, useTrackLike } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useOfflineDownloads } from '@/composables/useOfflineDownloads'
import { buildPlaybackTrack, mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useVideoApi } from '@/services/api/video'
import { useUserAuthStore } from '@/stores'
import { translateGenreName } from '@/utils/genre'
import { onImgError } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'
import { applySeoMeta, buildBreadcrumbSchema, buildMusicRecordingSchema } from '@/utils/seo'

interface NormalizedArtist {
  artistId: null | string
  isFeatured: boolean
  key: string
  name: string
  roleLabel: string
}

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
const router = useRouter()
const toast = useToast()

const tracksApi = useTracksApi()
const lyricsApi = useLyricsApi()
const recsApi = useRecommendationsApi()
const videoApi = useVideoApi()
const player = usePlayer()
const authStore = useUserAuthStore()
useSocialShare()

const openRadio = inject<((trackId: string, seedLabel?: string) => void) | null>('openRadio', null)

const trackId = computed(() => String(route.params.id ?? ''))
const likeTrackId = computed<string | undefined>(() => trackId.value || undefined)

const { liked: isLiked, loading: likeLoading, toggleLike } = useTrackLike(likeTrackId)

const track = ref<null | Track>(null)
const lyrics = ref<Lyrics | null>(null)
const similarTracks = ref<RecommendationTrack[]>([])
const trackVideos = ref<VideoItem[]>([])

const loading = ref(true)
const lyricsLoading = ref(false)
const error = ref(false)
const showQueue = ref(false)
const showAddToPlaylist = ref(false)
const karaokeActive = ref(false)

const isAdmin = computed(() => authStore.isAdmin)

// ── Playback state scoped to this track ──
const isCurrentTrack = computed(
  () => Boolean(trackId.value) && player.currentTrack.value?.id === trackId.value,
)
const isThisTrackPlaying = computed(() => isCurrentTrack.value && player.isPlaying.value)
const isShuffleEnabled = computed(() => Boolean(player.shuffleMode.value))
const repeatMode = computed(() => player.repeatMode.value)

const displayCurrentTime = computed(() =>
  isCurrentTrack.value ? player.currentTime.value : 0,
)
const displayDuration = computed(() => {
  if (isCurrentTrack.value && player.duration.value > 0) return player.duration.value
  return track.value?.duration_seconds ?? 0
})
const displayProgressPercent = computed(() => {
  if (!isCurrentTrack.value) return 0
  return Math.min(100, Math.max(0, Number(player.progressPercent.value || 0)))
})

const repeatShortLabel = computed(() => {
  if (repeatMode.value === 'one') return `تکرار ${toPersianDigits(1)}`
  if (repeatMode.value === 'all') return 'تکرار همه'
  return 'تکرار'
})

const repeatLabel = computed(() => {
  if (repeatMode.value === 'one') return 'تکرار یک آهنگ فعال است'
  if (repeatMode.value === 'all') return 'تکرار همه آهنگ‌ها فعال است'
  return 'تکرار خاموش است'
})

// ── Normalized artists & genres ──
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

const hasCreditsOrDetails = computed(
  () =>
    trackArtists.value.length > 0 ||
    Boolean(track.value?.album_title) ||
    displayDuration.value > 0 ||
    (track.value?.play_count ?? 0) > 0 ||
    translatedGenres.value.length > 0,
)

// ── Ambient color extraction ──
const coverUrl = computed(() => track.value?.cover_url || null)
const { palette } = useAlbumColors(coverUrl)
const accentColor = computed(() => palette.value.vibrant || 'var(--accent)')

const ambientBg = computed(() => {
  if (!coverUrl.value) {
    return {
      background:
        'radial-gradient(ellipse 75% 60% at 50% 0%, color-mix(in srgb, var(--accent) 12%, transparent) 0%, transparent 72%)',
    }
  }
  const color = accentColor.value
  return {
    background: `
      radial-gradient(ellipse 75% 60% at 50% -6%, color-mix(in srgb, ${color} 22%, transparent) 0%, transparent 70%),
      radial-gradient(ellipse 45% 40% at 85% 18%, color-mix(in srgb, ${color} 12%, transparent) 0%, transparent 65%)
    `,
  }
})

const coverGlowStyle = computed(() => {
  if (!coverUrl.value) return {}
  const color = accentColor.value
  return {
    boxShadow: `0 20px 60px color-mix(in srgb, ${color} 28%, transparent), 0 8px 24px rgba(0, 0, 0, 0.52)`,
  }
})

// ── Data fetching with stale-request guard ──
let activeFetchGen = 0

async function loadTrack(id: string) {
  const gen = ++activeFetchGen
  loading.value = true
  lyricsLoading.value = true
  error.value = false
  karaokeActive.value = false
  track.value = null
  lyrics.value = null
  similarTracks.value = []
  trackVideos.value = []

  try {
    const trackData = await tracksApi.getTrack(id)
    if (gen !== activeFetchGen) return
    if (!trackData) {
      error.value = true
      lyricsLoading.value = false
      return
    }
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

  void recsApi
    .getSimilar(id, { limit: 8 })
    .then((res) => {
      if (gen === activeFetchGen && res?.items) {
        similarTracks.value = res.items.slice(0, 8)
      }
    })
    .catch(() => {
      if (gen === activeFetchGen) similarTracks.value = []
    })

  void videoApi
    .getTrackVideos(id)
    .then((res) => {
      if (gen === activeFetchGen) {
        trackVideos.value = (res?.items || []).slice(0, 10)
      }
    })
    .catch(() => {
      if (gen === activeFetchGen) trackVideos.value = []
    })
}

function retryLoad() {
  if (trackId.value) void loadTrack(trackId.value)
}

watch(
  [() => route.name, trackId],
  ([name, id]) => {
    if (name !== 'track.detail' || !id) return
    void loadTrack(id)
  },
  { immediate: true },
)

// ── Helpers & formatters ──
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

// ── Navigation ──
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    void router.push('/')
  }
}

function goToCreateEdit() {
  void router.push({ name: 'app.create-edit', query: { trackId: trackId.value } })
}

// ── Radio ──
function handleStartRadio() {
  if (!track.value) return
  openRadio?.(String(track.value.id), track.value.title)
}

function isCurrentSimilarTrack(item: RecommendationTrack): boolean {
  return player.currentTrack.value?.id === String(item.id)
}

function onLyricsSeek(seconds: number) {
  if (!isCurrentTrack.value) {
    togglePlay()
  }
  player.seek(seconds)
}

function onSeek(event: Event) {
  if (!isCurrentTrack.value) return
  const target = event.target as HTMLInputElement
  player.seekPercent(Number(target.value))
}

function onVideoImgError(event: Event) {
  const img = event.target as HTMLImageElement | null
  if (img) img.style.display = 'none'
}

function playSimilar(index: number) {
  const queue = mapToPlaybackTracks(
    similarTracks.value.map((item) => ({
      ...item,
      audio_url: item.audio_url || undefined,
    })),
  ).map((track, i) => {
    const rawUrl = similarTracks.value[i]?.audio_url
    const hasResolvedStream =
      typeof rawUrl === 'string' &&
      (rawUrl.includes('/stream') || rawUrl.includes('/public/media/audio/'))
    return hasResolvedStream ? track : { ...track, streamUrl: '' }
  })
  void player.setQueueAndPlay(queue, index)
}

const { downloadTrack, getProgress, isDownloaded, removeDownload } = useOfflineDownloads()
const isTrackDownloaded = computed(() => isDownloaded(trackId.value))
const downloadProgress = computed(() => getProgress(trackId.value))

// ── Share via MUSE Share Studio ──
async function shareTrack() {
  if (!track.value) return
  const { openShareStudio } = useSocialShare()
  const lyricLines = (lyrics.value?.content || '')
    .split('\n')
    .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim())
    .filter(Boolean)
    .slice(0, 3)
  openShareStudio({
    artistName: track.value.artist_name,
    coverUrl: track.value.cover_url,
    id: trackId.value,
    lyricLines,
    title: track.value.title,
    type: 'track',
  })
}

async function toggleOfflineDownload() {
  if (!track.value) return
  if (isTrackDownloaded.value) {
    await removeDownload(trackId.value)
    toast.add({
      detail: 'فایل آفلاین از حافظه دستگاه حذف شد.',
      life: 2500,
      severity: 'info',
      summary: 'حذف دانلود',
    })
    return
  }
  const pb = buildPlaybackTrack(track.value)
  try {
    await downloadTrack({
      albumTitle: pb.albumTitle,
      artistName: pb.artistName,
      coverUrl: pb.coverUrl,
      durationSeconds: pb.durationSeconds,
      id: pb.id,
      streamUrl: pb.streamUrl,
      title: pb.title,
    })
    toast.add({
      detail: `«${track.value.title}» برای پخش آفلاین ذخیره شد.`,
      life: 2800,
      severity: 'success',
      summary: 'دانلود کامل شد',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطا در دانلود آهنگ',
      life: 3200,
      severity: 'error',
      summary: 'خطای دانلود',
    })
  }
}

// ── Playback actions ──
function togglePlay() {
  if (!track.value) return
  if (isThisTrackPlaying.value) {
    player.pause()
    return
  }
  if (isCurrentTrack.value) {
    void player.resume()
    return
  }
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

// ── Deterministic symmetrical waveform heights ──
const barHeights = Array.from({ length: 64 }, (_, i) => {
  const center = 31.5
  const distance = Math.abs(i - center) / center
  const envelope = Math.cos(distance * Math.PI * 0.48)
  const ripple = Math.sin(i * 0.85) * 14 + Math.cos(i * 1.9) * 8
  return Math.max(16, Math.min(92, Math.round(28 + envelope * 44 + ripple)))
})

function getBarHeight(index: number): number {
  return barHeights[index] ?? 28
}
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

/* ── Now Playing bars (cover overlay) ── */
.now-playing-bar {
  animation: now-playing 1s ease-in-out infinite alternate;
  transform-origin: bottom;
}

@keyframes now-playing {
  0% {
    opacity: 0.55;
    transform: scaleY(0.32);
  }
  100% {
    opacity: 1;
    transform: scaleY(1);
  }
}

/* ── Waveform visualizer bars ── */
.visualizer-bar {
  transition: height 280ms var(--ease-out-expo, ease-out);
}

.visualizer-bar--active {
  animation: viz-pulse 1.15s ease-in-out infinite alternate;
  transform-origin: bottom;
}

@keyframes viz-pulse {
  0% {
    opacity: 0.35;
    transform: scaleY(0.42);
  }
  100% {
    opacity: 0.9;
    transform: scaleY(1);
  }
}

/* ── Similar tracks equalizer bars ── */
.similar-eq-bar {
  animation: similar-equalizer 850ms ease-in-out infinite alternate;
  background: currentColor;
  border-radius: 999px;
  transform-origin: bottom;
  width: 3px;
}

.animation-delay-150 {
  animation-delay: 150ms;
}

.animation-delay-300 {
  animation-delay: 300ms;
}

@keyframes similar-equalizer {
  from {
    opacity: 0.6;
    transform: scaleY(0.45);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

/* ── Horizontal scroll carousel (mobile) ── */
.scrollbar-hidden {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hidden::-webkit-scrollbar {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .now-playing-bar,
  .visualizer-bar--active,
  .similar-eq-bar {
    animation: none !important;
  }

  .visualizer-bar {
    transition: none !important;
  }
}
</style>
