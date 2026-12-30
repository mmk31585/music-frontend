<template>
  <Teleport to="body">
    <Transition name="fullscreen">
      <div
        v-if="isOpen"
        ref="rootEl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label="پخش‌کننده تمام‌صفحه"
        tabindex="-1"
        class="fullscreen-root fixed inset-0 z-9999 flex h-dvh flex-col overflow-hidden focus:outline-none"
        :style="dynamicBg"
      >
        <!-- Background blur layer -->
        <div class="pointer-events-none absolute -inset-5 z-0 scale-110" aria-hidden="true">
          <img
            v-if="coverUrl && !coverFailed"
            :src="coverUrl"
            alt=""
            class="h-full w-full object-cover opacity-40 transition-opacity duration-300 md:opacity-50"
            style="filter: blur(100px) saturate(2)"
            @error="coverFailed = true"
          />
        </div>
        <div
          class="pointer-events-none absolute inset-0 z-1 bg-linear-to-b from-black/70 via-black/30 to-black/90"
          aria-hidden="true"
        />

        <!-- ── Mobile Top Header (<md) ── -->
        <MobilePlayerHeader
          class="md:hidden"
          :subtitle="headerLabel"
          :title="mobileTab === 'lyrics' ? currentTrack?.title : undefined"
          :show-back-to-artwork="mobileTab === 'lyrics'"
          :can-add-to-playlist="Boolean(currentTrack)"
          @close="close"
          @back-to-artwork="mobileTab = 'now-playing'"
          @add-to-playlist="showAddToPlaylist = true"
          @open-menu="showMobileActions = true"
        />

        <!-- ── Desktop Top bar (md+) ── -->
        <div
          class="relative z-10 hidden shrink-0 items-center justify-between px-8 pt-5 md:flex"
          style="padding-top: max(1.25rem, env(safe-area-inset-top))"
        >
          <button
            type="button"
            class="flex h-11 w-11 items-center justify-center rounded-full text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none md:h-10 md:w-10"
            aria-label="بستن پخش‌کننده"
            title="بستن"
            @click="close"
          >
            <ChevronDown aria-hidden="true" class="h-5 w-5" />
          </button>

          <p class="text-xs font-semibold tracking-wide text-white/60">
            {{ headerLabel }}
          </p>

          <div class="flex items-center gap-1">

            <!-- Pop out to Picture-in-Picture -->
            <button
              type="button"
              class="hidden h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none md:flex"
              :class="
                isPiPActive
                  ? 'bg-white/15 text-white'
                  : 'text-white/60 hover:bg-white/10 hover:text-white'
              "
              aria-label="پخش‌کننده شناور"
              :aria-pressed="isPiPActive"
              title="پخش‌کننده شناور"
              @click="togglePiP"
            >
              <ExternalLink aria-hidden="true" class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- ── Desktop: stable side-by-side when panel open, centered when closed (md+) ── -->
        <div class="relative z-10 hidden min-h-0 flex-1 px-8 pb-6 md:flex">
          <div
            dir="ltr"
            class="mx-auto flex h-full min-h-0 w-full flex-row items-stretch justify-center transition-[max-width,gap] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
            :class="showDesktopPanel ? 'max-w-6xl gap-10 lg:gap-16' : 'max-w-md'"
          >
            <!-- Cover + info + controls -->
            <div
              key="cover-controls"
              class="flex shrink-0 flex-col items-center justify-center gap-5 pb-6 transition-[width,max-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              :class="showDesktopPanel ? 'w-88 lg:w-[400px]' : 'w-full max-w-lg'"
            >
              <!-- Album art -->
              <div class="relative">
                <div
                  class="aspect-square overflow-hidden rounded-3xl border border-white/10 shadow-2xl transition-transform duration-700"
                  :class="[
                    isPlaying ? 'cover-breathe scale-100' : 'scale-95 opacity-85',
                    showDesktopPanel ? 'w-64 lg:w-88 xl:w-96' : 'w-72 sm:w-80 lg:w-[400px] xl:w-[440px]',
                  ]"
                  :style="isPlaying ? { boxShadow: `0 20px 64px color-mix(in srgb, ${progressColor} 30%, transparent)` } : undefined"
                >
                  <img
                    v-if="coverUrl && !coverFailed"
                    :src="coverUrl"
                    :alt="currentTrack?.title || 'کاور آهنگ'"
                    class="h-full w-full object-cover"
                    @error="coverFailed = true"
                  />
                  <div
                    v-else
                    class="from-accent/25 via-accent/10 flex h-full w-full items-center justify-center bg-linear-to-br to-white/5"
                  >
                    <Music aria-hidden="true" class="h-16 w-16 text-white/40" />
                  </div>
                </div>
                <div
                  v-if="isPlaying"
                  class="pointer-events-none absolute -inset-0.5 animate-pulse rounded-3xl border-2"
                  :style="{ borderColor: `color-mix(in srgb, ${progressColor} 28%, transparent)` }"
                  aria-hidden="true"
                />
              </div>

              <!-- Track info -->
              <div class="w-full max-w-sm text-center">
                <h2
                  class="mx-auto line-clamp-2 max-w-sm leading-snug font-bold tracking-tight text-white"
                  :class="[
                    isPersianText(currentTrack?.title) ? 'fs-font-fa' : 'fs-font-latin',
                    desktopTitleSizeClass,
                  ]"
                >
                  <bdi>{{ currentTrack?.title || 'آهنگی در حال پخش نیست' }}</bdi>
                </h2>
                <button
                  v-if="currentArtistId"
                  type="button"
                  class="mx-auto mt-1.5 block max-w-72 truncate rounded text-sm font-medium text-white/80 transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none lg:text-base"
                  :class="isPersianText(currentTrack?.artistName) ? 'fs-font-fa' : 'fs-font-latin'"
                  @click="goToArtist"
                >
                  <bdi>{{ currentTrack?.artistName }}</bdi>
                </button>
                <p
                  v-else
                  class="mx-auto mt-1.5 max-w-72 truncate text-sm font-medium text-white/80 lg:text-base"
                  :class="isPersianText(currentTrack?.artistName) ? 'fs-font-fa' : 'fs-font-latin'"
                >
                  <bdi>{{ currentTrack?.artistName || 'هنرمند ناشناس' }}</bdi>
                </p>
              </div>

              <!-- Progress bar (LTR for universal audio timeline & scrubbing) -->
              <div dir="ltr" class="w-full max-w-sm">
                <div
                  ref="progressRef"
                  role="slider"
                  tabindex="0"
                  class="group relative flex h-8 cursor-pointer items-center focus-visible:outline-none"
                  aria-label="جستجو در زمان پخش"
                  :aria-valuemin="0"
                  :aria-valuemax="duration"
                  :aria-valuenow="currentTime"
                  :aria-valuetext="`${formatTime(currentTime)} از ${formatTime(duration)}`"
                  @mousedown="startDrag"
                  @keydown.arrow-left.prevent="seekTo(currentTime - 5)"
                  @keydown.arrow-right.prevent="seekTo(currentTime + 5)"
                  @keydown.home.prevent="seekTo(0)"
                  @keydown.end.prevent="seekTo(duration)"
                  @mousemove="onSeekHover"
                  @mouseleave="seekHoverTime = null"
                  @focusout="seekHoverTime = null"
                >
                  <div class="absolute inset-x-0 h-1 rounded-full bg-white/15 transition-all duration-150 group-hover:h-1.5" />
                  <div
                    class="absolute left-0 h-1 rounded-full transition-all duration-150 group-hover:h-1.5"
                    :style="progressFillStyle"
                  />
                  <div
                    class="ease-spring pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 scale-0 rounded-full bg-white opacity-0 shadow-xl transition-[transform,opacity] duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
                    :style="progressThumbStyle"
                  />
                  <!-- Seek preview tooltip -->
                  <div
                    v-if="seekHoverTime !== null && seekHoverPos !== null"
                    class="pointer-events-none absolute -top-7 z-20 -translate-x-1/2 rounded-md border border-white/10 bg-[#1a1c24] px-2 py-0.5 font-mono text-[11px] tabular-nums text-white shadow-xl"
                    :style="{ left: `${seekHoverPos * 100}%` }"
                  >
                    {{ formatTime(seekHoverTime) }}
                  </div>
                </div>
                <div class="mt-1 flex justify-between">
                  <span class="font-mono text-[11px] font-medium tabular-nums text-white/75">
                    {{ formatTime(currentTime) }}
                  </span>
                  <span class="font-mono text-[11px] font-medium tabular-nums text-white/75">
                    {{ formatTime(duration) }}
                  </span>
                </div>
              </div>

              <!-- Playback controls (two-tier layout matching mobile design) -->
              <div class="w-full max-w-sm space-y-2.5">
                <!-- Primary transport row (LTR) -->
                <div dir="ltr" class="flex items-center justify-between px-1">
                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-95"
                    :class="
                      shuffleMode !== 'off'
                        ? 'text-accent'
                        : 'text-white/60 hover:text-white'
                    "
                    :aria-label="shuffleAriaLabel"
                    :aria-expanded="showShuffleMenu"
                    aria-haspopup="menu"
                    data-shuffle-btn
                    @click="openShuffleMenu($event)"
                  >
                    <span class="relative inline-flex items-center justify-center">
                      <Shuffle aria-hidden="true" class="h-4.5 w-4.5" />
                      <span
                        v-if="shuffleMode !== 'off'"
                        class="bg-accent absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] leading-none font-bold text-slate-950 shadow-sm ring-2 ring-[#0c0e14]"
                        aria-hidden="true"
                      >
                        {{ shuffleIndicator }}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    class="flex h-12 w-12 items-center justify-center rounded-full text-white/85 transition-transform hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92 disabled:opacity-25"
                    :disabled="!hasPrevious"
                    aria-label="آهنگ قبلی"
                    @click="playPrevious"
                  >
                    <SkipBack aria-hidden="true" class="h-6 w-6 fill-current/20" />
                  </button>

                  <button
                    type="button"
                    class="flex h-16 w-16 items-center justify-center rounded-full shadow-2xl transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-94 disabled:opacity-40"
                    :style="playBtnStyle"
                    :disabled="!currentTrack || isLoadingTrack"
                    :aria-label="playAriaLabel"
                    :aria-busy="isLoadingTrack || isBuffering"
                    @click="togglePlay"
                  >
                    <Loader2
                      v-if="isLoadingTrack || isBuffering"
                      aria-hidden="true"
                      class="h-6 w-6 animate-spin"
                    />
                    <Pause v-else-if="isPlaying" aria-hidden="true" class="h-7 w-7 fill-current" />
                    <Play v-else aria-hidden="true" class="h-7 w-7 translate-x-0.5 fill-current" />
                  </button>

                  <button
                    type="button"
                    class="flex h-12 w-12 items-center justify-center rounded-full text-white/85 transition-transform hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92 disabled:opacity-25"
                    :disabled="!hasNext"
                    aria-label="آهنگ بعدی"
                    @click="playNext"
                  >
                    <SkipForward aria-hidden="true" class="h-6 w-6 fill-current/20" />
                  </button>

                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-95"
                    :class="
                      repeatMode !== 'off'
                        ? 'text-accent'
                        : 'text-white/60 hover:text-white'
                    "
                    :aria-label="repeatAriaLabel"
                    :aria-expanded="showRepeatMenu"
                    aria-haspopup="menu"
                    data-repeat-btn
                    @click="openRepeatMenu($event)"
                  >
                    <Repeat1 v-if="repeatMode === 'one'" aria-hidden="true" class="h-4.5 w-4.5" />
                    <Repeat v-else aria-hidden="true" class="h-4.5 w-4.5" />
                  </button>
                </div>

                <!-- Secondary action row -->
                <div class="flex items-center justify-around px-4">
                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92 disabled:opacity-25"
                    :class="liked ? 'text-rose-400' : 'text-white/60 hover:text-white'"
                    :disabled="!currentTrack"
                    :aria-label="liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'"
                    :aria-pressed="liked"
                    @click="toggleLike"
                  >
                    <Heart
                      aria-hidden="true"
                      class="h-5 w-5"
                      :class="liked ? 'fill-current' : ''"
                    />
                  </button>

                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92 disabled:opacity-25"
                    :disabled="!currentTrack"
                    aria-label="افزودن به پلی‌لیست"
                    title="افزودن به پلی‌لیست"
                    @click="showAddToPlaylist = true"
                  >
                    <ListPlus aria-hidden="true" class="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-white/60"
                    :class="desktopPanel === 'lyrics' && hasLyrics ? 'bg-accent/18 text-accent' : 'text-white/60 hover:bg-white/10 hover:text-white'"
                    :disabled="!lyricsLoading && !hasLyrics"
                    aria-label="نمایش متن آهنگ"
                    :aria-pressed="desktopPanel === 'lyrics' && hasLyrics"
                    :title="!lyricsLoading && !hasLyrics ? 'متن این آهنگ در دسترس نیست' : 'متن آهنگ'"
                    @click="toggleTab('lyrics')"
                  >
                    <AlignLeft aria-hidden="true" class="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-92"
                    :class="desktopPanel === 'queue' ? 'bg-accent/18 text-accent' : 'text-white/60 hover:text-white'"
                    :aria-label="localQueue.length > 0 ? `صف پخش (${localQueue.length} آهنگ)` : 'صف پخش'"
                    :aria-pressed="desktopPanel === 'queue'"
                    title="صف پخش"
                    @click="toggleTab('queue')"
                  >
                    <span class="relative inline-flex items-center justify-center">
                      <ListMusic aria-hidden="true" class="h-5 w-5" />
                      <span
                        v-if="localQueue.length > 0"
                        dir="ltr"
                        aria-hidden="true"
                        class="absolute -top-2 -inset-e-2.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border border-white/25 bg-[#161a24] px-1 font-mono text-[10px] leading-none font-bold tabular-nums text-white shadow-sm"
                      >
                        {{ localQueue.length > 99 ? '99+' : localQueue.length }}
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Desktop Side Panel: smooth crossfade between LYRICS & QUEUE with zero layout jump -->
            <div
              v-if="showDesktopPanel"
              key="desktop-panel"
              class="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden"
            >
              <Transition name="panel-crossfade" mode="out-in">
                <div
                  v-if="showDesktopPanel === 'lyrics'"
                  key="panel-lyrics"
                  :dir="isRtlLyrics ? 'rtl' : 'ltr'"
                  class="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
                >
              <div
                v-if="lyricsLoading"
                class="flex h-full flex-col items-center justify-center gap-3"
                aria-busy="true"
                aria-label="در حال بارگذاری متن آهنگ"
              >
                <div class="shimmer h-4 w-48 rounded bg-white/12" />
                <div class="shimmer h-4 w-36 rounded bg-white/10" />
                <div class="shimmer h-4 w-44 rounded bg-white/8" />
              </div>

              <SyncedLyrics
                v-else-if="parsedLines.length > 0"
                :lines="parsedLines"
                :lyrics-type="lyricsType"
                :current-time="currentTime"
                :duration="duration"
                :active-color="palette.vibrant"
                :muted-color="palette.muted"
                :language="lyricsLanguage"
                @seek="seekTo"
              />

              <div v-else class="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
                <div class="glass-panel flex max-w-sm flex-col items-center gap-4 rounded-3xl border border-white/10 bg-white/4 px-8 py-8 backdrop-blur-xl">
                  <div class="flex h-12 items-end justify-center gap-1.5" aria-hidden="true">
                    <span
                      v-for="bar in 5"
                      :key="bar"
                      class="w-1.5 rounded-full transition-all duration-300"
                      :class="isPlaying ? 'eq-bar-anim' : 'h-2 opacity-35'"
                      :style="{
                        background: progressColor,
                        animationDelay: `${bar * 140}ms`,
                      }"
                    />
                  </div>
                  <div>
                    <p class="text-sm font-semibold text-white/85">متن آهنگی برای این اثر ثبت نشده است</p>
                    <p class="mt-1 text-xs leading-relaxed text-white/50">
                      از گوش دادن به موسیقی لذت ببرید یا صف پخش بعدی را مدیریت کنید
                    </p>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/18 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                    @click="desktopPanel = 'queue'"
                  >
                    <List aria-hidden="true" class="h-3.5 w-3.5" />
                    <span>مشاهده صف پخش</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Desktop Right Panel: QUEUE -->
            <div
              v-else-if="showDesktopPanel === 'queue'"
              key="panel-queue"
              class="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div v-if="localQueue.length > 0" class="scroll-thin flex-1 overflow-y-auto pe-1">
                <div class="flex items-center gap-2 px-1 pb-3 text-xs font-semibold text-white/55">
                  <ArrowDown aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>صف پخش</span>
                  <span
                    class="flex h-4 min-w-4 items-center justify-center rounded-full bg-white/12 px-1 text-[10px] font-bold text-white/80"
                  >
                    {{ localQueue.length }}
                  </span>
                  <Shuffle
                    v-if="shuffleMode !== 'off'"
                    aria-hidden="true"
                    class="ms-auto h-3.5 w-3.5 text-emerald-400"
                    title="پخش تصادفی فعال است — آهنگ بعدی از ترتیب تصادفی انتخاب می‌شود"
                  />
                </div>
                <draggable
                  :list="localQueue"
                  item-key="key"
                  handle=".drag-handle"
                  :animation="200"
                  ghost-class="opacity-30"
                  class="space-y-1"
                  @end="onReorder"
                >
                  <template #item="{ element: { track }, index }">
                    <div
                      :key="`${track.id}-${index}`"
                      role="button"
                      tabindex="0"
                      class="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:outline-none"
                      :class="
                        track.id === currentTrack?.id
                          ? 'bg-white/12 ring-1 ring-white/15'
                          : 'hover:bg-white/7'
                      "
                      @click="playQueueItem(index)"
                      @keydown.enter="playQueueItem(index)"
                      @keydown.space.prevent="playQueueItem(index)"
                    >
                      <span
                        class="drag-handle flex w-5 shrink-0 cursor-grab items-center justify-center text-white/40 transition-colors hover:text-white/80 active:cursor-grabbing"
                        aria-hidden="true"
                      >
                        <Menu class="h-4 w-4" />
                      </span>
                      <div
                        class="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/6 shadow-md"
                      >
                        <img
                          v-if="track.coverUrl"
                          :src="track.coverUrl"
                          :alt="track.title"
                          class="h-full w-full object-cover"
                          loading="lazy"
                          @error="onImgError"
                        />
                        <div v-else class="flex h-full w-full items-center justify-center">
                          <Music aria-hidden="true" class="h-4 w-4 text-white/40" />
                        </div>
                      </div>
                      <div class="min-w-0 flex-1 text-start">
                        <div class="flex items-center gap-2">
                          <p
                            class="truncate text-sm font-medium transition-colors"
                            :class="
                              track.id === currentTrack?.id
                                ? 'text-emerald-400'
                                : 'text-white/90 group-hover:text-white'
                            "
                          >
                            <bdi>{{ track.title }}</bdi>
                          </p>
                          <span
                            v-if="track.id === currentTrack?.id"
                            class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
                          >
                            <span v-if="isPlaying" class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            در حال پخش
                          </span>
                        </div>
                        <p class="truncate text-xs text-white/55">
                          <bdi>{{ track.artistName }}</bdi>
                        </p>
                      </div>
                      <span class="shrink-0 font-mono text-[10px] tabular-nums text-white/45 group-hover:text-white/70">
                        {{ formatTime(track.durationSeconds ?? 0) }}
                      </span>
                      <button
                        type="button"
                        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/12 hover:text-white focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-95"
                        aria-label="حذف از صف"
                        @click.stop="removeFromQueue(index)"
                      >
                        <X aria-hidden="true" class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </template>
                </draggable>
              </div>
              <div v-else class="flex h-full flex-col items-center justify-center gap-2 text-center">
                <List aria-hidden="true" class="h-8 w-8 text-white/25" />
                <p class="text-sm text-white/50">صف پخش خالی است</p>
              </div>
                </div>
              </Transition>
            </div>
          </div>
        </div>

        <!-- ── Mobile: immersive artwork / lyrics experience (<md) ── -->
        <div
          ref="mobileContainerRef"
          class="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden md:hidden"
          style="padding-bottom: max(0.85rem, env(safe-area-inset-bottom, 0.85rem))"
          @touchstart="onSwipeStart"
          @touchmove="onSwipeMove"
          @touchend="onSwipeEnd"
          @touchcancel="onSwipeEnd"
        >
          <Transition name="mode-switch" mode="out-in">
            <!-- Lyrics-focused mode -->
            <div
              v-if="mobileTab === 'lyrics'"
              key="mobile-lyrics"
              class="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <!-- Compact mini-track header to jump back to artwork -->
              <button
                type="button"
                class="mx-4 mt-1 mb-2 flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-3 py-2 text-start backdrop-blur-md transition-colors hover:bg-white/10 active:scale-[0.99]"
                aria-label="بازگشت به نمای کاور"
                @click="mobileTab = 'now-playing'"
              >
                <div class="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/6">
                  <CoverImage
                    v-if="coverUrl && !coverFailed"
                    :src="coverUrl"
                    :alt="currentTrack?.title || 'کاور آهنگ'"
                    container-class="h-full w-full"
                    img-class="object-cover"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center">
                    <Music aria-hidden="true" class="h-4 w-4 text-white/40" />
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <p
                    class="truncate text-sm font-bold text-white"
                    :class="isPersianText(currentTrack?.title) ? 'fs-font-fa' : 'fs-font-latin'"
                  >
                    <bdi>{{ currentTrack?.title || 'آهنگی در حال پخش نیست' }}</bdi>
                  </p>
                  <p class="truncate text-xs font-medium text-white/75">
                    <bdi>{{ currentTrack?.artistName || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </div>
                <Heart
                  v-if="liked"
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0 fill-current text-rose-400"
                />
              </button>

              <!-- Maximized lyrics canvas -->
              <div class="flex min-h-0 flex-1 flex-col overflow-hidden px-1">
                <div
                  v-if="lyricsLoading"
                  class="flex flex-1 flex-col items-center justify-center gap-3"
                  aria-busy="true"
                  aria-label="در حال بارگذاری متن آهنگ"
                >
                  <div class="shimmer h-4 w-48 rounded bg-white/12" />
                  <div class="shimmer h-4 w-36 rounded bg-white/10" />
                  <div class="shimmer h-4 w-44 rounded bg-white/8" />
                </div>
                <SyncedLyrics
                  v-else-if="parsedLines.length > 0"
                  :lines="parsedLines"
                  :lyrics-type="lyricsType"
                  :current-time="currentTime"
                  :duration="duration"
                  :active-color="palette.vibrant"
                  :muted-color="palette.muted"
                  :language="lyricsLanguage"
                  @seek="seekTo"
                />
                <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <AlignLeft aria-hidden="true" class="h-8 w-8 text-white/25" />
                  <p class="text-sm text-white/50">متن آهنگی برای این اثر ثبت نشده است</p>
                </div>
              </div>

              <!-- Anchored slim progress + compact controls -->
              <div class="mt-1 shrink-0 pt-2">
                <div dir="ltr" class="w-full px-5">
                  <div
                    ref="progressRefMobile"
                    role="slider"
                    tabindex="0"
                    class="group relative flex h-8 cursor-pointer items-center focus-visible:outline-none"
                    aria-label="جستجو در زمان پخش"
                    :aria-valuemin="0"
                    :aria-valuemax="duration"
                    :aria-valuenow="currentTime"
                    :aria-valuetext="`${formatTime(currentTime)} از ${formatTime(duration)}`"
                    @click="onSeekMobile"
                    @touchstart.stop.prevent="startTouchDrag"
                    @keydown.arrow-left.prevent="seekTo(currentTime - 5)"
                    @keydown.arrow-right.prevent="seekTo(currentTime + 5)"
                    @keydown.home.prevent="seekTo(0)"
                    @keydown.end.prevent="seekTo(duration)"
                  >
                    <div class="absolute inset-x-0 h-1 rounded-full bg-white/18" />
                    <div class="absolute left-0 h-1 rounded-full" :style="progressFillStyle" />
                    <div
                      class="pointer-events-none absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full bg-white shadow-lg"
                      :style="progressThumbStyle"
                    />
                  </div>
                  <div class="mt-0.5 flex justify-between px-0.5">
                    <span class="font-mono text-[11px] font-medium tabular-nums text-white/75">
                      {{ formatTime(currentTime) }}
                    </span>
                    <span class="font-mono text-[11px] font-medium tabular-nums text-white/75">
                      {{ formatTime(duration) }}
                    </span>
                  </div>
                </div>

                <MobilePlaybackControls
                  compact
                  :has-lyrics-or-loading="lyricsLoading || hasLyrics"
                  :has-next="hasNext"
                  :has-previous="hasPrevious"
                  :has-track="Boolean(currentTrack)"
                  :is-buffering="isBuffering"
                  :is-loading="isLoadingTrack"
                  :is-lyrics-active="true"
                  :is-playing="isPlaying"
                  :liked="liked"
                  :play-aria-label="playAriaLabel"
                  :play-btn-style="playBtnStyle"
                  :queue-count="localQueue.length"
                  :repeat-aria-label="repeatAriaLabel"
                  :repeat-mode="repeatMode"
                  :show-repeat-menu="showRepeatMenu"
                  :show-shuffle-menu="showShuffleMenu"
                  :shuffle-aria-label="shuffleAriaLabel"
                  :shuffle-indicator="shuffleIndicator"
                  :shuffle-mode="shuffleMode"
                  @add-to-playlist="showAddToPlaylist = true"
                  @next="playNext"
                  @open-queue="showMobileQueue = true"
                  @open-repeat="openRepeatMenu($event)"
                  @open-shuffle="openShuffleMenu($event)"
                  @previous="playPrevious"
                  @toggle-like="toggleLike"
                  @toggle-lyrics="mobileTab = 'now-playing'"
                  @toggle-play="togglePlay"
                />
              </div>
            </div>

            <!-- Artwork-focused mode (default) -->
            <div
              v-else
              key="mobile-artwork"
              ref="mobileScrollRef"
              class="mobile-swipe-sheet flex min-h-0 flex-1 flex-col justify-between overflow-hidden overscroll-none px-4 pt-1 pb-2"
              :style="{
                transform: `translateY(${swipeProgress * 80}px)`,
                opacity: 1 - swipeProgress * 0.8,
                transition: isSwiping
                  ? 'none'
                  : 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease',
              }"
            >
              <!-- Subtle pull-to-close handle -->
              <div class="flex shrink-0 justify-center pb-2" aria-hidden="true">
                <div
                  class="h-1 w-10 rounded-full transition-colors"
                  :style="{
                    background:
                      swipeProgress > 0.3
                        ? `color-mix(in srgb, ${progressColor} 55%, transparent)`
                        : 'rgba(255,255,255,0.22)',
                  }"
                />
              </div>

              <!-- Large Swipeable Album Artwork (swipe left=next, right=prev) -->
              <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-2.5 overflow-hidden py-1 sm:gap-4">
                <MobileAlbumArtwork
                  :cover-url="coverUrl && !coverFailed ? coverUrl : null"
                  :has-next="hasNext"
                  :has-previous="hasPrevious"
                  :is-loading="isLoadingTrack"
                  :is-playing="isPlaying"
                  :progress-color="progressColor"
                  :title="currentTrack?.title"
                  :track-key="String(currentTrack?.id ?? 'empty')"
                  @next="playNext"
                  @previous="playPrevious"
                />

                <!-- Track info -->
                <div class="w-full px-2 text-center">
                  <h2
                    class="mx-auto line-clamp-2 max-w-sm leading-snug font-bold tracking-tight text-white"
                    :class="[
                      isPersianText(currentTrack?.title) ? 'fs-font-fa' : 'fs-font-latin',
                      mobileTitleSizeClass,
                    ]"
                  >
                    <bdi>{{ currentTrack?.title || 'آهنگی در حال پخش نیست' }}</bdi>
                  </h2>
                  <button
                    v-if="currentArtistId"
                    type="button"
                    class="mx-auto mt-1.5 block max-w-xs truncate rounded text-sm font-medium text-white/80 transition-colors hover:text-white hover:underline"
                    :class="isPersianText(currentTrack?.artistName) ? 'fs-font-fa' : 'fs-font-latin'"
                    @click="goToArtist"
                  >
                    <bdi>{{ currentTrack?.artistName }}</bdi>
                  </button>
                  <p
                    v-else
                    class="mx-auto mt-1.5 max-w-xs truncate text-sm font-medium text-white/80"
                    :class="isPersianText(currentTrack?.artistName) ? 'fs-font-fa' : 'fs-font-latin'"
                  >
                    <bdi>{{ currentTrack?.artistName || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </div>

                <!-- Borderless 3-Line Synced Lyric Preview (tap to enter lyrics-focused mode) -->
                <div
                  v-if="lyricsLoading || hasLyrics"
                  class="flex max-h-20 min-h-14 w-full shrink-0 flex-col items-center justify-center overflow-hidden px-2"
                >
                  <div v-if="lyricsLoading" class="flex flex-col items-center gap-1.5">
                    <div class="shimmer h-3 w-32 rounded bg-white/10" />
                    <div class="shimmer h-4 w-48 rounded bg-white/14" />
                    <div class="shimmer h-3 w-36 rounded bg-white/10" />
                  </div>
                  <button
                    v-else
                    type="button"
                    class="mobile-lyric-preview relative flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-transparent px-2 py-1 text-center transition-transform duration-200 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:outline-none"
                    :dir="lyricsDirection"
                    aria-label="باز کردن متن کامل آهنگ"
                    @click="mobileTab = 'lyrics'"
                  >
                    <div class="mobile-lyric-viewport relative flex min-h-14 w-full items-center justify-center overflow-hidden">
                      <Transition name="lyric-line">
                        <div
                          :key="activeLineIdx"
                          class="mobile-lyric-stack flex w-full flex-col items-center justify-center gap-1"
                        >
                          <p
                            v-if="prevLineText"
                            class="line-clamp-1 max-w-full text-xs leading-relaxed text-white/35"
                            style="filter: blur(0.35px)"
                          >
                            <bdi>{{ prevLineText }}</bdi>
                          </p>
                          <p
                            class="line-clamp-2 max-w-full text-[15.5px] leading-relaxed font-bold text-[#f7f4ec]"
                            :style="{ textShadow: `0 2px 24px color-mix(in srgb, ${progressColor} 42%, transparent)` }"
                          >
                            <bdi>{{ activeLineText || parsedLines[0]?.text }}</bdi>
                          </p>
                          <p
                            v-if="nextLineText"
                            class="line-clamp-1 max-w-full text-xs leading-relaxed text-white/40"
                            style="filter: blur(0.35px)"
                          >
                            <bdi>{{ nextLineText }}</bdi>
                          </p>
                        </div>
                      </Transition>
                    </div>
                  </button>
                </div>
              </div>

              <!-- Bottom anchored progress bar + two-tier controls -->
              <div class="shrink-0 space-y-2 pt-1">
                <div dir="ltr" class="w-full px-3">
                  <div
                    ref="progressRefMobile"
                    role="slider"
                    tabindex="0"
                    class="group relative flex h-10 cursor-pointer items-center focus-visible:outline-none"
                    aria-label="جستجو در زمان پخش"
                    :aria-valuemin="0"
                    :aria-valuemax="duration"
                    :aria-valuenow="currentTime"
                    :aria-valuetext="`${formatTime(currentTime)} از ${formatTime(duration)}`"
                    @click="onSeekMobile"
                    @touchstart.stop.prevent="startTouchDrag"
                    @keydown.arrow-left.prevent="seekTo(currentTime - 5)"
                    @keydown.arrow-right.prevent="seekTo(currentTime + 5)"
                    @keydown.home.prevent="seekTo(0)"
                    @keydown.end.prevent="seekTo(duration)"
                    @mousemove="onSeekHoverMobile"
                    @mouseleave="mobileSeekHoverTime = null"
                    @focusout="mobileSeekHoverTime = null"
                  >
                    <div class="absolute inset-x-0 h-1.5 rounded-full bg-white/18 transition-all group-active:h-2" />
                    <div
                      class="absolute left-0 h-1.5 rounded-full transition-all group-active:h-2"
                      :style="progressFillStyle"
                    />
                    <div
                      class="pointer-events-none absolute top-1/2 size-4.5 -translate-y-1/2 rounded-full bg-white shadow-xl"
                      :style="progressThumbStyle"
                    />
                    <div
                      v-if="mobileSeekHoverTime !== null && mobileSeekHoverPos !== null"
                      class="pointer-events-none absolute -top-8 z-20 -translate-x-1/2 rounded-md border border-white/10 bg-[#1a1c24] px-2 py-0.5 font-mono text-[10px] tabular-nums text-white shadow-xl"
                      :style="{ left: `${mobileSeekHoverPos * 100}%` }"
                    >
                      {{ formatTime(mobileSeekHoverTime) }}
                    </div>
                  </div>
                  <div class="flex justify-between px-0.5">
                    <span class="font-mono text-[11px] tabular-nums text-white/60">
                      {{ formatTime(currentTime) }}
                    </span>
                    <span class="font-mono text-[11px] tabular-nums text-white/60">
                      {{ formatTime(duration) }}
                    </span>
                  </div>
                </div>

                <MobilePlaybackControls
                  :has-lyrics-or-loading="lyricsLoading || hasLyrics"
                  :has-next="hasNext"
                  :has-previous="hasPrevious"
                  :has-track="Boolean(currentTrack)"
                  :is-buffering="isBuffering"
                  :is-loading="isLoadingTrack"
                  :is-lyrics-active="false"
                  :is-playing="isPlaying"
                  :liked="liked"
                  :play-aria-label="playAriaLabel"
                  :play-btn-style="playBtnStyle"
                  :queue-count="localQueue.length"
                  :repeat-aria-label="repeatAriaLabel"
                  :repeat-mode="repeatMode"
                  :show-repeat-menu="showRepeatMenu"
                  :show-shuffle-menu="showShuffleMenu"
                  :shuffle-aria-label="shuffleAriaLabel"
                  :shuffle-indicator="shuffleIndicator"
                  :shuffle-mode="shuffleMode"
                  @add-to-playlist="showAddToPlaylist = true"
                  @next="playNext"
                  @open-queue="showMobileQueue = true"
                  @open-repeat="openRepeatMenu($event)"
                  @open-shuffle="openShuffleMenu($event)"
                  @previous="playPrevious"
                  @toggle-like="toggleLike"
                  @toggle-lyrics="mobileTab = 'lyrics'"
                  @toggle-play="togglePlay"
                />
              </div>
            </div>
          </Transition>

          <!-- Mobile Queue Bottom Sheet -->
          <MobileQueueSheet
            v-model:visible="showMobileQueue"
            :items="localQueue"
            :current-track-id="currentTrack?.id"
            :is-playing="isPlaying"
            :shuffle-mode="shuffleMode"
            @play-item="playQueueItem"
            @remove-item="removeFromQueue"
            @reorder="onReorder"
          />
        </div>

        <!-- ── Shared shuffle / repeat popups (open cleanly above trigger) ── -->
        <Transition name="fade">
          <div
            v-if="showShuffleMenu"
            ref="shuffleMenuRef"
            dir="rtl"
            role="menu"
            aria-label="انتخاب حالت پخش تصادفی"
            tabindex="-1"
            class="shuffle-menu fixed z-10000 w-44 rounded-xl border border-white/10 bg-[#14151c] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.7)]"
            :style="shuffleMenuPos"
            @keydown="onMenuKeydown($event, 'shuffle')"
          >
            <button
              v-for="(mode, idx) in shuffleModes"
              :key="mode.value"
              type="button"
              :ref="
                (el) => {
                  if (el) shuffleItemRefs[idx] = el as HTMLElement
                }
              "
              role="menuitemradio"
              :aria-checked="shuffleMode === mode.value"
              :tabindex="idx === 0 ? 0 : -1"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/8 hover:text-white focus-visible:bg-white/10 focus-visible:outline-none"
              :class="
                shuffleMode === mode.value
                  ? 'bg-emerald-500/12 text-emerald-400'
                  : 'text-white/75'
              "
              @click="selectShuffleMode(mode.value)"
            >
              <component :is="mode.icon" aria-hidden="true" class="h-4 w-4 shrink-0" />
              <span class="flex-1">{{ mode.label }}</span>
              <span
                v-if="shuffleMode === mode.value"
                class="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
            </button>
          </div>
        </Transition>

        <Transition name="fade">
          <div
            v-if="showRepeatMenu"
            ref="repeatMenuRef"
            dir="rtl"
            role="menu"
            aria-label="انتخاب حالت تکرار"
            tabindex="-1"
            class="repeat-menu fixed z-10000 w-40 rounded-xl border border-white/10 bg-[#14151c] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.7)]"
            :style="repeatMenuPos"
            @keydown="onMenuKeydown($event, 'repeat')"
          >
            <button
              v-for="(mode, idx) in repeatModes"
              :key="mode.value"
              type="button"
              :ref="
                (el) => {
                  if (el) repeatItemRefs[idx] = el as HTMLElement
                }
              "
              role="menuitemradio"
              :aria-checked="repeatMode === mode.value"
              :tabindex="idx === 0 ? 0 : -1"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/8 hover:text-white focus-visible:bg-white/10 focus-visible:outline-none"
              :class="
                repeatMode === mode.value
                  ? 'bg-emerald-500/12 text-emerald-400'
                  : 'text-white/75'
              "
              @click="selectRepeatMode(mode.value)"
            >
              <component :is="mode.icon" aria-hidden="true" class="h-4 w-4 shrink-0" />
              <span class="flex-1">{{ mode.label }}</span>
              <span
                v-if="repeatMode === mode.value"
                class="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
            </button>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>

  <AddToPlaylistDialog
    :visible="showAddToPlaylist"
    :track-id="currentTrack?.id || ''"
    :track-title="currentTrack?.title"
    @update:visible="showAddToPlaylist = $event"
  />

  <!-- Mobile Three-Dot Action Sheet (accessible, spring-animated) -->
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="showMobileActions && currentTrack"
        class="fixed inset-0 z-[260] flex items-end justify-center bg-black/60 backdrop-blur-xs md:hidden"
        @click.self="showMobileActions = false"
      >
        <Transition name="mobile-sheet" appear>
          <div
            class="border-border-default bg-surface-1 w-full rounded-t-3xl border-t px-4 pt-3 shadow-2xl"
            style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
            role="dialog"
            aria-modal="true"
            aria-label="گزینه‌های آهنگ"
          >
            <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
            <div class="mb-3 flex items-center gap-3 border-b border-white/10 pb-3">
              <img
                v-if="coverUrl"
                :src="coverUrl"
                :alt="currentTrack.title"
                class="h-12 w-12 shrink-0 rounded-xl object-cover shadow-md"
              />
              <div
                v-else
                class="bg-surface-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              >
                <Music aria-hidden="true" class="h-5 w-5 text-white/40" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-bold text-white"><bdi>{{ currentTrack.title }}</bdi></p>
                <p class="truncate text-xs text-white/60"><bdi>{{ currentTrack.artistName }}</bdi></p>
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <button
                type="button"
                class="flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3 text-sm font-medium text-white/90 transition-all duration-150 hover:bg-white/10 active:scale-[0.98]"
                @click="onMobileActionLike"
              >
                <Heart
                  aria-hidden="true"
                  class="h-5 w-5 shrink-0"
                  :class="liked ? 'fill-current text-accent' : 'text-white/75'"
                />
                <span>{{ liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها' }}</span>
              </button>
              <button
                type="button"
                class="flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3 text-sm font-medium text-white/90 transition-all duration-150 hover:bg-white/10 active:scale-[0.98]"
                @click="onMobileActionAddToPlaylist"
              >
                <ListPlus aria-hidden="true" class="h-5 w-5 shrink-0 text-white/75" />
                <span>افزودن به پلی‌لیست</span>
              </button>
              <button
                type="button"
                class="flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3 text-sm font-medium text-white/90 transition-all duration-150 hover:bg-white/10 active:scale-[0.98]"
                @click="onMobileActionShare"
              >
                <Share2 aria-hidden="true" class="h-5 w-5 shrink-0 text-white/75" />
                <span>اشتراک‌گذاری آهنگ</span>
              </button>
              <button
                v-if="hasLyrics || lyricsLoading"
                type="button"
                class="flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3 text-sm font-medium text-white/90 transition-all duration-150 hover:bg-white/10 active:scale-[0.98]"
                @click="onMobileActionLyrics"
              >
                <AlignLeft aria-hidden="true" class="h-5 w-5 shrink-0 text-white/75" />
                <span>{{ mobileTab === 'lyrics' ? 'نمایش کاور آهنگ' : 'مشاهده متن آهنگ' }}</span>
              </button>
              <button
                type="button"
                class="flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3 text-sm font-medium text-white/90 transition-all duration-150 hover:bg-white/10 active:scale-[0.98]"
                @click="onMobileActionQueue"
              >
                <ListMusic aria-hidden="true" class="h-5 w-5 shrink-0 text-white/75" />
                <span>صف پخش</span>
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import {
  AlignLeft,
  ArrowDown,
  Ban,
  ChevronDown,
  ExternalLink,
  Globe,
  Heart,
  List,
  ListMusic,
  ListPlus,
  Loader2,
  Menu,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import draggable from 'vuedraggable'

import type { ParsedLine } from '@/composables/lyrics'
import type { PlaybackTrack } from '@/services/api/player'

import CoverImage from '@/components/common/CoverImage.vue'
import { parseLRCLines, parsePlainLines } from '@/composables/lyrics'
import { usePlayerControls, useTrackLike } from '@/composables/player'
import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { usePlayerPiPController } from '@/composables/usePlayerPiPController'
import { useLyricsApi } from '@/services/api/lyrics'
import { queueManager } from '@/services/player/queue-manager'
import { useDeviceStore } from '@/stores/device'
import { usePlayerStore } from '@/stores/player'
import { getTextColor, onImgError } from '@/utils/helpers'
import { isPersianText as checkPersianText } from '@/utils/persian'

import AddToPlaylistDialog from './AddToPlaylistDialog.vue'
import MobileAlbumArtwork from './fullscreen/MobileAlbumArtwork.vue'
import MobilePlaybackControls from './fullscreen/MobilePlaybackControls.vue'
import MobilePlayerHeader from './fullscreen/MobilePlayerHeader.vue'
import MobileQueueSheet from './fullscreen/MobileQueueSheet.vue'
import SyncedLyrics from './SyncedLyrics.vue'

type PlayerTab = 'lyrics' | 'now-playing' | 'queue'
type TrackWithMeta = PlaybackTrack & { artistId?: string }

const props = withDefaults(
  defineProps<{
    initialTab?: PlayerTab | string
    visible: boolean
  }>(),
  {
    initialTab: 'now-playing',
  },
)

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const router = useRouter()
const rootEl = ref<HTMLElement | null>(null)
let previouslyFocusedEl: HTMLElement | null = null
let savedBodyOverflow = ''

const isOpen = ref(props.visible)

// Desktop right-side panel ('lyrics' | 'queue')
const desktopPanel = ref<'lyrics' | 'queue'>(props.initialTab === 'queue' ? 'queue' : 'lyrics')
// Mobile full view tab ('now-playing' | 'lyrics') + bottom sheet queue
const mobileTab = ref<'lyrics' | 'now-playing'>(
  props.initialTab === 'lyrics' ? 'lyrics' : 'now-playing',
)
const showMobileQueue = ref(props.initialTab === 'queue')

function syncTabsFromInitial() {
  if (props.initialTab === 'queue') {
    desktopPanel.value = 'queue'
    mobileTab.value = 'now-playing'
    showMobileQueue.value = true
  } else if (props.initialTab === 'lyrics') {
    desktopPanel.value = 'lyrics'
    mobileTab.value = 'lyrics'
    showMobileQueue.value = false
  } else {
    desktopPanel.value = 'lyrics'
    mobileTab.value = 'now-playing'
    showMobileQueue.value = false
  }
}

function toggleTab(tab: 'lyrics' | 'queue') {
  desktopPanel.value = tab
  if (tab === 'queue') {
    showMobileQueue.value = !showMobileQueue.value
  } else {
    mobileTab.value = mobileTab.value === tab ? 'now-playing' : tab
  }
}

const isMobileViewport = useMediaQuery('(max-width: 767px)')

const headerLabel = computed(() => {
  if (isMobileViewport.value && showMobileQueue.value) {
    return 'صف پخش'
  }
  if (isMobileViewport.value && mobileTab.value === 'lyrics') {
    return 'متن آهنگ'
  }
  return 'در حال پخش'
})

watch(
  () => props.visible,
  (v) => {
    isOpen.value = v
  },
)

watch(isOpen, async (open) => {
  emit('update:visible', open)
  if (open) {
    previouslyFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null
    savedBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    syncTabsFromInitial()
    await nextTick()
    rootEl.value?.focus()
    if (currentTrack.value?.id) {
      await fetchLyrics(currentTrack.value.id)
    }
  } else {
    showShuffleMenu.value = false
    showRepeatMenu.value = false
    showMobileQueue.value = false
    document.body.style.overflow = savedBodyOverflow
    previouslyFocusedEl?.focus()
    previouslyFocusedEl = null
  }
})

// ─── Picture-in-Picture ──────────────────────────────────────
const pip = usePlayerPiPController()
const isPiPActive = pip.isOpen

function onVisibilityChange() {
  if (document.visibilityState === 'hidden' && isOpen.value && isPlaying.value) {
    pip.open().catch(() => {})
  }
}

async function togglePiP() {
  if (pip.isOpen.value) {
    pip.close()
  } else {
    try {
      await pip.open()
    } catch {
      // PiP not supported or user denied
    }
  }
}

// ─── Player Controls (local or synced remote device) ─────────
const pc = usePlayerControls()
const deviceStore = useDeviceStore()
const remoteSnap = computed(() => deviceStore.remotePlaybackState)
const hasRemoteTrack = computed(
  () =>
    Boolean(remoteSnap.value?.trackId) &&
    Boolean(deviceStore.remoteActiveDevice) &&
    remoteSnap.value?.activeDeviceId !== deviceStore.currentDeviceId,
)
const isRemoteMode = computed(
  () =>
    hasRemoteTrack.value &&
    (Boolean(remoteSnap.value?.isPlaying) || !pc.currentTrack.value) &&
    !pc.isPlaying.value,
)

const remoteElapsedSec = ref(0)
let remoteAnchorPosMs = 0
let remoteAnchorAtMs = 0
let remoteSeekLockUntilMs = 0
let remoteTickTimer: null | ReturnType<typeof setInterval> = null

function stopRemoteTicker() {
  if (remoteTickTimer) {
    clearInterval(remoteTickTimer)
    remoteTickTimer = null
  }
}

function updateRemoteElapsedFromAnchor(playing: boolean, durSec: number) {
  const driftMs = playing ? Math.max(0, Date.now() - remoteAnchorAtMs) : 0
  const nextSec = (remoteAnchorPosMs + driftMs) / 1000
  remoteElapsedSec.value = durSec > 0 ? Math.min(durSec, nextSec) : nextSec
}

watch(
  [
    () => remoteSnap.value?.positionMs,
    () => remoteSnap.value?.updatedAt,
    () => remoteSnap.value?.isPlaying,
    () => remoteSnap.value?.trackId,
    isRemoteMode,
  ],
  ([posMs, updatedAt, playing, _id, remoteActive]) => {
    stopRemoteTicker()
    if (!remoteActive) return
    const durSec = (remoteSnap.value?.durationMs || 0) / 1000
    const now = Date.now()
    if (now >= remoteSeekLockUntilMs) {
      const serverLagMs =
        playing && typeof updatedAt === 'number' && updatedAt > 0
          ? Math.max(0, Math.min(15000, now - updatedAt))
          : 0
      remoteAnchorPosMs = Math.max(0, (posMs || 0) + serverLagMs)
      remoteAnchorAtMs = now
    }
    updateRemoteElapsedFromAnchor(Boolean(playing), durSec)
    if (playing) {
      remoteTickTimer = setInterval(() => {
        const d = (remoteSnap.value?.durationMs || 0) / 1000
        updateRemoteElapsedFromAnchor(true, d)
      }, 250)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  stopRemoteTicker()
})

const currentTrack = computed<null | PlaybackTrack>(() => {
  if (isRemoteMode.value && remoteSnap.value?.trackId) {
    return {
      artistName: remoteSnap.value.artist || 'هنرمند ناشناس',
      audioUrl: '',
      coverUrl: remoteSnap.value.coverUrl || undefined,
      durationSeconds: Math.round((remoteSnap.value.durationMs || 0) / 1000),
      id: remoteSnap.value.trackId,
      title: remoteSnap.value.title || 'در حال پخش',
    } as PlaybackTrack
  }
  return pc.currentTrack.value
})
const isPlaying = computed(() =>
  isRemoteMode.value ? Boolean(remoteSnap.value?.isPlaying) : pc.isPlaying.value,
)
const isBuffering = computed(() => (isRemoteMode.value ? false : pc.isBuffering.value))
const isLoadingTrack = computed(() => (isRemoteMode.value ? false : pc.isLoadingTrack.value))
const hasNext = computed(() => (isRemoteMode.value ? true : pc.hasNext.value))
const hasPrevious = computed(() => (isRemoteMode.value ? true : pc.hasPrevious.value))
const duration = computed(() =>
  isRemoteMode.value ? (remoteSnap.value?.durationMs || 0) / 1000 : pc.duration.value,
)
const currentTime = computed(() =>
  isRemoteMode.value ? remoteElapsedSec.value : pc.currentTime.value,
)
const shuffleMode = computed(() =>
  isRemoteMode.value && remoteSnap.value?.shuffleMode
    ? remoteSnap.value.shuffleMode
    : pc.shuffleMode.value,
)
const repeatMode = computed(() => {
  if (isRemoteMode.value) {
    const rm = remoteSnap.value?.repeatMode
    if (rm === 'off' || rm === 'all' || rm === 'one') return rm
  }
  return pc.repeatMode.value
})

function togglePlayPause() {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    const nextPlaying = !remoteSnap.value.isPlaying
    deviceStore.sendRemoteCommand(nextPlaying ? 'RESUME' : 'PAUSE', {}, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, isPlaying: nextPlaying }
    return
  }
  return pc.togglePlayPause()
}

function playNext() {
  if (isRemoteMode.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('NEXT', {}, targetId)
    return
  }
  return pc.playNext()
}

function playPrevious() {
  if (isRemoteMode.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('PREVIOUS', {}, targetId)
    return
  }
  return pc.playPrevious()
}

const currentArtistId = computed(() => (currentTrack.value as null | TrackWithMeta)?.artistId)

function goToArtist() {
  if (!currentArtistId.value) return
  close()
  void router.push(`/artist/${currentArtistId.value}`)
}

// ─── Shuffle / Repeat menus ──────────────────────────────────
const showShuffleMenu = ref(false)
const showRepeatMenu = ref(false)
const shuffleMenuRef = ref<HTMLElement | null>(null)
const shuffleItemRefs = ref<HTMLElement[]>([])
const repeatMenuRef = ref<HTMLElement | null>(null)
const repeatItemRefs = ref<HTMLElement[]>([])
const shuffleMenuPos = ref({ left: '0px', top: '0px', transform: 'translateY(-100%)' })
const repeatMenuPos = ref({ left: '0px', top: '0px', transform: 'translateY(-100%)' })
let lastShuffleTrigger: HTMLElement | null = null
let lastRepeatTrigger: HTMLElement | null = null

const shuffleModes = [
  { icon: Ban, label: 'خاموش', value: 'off' as const },
  { icon: Shuffle, label: 'تصادفی در صف', value: 'queue' as const },
  { icon: Globe, label: 'آهنگ‌های تصادفی', value: 'catalog' as const },
  { icon: Sparkles, label: 'آهنگ‌های مشابه', value: 'similar' as const },
]
const repeatModes = [
  { icon: Ban, label: 'بدون تکرار', value: 'off' as const },
  { icon: Repeat, label: 'تکرار همه', value: 'all' as const },
  { icon: Repeat1, label: 'تکرار یک آهنگ', value: 'one' as const },
]

function selectRepeatMode(mode: 'all' | 'off' | 'one') {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('SET_REPEAT', { repeatMode: mode }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, repeatMode: mode }
  } else {
    pc.setRepeatMode(mode)
  }
  showRepeatMenu.value = false
  lastRepeatTrigger?.focus()
}

function selectShuffleMode(mode: 'catalog' | 'off' | 'queue' | 'similar') {
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId) deviceStore.sendRemoteCommand('SET_SHUFFLE', { shuffle: mode !== 'off', shuffleMode: mode }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, shuffle: mode !== 'off', shuffleMode: mode }
  } else {
    pc.setShuffleMode(mode)
  }
  showShuffleMenu.value = false
  lastShuffleTrigger?.focus()
}

watch(showShuffleMenu, async (v) => {
  if (v) {
    await nextTick()
    shuffleItemRefs.value[0]?.focus()
  }
})
watch(showRepeatMenu, async (v) => {
  if (v) {
    await nextTick()
    repeatItemRefs.value[0]?.focus()
  }
})

function computeAbovePosition(btn: HTMLElement, menuWidth: number) {
  const rect = btn.getBoundingClientRect()
  const rawLeft = rect.left + rect.width / 2 - menuWidth / 2
  const clampedLeft = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rawLeft))
  return {
    left: `${clampedLeft}px`,
    top: `${Math.max(8, rect.top - 10)}px`,
    transform: 'translateY(-100%)',
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!isOpen.value || e.key !== 'Escape') return
  if (showMobileQueue.value) {
    e.preventDefault()
    showMobileQueue.value = false
    return
  }
  if (showShuffleMenu.value) {
    e.preventDefault()
    showShuffleMenu.value = false
    lastShuffleTrigger?.focus()
    return
  }
  if (showRepeatMenu.value) {
    e.preventDefault()
    showRepeatMenu.value = false
    lastRepeatTrigger?.focus()
    return
  }
  e.preventDefault()
  close()
}

function handleOutsideClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (!target) return
  if (showShuffleMenu.value && !target.closest('[data-shuffle-btn]') && !target.closest('.shuffle-menu')) {
    showShuffleMenu.value = false
  }
  if (showRepeatMenu.value && !target.closest('[data-repeat-btn]') && !target.closest('.repeat-menu')) {
    showRepeatMenu.value = false
  }
}

function onMenuKeydown(e: KeyboardEvent, type: 'repeat' | 'shuffle') {
  const items = (type === 'shuffle' ? shuffleItemRefs.value : repeatItemRefs.value).filter(Boolean)
  if (!items.length) return
  const currentIdx = items.findIndex((el) => el === document.activeElement)
  switch (e.key) {
    case 'ArrowDown': {
      e.preventDefault()
      items[(currentIdx + 1) % items.length]?.focus()
      break
    }
    case 'ArrowUp': {
      e.preventDefault()
      items[(currentIdx - 1 + items.length) % items.length]?.focus()
      break
    }
    case 'End': {
      e.preventDefault()
      items[items.length - 1]?.focus()
      break
    }
    case 'Escape': {
      e.preventDefault()
      e.stopPropagation()
      if (type === 'shuffle') {
        showShuffleMenu.value = false
        lastShuffleTrigger?.focus()
      } else {
        showRepeatMenu.value = false
        lastRepeatTrigger?.focus()
      }
      break
    }
    case 'Home': {
      e.preventDefault()
      items[0]?.focus()
      break
    }
    case 'Tab': {
      if (type === 'shuffle') showShuffleMenu.value = false
      else showRepeatMenu.value = false
      break
    }
  }
}

