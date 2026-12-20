<template>
  <div dir="rtl" class="library-page relative mx-auto min-h-full w-full pb-6">
    <!-- Subtle Ambient Glow -->
    <div class="library-ambient pointer-events-none fixed inset-0" aria-hidden="true" />

    <div class="relative z-10 px-3.5 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div class="mx-auto max-w-7xl">
        <!-- ════════════════════════════════════════ -->
        <!-- HERO — کتابخانه من                       -->
        <!-- ════════════════════════════════════════ -->
        <section class="library-hero relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:p-8 md:p-10">
          <div class="library-hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />

          <div class="relative z-10">
            <p class="hero-eyebrow text-xs font-bold">مجموعه شخصی شما</p>
            <h1 class="hero-title mt-1.5 font-black">کتابخانه</h1>
            <p class="hero-subtitle mt-2.5 max-w-2xl text-sm leading-relaxed">
              آهنگ‌های پسندیده، آلبوم‌های ذخیره‌شده، هنرمندان دنبال‌شده، پلی‌لیست‌ها و تاریخچه
              پخش شما — همه در یک جا.
            </p>

            <!-- Quick stats -->
            <div v-if="!initialLoading" class="mt-5 flex flex-wrap items-center gap-2.5">
              <div class="stat-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
                <Heart aria-hidden="true" class="chip-icon h-3.5 w-3.5" />
                <span class="tabular-nums">{{ toPersianDigits(likedTracks.length) }} آهنگ</span>
              </div>
              <div class="stat-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
                <Images aria-hidden="true" class="chip-icon h-3.5 w-3.5" />
                <span class="tabular-nums">{{ toPersianDigits(likedAlbums.length) }} آلبوم</span>
              </div>
              <div class="stat-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
                <Users aria-hidden="true" class="chip-icon h-3.5 w-3.5" />
                <span class="tabular-nums">{{ toPersianDigits(followedArtists.length) }} هنرمند</span>
              </div>
              <div class="stat-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
                <List aria-hidden="true" class="chip-icon h-3.5 w-3.5" />
                <span class="tabular-nums">{{ toPersianDigits(playlists.length) }} پلی‌لیست</span>
              </div>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- TAB NAVIGATION — Frosted Pill Tabs       -->
        <!-- ════════════════════════════════════════ -->
        <div class="mt-6">
          <div
            class="library-tabs no-scrollbar flex snap-x snap-proximity gap-1.5 overflow-x-auto rounded-2xl p-1.5"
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
              class="library-tab flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap sm:px-4 sm:text-sm"
              :class="activeTab === tab.id ? 'library-tab--active' : 'library-tab--idle'"
              @click="activeTab = tab.id"
            >
              <component :is="tab.icon" aria-hidden="true" class="h-4 w-4 shrink-0" />
              <span>{{ tab.label }}</span>
              <span
                class="tab-count inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums"
                :class="activeTab === tab.id ? 'tab-count--active' : 'tab-count--idle'"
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
          <div v-if="initialLoading" class="space-y-6">
            <div class="shimmer h-6 w-36 rounded-lg" />
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
              <div v-for="j in 5" :key="j" class="shimmer aspect-square w-full rounded-2xl" />
            </div>
          </div>

          <template v-else>
            <!-- ──── TRACKS TAB ──── -->
            <section
              v-if="activeTab === 'tracks'"
              id="lib-panel-tracks"
              role="tabpanel"
              aria-labelledby="lib-tab-tracks"
              aria-live="polite"
            >
              <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <h2 class="section-title text-lg font-bold">آهنگ‌های پسندیده</h2>

                <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                  <!-- Filter input -->
                  <div class="relative min-w-0 flex-1 basis-full sm:flex-initial sm:basis-auto">
                    <label for="library-track-filter" class="sr-only">جستجو در آهنگ‌های پسندیده</label>
                    <Search
                      aria-hidden="true"
                      class="search-icon pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    />
                    <input
                      id="library-track-filter"
                      v-model="trackFilter"
                      type="text"
                      placeholder="فیلتر آهنگ یا هنرمند..."
                      class="library-input min-h-[44px] w-full rounded-full py-2 ps-9 pe-4 text-base sm:min-h-0 sm:w-56 sm:text-xs"
                    />
                  </div>

                  <!-- Sort Select -->
                  <div class="relative min-w-0 flex-1 sm:flex-initial">
                    <label for="library-track-sort" class="sr-only">مرتب‌سازی آهنگ‌ها</label>
                    <select
                      id="library-track-sort"
                      v-model="sortBy"
                      class="library-select min-h-[44px] w-full appearance-none rounded-full py-2 ps-4 pe-9 text-xs font-medium sm:min-h-0 sm:w-auto"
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
                      class="search-icon pointer-events-none absolute end-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                    />
                  </div>

                  <!-- View Toggle -->
                  <button
                    type="button"
                    class="icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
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
                class="library-error flex flex-wrap items-center justify-center gap-2 rounded-2xl p-5 text-center text-sm"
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
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
              >
                <div
                  v-for="(item, index) in filteredTracks"
                  :key="item.track_id"
                  class="library-card group relative rounded-2xl p-2.5"
                >
                  <div class="cover-frame relative mb-3 aspect-square overflow-hidden rounded-xl">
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
                        <Music aria-hidden="true" class="fallback-icon h-8 w-8" />
                      </div>
                    </RouterLink>

                    <div
                      class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        :aria-label="`پخش ${item.title}`"
                        class="play-circle pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full"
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
                    <p class="card-title truncate text-sm font-semibold">
                      <bdi>{{ item.title }}</bdi>
                    </p>
                    <p class="card-sub truncate text-xs">
                      <bdi>{{ item.artist_name || 'هنرمند ناشناس' }}</bdi>
                    </p>
                  </RouterLink>

                  <button
                    type="button"
                    class="remove-btn absolute end-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-7 sm:w-7 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    :aria-label="`حذف ${item.title} از پسندیده‌ها`"
                    @click.prevent.stop="removeTrack(item.track_id)"
                  >
                    <X aria-hidden="true" class="h-3.5 w-3.5" />
                  </button>
                </div>

                <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                  <LoaderCircle
                    v-if="trackLoading"
                    aria-label="در حال بارگذاری بیشتر"
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Tracks List View -->
              <div
                v-else-if="filteredTracks.length && viewMode === 'list'"
                class="library-list overflow-hidden rounded-2xl p-2"
              >
                <div
                  v-for="(item, index) in filteredTracks"
                  :key="item.track_id"
                  class="list-row group flex items-center gap-2 rounded-xl pe-2"
                >
                  <TrackRow :track="item" :index="index" :queue="filteredTracks" class="min-w-0 flex-1" />
                  <button
                    type="button"
                    class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-8 sm:w-8 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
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
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Tracks Empty State -->
              <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
                <div class="empty-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                  <Heart aria-hidden="true" class="h-6 w-6" />
                </div>
                <h3 class="section-title text-base font-bold">
                  {{ trackFilter.trim() ? 'نتیجه‌ای پیدا نشد' : 'هنوز آهنگی نپسندیده‌اید' }}
                </h3>
                <p class="card-sub max-w-sm text-sm">
                  {{
                    trackFilter.trim()
                      ? 'آهنگی مطابق عبارت جستجو‌شده در لیست شما وجود ندارد.'
                      : 'روی آیکون قلب هر آهنگ بزنید تا در اینجا ذخیره شود.'
                  }}
                </p>
                <RouterLink
                  v-if="!trackFilter.trim()"
                  :to="{ name: 'search' }"
                  class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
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
                <h2 class="section-title text-lg font-bold">آلبوم‌های ذخیره‌شده</h2>
                <div class="flex items-center gap-2.5">
                  <span class="card-sub text-xs tabular-nums">
                    {{ toPersianDigits(likedAlbums.length) }} آلبوم
                  </span>
                  <button
                    type="button"
                    class="icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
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
                class="library-error flex flex-wrap items-center justify-center gap-2 rounded-2xl p-5 text-center text-sm"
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
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
              >
                <div
                  v-for="album in likedAlbums"
                  :key="album.album_id"
                  class="library-card group relative rounded-2xl p-2.5"
                >
                  <div class="cover-frame relative mb-3 aspect-square overflow-hidden rounded-xl">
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
                        <Images aria-hidden="true" class="fallback-icon h-8 w-8" />
                      </div>
                    </RouterLink>
                    <div
                      class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        :aria-label="`پخش آلبوم ${album.title}`"
                        class="play-circle pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full"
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
                    <p class="card-title truncate text-sm font-semibold">
                      <bdi>{{ album.title }}</bdi>
                    </p>
                    <p class="card-sub truncate text-xs">
                      <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                    </p>
                  </RouterLink>

                  <button
                    type="button"
                    class="remove-btn absolute end-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-7 sm:w-7 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    :aria-label="`حذف آلبوم ${album.title}`"
                    @click.prevent.stop="removeAlbum(album.album_id)"
                  >
                    <X aria-hidden="true" class="h-3.5 w-3.5" />
                  </button>
                </div>

                <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                  <LoaderCircle
                    v-if="albumLoading"
                    aria-label="در حال بارگذاری بیشتر"
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Albums List View -->
              <div
                v-else-if="likedAlbums.length && viewMode === 'list'"
                class="library-list divide-y rounded-2xl p-2"
              >
                <div
                  v-for="album in likedAlbums"
                  :key="album.album_id"
                  class="list-row group flex items-center gap-3 rounded-xl px-3 py-2.5"
                >
                  <RouterLink
                    :to="{ name: 'album.detail', params: { id: album.album_id } }"
                    class="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div class="cover-frame h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                      <img
                        v-if="album.cover_url"
                        :src="album.cover_url"
                        :alt="album.title"
                        loading="lazy"
                        class="h-full w-full object-cover"
                        @error="onImgError"
                      />
                      <div v-else class="flex h-full items-center justify-center">
                        <Images aria-hidden="true" class="fallback-icon h-5 w-5" />
                      </div>
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="card-title truncate text-sm font-semibold">
                        <bdi>{{ album.title }}</bdi>
                      </p>
                      <p class="card-sub truncate text-xs">
                        <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                      </p>
                    </div>
                  </RouterLink>
                  <button
                    type="button"
                    class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-8 sm:w-8 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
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
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Albums Empty State -->
              <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
                <div class="empty-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                  <Images aria-hidden="true" class="h-6 w-6" />
                </div>
                <h3 class="section-title text-base font-bold">آلبومی ذخیره نشده است</h3>
                <p class="card-sub max-w-sm text-sm">
                  آلبوم‌های مورد علاقه‌تان را ذخیره کنید تا سریع‌تر به آن‌ها دسترسی داشته باشید.
                </p>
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
                <h2 class="section-title text-lg font-bold">هنرمندان دنبال‌شده</h2>
                <div class="flex items-center gap-2.5">
                  <span class="card-sub text-xs tabular-nums">
                    {{ toPersianDigits(followedArtists.length) }} هنرمند
                  </span>
                  <button
                    type="button"
                    class="icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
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
                class="library-error flex flex-wrap items-center justify-center gap-2 rounded-2xl p-5 text-center text-sm"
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
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
              >
                <div
                  v-for="artist in followedArtists"
                  :key="artist.artist_id"
                  class="library-card group relative rounded-2xl p-4 text-center"
                >
                  <RouterLink
                    :to="{ name: 'artist.detail', params: { id: artist.artist_id } }"
                    class="block"
                  >
                    <div class="cover-frame mx-auto mb-3 aspect-square max-w-36 overflow-hidden rounded-full">
                      <img
                        v-if="artist.cover_url"
                        :src="artist.cover_url"
                        :alt="artist.name"
                        loading="lazy"
                        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        @error="onImgError"
                      />
                      <div v-else class="flex h-full items-center justify-center">
                        <User aria-hidden="true" class="fallback-icon h-9 w-9" />
                      </div>
                    </div>
                    <p class="card-title truncate text-sm font-bold">
                      <bdi>{{ artist.name }}</bdi>
                    </p>
                    <p class="card-sub mt-0.5 text-xs">هنرمند</p>
                  </RouterLink>

                  <button
                    type="button"
                    class="remove-btn absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-7 sm:w-7 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    :aria-label="`لغو دنبال کردن ${artist.name}`"
                    @click.prevent.stop="unfollowArtist(artist.artist_id)"
                  >
                    <X aria-hidden="true" class="h-3.5 w-3.5" />
                  </button>
                </div>

                <div ref="loadMoreSentinel" class="col-span-full flex h-10 items-center justify-center">
                  <LoaderCircle
                    v-if="artistLoading"
                    aria-label="در حال بارگذاری بیشتر"
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Artists List View -->
              <div
                v-else-if="followedArtists.length && viewMode === 'list'"
                class="library-list divide-y rounded-2xl p-2"
              >
                <div
                  v-for="artist in followedArtists"
                  :key="artist.artist_id"
                  class="list-row group flex items-center gap-3 rounded-xl px-3 py-2.5"
                >
                  <RouterLink
                    :to="{ name: 'artist.detail', params: { id: artist.artist_id } }"
                    class="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div class="cover-frame h-12 w-12 shrink-0 overflow-hidden rounded-full">
                      <img
                        v-if="artist.cover_url"
                        :src="artist.cover_url"
                        :alt="artist.name"
                        loading="lazy"
                        class="h-full w-full object-cover"
                        @error="onImgError"
                      />
                      <div v-else class="flex h-full items-center justify-center">
                        <User aria-hidden="true" class="fallback-icon h-5 w-5" />
                      </div>
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="card-title truncate text-sm font-bold">
                        <bdi>{{ artist.name }}</bdi>
                      </p>
                      <p class="card-sub text-xs">هنرمند</p>
                    </div>
                  </RouterLink>
                  <button
                    type="button"
                    class="remove-btn relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-8 sm:w-8 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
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
                    class="loading-spinner h-5 w-5 motion-safe:animate-spin"
                  />
                </div>
              </div>

              <!-- Artists Empty State -->
              <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
                <div class="empty-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                  <Users aria-hidden="true" class="h-6 w-6" />
                </div>
                <h3 class="section-title text-base font-bold">هنوز هنرمندی را دنبال نمی‌کنید</h3>
                <p class="card-sub max-w-sm text-sm">
                  با دنبال کردن هنرمندان محبوبتان از تازه‌ترین آثارشان باخبر شوید.
                </p>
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
                <h2 class="section-title text-lg font-bold">پلی‌لیست‌های من</h2>
                <button
                  type="button"
                  class="accent-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold sm:min-h-0"
                  @click="showCreate = true"
                >
                  <Plus aria-hidden="true" class="h-4 w-4" />
                  ساخت پلی‌لیست
                </button>
              </div>

              <div
                v-if="sectionErrors.playlists"
                class="library-error flex flex-wrap items-center justify-center gap-2 rounded-2xl p-5 text-center text-sm"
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
                v-else-if="playlists.length"
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4"
              >
                <div
                  v-for="playlist in playlists"
                  :key="playlist.id"
                  class="library-card group relative rounded-2xl p-3"
                >
                  <div class="cover-frame relative mb-3 aspect-square overflow-hidden rounded-xl">
                    <RouterLink
                      :to="{ name: 'playlist.detail', params: { id: playlist.id } }"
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
                        <List aria-hidden="true" class="fallback-icon h-8 w-8" />
                        <span class="card-sub text-xs font-medium tabular-nums">
                          {{
                            playlist.track_count
                              ? `${toPersianDigits(playlist.track_count)} آهنگ`
                              : 'بدون آهنگ'
                          }}
                        </span>
                      </div>
                    </RouterLink>

                    <div
                      class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        :aria-label="`پخش پلی‌لیست ${playlist.name}`"
                        class="play-circle pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full"
                        @click.stop="playPlaylist(playlist.id)"
                      >
                        <Play aria-hidden="true" class="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <RouterLink
                    :to="{ name: 'playlist.detail', params: { id: playlist.id } }"
                    class="block"
                  >
                    <p class="card-title truncate text-sm font-semibold">
                      <bdi>{{ playlist.name }}</bdi>
                    </p>
                    <p class="card-sub mt-0.5 text-xs tabular-nums">
                      {{ toPersianDigits(playlist.track_count ?? 0) }} آهنگ
                    </p>
                  </RouterLink>

                  <button
                    type="button"
                    class="remove-btn absolute end-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1 before:content-[''] sm:h-7 sm:w-7 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    :aria-label="`حذف پلی‌لیست ${playlist.name}`"
                    @click.prevent.stop="requestDeletePlaylist(playlist)"
                  >
                    <X aria-hidden="true" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
                <div class="empty-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                  <List aria-hidden="true" class="h-6 w-6" />
                </div>
                <h3 class="section-title text-base font-bold">هنوز پلی‌لیستی ندارید</h3>
                <p class="card-sub max-w-sm text-sm">
                  اولین پلی‌لیست خود را بسازید و موسیقی‌هایتان را مرتب کنید.
                </p>
                <button
                  type="button"
                  class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                  @click="showCreate = true"
                >
                  <Plus aria-hidden="true" class="h-4 w-4" />
                  ساخت پلی‌لیست
                </button>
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
                <h2 class="section-title text-lg font-bold">پخش‌های اخیر</h2>
                <div class="flex items-center gap-2.5">
                  <span class="card-sub text-xs tabular-nums">
                    {{ toPersianDigits(recentTracks.length) }} آهنگ
                  </span>
                  <button
                    type="button"
                    class="icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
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
                class="library-error flex flex-wrap items-center justify-center gap-2 rounded-2xl p-5 text-center text-sm"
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
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
              >
                <div
                  v-for="(item, index) in recentTrackItems"
                  :key="item.track_id"
                  class="library-card group relative rounded-2xl p-2.5"
                >
                  <div class="cover-frame relative mb-3 aspect-square overflow-hidden rounded-xl">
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
                        <Music aria-hidden="true" class="fallback-icon h-8 w-8" />
                      </div>
                    </RouterLink>
                    <div
                      class="play-overlay pointer-events-none absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        :aria-label="`پخش ${item.title}`"
                        class="play-circle pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full"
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
                    <p class="card-title truncate text-sm font-semibold">
                      <bdi>{{ item.title }}</bdi>
                    </p>
                    <p class="card-sub truncate text-xs">
                      <bdi>{{ item.artist_name || 'هنرمند ناشناس' }}</bdi>
                    </p>
                  </RouterLink>
                </div>
              </div>

              <!-- History List View -->
              <div
                v-else-if="recentTrackItems.length && viewMode === 'list'"
                class="library-list overflow-hidden rounded-2xl p-2"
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
              <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
                <div class="empty-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                  <History aria-hidden="true" class="h-6 w-6" />
                </div>
                <h3 class="section-title text-base font-bold">تاریخچه پخشی وجود ندارد</h3>
                <p class="card-sub max-w-sm text-sm">
                  با شروع پخش آهنگ‌ها، فهرست شنیده‌های اخیر شما در اینجا نمایش داده می‌شود.
                </p>
                <RouterLink
                  :to="{ name: 'search' }"
                  class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                >
                  <Compass aria-hidden="true" class="h-4 w-4" />
                  کشف موسیقی
                </RouterLink>
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>

    <!-- ════════════════════════════════════════ -->
    <!-- CREATE PLAYLIST DIALOG                   -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="showCreate"
      :modal="true"
      :draggable="false"
      :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'library-dialog flex w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] flex-col overflow-hidden rounded-3xl',
        header: 'library-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'library-dialog-content min-h-0 flex-1 overflow-y-auto p-0',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="dialog-accent-icon flex h-8 w-8 items-center justify-center rounded-xl">
            <Plus aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="section-title text-sm font-bold">ساخت پلی‌لیست جدید</span>
        </div>
      </template>

      <form dir="rtl" class="space-y-4 p-4 sm:space-y-5 sm:p-6" @submit.prevent="handleCreate">
        <div>
          <label for="playlist-name" class="field-label mb-2 block text-xs font-semibold">
            نام پلی‌لیست
          </label>
          <input
            id="playlist-name"
            v-model="newName"
            type="text"
            placeholder="مثلاً: شب‌های تهران"
            class="library-input min-h-[44px] w-full rounded-xl px-4 py-2.5 text-base sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label for="playlist-description" class="field-label mb-2 block text-xs font-semibold">
            توضیحات (اختیاری)
          </label>
          <textarea
            id="playlist-description"
            v-model="newDescription"
            placeholder="توضیح کوتاهی درباره حال‌وهوای این پلی‌لیست..."
            rows="3"
            class="library-input w-full resize-none rounded-xl px-4 py-2.5 text-base sm:text-sm"
          />
        </div>

        <label
          for="playlist-public"
          class="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl px-1 py-1"
        >
          <span class="card-sub text-sm font-medium">پلی‌لیست عمومی باشد</span>
          <Checkbox v-model="newIsPublic" :binary="true" input-id="playlist-public" />
        </label>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            class="icon-btn min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold sm:min-h-0"
            @click="showCreate = false"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="!newName.trim() || creating"
            class="accent-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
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
          <div class="danger-icon-wrap flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Trash2 aria-hidden="true" class="h-4 w-4" />
          </div>
          <h2 id="delete-playlist-title" class="section-title text-sm font-bold">
            حذف پلی‌لیست
          </h2>
        </div>
      </template>

      <div id="delete-playlist-desc" dir="rtl" class="space-y-2">
        <p class="delete-dialog-body text-sm leading-relaxed">
          آیا از حذف پلی‌لیست
          <strong class="section-title font-bold">
            <bdi>«{{ deleteTarget?.name }}»</bdi>
          </strong>
          مطمئن هستید؟ این عمل قابل بازگشت نیست.
        </p>
        <p v-if="deleteTarget?.track_count" class="card-sub text-xs tabular-nums">
          این پلی‌لیست شامل {{ toPersianDigits(deleteTarget.track_count) }} آهنگ است.
        </p>
      </div>

      <template #footer>
        <div dir="rtl" class="flex w-full items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="icon-btn min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
            @click="cancelDeletePlaylist"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="danger-confirm-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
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
  ChevronDown,
  Compass,
  Heart,
  History,
  Images,
  LayoutGrid,
  List,
  LoaderCircle,
  Music,
  Play,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { LibraryAlbum, LibraryArtist, LibraryTrack } from '@/services/api/library'
