<template>
  <div dir="rtl" class="library-page relative min-h-full w-full pb-10">
    <!-- Subtle Ambient Glow -->
    <div class="library-ambient pointer-events-none fixed inset-0" aria-hidden="true" />

    <div class="relative z-10 mx-auto w-full max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-8">
      <!-- ════════════════════════════════════════ -->
      <!-- COMPACT EDITORIAL HEADER                 -->
      <!-- ════════════════════════════════════════ -->
      <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="min-w-0">
          <h1 class="text-primary text-2xl font-black tracking-tight sm:text-3xl">کتابخانه</h1>
          <p class="text-secondary mt-1 text-sm">موسیقی‌هایی که برای خودت جمع کردی.</p>
        </div>

        <button
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover focus-visible:outline-accent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-sm transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-10"
          @click="openCreateDialog"
        >
          <Plus aria-hidden="true" class="h-4 w-4" />
          <span>ساخت پلی‌لیست</span>
        </button>
      </header>

      <!-- ════════════════════════════════════════ -->
      <!-- TAB NAVIGATION — Sticky on Mobile        -->
      <!-- ════════════════════════════════════════ -->
      <div class="bg-surface-1/85 sticky top-0 z-20 -mx-4 mt-4 px-4 py-2 backdrop-blur-xl sm:static sm:mx-0 sm:mt-5 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div
          class="glass-panel no-scrollbar flex snap-x snap-proximity gap-1 overflow-x-auto rounded-2xl p-1.5"
          role="tablist"
          aria-label="بخش‌های کتابخانه"
        >
          <button
            v-for="tab in tabs"
            :key="tab.id"
            :id="`lib-tab-${tab.id}`"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :aria-controls="`lib-panel-${tab.id}`"
            type="button"
            class="library-tab focus-visible:outline-accent flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-xl border border-transparent px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition sm:min-h-10 sm:px-4 sm:text-sm"
            :class="
              activeTab === tab.id
                ? 'bg-accent/15 border-accent/35 text-primary'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="selectTab(tab.id)"
          >
            <component
              :is="tab.icon"
              aria-hidden="true"
              class="h-4 w-4 shrink-0"
              :class="activeTab === tab.id ? 'text-accent' : ''"
            />
            <span>{{ tab.label }}</span>
            <span
              v-if="tab.count !== undefined"
              class="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums"
              :class="
                activeTab === tab.id
                  ? 'bg-accent/20 text-accent'
                  : 'bg-surface-3/90 text-tertiary'
              "
            >
              {{ toPersianDigits(tab.count) }}
            </span>
          </button>
        </div>
      </div>

      <!-- ════════════════════════════════════════ -->
      <!-- TAB CONTENT                              -->
      <!-- ════════════════════════════════════════ -->
      <div class="mt-6">
        <!-- Initial Loading Skeleton -->
        <div v-if="initialLoading" class="space-y-8" aria-busy="true">
          <div class="space-y-3">
            <div class="shimmer h-5 w-36 rounded-lg" />
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              <div v-for="j in 6" :key="`pl-sk-${j}`" class="shimmer aspect-square w-full rounded-2xl" />
            </div>
          </div>
          <div class="space-y-3">
            <div class="shimmer h-5 w-40 rounded-lg" />
            <div class="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7">
              <div v-for="j in 7" :key="`ar-sk-${j}`" class="shimmer aspect-square w-full rounded-full" />
            </div>
          </div>
        </div>

        <template v-else>
          <!-- ──── OVERVIEW TAB (همه) ──── -->
          <div
            v-if="activeTab === 'overview'"
            id="lib-panel-overview"
            role="tabpanel"
            aria-labelledby="lib-tab-overview"
            class="space-y-7 sm:space-y-8"
          >
            <!-- Mobile Quick-Access 2-Column Spotify-Style Grid -->
            <section class="grid grid-cols-2 gap-2.5 sm:hidden" aria-label="دسترسی سریع کتابخانه">
              <button
                type="button"
                class="glass-panel flex min-h-[54px] items-center gap-2.5 overflow-hidden rounded-xl pe-2.5 text-start transition active:scale-[0.98]"
                @click="selectTab('tracks')"
              >
                <div class="flex h-13.5 w-13.5 shrink-0 items-center justify-center bg-linear-to-br from-emerald-500/80 via-teal-500/70 to-amber-400/70 text-white">
                  <Heart aria-hidden="true" class="h-5 w-5" fill="currentColor" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate text-xs font-bold">آهنگ‌های پسندیده</p>
                  <p class="text-tertiary truncate text-[10px] tabular-nums">
                    {{ toPersianDigits(likedTracks.length) }} آهنگ
                  </p>
                </div>
              </button>

              <RouterLink
                v-for="playlist in overviewPlaylists.slice(0, 3)"
                :key="`mob-quick-${playlist.id}`"
                :to="`/playlist/${playlist.id}`"
                class="glass-panel flex min-h-[54px] items-center gap-2.5 overflow-hidden rounded-xl pe-2.5 text-start transition active:scale-[0.98]"
              >
                <div class="bg-surface-2 flex h-13.5 w-13.5 shrink-0 items-center justify-center overflow-hidden">
                  <img
                    v-if="playlist.cover_url"
                    :src="playlist.cover_url"
                    :alt="playlist.name"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="onImgError"
                  />
                  <ListMusic v-else aria-hidden="true" class="text-muted h-5 w-5" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate text-xs font-bold">
                    <bdi>{{ playlist.name }}</bdi>
                  </p>
                  <p class="text-tertiary truncate text-[10px] tabular-nums">
                    {{ toPersianDigits(playlist.track_count ?? 0) }} آهنگ
                  </p>
                </div>
              </RouterLink>
            </section>

            <!-- 1. پلی‌لیست‌های تو -->
            <section aria-labelledby="overview-playlists-title">
              <div class="mb-3.5 flex items-center justify-between gap-3">
                <h2 id="overview-playlists-title" class="text-primary text-base font-bold sm:text-lg">
                  پلی‌لیست‌های تو
                </h2>
                <button
                  type="button"
                  class="text-secondary hover:text-accent inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold transition sm:text-sm"
                  @click="selectTab('playlists')"
                >
                  <span>مشاهده همه</span>
                  <ArrowLeft aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>

              <div
                v-if="sectionErrors.playlists"
                class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-4 text-sm"
                role="alert"
              >
                <span>بارگذاری پلی‌لیست‌ها انجام نشد.</span>
                <button
                  type="button"
                  class="font-semibold underline underline-offset-4"
                  @click="fetchPlaylists"
                >
                  تلاش دوباره
                </button>
              </div>

              <div
                v-else
                class="no-scrollbar -mx-4 flex snap-x snap-proximity gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              >
                <!-- Quick Create Playlist Card -->
                <button
                  type="button"
                  class="group border-border-default bg-surface-1/70 hover:border-accent/45 hover:bg-surface-2/80 focus-visible:outline-accent flex w-[148px] shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-3 text-center transition sm:w-auto sm:shrink"
                  @click="openCreateDialog"
                >
                  <div
                    class="bg-accent/12 text-accent group-hover:bg-accent group-hover:text-accent-text flex aspect-square w-full max-w-[96px] items-center justify-center rounded-2xl transition"
                  >
                    <Plus aria-hidden="true" class="h-8 w-8" />
                  </div>
                  <div class="px-1">
                    <p class="text-primary text-sm font-bold">ساخت پلی‌لیست</p>
                    <p class="text-tertiary mt-0.5 text-[11px]">مجموعه جدید بساز</p>
                  </div>
                </button>

                <!-- Pinned Favorites Playlist Card (liked tracks as a playlist, not a separate panel) -->
                <article
                  class="library-card glass-panel group relative w-[156px] shrink-0 snap-start rounded-2xl p-2.5 sm:w-auto sm:shrink"
                >
                  <div class="border-border-subtle relative mb-2.5 aspect-square overflow-hidden rounded-xl border bg-linear-to-br from-teal-400 via-emerald-500 to-amber-400">
                    <button
                      type="button"
                      class="flex h-full w-full items-center justify-center text-slate-950"
                      aria-label="باز کردن پلی‌لیست آهنگ‌های پسندیده"
                      @click="selectTab('tracks')"
                    >
                      <Heart aria-hidden="true" class="h-10 w-10 transition-transform duration-300 motion-safe:group-hover:scale-110" fill="currentColor" />
                    </button>
                    <div
                      v-if="likedTracks.length"
                      class="play-overlay pointer-events-none absolute inset-0 flex items-end justify-end p-2 opacity-100 transition-opacity duration-200 sm:items-center sm:justify-center sm:p-0 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        aria-label="پخش آهنگ‌های پسندیده"
                        class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition hover:scale-105 sm:h-11 sm:w-11"
                        @click.stop="playTracks(allLikedTrackItems, 0)"
                      >
                        <Play aria-hidden="true" class="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="block min-w-0 w-full px-0.5 text-start"
                    @click="selectTab('tracks')"
                  >
                    <p class="text-primary truncate text-sm font-bold">آهنگ‌های پسندیده</p>
                    <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                      پلی‌لیست • {{ toPersianDigits(likedTracks.length) }} آهنگ
                    </p>
                  </button>
                </article>

                <article
                  v-for="playlist in overviewPlaylists"
                  :key="playlist.id"
                  class="library-card glass-panel group relative w-[156px] shrink-0 snap-start rounded-2xl p-2.5 sm:w-auto sm:shrink"
                >
                  <div class="bg-surface-2 border-border-subtle relative mb-2.5 aspect-square overflow-hidden rounded-xl border">
                    <RouterLink
                      :to="`/playlist/${playlist.id}`"
                      class="block h-full w-full"
                    >
                      <img
                        v-if="playlist.cover_url"
                        :src="playlist.cover_url"
                        :alt="playlist.name"
                        loading="lazy"
                        class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                        @error="onImgError"
                      />
                      <div
                        v-else
                        class="playlist-fallback flex h-full w-full items-center justify-center"
                      >
                        <ListMusic aria-hidden="true" class="text-muted h-8 w-8" />
                      </div>
                    </RouterLink>

                    <span
                      class="visibility-badge absolute inset-s-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    >
                      <Globe v-if="playlist.is_public" aria-hidden="true" class="h-3 w-3" />
                      <Lock v-else aria-hidden="true" class="h-3 w-3" />
                      <span>{{ playlist.is_public ? 'عمومی' : 'خصوصی' }}</span>
                    </span>

                    <div
                      class="play-overlay pointer-events-none absolute inset-0 flex items-end justify-end p-2 opacity-100 transition-opacity duration-200 sm:items-center sm:justify-center sm:p-0 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        :aria-label="`پخش پلی‌لیست ${playlist.name}`"
                        class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition hover:scale-105 sm:h-11 sm:w-11"
                        @click.stop="playPlaylist(playlist.id)"
                      >
                        <Play aria-hidden="true" class="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                    </div>
                  </div>

                  <RouterLink :to="`/playlist/${playlist.id}`" class="block min-w-0 px-0.5">
                    <p class="text-primary truncate text-sm font-semibold">
                      <bdi>{{ playlist.name }}</bdi>
                    </p>
                    <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                      {{ toPersianDigits(playlist.track_count ?? 0) }} آهنگ
                    </p>
                  </RouterLink>
                </article>
              </div>
            </section>

            <!-- 2. هنرمندان دنبال‌شده -->
            <section aria-labelledby="overview-artists-title">
              <div class="mb-3.5 flex items-center justify-between gap-3">
                <h2 id="overview-artists-title" class="text-primary text-base font-bold sm:text-lg">
                  هنرمندان دنبال‌شده
                </h2>
                <button
                  type="button"
                  class="text-secondary hover:text-accent inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold transition sm:text-sm"
                  @click="selectTab('artists')"
                >
                  <span>مشاهده همه</span>
                  <ArrowLeft aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>

              <div
                v-if="sectionErrors.artists"
                class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-4 text-sm"
                role="alert"
              >
                <span>بارگذاری هنرمندان انجام نشد.</span>
                <button
                  type="button"
                  class="font-semibold underline underline-offset-4"
                  @click="fetchArtists(1)"
                >
                  تلاش دوباره
                </button>
              </div>

              <div
                v-else-if="overviewArtists.length"
                class="no-scrollbar -mx-4 flex snap-x snap-proximity gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7"
              >
                <RouterLink
                  v-for="artist in overviewArtists"
                  :key="artist.artist_id"
                  :to="{ name: 'artist.detail', params: { id: artist.artist_id } }"
                  class="library-card glass-panel group flex w-[118px] shrink-0 snap-start flex-col items-center rounded-2xl p-3 text-center sm:w-auto sm:shrink"
                >
                  <div
                    class="bg-surface-2 border-border-subtle mb-2.5 aspect-square w-full max-w-[120px] overflow-hidden rounded-full border"
                  >
                    <img
                      v-if="artist.cover_url"
                      :src="artist.cover_url"
                      :alt="artist.name"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full w-full items-center justify-center">
                      <User aria-hidden="true" class="text-muted h-8 w-8" />
                    </div>
                  </div>
                  <p class="text-primary w-full truncate text-sm font-bold">
                    <bdi>{{ artist.name }}</bdi>
                  </p>
                  <p class="text-tertiary mt-0.5 text-[11px]">هنرمند</p>
                </RouterLink>
              </div>

              <div
                v-else
                class="border-border-default bg-surface-1/50 flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed px-5 py-6 text-center sm:flex-row sm:text-start"
              >
                <div class="flex items-center gap-3">
                  <div class="bg-surface-2 text-tertiary flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                    <Users aria-hidden="true" class="h-5 w-5" />
                  </div>
                  <div>
                    <p class="text-primary text-sm font-bold">هنوز هنرمندی را دنبال نمی‌کنی</p>
                    <p class="text-tertiary text-xs">هنرمندان محبوبت را دنبال کن تا همیشه در دسترس باشند.</p>
                  </div>
                </div>
                <RouterLink
                  :to="{ name: 'search' }"
                  class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition"
                >
                  <Compass aria-hidden="true" class="h-3.5 w-3.5" />
                  کشف هنرمندان
                </RouterLink>
              </div>
            </section>

            <!-- 3. آلبوم‌های ذخیره‌شده (آهنگ‌های پسندیده به عنوان پلی‌لیست در بخش پلی‌لیست‌ها نمایش داده می‌شود) -->
            <div class="grid grid-cols-1 gap-6">
              <section
                aria-labelledby="overview-albums-title"
                class="glass-panel rounded-3xl p-4 sm:p-5"
              >
                <div class="mb-3.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5">
                    <div class="bg-surface-2 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
                      <Disc3 aria-hidden="true" class="h-4 w-4" />
                    </div>
                    <h2 id="overview-albums-title" class="text-primary text-base font-bold">
                      آلبوم‌های ذخیره‌شده
                    </h2>
                  </div>

                  <button
                    type="button"
                    class="text-secondary hover:text-accent inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold transition"
                    @click="selectTab('albums')"
                  >
                    <span>مشاهده همه</span>
                    <ArrowLeft aria-hidden="true" class="h-4 w-4" />
                  </button>
                </div>

                <div
                  v-if="sectionErrors.albums"
                  class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-4 text-sm"
                  role="alert"
                >
                  <span>بارگذاری آلبوم‌ها انجام نشد.</span>
                  <button
                    type="button"
                    class="font-semibold underline underline-offset-4"
                    @click="fetchAlbums(1)"
                  >
                    تلاش دوباره
                  </button>
                </div>

                <div
                  v-else-if="overviewAlbums.length"
                  class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6"
                >
                  <article
                    v-for="album in overviewAlbums"
                    :key="album.album_id"
                    class="library-card bg-surface-1/80 border-border-subtle group relative rounded-2xl border p-2"
                  >
                    <div class="bg-surface-2 relative mb-2 aspect-square overflow-hidden rounded-xl">
                      <RouterLink
                        :to="{ name: 'album.detail', params: { id: album.album_id } }"
                        class="block h-full w-full"
                      >
                        <img
                          v-if="album.cover_url"
                          :src="album.cover_url"
                          :alt="album.title"
                          loading="lazy"
                          class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                          @error="onImgError"
                        />
                        <div v-else class="flex h-full items-center justify-center">
                          <Images aria-hidden="true" class="text-muted h-7 w-7" />
                        </div>
                      </RouterLink>
                      <div
                        class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <button
                          type="button"
                          :aria-label="`پخش آلبوم ${album.title}`"
                          class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full shadow-lg"
                          @click.stop="playAlbum(album.album_id)"
                        >
                          <Play aria-hidden="true" class="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <RouterLink
                      :to="{ name: 'album.detail', params: { id: album.album_id } }"
                      class="block min-w-0 px-0.5"
                    >
                      <p class="text-primary truncate text-xs font-semibold sm:text-sm">
                        <bdi>{{ album.title }}</bdi>
                      </p>
                      <p class="text-tertiary truncate text-[11px]">
                        <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                      </p>
                    </RouterLink>
                  </article>
                </div>

                <div
                  v-else
                  class="border-border-subtle flex flex-col items-center gap-2.5 rounded-2xl border border-dashed px-4 py-10 text-center"
                >
                  <Disc3 aria-hidden="true" class="text-tertiary h-6 w-6" />
                  <p class="text-primary text-sm font-bold">آلبومی ذخیره نشده است</p>
                  <p class="text-tertiary text-xs">آلبوم‌های محبوبت را برای دسترسی سریع ذخیره کن.</p>
                </div>
              </section>
            </div>
          </div>

          <!-- ──── TRACKS TAB ──── -->
          <section
            v-if="activeTab === 'tracks'"
            id="lib-panel-tracks"
            role="tabpanel"
            aria-labelledby="lib-tab-tracks"
            aria-live="polite"
          >
            <!-- Liked Songs Hero Banner -->
            <div
              class="border-border-subtle relative mb-5 overflow-hidden rounded-3xl border bg-linear-to-bl from-teal-500/20 via-emerald-500/10 to-amber-400/10 p-5 sm:p-6"
            >
              <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-center gap-4">
                  <div
                    class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-teal-400 via-emerald-500 to-amber-400 text-slate-950 shadow-[0_12px_32px_rgba(45,212,191,0.3)] sm:h-20 sm:w-20"
                  >
                    <Heart aria-hidden="true" class="h-8 w-8 sm:h-10 sm:w-10" fill="currentColor" />
                  </div>
                  <div class="min-w-0">
                    <p class="text-accent text-xs font-semibold">کتابخانه شخصی</p>
                    <h2 class="text-primary mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      آهنگ‌های پسندیده
                    </h2>
                    <p class="text-secondary mt-1 text-xs tabular-nums sm:text-sm">
                      {{ toPersianDigits(likedTracks.length) }} آهنگ ذخیره‌شده
                    </p>
                  </div>
                </div>

                <div v-if="filteredTracks.length" class="flex items-center gap-2.5">
                  <button
                    type="button"
                    class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-bold shadow-[0_8px_24px_color-mix(in_srgb,var(--accent)_35%,transparent)] transition active:scale-95"
                    @click="playTracks(filteredTracks, 0)"
                  >
                    <Play aria-hidden="true" class="h-4 w-4" fill="currentColor" />
                    <span>پخش همه</span>
                  </button>
                  <button
                    type="button"
                    class="bg-surface-2/80 border-border-default text-primary hover:bg-surface-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition active:scale-95"
                    @click="playShuffledLiked"
                  >
                    <Shuffle aria-hidden="true" class="h-4 w-4" />
                    <span>تصادفی</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <p class="text-secondary text-xs font-semibold sm:text-sm">
                {{ toPersianDigits(filteredTracks.length) }} نتیجه
              </p>

              <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                <div class="relative min-w-0 flex-1 basis-full sm:flex-initial sm:basis-auto">
                  <label for="library-track-filter" class="sr-only">جستجو در آهنگ‌های پسندیده</label>
                  <Search
                    aria-hidden="true"
                    class="text-tertiary pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  />
                  <input
                    id="library-track-filter"
                    v-model="trackFilter"
                    type="text"
                    placeholder="فیلتر آهنگ یا هنرمند..."
                    class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[44px] w-full rounded-full border py-2 ps-9 pe-4 text-base outline-none transition sm:min-h-9 sm:w-56 sm:text-xs"
                  />
                </div>

                <div class="relative min-w-0 flex-1 sm:flex-initial">
                  <label for="library-track-sort" class="sr-only">مرتب‌سازی آهنگ‌ها</label>
                  <select
                    id="library-track-sort"
                    v-model="sortBy"
                    class="library-select bg-surface-2/80 border-border-default text-primary focus:border-accent min-h-[44px] w-full appearance-none rounded-full border py-2 ps-4 pe-9 text-xs font-medium outline-none transition sm:min-h-9 sm:w-auto"
                  >
                    <option
                      v-for="option in sortOptions"
                      :key="option.value"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    class="text-tertiary pointer-events-none absolute inset-e-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  />
                </div>

                <button
                  type="button"
                  class="bg-surface-2/80 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition sm:h-9 sm:w-9"
                  :aria-label="viewMode === 'grid' ? 'نمایش فهرستی' : 'نمایش شبکه‌ای'"
                  :aria-pressed="viewMode === 'list'"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.tracks"
              class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-5 text-center text-sm"
              role="alert"
            >
              <span>بارگذاری آهنگ‌ها انجام نشد.</span>
              <button
                type="button"
                class="font-semibold underline underline-offset-4"
                @click="fetchTracks(1)"
              >
                تلاش دوباره
              </button>
            </div>

            <!-- Tracks Grid View -->
            <div
              v-else-if="filteredTracks.length && viewMode === 'grid'"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              <article
                v-for="(item, index) in filteredTracks"
                :key="item.track_id"
                class="library-card glass-panel group relative rounded-2xl p-2.5"
              >
                <div class="bg-surface-2 border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border">
                  <RouterLink
                    :to="{ name: 'track.detail', params: { id: item.track_id } }"
                    class="block h-full w-full"
                  >
                    <img
                      v-if="item.cover_url"
                      :src="item.cover_url"
                      :alt="item.title"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Music aria-hidden="true" class="text-muted h-8 w-8" />
                    </div>
                  </RouterLink>

                  <div
                    class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <button
                      type="button"
                      :aria-label="`پخش ${item.title}`"
                      class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
                      @click.stop="playTracks(filteredTracks, index)"
                    >
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <RouterLink
                  :to="{ name: 'track.detail', params: { id: item.track_id } }"
                  class="block"
                >
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ item.title }}</bdi>
                  </p>
                  <p class="text-tertiary truncate text-xs">
                    <bdi>{{ item.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </RouterLink>

                <button
                  type="button"
                  class="remove-btn absolute inset-e-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 sm:h-7 sm:w-7 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`حذف ${item.title} از پسندیده‌ها`"
                  @click.prevent.stop="removeTrack(item.track_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </article>

              <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="trackLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Tracks List View -->
            <div
              v-else-if="filteredTracks.length && viewMode === 'list'"
              class="glass-panel overflow-hidden rounded-2xl p-2"
            >
              <div
                v-for="(item, index) in filteredTracks"
                :key="item.track_id"
                class="group hover:bg-surface-hover flex items-center gap-2 rounded-xl pe-2 transition"
              >
                <TrackRow :track="item" :index="index" :queue="filteredTracks" class="min-w-0 flex-1" />
                <button
                  type="button"
                  class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 sm:h-8 sm:w-8 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`حذف ${item.title} از پسندیده‌ها`"
                  @click.stop="removeTrack(item.track_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>

              <div ref="loadMoreSentinel" class="flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="trackLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Tracks Empty State -->
            <div
              v-else
              class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
            >
              <div class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border">
                <Heart aria-hidden="true" class="h-6 w-6" />
              </div>
              <h3 class="text-primary text-base font-bold">
                {{ trackFilter.trim() ? 'نتیجه‌ای پیدا نشد' : 'هنوز آهنگی نپسندیده‌ای' }}
              </h3>
              <p class="text-tertiary max-w-sm text-sm">
                {{
                  trackFilter.trim()
                    ? 'آهنگی مطابق عبارت جستجو‌شده در لیست شما وجود ندارد.'
                    : 'روی آیکون قلب هر آهنگ بزن تا در اینجا ذخیره شود.'
                }}
              </p>
              <RouterLink
                v-if="!trackFilter.trim()"
                :to="{ name: 'search' }"
                class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                کشف موسیقی
              </RouterLink>
            </div>
          </section>

          <!-- ──── PLAYLISTS TAB ──── -->
          <section
            v-if="activeTab === 'playlists'"
            id="lib-panel-playlists"
            role="tabpanel"
            aria-labelledby="lib-tab-playlists"
            aria-live="polite"
          >
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-primary text-lg font-bold">پلی‌لیست‌های من</h2>
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:min-h-9"
                @click="openCreateDialog"
              >
                <Plus aria-hidden="true" class="h-4 w-4" />
                ساخت پلی‌لیست
              </button>
            </div>

            <div
              v-if="sectionErrors.playlists"
              class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-5 text-center text-sm"
              role="alert"
            >
              <span>بارگذاری پلی‌لیست‌ها انجام نشد.</span>
              <button
                type="button"
                class="font-semibold underline underline-offset-4"
                @click="fetchPlaylists"
              >
                تلاش دوباره
              </button>
            </div>

            <div
              v-else
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              <!-- Pinned Favorites Playlist Card -->
              <article class="library-card glass-panel group relative rounded-2xl p-2.5">
                <button
                  type="button"
                  class="block w-full text-start"
                  @click="selectTab('tracks')"
                >
                  <div class="border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border bg-linear-to-br from-teal-400 via-emerald-500 to-amber-400">
                    <div class="flex h-full w-full items-center justify-center text-slate-950">
                      <Heart aria-hidden="true" class="h-10 w-10 transition-transform duration-300 motion-safe:group-hover:scale-110" fill="currentColor" />
                    </div>
                  </div>
                  <p class="text-primary truncate text-sm font-bold">آهنگ‌های پسندیده</p>
                  <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                    پلی‌لیست • {{ toPersianDigits(likedTracks.length) }} آهنگ
                  </p>
                </button>
              </article>

              <article
                v-for="playlist in playlists"
                :key="playlist.id"
                class="library-card glass-panel group relative rounded-2xl p-2.5"
              >
                <div class="bg-surface-2 border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border">
                  <RouterLink
                    :to="`/playlist/${playlist.id}`"
                    class="block h-full w-full"
                  >
                    <img
                      v-if="playlist.cover_url"
                      :src="playlist.cover_url"
                      :alt="playlist.name"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div
                      v-else
                      class="playlist-fallback flex h-full w-full flex-col items-center justify-center gap-2"
                    >
                      <ListMusic aria-hidden="true" class="text-muted h-8 w-8" />
                      <span class="text-tertiary text-xs font-medium tabular-nums">
                        {{
                          playlist.track_count
                            ? `${toPersianDigits(playlist.track_count)} آهنگ`
                            : 'بدون آهنگ'
                        }}
                      </span>
                    </div>
                  </RouterLink>

                  <span
                    class="visibility-badge absolute inset-s-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  >
                    <Globe v-if="playlist.is_public" aria-hidden="true" class="h-3 w-3" />
                    <Lock v-else aria-hidden="true" class="h-3 w-3" />
                    <span>{{ playlist.is_public ? 'عمومی' : 'خصوصی' }}</span>
                  </span>

                  <div
                    class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <button
                      type="button"
                      :aria-label="`پخش پلی‌لیست ${playlist.name}`"
                      class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
                      @click.stop="playPlaylist(playlist.id)"
                    >
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <RouterLink :to="`/playlist/${playlist.id}`" class="block">
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ playlist.name }}</bdi>
                  </p>
                  <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                    {{ toPersianDigits(playlist.track_count ?? 0) }} آهنگ
                  </p>
                </RouterLink>

                <button
                  type="button"
                  class="remove-btn absolute inset-e-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 sm:h-7 sm:w-7 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`حذف پلی‌لیست ${playlist.name}`"
                  @click.prevent.stop="requestDeletePlaylist(playlist)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </article>
            </div>

            <div
              v-if="!playlists.length && !sectionErrors.playlists"
              class="border-border-default bg-surface-1/60 mt-5 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-12 text-center"
            >
              <div class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border">
                <ListMusic aria-hidden="true" class="h-6 w-6" />
              </div>
              <h3 class="text-primary text-base font-bold">هنوز پلی‌لیستی نداری</h3>
              <p class="text-tertiary max-w-sm text-sm">
                اولین پلی‌لیست خود را بساز و موسیقی‌هایت را مرتب کن.
              </p>
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
                @click="openCreateDialog"
              >
                <Plus aria-hidden="true" class="h-4 w-4" />
                ساخت پلی‌لیست
              </button>
            </div>
          </section>

          <!-- ──── ARTISTS TAB ──── -->
          <section
            v-if="activeTab === 'artists'"
            id="lib-panel-artists"
            role="tabpanel"
            aria-labelledby="lib-tab-artists"
            aria-live="polite"
          >
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-primary text-lg font-bold">هنرمندان دنبال‌شده</h2>
              <div class="flex items-center gap-2.5">
                <span class="text-tertiary text-xs tabular-nums">
                  {{ toPersianDigits(followedArtists.length) }} هنرمند
                </span>
                <button
                  type="button"
                  class="bg-surface-2/80 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition sm:h-9 sm:w-9"
                  :aria-label="viewMode === 'grid' ? 'نمایش فهرستی' : 'نمایش شبکه‌ای'"
                  :aria-pressed="viewMode === 'list'"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.artists"
              class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-5 text-center text-sm"
              role="alert"
            >
              <span>بارگذاری هنرمندان انجام نشد.</span>
              <button
                type="button"
                class="font-semibold underline underline-offset-4"
                @click="fetchArtists(1)"
              >
                تلاش دوباره
              </button>
            </div>

            <!-- Artists Grid View -->
            <div
              v-else-if="followedArtists.length && viewMode === 'grid'"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              <article
                v-for="artist in followedArtists"
                :key="artist.artist_id"
                class="library-card glass-panel group relative rounded-2xl p-4 text-center"
              >
                <RouterLink
                  :to="{ name: 'artist.detail', params: { id: artist.artist_id } }"
                  class="block"
                >
                  <div class="bg-surface-2 border-border-subtle mx-auto mb-3 aspect-square max-w-36 overflow-hidden rounded-full border">
                    <img
                      v-if="artist.cover_url"
                      :src="artist.cover_url"
                      :alt="artist.name"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <User aria-hidden="true" class="text-muted h-9 w-9" />
                    </div>
                  </div>
                  <p class="text-primary truncate text-sm font-bold">
                    <bdi>{{ artist.name }}</bdi>
                  </p>
                  <p class="text-tertiary mt-0.5 text-xs">هنرمند</p>
                </RouterLink>

                <button
                  type="button"
                  class="remove-btn absolute inset-e-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 sm:h-7 sm:w-7 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`لغو دنبال کردن ${artist.name}`"
                  @click.prevent.stop="unfollowArtist(artist.artist_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </article>

              <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="artistLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Artists List View -->
            <div
              v-else-if="followedArtists.length && viewMode === 'list'"
              class="glass-panel divide-border-subtle divide-y rounded-2xl p-2"
            >
              <div
                v-for="artist in followedArtists"
                :key="artist.artist_id"
                class="group hover:bg-surface-hover flex items-center gap-3 rounded-xl px-3 py-2.5 transition"
              >
                <RouterLink
                  :to="{ name: 'artist.detail', params: { id: artist.artist_id } }"
                  class="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div class="bg-surface-2 border-border-subtle h-12 w-12 shrink-0 overflow-hidden rounded-full border">
                    <img
                      v-if="artist.cover_url"
                      :src="artist.cover_url"
                      :alt="artist.name"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <User aria-hidden="true" class="text-muted h-5 w-5" />
                    </div>
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-primary truncate text-sm font-bold">
                      <bdi>{{ artist.name }}</bdi>
                    </p>
                    <p class="text-tertiary text-xs">هنرمند</p>
                  </div>
                </RouterLink>
                <button
                  type="button"
                  class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 sm:h-8 sm:w-8 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`لغو دنبال کردن ${artist.name}`"
                  @click.stop="unfollowArtist(artist.artist_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>

              <div ref="loadMoreSentinel" class="flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="artistLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Artists Empty State -->
            <div
              v-else
              class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
            >
              <div class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border">
                <Users aria-hidden="true" class="h-6 w-6" />
              </div>
              <h3 class="text-primary text-base font-bold">هنوز هنرمندی را دنبال نمی‌کنی</h3>
              <p class="text-tertiary max-w-sm text-sm">
                با دنبال کردن هنرمندان محبوبت از تازه‌ترین آثارشان باخبر شو.
              </p>
              <RouterLink
                :to="{ name: 'search' }"
                class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                کشف موسیقی
              </RouterLink>
            </div>
          </section>

          <!-- ──── ALBUMS TAB ──── -->
          <section
            v-if="activeTab === 'albums'"
            id="lib-panel-albums"
            role="tabpanel"
            aria-labelledby="lib-tab-albums"
            aria-live="polite"
          >
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-primary text-lg font-bold">آلبوم‌های ذخیره‌شده</h2>
              <div class="flex items-center gap-2.5">
                <span class="text-tertiary text-xs tabular-nums">
                  {{ toPersianDigits(likedAlbums.length) }} آلبوم
                </span>
                <button
                  type="button"
                  class="bg-surface-2/80 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition sm:h-9 sm:w-9"
                  :aria-label="viewMode === 'grid' ? 'نمایش فهرستی' : 'نمایش شبکه‌ای'"
                  :aria-pressed="viewMode === 'list'"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.albums"
              class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-5 text-center text-sm"
              role="alert"
            >
              <span>بارگذاری آلبوم‌ها انجام نشد.</span>
              <button
                type="button"
                class="font-semibold underline underline-offset-4"
                @click="fetchAlbums(1)"
              >
                تلاش دوباره
              </button>
            </div>

            <!-- Albums Grid View -->
            <div
              v-else-if="likedAlbums.length && viewMode === 'grid'"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              <article
                v-for="album in likedAlbums"
                :key="album.album_id"
                class="library-card glass-panel group relative rounded-2xl p-2.5"
              >
                <div class="bg-surface-2 border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border">
                  <RouterLink
                    :to="{ name: 'album.detail', params: { id: album.album_id } }"
                    class="block h-full w-full"
                  >
                    <img
                      v-if="album.cover_url"
                      :src="album.cover_url"
                      :alt="album.title"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Images aria-hidden="true" class="text-muted h-8 w-8" />
                    </div>
                  </RouterLink>
                  <div
                    class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <button
                      type="button"
                      :aria-label="`پخش آلبوم ${album.title}`"
                      class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
                      @click.stop="playAlbum(album.album_id)"
                    >
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <RouterLink
                  :to="{ name: 'album.detail', params: { id: album.album_id } }"
                  class="block"
                >
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ album.title }}</bdi>
                  </p>
                  <p class="text-tertiary truncate text-xs">
                    <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </RouterLink>

                <button
                  type="button"
                  class="remove-btn absolute inset-e-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 sm:h-7 sm:w-7 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`حذف آلبوم ${album.title}`"
                  @click.prevent.stop="removeAlbum(album.album_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </article>

              <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="albumLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Albums List View -->
            <div
              v-else-if="likedAlbums.length && viewMode === 'list'"
              class="glass-panel divide-border-subtle divide-y rounded-2xl p-2"
            >
              <div
                v-for="album in likedAlbums"
                :key="album.album_id"
                class="group hover:bg-surface-hover flex items-center gap-3 rounded-xl px-3 py-2.5 transition"
              >
                <RouterLink
                  :to="{ name: 'album.detail', params: { id: album.album_id } }"
                  class="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div class="bg-surface-2 border-border-subtle h-12 w-12 shrink-0 overflow-hidden rounded-lg border">
                    <img
                      v-if="album.cover_url"
                      :src="album.cover_url"
                      :alt="album.title"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Images aria-hidden="true" class="text-muted h-5 w-5" />
                    </div>
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-primary truncate text-sm font-semibold">
                      <bdi>{{ album.title }}</bdi>
                    </p>
                    <p class="text-tertiary truncate text-xs">
                      <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                    </p>
                  </div>
                </RouterLink>
                <button
                  type="button"
                  class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 sm:h-8 sm:w-8 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  :aria-label="`حذف آلبوم ${album.title}`"
                  @click.stop="removeAlbum(album.album_id)"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>

              <div ref="loadMoreSentinel" class="flex h-10 items-center justify-center">
                <LoaderCircle
                  v-if="albumLoading"
                  aria-label="در حال بارگذاری بیشتر"
                  class="text-accent h-5 w-5 motion-safe:animate-spin"
                />
              </div>
            </div>

            <!-- Albums Empty State -->
            <div
              v-else
              class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
            >
              <div class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border">
                <Images aria-hidden="true" class="h-6 w-6" />
              </div>
              <h3 class="text-primary text-base font-bold">آلبومی ذخیره نشده است</h3>
              <p class="text-tertiary max-w-sm text-sm">
                آلبوم‌های مورد علاقه‌ات را ذخیره کن تا سریع‌تر به آن‌ها دسترسی داشته باشی.
              </p>
              <RouterLink
                :to="{ name: 'search' }"
                class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                کشف موسیقی
              </RouterLink>
            </div>
          </section>

          <!-- ──── DOWNLOADS TAB (آفلاین) ──── -->
          <section
            v-if="activeTab === 'downloads'"
            id="lib-panel-downloads"
            role="tabpanel"
            aria-labelledby="lib-tab-downloads"
            aria-live="polite"
          >
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-primary text-lg font-bold">دانلودهای آفلاین</h2>
                <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                  {{ toPersianDigits(downloadedTracks.length) }} آهنگ ذخیره‌شده · حجم کل:
                  {{ formatBytesPersian(totalDownloadedBytes) }}
                </p>
              </div>
              <button
                v-if="downloadedTracks.length > 0"
                type="button"
                class="border-danger/30 bg-danger-muted text-danger-hover hover:bg-danger-subtle inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition"
                @click="clearAllDownloads"
              >
                <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
                <span>پاک‌سازی همه</span>
              </button>
            </div>

            <div
              v-if="downloadedTracks.length === 0"
              class="glass-panel flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center"
            >
              <div class="bg-surface-2 border-border-subtle flex h-14 w-14 items-center justify-center rounded-2xl border">
                <Download class="text-tertiary h-6 w-6" aria-hidden="true" />
              </div>
              <p class="text-primary text-base font-bold">هنوز آهنگی دانلود نکرده‌ای</p>
              <p class="text-tertiary max-w-sm text-xs leading-relaxed">
                در صفحه هر آهنگ روی «دانلود آفلاین» بزن تا بدون اینترنت هم قابل پخش باشد.
              </p>
            </div>

            <div v-else class="glass-panel divide-border-subtle divide-y overflow-hidden rounded-2xl">
              <div
                v-for="item in downloadedTracks"
                :key="item.id"
                class="hover:bg-surface-hover flex items-center gap-3 px-4 py-3 transition"
              >
                <button
                  type="button"
                  class="flex min-w-0 flex-1 items-center gap-3 text-start"
                  @click="playOfflineItem(item)"
                >
                  <div class="bg-surface-2 border-border-subtle h-11 w-11 shrink-0 overflow-hidden rounded-xl border">
                    <img
                      v-if="item.coverUrl"
                      :src="item.coverUrl"
                      :alt="item.title"
                      class="h-full w-full object-cover"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full w-full items-center justify-center">
                      <ListMusic class="text-tertiary h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-primary truncate text-sm font-semibold">
                      <bdi>{{ item.title }}</bdi>
                    </p>
                    <p class="text-tertiary truncate text-xs">
                      <bdi>{{ item.artistName }}</bdi> · {{ formatBytesPersian(item.sizeBytes) }}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  class="text-tertiary hover:text-danger-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition"
                  aria-label="حذف دانلود"
                  @click="removeDownload(item.id)"
                >
                  <Trash2 class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <!-- ──── HISTORY TAB ──── -->
          <section
            v-if="activeTab === 'history'"
            id="lib-panel-history"
            role="tabpanel"
            aria-labelledby="lib-tab-history"
            aria-live="polite"
          >
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-primary text-lg font-bold">پخش‌های اخیر</h2>
              <div class="flex items-center gap-2.5">
                <span class="text-tertiary text-xs tabular-nums">
                  {{ toPersianDigits(recentTracks.length) }} آهنگ
                </span>
                <button
                  type="button"
                  class="bg-surface-2/80 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition sm:h-9 sm:w-9"
                  :aria-label="viewMode === 'grid' ? 'نمایش فهرستی' : 'نمایش شبکه‌ای'"
                  :aria-pressed="viewMode === 'list'"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.history"
              class="bg-danger-muted border-danger/25 text-danger-hover flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-5 text-center text-sm"
              role="alert"
            >
              <span>بارگذاری تاریخچه پخش انجام نشد.</span>
              <button
                type="button"
                class="font-semibold underline underline-offset-4"
                @click="fetchHistory"
              >
                تلاش دوباره
              </button>
            </div>

            <!-- History Grid View -->
            <div
              v-else-if="recentTrackItems.length && viewMode === 'grid'"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              <article
                v-for="(item, index) in recentTrackItems"
                :key="item.track_id"
                class="library-card glass-panel group relative rounded-2xl p-2.5"
              >
                <div class="bg-surface-2 border-border-subtle relative mb-3 aspect-square overflow-hidden rounded-xl border">
                  <RouterLink
                    :to="{ name: 'track.detail', params: { id: item.track_id } }"
                    class="block h-full w-full"
                  >
                    <img
                      v-if="item.cover_url"
                      :src="item.cover_url"
                      :alt="item.title"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Music aria-hidden="true" class="text-muted h-8 w-8" />
                    </div>
                  </RouterLink>
                  <div
                    class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <button
                      type="button"
                      :aria-label="`پخش ${item.title}`"
                      class="bg-accent text-accent-text hover:bg-accent-hover pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
                      @click.stop="playTracks(recentTrackItems, index)"
                    >
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <RouterLink
                  :to="{ name: 'track.detail', params: { id: item.track_id } }"
                  class="block"
                >
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ item.title }}</bdi>
                  </p>
                  <p class="text-tertiary truncate text-xs">
                    <bdi>{{ item.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </RouterLink>
              </article>
            </div>

            <!-- History List View -->
            <div
              v-else-if="recentTrackItems.length && viewMode === 'list'"
              class="glass-panel overflow-hidden rounded-2xl p-2"
            >
              <TrackRow
                v-for="(item, index) in recentTrackItems"
                :key="item.track_id"
                :track="item"
                :index="index"
                :queue="recentTrackItems"
              />
            </div>

            <!-- History Empty State -->
            <div
              v-else
              class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
            >
              <div class="bg-surface-2 border-border-subtle text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl border">
                <History aria-hidden="true" class="h-6 w-6" />
              </div>
              <h3 class="text-primary text-base font-bold">تاریخچه پخشی وجود ندارد</h3>
              <p class="text-tertiary max-w-sm text-sm">
                با شروع پخش آهنگ‌ها، فهرست شنیده‌های اخیر شما در اینجا نمایش داده می‌شود.
              </p>
              <RouterLink
                :to="{ name: 'search' }"
                class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                کشف موسیقی
              </RouterLink>
            </div>
          </section>
        </template>
      </div>
    </div>

    <!-- ════════════════════════════════════════ -->
    <!-- CREATE PLAYLIST DIALOG                   -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="showCreate"
      :modal="true"
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'library-dialog flex w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] flex-col overflow-hidden rounded-3xl',
        header: 'library-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'library-dialog-content min-h-0 flex-1 overflow-y-auto p-0',
        mask: 'library-dialog-mask',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
            <Plus aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="text-primary text-sm font-bold">ساخت پلی‌لیست جدید</span>
        </div>
      </template>

      <form dir="rtl" class="space-y-4 p-4 sm:space-y-5 sm:p-6" @submit.prevent="handleCreate">
        <div>
          <label for="playlist-name" class="text-secondary mb-2 block text-xs font-semibold">
            نام پلی‌لیست
          </label>
          <input
            id="playlist-name"
            v-model="newName"
            type="text"
            placeholder="مثلاً: شب‌های تهران"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-base outline-none transition sm:min-h-10 sm:text-sm"
          />
        </div>

        <div>
          <label for="playlist-description" class="text-secondary mb-2 block text-xs font-semibold">
            توضیحات (اختیاری)
          </label>
          <textarea
            id="playlist-description"
            v-model="newDescription"
            placeholder="توضیح کوتاهی درباره حال‌وهوای این پلی‌لیست..."
            rows="3"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent w-full resize-none rounded-xl border px-4 py-2.5 text-base outline-none transition sm:text-sm"
          />
        </div>

        <div class="bg-surface-2/60 border-border-subtle flex items-center justify-between gap-3 rounded-2xl border px-4 py-3">
          <div class="min-w-0">
            <label for="playlist-public" class="text-primary block cursor-pointer text-sm font-semibold">
              {{ newIsPublic ? 'پلی‌لیست عمومی' : 'پلی‌لیست خصوصی' }}
            </label>
            <p class="text-tertiary mt-0.5 text-xs">
              {{
                newIsPublic
                  ? 'همه کاربران می‌توانند این پلی‌لیست را ببینند.'
                  : 'فقط خودت به این پلی‌لیست دسترسی داری.'
              }}
            </p>
          </div>
          <ToggleSwitch v-model="newIsPublic" input-id="playlist-public" />
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition sm:min-h-9"
            @click="showCreate = false"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="!newName.trim() || creating"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <LoaderCircle
              v-if="creating"
              aria-hidden="true"
              class="h-3.5 w-3.5 motion-safe:animate-spin"
            />
            <span>{{ creating ? 'در حال ساخت...' : 'ساخت پلی‌لیست' }}</span>
          </button>
        </div>
      </form>
    </Dialog>

    <!-- ════════════════════════════════════════ -->
    <!-- DELETE PLAYLIST CONFIRM DIALOG           -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="deleteDialogVisible"
      :modal="true"
      :closable="!deletingPlaylist"
      :dismissable-mask="!deletingPlaylist"
      :draggable="false"
      dir="rtl"
      aria-labelledby="delete-playlist-title"
      aria-describedby="delete-playlist-desc"
      :style="{ maxWidth: '26rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        content: { class: 'delete-dialog-content min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5' },
        footer: { class: 'delete-dialog-footer shrink-0 border-t px-4 py-3 sm:px-6 sm:py-4' },
        header: { class: 'delete-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4' },
        mask: { class: 'library-dialog-mask' },
        root: {
          class: 'delete-playlist-dialog flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl',
          role: 'alertdialog',
        },
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-danger/15 border-danger/25 text-danger-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
            <Trash2 aria-hidden="true" class="h-4 w-4" />
          </div>
          <h2 id="delete-playlist-title" class="text-primary text-sm font-bold">
            حذف پلی‌لیست
          </h2>
        </div>
      </template>

      <div id="delete-playlist-desc" dir="rtl" class="space-y-2">
        <p class="text-secondary text-sm leading-relaxed">
          آیا از حذف پلی‌لیست
          <strong class="text-primary font-bold">
            <bdi>«{{ deleteTarget?.name }}»</bdi>
          </strong>
          مطمئن هستی؟ این عمل قابل بازگشت نیست.
        </p>
        <p v-if="deleteTarget?.track_count" class="text-tertiary text-xs tabular-nums">
          این پلی‌لیست شامل {{ toPersianDigits(deleteTarget.track_count) }} آهنگ است.
        </p>
      </div>

      <template #footer>
        <div dir="rtl" class="flex w-full items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
            @click="cancelDeletePlaylist"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="bg-danger hover:bg-danger-hover inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
            @click="confirmDeletePlaylist"
          >
            <LoaderCircle
              v-if="deletingPlaylist"
              aria-hidden="true"
              class="h-3.5 w-3.5 motion-safe:animate-spin"
            />
            <span>{{ deletingPlaylist ? 'در حال حذف...' : 'حذف پلی‌لیست' }}</span>
          </button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowLeft,
  ChevronDown,
  Compass,
  Disc3,
  Download,
  Globe,
  Heart,
  History,
  Images,
  LayoutGrid,
  List,
  ListMusic,
  LoaderCircle,
  Lock,
  Music,
  Play,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { LibraryAlbum, LibraryArtist, LibraryTrack } from '@/services/api/library'
import type { PlaylistListItem } from '@/services/api/playlist'

import { TrackRow } from '@/components/music'
import { syncLikedTrackState } from '@/composables/player/useTrackLike'
import { useAppToast } from '@/composables/useAppToast'
import { useOfflineDownloads } from '@/composables/useOfflineDownloads'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'
import { toEnglishDigits, toPersianDigits } from '@/utils/persian'

type LibrarySectionTabId = 'albums' | 'artists' | 'downloads' | 'history' | 'playlists' | 'tracks'
type LibraryTabId = 'overview' | LibrarySectionTabId
type SortKey = 'added_at' | 'album' | 'artist' | 'title'

const VALID_TABS = new Set<LibraryTabId>([
  'albums',
  'artists',
  'downloads',
  'history',
  'overview',
  'playlists',
  'tracks',
])

const PERSIAN_NORMALIZE_MAP: Record<string, string> = {
  آ: 'ا',
  أ: 'ا',
  ٱ: 'ا',
  ؤ: 'و',
  إ: 'ا',
  ئ: 'ی',
  ة: 'ه',
  ك: 'ک',
  ڪ: 'ک',
  ګ: 'ک',
  ۀ: 'ه',
  ى: 'ی',
  ي: 'ی',
  ۍ: 'ی',
  ێ: 'ی',
  ے: 'ی',
  ۓ: 'ی',
}

function normalizeSearchText(value: string): string {
  let out = ''
  for (const ch of toEnglishDigits(value)) {
    out += PERSIAN_NORMALIZE_MAP[ch] ?? ch
  }
  return out
    .replace(/[\u200C\u200D\u0640\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function parseTabParam(raw: unknown): LibraryTabId {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value === 'string' && VALID_TABS.has(value as LibraryTabId)) {
    return value as LibraryTabId
  }
  return 'overview'
}

const route = useRoute()
const router = useRouter()
const libraryApi = useLibraryApi()
const playlistsApi = usePlaylistsApi()
const tracksApi = useTracksApi()
const playerStore = usePlayerStore()
const toast = useAppToast()

const initialLoading = ref(true)
const activeTab = ref<LibraryTabId>(parseTabParam(route.query.tab))

// Pagination state
const trackPage = ref(1)
const albumPage = ref(1)
const artistPage = ref(1)
const LIMIT = 50

// Per-section loading state
const trackLoading = ref(false)
const albumLoading = ref(false)
const artistLoading = ref(false)
const hasMoreTracks = ref(true)
const hasMoreAlbums = ref(true)
const hasMoreArtists = ref(true)

// Library data
const likedTracks = ref<LibraryTrack[]>([])
const likedAlbums = ref<LibraryAlbum[]>([])
const followedArtists = ref<LibraryArtist[]>([])
const playlists = ref<PlaylistListItem[]>([])
const recentTracks = ref<LibraryTrack[]>([])
const recentTrackItems = computed(() => recentTracks.value.map((t) => ({ ...t, id: t.track_id })))
const trackFilter = ref('')

const sectionErrors = ref<Record<LibrarySectionTabId, boolean>>({
  albums: false,
  artists: false,
  downloads: false,
  history: false,
  playlists: false,
  tracks: false,
})

// View mode: 'grid' or 'list'
const viewMode = ref<'grid' | 'list'>('grid')

// Sort options
const sortBy = ref<SortKey>('added_at')
const sortOptions: { label: string; value: SortKey }[] = [
  { label: 'جدیدترین‌ها', value: 'added_at' },
  { label: 'عنوان (الف - ی)', value: 'title' },
  { label: 'هنرمند (الف - ی)', value: 'artist' },
  { label: 'آلبوم (الف - ی)', value: 'album' },
]

// Create playlist state (default Private)
const showCreate = ref(false)
const creating = ref(false)
const newName = ref('')
const newDescription = ref('')
const newIsPublic = ref(false)

// Delete playlist confirmation state
const deleteTarget = ref<null | PlaylistListItem>(null)
const deletingPlaylist = ref(false)
const deleteDialogVisible = computed({
  get: () => deleteTarget.value !== null,
  set: (val: boolean) => {
    if (!val && !deletingPlaylist.value) {
      deleteTarget.value = null
    }
  },
})

// IntersectionObserver for infinite scroll
let loadMoreObserver: IntersectionObserver | null = null
const loadMoreSentinel = ref<HTMLElement | null>(null)

// ── Overview Slices (show all playlists & followed artists) ──
const overviewPlaylists = computed(() => playlists.value)
const overviewArtists = computed(() => followedArtists.value)
const overviewAlbums = computed(() => likedAlbums.value.slice(0, 6))
const allLikedTrackItems = computed(() => likedTracks.value.map((t) => ({ ...t, id: t.track_id })))

// ── Filtered & Sorted Tracks ──
const filteredTracks = computed(() => {
  const items = [...likedTracks.value]
  const needle = normalizeSearchText(trackFilter.value)
  const filtered = needle
    ? items.filter(
        (t) =>
          normalizeSearchText(t.title).includes(needle) ||
          normalizeSearchText(t.artist_name || '').includes(needle) ||
          normalizeSearchText(t.album_title || '').includes(needle),
      )
    : items

  switch (sortBy.value) {
    case 'album':
      filtered.sort((a, b) => (a.album_title || '').localeCompare(b.album_title || '', 'fa'))
      break
    case 'artist':
      filtered.sort((a, b) => (a.artist_name || '').localeCompare(b.artist_name || '', 'fa'))
      break
    case 'title':
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'fa'))
      break
    case 'added_at':
    default:
      break
  }

  return filtered.map((t) => ({ ...t, id: t.track_id }))
})

const { clearAllDownloads, downloadedTracks, removeDownload } = useOfflineDownloads()
const totalDownloadedBytes = computed(() =>
  downloadedTracks.value.reduce((acc, t) => acc + (t.sizeBytes || 0), 0),
)

function formatBytesPersian(bytes: number): string {
  if (!bytes || bytes <= 0) return '۰ مگابایت'
  const mb = bytes / (1024 * 1024)
  if (mb < 1) return `${toPersianDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`
  return `${toPersianDigits(mb.toFixed(1))} مگابایت`
}

function playOfflineItem(item: (typeof downloadedTracks.value)[number]) {
  void playerStore.playTrack({
    albumTitle: item.albumTitle ?? null,
    artistName: item.artistName,
    coverUrl: item.coverUrl ?? null,
    durationSeconds: item.durationSeconds ?? 0,
    id: item.id,
    streamUrl: '',
    title: item.title,
  })
}

// ── Tab definitions ──
const tabs = computed<
  Array<{ count?: number; icon: typeof LayoutGrid; id: LibraryTabId; label: string }>
>(() => [
  { icon: LayoutGrid, id: 'overview', label: 'همه' },
  { count: likedTracks.value.length, icon: Heart, id: 'tracks', label: 'آهنگ‌ها' },
  { count: playlists.value.length, icon: ListMusic, id: 'playlists', label: 'پلی‌لیست‌ها' },
  { count: followedArtists.value.length, icon: Users, id: 'artists', label: 'هنرمندان' },
  { count: likedAlbums.value.length, icon: Disc3, id: 'albums', label: 'آلبوم‌ها' },
  { count: downloadedTracks.value.length, icon: Download, id: 'downloads', label: 'دانلودها' },
  { count: recentTracks.value.length, icon: History, id: 'history', label: 'تاریخچه' },
])

function cleanupInfiniteScroll() {
  if (loadMoreObserver) {
    loadMoreObserver.disconnect()
    loadMoreObserver = null
  }
}

function notifyLibraryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('library-updated'))
  }
}