function openRepeatMenu(e: MouseEvent) {
  const btn = e.currentTarget as HTMLElement
  lastRepeatTrigger = btn
  showShuffleMenu.value = false
  repeatMenuPos.value = computeAbovePosition(btn, 160)
  showRepeatMenu.value = !showRepeatMenu.value
}

function openShuffleMenu(e: MouseEvent) {
  const btn = e.currentTarget as HTMLElement
  lastShuffleTrigger = btn
  showRepeatMenu.value = false
  shuffleMenuPos.value = computeAbovePosition(btn, 176)
  showShuffleMenu.value = !showShuffleMenu.value
}

// ─── Album Colors & Styling ──────────────────────────────────
const coverUrl = computed(() => currentTrack.value?.coverUrl || null)
const coverFailed = ref(false)
watch(coverUrl, () => {
  coverFailed.value = false
})

const { palette } = useAlbumColors(coverUrl, computed(() => currentTrack.value?.id))

const titleLength = computed(() => (currentTrack.value?.title ?? '').length)
const desktopTitleSizeClass = computed(() => {
  if (titleLength.value > 28) return 'text-lg lg:text-xl'
  return 'text-xl lg:text-2xl'
})
const mobileTitleSizeClass = computed(() => {
  if (titleLength.value > 28) return 'text-lg'
  return 'text-xl'
})