import type { PlaylistListItem } from '@/services/api/playlist'

import { TrackRow } from '@/components/music'
import { useAppToast } from '@/composables/useAppToast'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'
import { toEnglishDigits, toPersianDigits } from '@/utils/persian'

type LibraryTabId = 'albums' | 'artists' | 'history' | 'playlists' | 'tracks'
type SortKey = 'added_at' | 'album' | 'artist' | 'title'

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

const router = useRouter()
const libraryApi = useLibraryApi()
const playlistsApi = usePlaylistsApi()
const tracksApi = useTracksApi()
const playerStore = usePlayerStore()
const toast = useAppToast()

const initialLoading = ref(true)
const activeTab = ref<LibraryTabId>('tracks')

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

const sectionErrors = ref<Record<LibraryTabId, boolean>>({
  albums: false,
  artists: false,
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

// Create playlist state
const showCreate = ref(false)
const creating = ref(false)
const newName = ref('')
const newDescription = ref('')
const newIsPublic = ref(true)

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

// ── Tab definitions ──
const tabs = computed(() => [
  { count: likedTracks.value.length, icon: Heart, id: 'tracks' as const, label: 'آهنگ‌ها' },
  { count: likedAlbums.value.length, icon: Images, id: 'albums' as const, label: 'آلبوم‌ها' },
  { count: followedArtists.value.length, icon: Users, id: 'artists' as const, label: 'هنرمندان' },
  { count: playlists.value.length, icon: List, id: 'playlists' as const, label: 'پلی‌لیست‌ها' },
  { count: recentTracks.value.length, icon: History, id: 'history' as const, label: 'تاریخچه' },
])

function cleanupInfiniteScroll() {
  if (loadMoreObserver) {
    loadMoreObserver.disconnect()
    loadMoreObserver = null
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

// ── Fetchers ──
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
  if (!newName.value.trim() || creating.value) return
  creating.value = true
  try {
    const result = await playlistsApi.createPlaylist({
      description: newDescription.value.trim() || undefined,
      is_public: newIsPublic.value,
      name: newName.value.trim(),
    })
    showCreate.value = false
    newName.value = ''
    newDescription.value = ''
    newIsPublic.value = true
    toast.success('پلی‌لیست جدید ساخته شد.', 'موفق')
    if (result?.id) {
      await router.push({ name: 'playlist.detail', params: { id: result.id } })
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

function playTracks(tracks: Array<LibraryTrack & { id: string }>, index: number) {
  void playerStore.setQueueAndPlay(mapToPlaybackTracks(tracks), index)
}

async function removeAlbum(albumId: number | string) {
  try {
    await libraryApi.unlikeAlbum(albumId)
    likedAlbums.value = likedAlbums.value.filter((a) => a.album_id !== albumId)
    toast.success('آلبوم از کتابخانه حذف شد.', 'موفق')
  } catch {
    toast.error('حذف آلبوم انجام نشد.', 'خطا')
  }
}

async function removeTrack(trackId: number | string) {
  try {
    await libraryApi.unlikeTrack(trackId)
    likedTracks.value = likedTracks.value.filter((t) => t.track_id !== trackId)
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
    toast.success('دنبال کردن هنرمند لغو شد.', 'موفق')
  } catch {
    toast.error('لغو دنبال کردن انجام نشد.', 'خطا')
  }
}

onMounted(() => {
  void fetchAll()
})

onUnmounted(() => {
  cleanupInfiniteScroll()
})
</script>

<style scoped>
.library-page {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.library-ambient {
  background: radial-gradient(
    ellipse 65% 45% at 75% 0%,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 10%, transparent),
    transparent 65%
  );
}

.library-hero {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.library-hero-glow {
  background:
    radial-gradient(
      circle at 85% 15%,
      color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 15%, transparent),
      transparent 48%
    ),
    radial-gradient(
      circle at 12% 88%,
      color-mix(in srgb, var(--c-primary, #8b5cf6) 9%, transparent),
      transparent 52%
    );
}

.hero-eyebrow {
  color: var(--accent, var(--c-primary, #10b981));
}

.hero-title {
  font-size: clamp(1.85rem, 4.5vw, 3.25rem);
  line-height: 1.2;
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.hero-subtitle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.62));
}

.stat-chip {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 76%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.07)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.7));
}

.chip-icon {
  color: var(--accent, var(--c-primary, #10b981));
}

.library-tabs {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 24px rgba(0, 0, 0, 0.2));
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.library-tabs::-webkit-scrollbar {
  display: none;
}

.library-tab {
  border: 1px solid transparent;
  transition:
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.library-tab--active {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 34%, transparent);
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.library-tab--idle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.56));
}

.library-tab--idle:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.tab-count--active {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.tab-count--idle {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 85%, transparent);
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

.section-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.card-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.card-sub {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.46)));
}

.field-label {
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
}

.search-icon {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.4));
}

.library-input,
.library-select {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 80%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
  outline: none;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.library-input::placeholder {
  color: var(--text-muted, rgba(255, 255, 255, 0.34));
}

.library-input:focus,
.library-select:focus {
  background: var(--surface-2, #14151c);
  border-color: var(--accent, var(--c-primary, #10b981));
  box-shadow: 0 0 0 2px var(--accent-subtle, rgba(16, 185, 129, 0.16));
}

.library-select option {
  background: var(--surface-popover, #181a22);
  color: var(--text-primary, #f4f4f5);
}

.icon-btn {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 78%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.icon-btn:hover {
  background: var(--surface-3, #1a1c24);
  border-color: var(--border-default, rgba(255, 255, 255, 0.14));
  color: var(--text-primary, rgba(255, 255, 255, 0.95));
}

.library-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 78%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 24px rgba(0, 0, 0, 0.22));
  transition:
    transform 190ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 190ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 190ms cubic-bezier(0.22, 1, 0.36, 1);
}

.library-card:hover {
  transform: translateY(-2px);
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 86%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 28%, var(--border-default, rgba(255, 255, 255, 0.1)));
}

.library-list {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 78%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.06));
}

.library-list > * + * {
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.04));
}

.list-row {
  transition: background-color 160ms ease;
}

.list-row:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.04));
}