function openCreateDialog() {
  newName.value = ''
  newDescription.value = ''
  newIsPublic.value = false
  showCreate.value = true
}

function selectTab(tabId: LibraryTabId) {
  activeTab.value = tabId
  const currentQueryTab = Array.isArray(route.query.tab) ? route.query.tab[0] : route.query.tab
  const targetQueryTab = tabId === 'overview' ? undefined : tabId
  if (currentQueryTab !== targetQueryTab) {
    const nextQuery = { ...route.query }
    if (targetQueryTab === undefined) {
      delete nextQuery.tab
    } else {
      nextQuery.tab = targetQueryTab
    }
    void router.replace({ query: nextQuery })
  }
}

const isLoadingCurrentTab = computed(() => {
  switch (activeTab.value) {
    case 'albums':
      return albumLoading.value
    case 'artists':
      return artistLoading.value
    case 'tracks':
      return trackLoading.value
    default:
      return false
  }
})

const hasMoreCurrentTab = computed(() => {
  switch (activeTab.value) {
    case 'albums':
      return hasMoreAlbums.value
    case 'artists':
      return hasMoreArtists.value
    case 'tracks':
      return hasMoreTracks.value
    default:
      return false
  }
})

async function loadMoreCurrentTab() {
  switch (activeTab.value) {
    case 'albums':
      albumPage.value += 1
      await fetchAlbums(albumPage.value)
      break
    case 'artists':
      artistPage.value += 1
      await fetchArtists(artistPage.value)
      break
    case 'tracks':
      trackPage.value += 1
      await fetchTracks(trackPage.value)
      break
  }
}