const progressColor = computed(() => {
  return coverUrl.value && palette.value.vibrant
    ? palette.value.vibrant
    : 'var(--c-primary, var(--p-500, #2dd4bf))'
})

const playBtnStyle = computed(() => {
  const bg = progressColor.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#ffffff'
  return {
    background: bg,
    boxShadow: `0 8px 28px color-mix(in srgb, ${bg} 45%, transparent)`,
    color: fg,
  }
})

const clampedProgress = computed(() =>
  duration.value
    ? Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100))
    : 0,
)

const progressFillStyle = computed(() => ({
  background: progressColor.value,
  boxShadow: `0 0 8px color-mix(in srgb, ${progressColor.value} 45%, transparent)`,
  width: `${clampedProgress.value}%`,
}))

const progressThumbStyle = computed(() => ({
  boxShadow: `0 0 0 3px color-mix(in srgb, ${progressColor.value} 30%, transparent), 0 4px 12px rgba(0,0,0,0.5)`,
  left: `calc(${clampedProgress.value}% - 8px)`,
}))

const dynamicBg = computed(() => {
  const p = palette.value
  return {
    background: coverUrl.value
      ? `radial-gradient(ellipse 80% 60% at 50% 0%, ${p.vibrant}33 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, ${p.muted}44 0%, transparent 60%), ${p.dark}`
      : 'var(--bg-base, #08090c)',
  }
})