.cover-frame {
  background: var(--surface-2, #14151c);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06));
}

.playlist-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
}

.fallback-icon {
  color: var(--text-muted, rgba(255, 255, 255, 0.28));
}

.play-overlay {
  background: rgba(0, 0, 0, 0.22);
}

@media (min-width: 640px) {
  .play-overlay {
    background: rgba(0, 0, 0, 0.44);
  }
}

.play-circle {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}

.play-circle:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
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

.accent-btn {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}

.accent-btn:hover:not(:disabled) {
  background: var(--accent-hover, #34d399);
}

.accent-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.empty-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 72%, transparent);
  border: 1px dashed var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
}

.empty-icon-wrap {
  background: color-mix(in srgb, var(--surface-2, #14151c) 90%, transparent);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06));
  color: var(--text-tertiary, rgba(255, 255, 255, 0.42));
}

.library-error {
  background: var(--danger-muted, rgba(239, 68, 68, 0.08));
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 24%, transparent);
  color: var(--danger-hover, #f87171);
}

.loading-spinner {
  color: var(--accent, var(--c-primary, #10b981));
}

.dialog-accent-icon {
  background: var(--accent-subtle, rgba(16, 185, 129, 0.14));
  color: var(--accent, var(--c-primary, #10b981));
}

.danger-icon-wrap {
  background: color-mix(in srgb, var(--danger, #ef4444) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 28%, transparent);
  color: var(--danger-hover, #f87171);
}

.delete-dialog-body {
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
}

.danger-confirm-btn {
  background: var(--danger, #ef4444);
  color: #ffffff;
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}

.danger-confirm-btn:hover:not(:disabled) {
  background: var(--danger-hover, #f87171);
}

.danger-confirm-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.library-tab:focus-visible,
.icon-btn:focus-visible,
.accent-btn:focus-visible,
.danger-confirm-btn:focus-visible,
.remove-btn:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

:global(.library-dialog-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.delete-playlist-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, var(--c-surface, #12131a)) 92%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1))) !important;
  box-shadow: var(--shadow-dialog, var(--shadow-card, 0 28px 80px rgba(0, 0, 0, 0.6))) !important;
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94))) !important;
}

:global(.delete-playlist-dialog .delete-dialog-header) {
  background: transparent !important;
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06))) !important;
}

:global(.delete-playlist-dialog .delete-dialog-content) {
  background: transparent !important;
  -webkit-overflow-scrolling: touch;
}

:global(.delete-playlist-dialog .delete-dialog-footer) {
  background: transparent !important;
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06))) !important;
}

:deep(.library-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, var(--c-surface, #15171f)) 96%, transparent);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  box-shadow: var(--shadow-dialog, 0 24px 64px rgb(0 0 0 / 50%));
}

:deep(.library-dialog-header) {
  background: transparent;
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

:deep(.library-dialog-content) {
  background: transparent;
  -webkit-overflow-scrolling: touch;
}

@media (prefers-reduced-motion: reduce) {
  .library-tab,
  .library-input,
  .library-select,
  .icon-btn,
  .library-card,
  .list-row,
  .play-overlay,
  .remove-btn,
  .accent-btn,
  .danger-confirm-btn {
    transition: none;
  }
  .library-card:hover {
    transform: none;
  }
  .accent-btn:active:not(:disabled),
  .danger-confirm-btn:active:not(:disabled) {
    transform: none;
  }
}
</style>