function setupInfiniteScroll() {
  cleanupInfiniteScroll()
  if (typeof IntersectionObserver === 'undefined' || !loadMoreSentinel.value) return

  loadMoreObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (entry?.isIntersecting && !isLoadingCurrentTab.value && hasMoreCurrentTab.value) {
        void loadMoreCurrentTab()
      }
    },
    { rootMargin: '200px', threshold: 0.1 },
  )

  loadMoreObserver.observe(loadMoreSentinel.value)
}

watch(
  () => route.query.tab,
  (nextTab) => {
    activeTab.value = parseTabParam(nextTab)
  },
)

watch([activeTab, viewMode, initialLoading], () => {
  if (activeTab.value !== 'tracks') {
    sortBy.value = 'added_at'
  }
  void nextTick(() => {
    setupInfiniteScroll()
  })
})

// ── Actions ──
function cancelDeletePlaylist() {
  if (deletingPlaylist.value) return
  deleteTarget.value = null
}

async function confirmDeletePlaylist() {
  const target = deleteTarget.value
  if (!target || deletingPlaylist.value) return
  deletingPlaylist.value = true
  try {
    const deleted = await deletePlaylist(target.id)
    if (deleted) {
      deleteTarget.value = null
    }
  } finally {
    deletingPlaylist.value = false
  }
}