// ─── Labels ──────────────────────────────────────────────────
const playAriaLabel = computed(() => {
  if (isLoadingTrack.value || isBuffering.value) return 'در حال بارگذاری'
  return isPlaying.value ? 'مکث' : 'پخش'
})

const shuffleAriaLabel = computed(() => {
  switch (shuffleMode.value) {
    case 'catalog':
      return 'پخش تصادفی از کاتالوگ'
    case 'queue':
      return 'پخش تصادفی صف'
    case 'similar':
      return 'پخش آهنگ‌های مشابه'
    default:
      return 'پخش تصادفی خاموش'
  }
})

const shuffleIndicator = computed(() => {
  switch (shuffleMode.value) {
    case 'catalog':
      return 'ک'
    case 'queue':
      return 'ص'
    case 'similar':
      return 'م'
    default:
      return ''
  }
})

const repeatAriaLabel = computed(() => {
  switch (repeatMode.value) {
    case 'all':
      return 'تکرار همه'
    case 'one':
      return 'تکرار این آهنگ'
    default:
      return 'تکرار خاموش'
  }
})

// ─── Seek bars (strictly LTR, explicit element refs) ─────────
const progressRef = ref<HTMLElement>()
const progressRefMobile = ref<HTMLElement>()
const seekHoverTime = ref<null | number>(null)
const seekHoverPos = ref<null | number>(null)
const mobileSeekHoverTime = ref<null | number>(null)
const mobileSeekHoverPos = ref<null | number>(null)
let activeMouseCleanup: (() => void) | null = null
let activeTouchCleanup: (() => void) | null = null