async function deletePlaylist(playlistId: string): Promise<boolean> {
  try {
    await playlistsApi.deletePlaylist(playlistId)
    playlists.value = playlists.value.filter((p) => p.id !== playlistId)
    notifyLibraryUpdated()
    toast.success('پلی‌لیست حذف شد.', 'موفق')
    return true
  } catch {
    toast.error('حذف پلی‌لیست انجام نشد.', 'خطا')
    return false
  }
}

async function fetchAlbums(page = 1) {
  albumLoading.value = page > 1
  try {
    const data = await libraryApi.getLikedAlbums({ limit: LIMIT, page })
    const items = Array.isArray(data) ? data : []
    if (page === 1) {
      likedAlbums.value = items
      albumPage.value = 1
    } else {
      likedAlbums.value.push(...items)
    }
    sectionErrors.value.albums = false
    hasMoreAlbums.value = items.length >= LIMIT
  } catch {
    sectionErrors.value.albums = true
    hasMoreAlbums.value = false
  } finally {
    albumLoading.value = false
  }
}

async function fetchAll() {
  initialLoading.value = true
  hasMoreTracks.value = true
  hasMoreAlbums.value = true
  hasMoreArtists.value = true

  await Promise.all([
    fetchTracks(1),
    fetchAlbums(1),
    fetchArtists(1),
    fetchPlaylists(),
    fetchHistory(),
  ])

  initialLoading.value = false
  await nextTick()
  setupInfiniteScroll()
}

async function fetchArtists(page = 1) {
  artistLoading.value = page > 1
  try {
    const data = await libraryApi.getFollowedArtists({ limit: LIMIT, page })
    const items = Array.isArray(data) ? data : []
    if (page === 1) {
      followedArtists.value = items
      artistPage.value = 1
    } else {
      followedArtists.value.push(...items)
    }
    sectionErrors.value.artists = false
    hasMoreArtists.value = items.length >= LIMIT
  } catch {
    sectionErrors.value.artists = true
    hasMoreArtists.value = false
  } finally {
    artistLoading.value = false
  }
}

async function fetchHistory() {
  try {
    const data = await libraryApi.getRecentlyPlayed({ limit: LIMIT })
    recentTracks.value = Array.isArray(data) ? data : []
    sectionErrors.value.history = false
  } catch {
    sectionErrors.value.history = true
  }
}

async function fetchPlaylists() {
  try {
    const data = await playlistsApi.getMyPlaylists()
    playlists.value = Array.isArray(data) ? data : []
    sectionErrors.value.playlists = false
  } catch {
    sectionErrors.value.playlists = true
  }
}

async function fetchTracks(page = 1) {
  trackLoading.value = page > 1
  try {
    const data = await libraryApi.getLikedTracks({ limit: LIMIT, page })
    const items = Array.isArray(data) ? data : []
    if (page === 1) {
      likedTracks.value = items
      trackPage.value = 1
    } else {
      likedTracks.value.push(...items)
    }
    sectionErrors.value.tracks = false
    hasMoreTracks.value = items.length >= LIMIT
  } catch {
    sectionErrors.value.tracks = true
    hasMoreTracks.value = false
  } finally {
    trackLoading.value = false
  }
}