function close() {
  isOpen.value = false
}

function formatTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function onSeekHover(e: MouseEvent) {
  const el = progressRef.value
  if (!el || !duration.value) return
  const rect = el.getBoundingClientRect()
  if (!rect.width) return
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  seekHoverTime.value = x * duration.value
  seekHoverPos.value = x
}

function onSeekHoverMobile(e: MouseEvent) {
  const el = progressRefMobile.value
  if (!el || !duration.value) return
  const rect = el.getBoundingClientRect()
  if (!rect.width) return
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  mobileSeekHoverTime.value = x * duration.value
  mobileSeekHoverPos.value = x
}

function onSeekMobile(e: MouseEvent) {
  seekByClientX(progressRefMobile.value, e.clientX)
}

function seekByClientX(el: HTMLElement | undefined, clientX: number) {
  if (!el || !duration.value) return
  const rect = el.getBoundingClientRect()
  if (!rect.width) return
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  seekTo(ratio * duration.value)
}

function seekTo(seconds: number) {
  if (!duration.value) return
  const clamped = Math.max(0, Math.min(seconds, duration.value))
  if (isRemoteMode.value && remoteSnap.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (!targetId) return
    const positionMs = Math.round(clamped * 1000)
    const now = Date.now()
    remoteAnchorPosMs = positionMs
    remoteAnchorAtMs = now
    remoteSeekLockUntilMs = now + 2500
    remoteElapsedSec.value = clamped
    deviceStore.sendRemoteCommand('SEEK', { positionMs }, targetId)
    deviceStore.remotePlaybackState = { ...remoteSnap.value, positionMs, updatedAt: now }
    return
  }
  pc.seek(clamped)
}