async function handleCreate() {
  const name = newName.value.trim()
  if (!name || creating.value) return
  creating.value = true
  try {
    const result = await playlistsApi.createPlaylist({
      description: newDescription.value.trim() || undefined,
      is_public: newIsPublic.value,
      name,
    })
    showCreate.value = false
    newName.value = ''
    newDescription.value = ''
    newIsPublic.value = false
    notifyLibraryUpdated()
    toast.success('پلی‌لیست جدید ساخته شد.', 'موفق')
    if (result?.id) {
      await router.push(`/playlist/${result.id}`)
    } else {
      await fetchPlaylists()
    }
  } catch {
    toast.error('ساخت پلی‌لیست انجام نشد.', 'خطا')
  } finally {
    creating.value = false
  }
}

async function playAlbum(albumId: string) {
  try {
    const tracks = await tracksApi.getTracks({ album_id: albumId })
    if (!Array.isArray(tracks) || tracks.length === 0) {
      toast.info('آهنگی در این آلبوم یافت نشد.', 'اطلاعات')
      return
    }
    await playerStore.setQueueAndPlay(mapToPlaybackTracks(tracks), 0)
  } catch {
    toast.error('پخش آلبوم انجام نشد.', 'خطا')
  }
}

async function playPlaylist(playlistId: string) {
  try {
    const detail = await playlistsApi.getPlaylist(playlistId)
    const tracks = detail?.tracks ?? []
    if (!tracks.length) {
      toast.info('این پلی‌لیست هنوز آهنگی ندارد.', 'اطلاعات')
      return
    }
    await playerStore.setQueueAndPlay(
      mapToPlaybackTracks(tracks.map((t) => ({ ...t, id: t.track_id }))),
      0,
    )
  } catch {
    toast.error('پخش پلی‌لیست انجام نشد.', 'خطا')
  }
}

function playShuffledLiked() {
  if (!filteredTracks.value.length) return
  const randomIdx = Math.floor(Math.random() * filteredTracks.value.length)
  playerStore.setShuffleMode('queue')
  void playerStore.setQueueAndPlay(mapToPlaybackTracks(filteredTracks.value), randomIdx)
}

function playTracks(tracks: Array<LibraryTrack & { id: string }>, index: number) {
  void playerStore.setQueueAndPlay(mapToPlaybackTracks(tracks), index)
}

async function removeAlbum(albumId: number | string) {
  try {
    await libraryApi.unlikeAlbum(albumId)
    likedAlbums.value = likedAlbums.value.filter((a) => a.album_id !== albumId)
    notifyLibraryUpdated()
    toast.success('آلبوم از کتابخانه حذف شد.', 'موفق')
  } catch {
    toast.error('حذف آلبوم انجام نشد.', 'خطا')
  }
}

async function removeTrack(trackId: number | string) {
  try {
    await libraryApi.unlikeTrack(trackId)
    likedTracks.value = likedTracks.value.filter((t) => t.track_id !== trackId)
    syncLikedTrackState(String(trackId), false)
    notifyLibraryUpdated()
    toast.success('آهنگ از پسندیده‌ها حذف شد.', 'موفق')
  } catch {
    toast.error('حذف آهنگ انجام نشد.', 'خطا')
  }
}