function startDrag(e: MouseEvent) {
  if (e.button !== 0) return
  e.preventDefault()
  activeMouseCleanup?.()
  seekByClientX(progressRef.value, e.clientX)
  const move = (ev: MouseEvent) => seekByClientX(progressRef.value, ev.clientX)
  const up = () => {
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
    activeMouseCleanup = null
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
  activeMouseCleanup = up
}

function startTouchDrag(e: TouchEvent) {
  const el = progressRefMobile.value
  const touch = e.touches[0]
  if (!touch || !el || !duration.value) return
  activeTouchCleanup?.()

  const updateFromTouch = (t: Touch) => {
    const rect = el.getBoundingClientRect()
    if (!rect.width) return
    const ratio = Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width))
    mobileSeekHoverPos.value = ratio
    mobileSeekHoverTime.value = ratio * duration.value
    seekTo(ratio * duration.value)
  }

  updateFromTouch(touch)

  const move = (ev: TouchEvent) => {
    const t = ev.touches[0]
    if (!t) return
    ev.preventDefault()
    updateFromTouch(t)
  }
  const up = () => {
    mobileSeekHoverTime.value = null
    mobileSeekHoverPos.value = null
    window.removeEventListener('touchmove', move)
    window.removeEventListener('touchend', up)
    window.removeEventListener('touchcancel', up)
    activeTouchCleanup = null
  }
  window.addEventListener('touchmove', move, { passive: false })
  window.addEventListener('touchend', up)
  window.addEventListener('touchcancel', up)
  activeTouchCleanup = up
}

function togglePlay() {
  void togglePlayPause()
}

// ─── Queue management ────────────────────────────────────────
const playerStore = usePlayerStore()
const localQueue = ref<{ key: string; track: PlaybackTrack }[]>([])

watch(
  () => [...playerStore.queue],
  (synced) => {
    localQueue.value = synced.map((track, index) => ({
      key: `${track.id}-${index}`,
      track,
    }))
  },
  { immediate: true },
)

function onReorder(event: { newIndex: number; oldIndex: number }) {
  queueManager.reorderQueue(event.oldIndex, event.newIndex)
  playerStore.updateQueue(queueManager.all())
}

function playQueueItem(index: number) {
  const target = localQueue.value[index]
  if (target) {
    void playerStore.playTrack(target.track)
  }
}

function removeFromQueue(index: number) {
  const q = [...playerStore.queue]
  q.splice(index, 1)
  playerStore.updateQueue(q)
}

// ─── Mobile: pull-to-close swipe gesture ─────────────────────
const swipeStartY = ref(0)
const swipeProgress = ref(0)
const isSwiping = ref(false)
const mobileContainerRef = ref<HTMLElement | null>(null)
const mobileScrollRef = ref<HTMLElement | null>(null)

function onSwipeEnd() {
  if (isSwiping.value && swipeProgress.value > 0.4) {
    close()
  }
  swipeProgress.value = 0
  isSwiping.value = false
}

function onSwipeMove(e: TouchEvent) {
  if (!isSwiping.value) return
  const touch = e.touches[0]
  if (!touch) return
  const delta = touch.clientY - swipeStartY.value
  if (delta <= 0) {
    swipeProgress.value = 0
    return
  }
  // Only block native scroll once user is clearly pulling downward to dismiss
  if (delta > 8) {
    e.preventDefault()
  }
  swipeProgress.value = Math.max(0, Math.min(1, delta / 200))
}

function onSwipeStart(e: TouchEvent) {
  const target = e.target as HTMLElement | null
  // Don't hijack drag on sliders, buttons, artwork swipe zone, queue sheet, or scrollable tabs
  if (
    target?.closest('[role="slider"], .scroll-thin, .artwork-swipe-zone') ||
    mobileTab.value !== 'now-playing' ||
    showMobileQueue.value
  ) {
    isSwiping.value = false
    return
  }
  const scroller = mobileScrollRef.value
  if (scroller && scroller.scrollTop > 4) {
    isSwiping.value = false
    return
  }
  const touch = e.touches[0]
  if (!touch) return
  swipeStartY.value = touch.clientY
  isSwiping.value = true
}

const showAddToPlaylist = ref(false)
const showMobileActions = ref(false)
const { openShareStudio } = useSocialShare()

function onMobileActionLike() {
  showMobileActions.value = false
  toggleLike()
}
function onMobileActionAddToPlaylist() {
  showMobileActions.value = false
  showAddToPlaylist.value = true
}
function onMobileActionShare() {
  showMobileActions.value = false
  if (!currentTrack.value) return
  openShareStudio({
    artistName: currentTrack.value.artistName,
    coverUrl: currentTrack.value.coverUrl,
    id: currentTrack.value.id,
    lyricLines: parsedLines.value.map((l) => l.text).filter(Boolean).slice(0, 6),
    title: currentTrack.value.title,
    type: 'track',
  })
}
function onMobileActionLyrics() {
  showMobileActions.value = false
  mobileTab.value = mobileTab.value === 'lyrics' ? 'now-playing' : 'lyrics'
}
function onMobileActionQueue() {
  showMobileActions.value = false
  showMobileQueue.value = true
}
const trackId = computed(() => currentTrack.value?.id)
const { liked, toggleLike } = useTrackLike(trackId)