function requestDeletePlaylist(playlist: PlaylistListItem) {
  deleteTarget.value = playlist
}

async function unfollowArtist(artistId: number | string) {
  try {
    await libraryApi.unfollowArtist(artistId)
    followedArtists.value = followedArtists.value.filter((a) => a.artist_id !== artistId)
    notifyLibraryUpdated()
    toast.success('دنبال کردن هنرمند لغو شد.', 'موفق')
  } catch {
    toast.error('لغو دنبال کردن انجام نشد.', 'خطا')
  }
}

function handleLibraryUpdated(event: Event) {
  const custom = event as CustomEvent<{ liked?: boolean; trackId?: string }>
  const detail = custom.detail
  if (detail?.trackId && detail.liked === false) {
    likedTracks.value = likedTracks.value.filter((t) => String(t.track_id) !== String(detail.trackId))
  } else if (detail?.trackId && detail.liked === true) {
    void fetchTracks(1)
  }
}

onMounted(() => {
  void fetchAll()
  if (typeof window !== 'undefined') {
    window.addEventListener('library-updated', handleLibraryUpdated)
  }
})

onUnmounted(() => {
  cleanupInfiniteScroll()
  if (typeof window !== 'undefined') {
    window.removeEventListener('library-updated', handleLibraryUpdated)
  }
})
</script>

<style scoped>
.library-ambient {
  background: radial-gradient(
    ellipse 65% 42% at 75% 0%,
    color-mix(in srgb, var(--accent, #10b981) 8%, transparent),
    transparent 65%
  );
}

.library-card {
  transition:
    transform 190ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 190ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 190ms cubic-bezier(0.22, 1, 0.36, 1);
}

.library-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--accent, #10b981) 28%, var(--border-default));
}

.playlist-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, #10b981) 14%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
}

.visibility-badge {
  background: rgba(8, 10, 14, 0.72);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.9);
}

.play-overlay {
  background: rgba(0, 0, 0, 0.24);
}

@media (min-width: 640px) {
  .play-overlay {
    background: rgba(0, 0, 0, 0.42);
  }
}

.remove-btn {
  background: rgba(12, 13, 18, 0.78);
  backdrop-filter: blur(8px);
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 30%, transparent);
  color: var(--danger-hover, #f87171);
  transition:
    opacity 160ms ease,
    background-color 160ms ease;
}

.remove-btn:hover {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.22));
}

.library-select option {
  background: var(--surface-popover, #171a24);
  color: var(--text-primary, #f4f4f5);
}

:global(.library-dialog-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.library-dialog),
:global(.delete-playlist-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, #141720) 94%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1)) !important;
  box-shadow: var(--shadow-dialog, 0 28px 80px rgba(0, 0, 0, 0.6)) !important;
  color: var(--text-primary, rgba(255, 255, 255, 0.94)) !important;
}

:global(.library-dialog .library-dialog-header),
:global(.delete-playlist-dialog .delete-dialog-header),
:global(.delete-playlist-dialog .delete-dialog-footer) {
  background: transparent !important;
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.06)) !important;
}

:global(.library-dialog .library-dialog-content),
:global(.delete-playlist-dialog .delete-dialog-content) {
  background: transparent !important;
  -webkit-overflow-scrolling: touch;
}

@media (prefers-reduced-motion: reduce) {
  .library-card,
  .remove-btn {
    transition: none;
  }
  .library-card:hover {
    transform: none;
  }
}
</style>