// ─── Synced lyrics ───────────────────────────────────────────
const lyricsApi = useLyricsApi()
const lyricsContent = ref<null | string>(null)
const lyricsType = ref<'lrc' | 'plain'>('plain')
const lyricsLanguage = ref<string>('fa')
const lyricsLoading = ref(false)
const parsedLines = ref<ParsedLine[]>([])
const hasLyrics = computed(() => parsedLines.value.length > 0)
const showDesktopPanel = computed<'lyrics' | 'queue' | null>(() => {
  if (desktopPanel.value === 'queue') return 'queue'
  if (desktopPanel.value === 'lyrics' && (lyricsLoading.value || hasLyrics.value)) return 'lyrics'
  return null
})
watch([lyricsLoading, hasLyrics], ([loading, exists]) => {
  if (!loading && !exists && mobileTab.value === 'lyrics') {
    mobileTab.value = 'now-playing'
  }
})
let lyricsFetchGen = 0

const lyricsDirection = computed<'ltr' | 'rtl'>(() => {
  const lang = lyricsLanguage.value?.trim().toLowerCase()
  const rtlLanguages =
    /^(fa|fas|far|persian|farsi|ar|ara|arabic|ur|urd|urdu|he|heb|hebrew|ps|pus|pashto|sd|sindhi|ug|uyghur|yi|yiddish)([-_].*)?$/
  return rtlLanguages.test(lang ?? '') ? 'rtl' : 'ltr'
})

const isRtlLyrics = computed(() => {
  if (parsedLines.value.length > 0) {
    let rtlCount = 0
    let nonEmpty = 0
    for (const line of parsedLines.value) {
      if (!line.text.trim()) continue
      nonEmpty++
      if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(line.text)) {
        rtlCount++
      }
    }
    if (nonEmpty > 0) return rtlCount > nonEmpty / 2
  }
  return lyricsDirection.value === 'rtl'
})

const activeLineIdx = computed(() => {
  if (lyricsType.value !== 'lrc') return -1
  const t = currentTime.value
  const lines = parsedLines.value
  for (let i = lines.length - 1; i >= 0; i--) {
    if (t >= lines[i]!.timeSeconds) return i
  }
  return -1
})

const prevLineText = computed(() => {
  const idx = activeLineIdx.value
  return idx > 0 ? (parsedLines.value[idx - 1]?.text ?? null) : null
})

const activeLineText = computed(() => {
  const idx = activeLineIdx.value
  return idx >= 0 ? (parsedLines.value[idx]?.text ?? null) : null
})

const nextLineText = computed(() => {
  const idx = activeLineIdx.value
  if (idx < 0) return parsedLines.value[0]?.text ?? null
  return idx + 1 < parsedLines.value.length ? (parsedLines.value[idx + 1]?.text ?? null) : null
})

async function fetchLyrics(id: number | string | undefined) {
  const gen = ++lyricsFetchGen
  if (!id) {
    lyricsContent.value = null
    parsedLines.value = []
    lyricsLoading.value = false
    return
  }
  lyricsLoading.value = true
  try {
    const data = await lyricsApi.getTrackLyrics(id, undefined, { silent: true })
    if (gen !== lyricsFetchGen) return
    if (data?.content) {
      lyricsContent.value = data.content
      const hasTimestamps = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/.test(data.content)
      lyricsType.value = data.type === 'lrc' && hasTimestamps ? 'lrc' : 'plain'
      lyricsLanguage.value = data.language || 'fa'
    } else {
      lyricsContent.value = null
      lyricsType.value = 'plain'
      lyricsLanguage.value = 'fa'
    }
  } catch {
    if (gen !== lyricsFetchGen) return
    lyricsContent.value = null
    lyricsLanguage.value = 'fa'
  } finally {
    if (gen === lyricsFetchGen) {
      lyricsLoading.value = false
    }
  }
}

watch(
  () => currentTrack.value?.id,
  async (id) => {
    await fetchLyrics(id)
  },
)

watch(
  [() => lyricsContent.value, () => lyricsType.value],
  () => {
    if (!lyricsContent.value) {
      parsedLines.value = []
      return
    }
    parsedLines.value =
      lyricsType.value === 'lrc'
        ? parseLRCLines(lyricsContent.value)
        : parsePlainLines(lyricsContent.value)
  },
  { immediate: true },
)

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('popstate', close)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('popstate', close)
  activeMouseCleanup?.()
  activeTouchCleanup?.()
  if (isOpen.value) {
    document.body.style.overflow = savedBodyOverflow
  }
})
function isPersianText(text?: null | string): boolean {
  if (!text) return true
  return checkPersianText(text)
}
</script>

<style scoped>
.fullscreen-root {
  transition: background 0.7s cubic-bezier(0.19, 1, 0.22, 1);
}

.fullscreen-enter-active,
.fullscreen-leave-active {
  transition:
    opacity 0.4s cubic-bezier(0.19, 1, 0.22, 1),
    transform 0.4s cubic-bezier(0.19, 1, 0.22, 1);
}
.fullscreen-enter-from,
.fullscreen-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 150ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.panel-crossfade-enter-active,
.panel-crossfade-leave-active {
  transition:
    opacity 200ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, transform;
}
.panel-crossfade-enter-from {
  opacity: 0;
  transform: translate3d(0, 10px, 0);
}
.panel-crossfade-leave-to {
  opacity: 0;
  transform: translate3d(0, -8px, 0);
}

.mode-switch-enter-active,
.mode-switch-leave-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
.mode-switch-enter-from {
  opacity: 0;
  transform: translate3d(0, 12px, 0) scale(0.985);
}
.mode-switch-leave-to {
  opacity: 0;
  transform: translate3d(0, -10px, 0) scale(0.985);
}

.mobile-lyric-preview {
  contain: layout style paint;
  transform: translateZ(0);
}

.mobile-lyric-viewport {
  contain: layout style paint;
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(0, 0, 0, 0.7) 14%,
    black 30%,
    black 70%,
    rgba(0, 0, 0, 0.7) 86%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(0, 0, 0, 0.7) 14%,
    black 30%,
    black 70%,
    rgba(0, 0, 0, 0.7) 86%,
    transparent 100%
  );
}

.mobile-lyric-stack {
  backface-visibility: hidden;
  will-change: transform, opacity;
}

.lyric-line-enter-active,
.lyric-line-leave-active {
  transition:
    opacity 560ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 680ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 560ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, opacity, filter;
}
.lyric-line-leave-active {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.lyric-line-enter-from {
  opacity: 0;
  filter: blur(0.8px);
  transform: translate3d(0, 14px, 0) scale(0.975);
}
.lyric-line-leave-to {
  opacity: 0;
  filter: blur(0.8px);
  transform: translate3d(0, -14px, 0) scale(0.975);
}

@keyframes eq-bar {
  0%,
  100% {
    height: 0.5rem;
  }
  50% {
    height: 2.25rem;
  }
}
.eq-bar-anim {
  animation: eq-bar 0.9s ease-in-out infinite;
}

@keyframes eq-bar-sm {
  0%,
  100% {
    height: 0.25rem;
  }
  50% {
    height: 0.85rem;
  }
}
.eq-bar-anim-sm {
  animation: eq-bar-sm 0.85s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.4;
  }
  50% {
    opacity: 0.15;
  }
}
.animate-pulse {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes cover-glow {
  0%,
  100% {
    box-shadow:
      0 0 60px rgba(16, 185, 129, 0.16),
      0 0 110px rgba(16, 185, 129, 0.08);
  }
  50% {
    box-shadow:
      0 0 80px rgba(16, 185, 129, 0.28),
      0 0 140px rgba(16, 185, 129, 0.14);
  }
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
.cover-breathe {
  animation: cover-breathe 5.5s ease-in-out infinite;
  will-change: transform;
}

.mobile-sheet-enter-active,
.mobile-sheet-leave-active {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.mobile-sheet-enter-from,
.mobile-sheet-leave-to {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .cover-breathe,
  .mobile-sheet-enter-active,
  .mobile-sheet-leave-active {
    animation: none !important;
    transition: none !important;
  }
}

.cover-glow {
  animation: cover-glow 3s ease-in-out infinite;
}

@keyframes shimmer-pulse {
  0%,
  100% {
    opacity: 0.08;
  }
  50% {
    opacity: 0.18;
  }
}
.shimmer {
  animation: shimmer-pulse 1.5s ease-in-out infinite;
}

.ease-spring {
  transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
}

.fs-font-fa,
.fs-font-fa * {
  font-family: 'IRANYekanWeb', 'Vazirmatn', system-ui, -apple-system, sans-serif !important;
}

.fs-font-latin,
.fs-font-latin * {
  font-family: 'Lexend', 'Inter', system-ui, -apple-system, sans-serif !important;
}

.fs-split-move {
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fs-split-enter-active,
.fs-split-leave-active {
  transition:
    opacity 320ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fs-split-enter-from,
.fs-split-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.985);
}

@media (prefers-reduced-motion: reduce) {
  .fs-split-move,
  .fs-split-enter-active,
  .fs-split-leave-active {
    transition: none !important;
  }
}

.scroll-thin {
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.12) transparent;
}

@media (prefers-reduced-motion: reduce) {
  .fullscreen-root,
  .fullscreen-enter-active,
  .fullscreen-leave-active,
  .fade-enter-active,
  .fade-leave-active,
  .mobile-swipe-sheet,
  .ease-spring {
    transition: none !important;
  }
  .fullscreen-enter-from,
  .fullscreen-leave-to {
    transform: none;
    opacity: 1;
  }
  .cover-glow,
  .animate-pulse,
  .shimmer,
  .eq-bar-anim,
  .eq-bar-anim-sm {
    animation: none !important;
  }
  .lyric-line-enter-active,
  .lyric-line-leave-active,
  .mode-switch-enter-active,
  .mode-switch-leave-active,
  .panel-crossfade-enter-active,
  .panel-crossfade-leave-active {
    transition: none !important;
  }
  .lyric-line-enter-from,
  .lyric-line-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
