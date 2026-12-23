<template>
  <div dir="rtl" class="search-page relative mx-auto w-full max-w-7xl px-4 pt-6 pb-36 md:px-6 lg:px-8">
    <div class="relative z-10">
      <!-- ─────────────────────── Search Header ─────────────────────── -->
      <header class="mb-6 space-y-4">
        <div>
          <p class="search-eyebrow text-[11px] font-bold tracking-wide">
            {{ hasSearched ? 'نتایج جستجو' : 'جستجو و کشف' }}
          </p>
          <h1 class="search-heading mt-1.5 text-3xl font-black tracking-tight md:text-4xl lg:text-5xl">
            {{ pageTitle }}
          </h1>
        </div>

        <!-- ── Inline Search Input Bar ── -->
        <form class="relative" role="search" @submit.prevent="submitSearch">
          <label class="sr-only" for="page-search-input">
            جستجو در آهنگ‌ها، هنرمندان، آلبوم‌ها و پلی‌لیست‌ها
          </label>
          <div
            class="search-input-shell flex min-h-[52px] items-center gap-3 rounded-2xl px-4 py-2 transition-all duration-200 focus-within:ring-2"
          >
            <span
              class="search-input-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              aria-hidden="true"
            >
              <Loader2 v-if="searching" class="search-spinner h-4 w-4" />
              <Search v-else class="h-4 w-4" />
            </span>

            <input
              id="page-search-input"
              ref="searchInputRef"
              v-model="query"
              type="search"
              enterkeyhint="search"
              autocomplete="off"
              spellcheck="false"
              placeholder="نام آهنگ، هنرمند، آلبوم یا پلی‌لیست..."
              class="search-input min-w-0 flex-1 bg-transparent text-sm font-medium outline-none md:text-base"
              @focus="showRecent = true"
              @input="onSearchInput"
              @keydown.esc="clearInput"
            />

            <button
              v-if="query"
              type="button"
              aria-label="پاک کردن عبارت جستجو"
              class="search-clear-icon flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
              @click="clearInput"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="submit"
              class="search-submit-btn hidden min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all sm:inline-flex"
            >
              <span>جستجو</span>
            </button>
          </div>

          <p v-if="queryTooShort" class="search-hint mt-2 px-1 text-xs" role="status" aria-live="polite">
            برای شروع جستجو حداقل ۲ حرف وارد کنید.
          </p>
        </form>

        <!-- ── Active Genre Filter Chip ── -->
        <div v-if="activeGenre" class="flex flex-wrap items-center gap-2">
          <span class="search-genre-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
            <span>سبک: {{ activeGenreLabel }}</span>
            <button
              type="button"
              :aria-label="`حذف فیلتر سبک ${activeGenreLabel}`"
              class="search-genre-chip-close flex h-4 w-4 cursor-pointer items-center justify-center rounded-full transition-colors"
              @click="clearGenreFilter"
            >
              <X class="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        </div>
      </header>

      <!-- ─────────────────── Recent Searches ─────────────────── -->
      <Transition name="fade">
        <div
          v-if="recentSearches.length && !hasSearched && !searching && !query"
          class="search-surface-card mb-6 rounded-2xl p-4"
          role="group"
          aria-label="جستجوهای اخیر"
        >
          <div class="mb-3 flex items-center justify-between gap-3">
            <h2 class="search-heading text-sm font-bold">جستجوهای اخیر</h2>
            <Button
              text
              severity="secondary"
              size="small"
              aria-label="پاک کردن همه جستجوهای اخیر"
              class="search-muted-btn text-[11px]! px-2.5! py-1!"
              @click="clearRecentSearches()"
            >
              پاک کردن همه
            </Button>
          </div>
          <div class="flex flex-wrap gap-2">
            <div
              v-for="entry in recentSearches"
              :key="entry.query + entry.timestamp"
              class="search-recent-chip inline-flex items-center gap-1 rounded-full border py-1 ps-3 pe-1.5 text-xs transition-all"
            >
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1.5 text-start"
                @click="selectRecent(entry.query)"
              >
                <History aria-hidden="true" class="h-3.5 w-3.5 shrink-0 opacity-60" />
                <span dir="auto">{{ entry.query }}</span>
              </button>
              <button
                type="button"
                :aria-label="`حذف ${entry.query} از جستجوهای اخیر`"
                class="search-recent-remove flex h-5 w-5 cursor-pointer items-center justify-center rounded-full transition-colors"
                @click="removeRecentSearch(entry.query)"
              >
                <X aria-hidden="true" class="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- ─────────────────── Filter Tabs ─────────────────── -->
      <div
        v-if="hasSearched && !searching && !searchError && !hasNoResults"
        class="search-tabs no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="فیلتر نوع نتایج"
      >
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="searchType === tab.value"
          :class="[
            'search-tab inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-all',
            searchType === tab.value ? 'is-active' : '',
            tab.value !== 'all' && getCount(tab.value) === 0 ? 'is-empty' : '',
          ]"
          @click="searchType = tab.value"
        >
          <span>{{ tab.label }}</span>
          <span
            v-if="getCount(tab.value) > 0"
            class="search-tab-count rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
          >
            {{ toPersianDigits(getCount(tab.value)) }}
          </span>
        </button>
      </div>

      <!-- ─────────────────── Search Loading Skeleton ─────────────────── -->
      <div v-if="searching" class="space-y-2.5" aria-live="polite">
        <div
          v-for="i in 6"
          :key="i"
          class="search-surface-card flex items-center gap-4 rounded-2xl p-3"
        >
          <Skeleton shape="rect" size="3.5rem" class="rounded-xl! bg-surface-active! shrink-0" />
          <div class="flex-1 space-y-2.5">
            <Skeleton width="55%" height="1rem" class="rounded! bg-surface-active!" />
            <Skeleton width="35%" height="0.75rem" class="rounded! bg-surface-hover!" />
          </div>
        </div>
      </div>

      <!-- ═══════════════════════ SEARCH RESULTS ═══════════════════════ -->
      <template v-else-if="hasSearched">
        <AppEmptyState
          v-if="searchError"
          bordered
          icon="pi pi-exclamation-circle"
          variant="error"
          title="جستجو ناموفق بود"
          description="مشکلی در دریافت نتایج پیش آمد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید."
        >
          <template #action>
            <button
              type="button"
              class="search-submit-btn inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold transition-all"
              @click="retryLastSearch"
            >
              تلاش مجدد
            </button>
          </template>
        </AppEmptyState>

        <AppEmptyState
          v-else-if="hasNoResults"
          bordered
          icon="pi pi-search"
          title="نتیجه‌ای یافت نشد"
          :description="noResultsText"
        >
          <template #action>
            <button
              type="button"
              class="search-secondary-btn inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-semibold transition-all"
              @click="resetToDiscover"
            >
              بازگشت به کشف موسیقی
            </button>
          </template>
        </AppEmptyState>

        <div v-else-if="isSelectedTabEmpty" class="search-surface-card rounded-2xl px-6 py-12 text-center">
          <p class="search-subtitle text-sm">
            در این دسته‌بندی نتیجه‌ای برای «{{ activeDisplayLabel }}» یافت نشد.
          </p>
          <button
            type="button"
            class="search-secondary-btn mt-4 inline-flex min-h-[38px] cursor-pointer items-center rounded-full px-4 text-xs font-semibold transition-all"
            @click="searchType = 'all'"
          >
            نمایش همه نتایج
          </button>
        </div>

        <div v-else class="space-y-10" aria-live="polite">
          <!-- ── Tracks ── -->
          <section v-if="filteredResults.tracks.length">
            <div class="mb-4 flex items-center gap-3">
              <div class="search-section-badge search-section-badge--accent flex h-8 w-8 items-center justify-center rounded-xl">
                <PlayCircle aria-hidden="true" class="h-4 w-4" />
              </div>
              <h2 class="search-heading text-lg font-bold">آهنگ‌ها</h2>
              <span class="search-count-pill rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                {{ toPersianDigits(filteredResults.tracks.length) }}
              </span>
              <button
                type="button"
                class="search-play-all ms-auto inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold transition-all"
                @click.stop="playAllSearchResults"
              >
                <Play aria-hidden="true" class="h-3.5 w-3.5 fill-current" />
                <span>پخش همه</span>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              <HomeTrackCard
                v-for="(track, i) in filteredResults.tracks"
                :key="track.id"
                :item="{
                  ...track,
                  artist_name: getTrackArtists(track),
                  cover_url: track.coverUrl,
                  duration_seconds: track.durationSeconds,
                }"
                :delay="i * 25"
                :is-playing="player.currentTrack.value?.id === String(track.id)"
                :is-audio-playing="player.isPlaying.value"
                @play="playSearchTrack(track)"
              />
            </div>
          </section>

          <!-- ── Artists ── -->
          <section v-if="filteredResults.artists.length">
            <div class="mb-4 flex items-center gap-3">
              <div class="search-section-badge search-section-badge--info flex h-8 w-8 items-center justify-center rounded-xl">
                <Users aria-hidden="true" class="h-4 w-4" />
              </div>
              <h2 class="search-heading text-lg font-bold">هنرمندان</h2>
              <span class="search-count-pill rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                {{ toPersianDigits(filteredResults.artists.length) }}
              </span>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              <RouterLink
                v-for="artist in filteredResults.artists"
                :key="artist.id"
                :to="{ name: 'artist.detail', params: { id: artist.id } }"
                class="search-grid-card group rounded-2xl p-4 text-center transition-all"
              >
                <div class="search-avatar-frame mx-auto h-20 w-20 overflow-hidden rounded-full ring-1 transition-all">
                  <img
                    v-if="hasCover('artist', artist.id, artist.imageUrl)"
                    :src="resolveUrl(artist.imageUrl)"
                    :alt="artist.name"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="markCoverFailed('artist', artist.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-12 w-12 items-center justify-center rounded-full">
                      <User class="h-5 w-5 opacity-75" />
                    </div>
                  </div>
                </div>
                <p class="search-heading mt-3 truncate text-sm font-semibold" dir="auto">{{ artist.name }}</p>
                <p class="search-subtitle text-xs">هنرمند</p>
              </RouterLink>
            </div>
          </section>

          <!-- ── Albums ── -->
          <section v-if="filteredResults.albums.length">
            <div class="mb-4 flex items-center gap-3">
              <div class="search-section-badge search-section-badge--warm flex h-8 w-8 items-center justify-center rounded-xl">
                <Disc3 aria-hidden="true" class="h-4 w-4" />
              </div>
              <h2 class="search-heading text-lg font-bold">آلبوم‌ها</h2>
              <span class="search-count-pill rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                {{ toPersianDigits(filteredResults.albums.length) }}
              </span>
            </div>
            <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              <RouterLink
                v-for="album in filteredResults.albums"
                :key="album.id"
                :to="{ name: 'album.detail', params: { id: album.id } }"
                class="search-grid-card group rounded-2xl p-3 transition-all"
              >
                <div class="search-media-frame relative aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="hasCover('album', album.id, album.coverUrl)"
                    :src="resolveUrl(album.coverUrl)"
                    :alt="album.title"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    @error="markCoverFailed('album', album.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-16 w-16 items-center justify-center rounded-full">
                      <Disc3 class="h-6 w-6 opacity-75" />
                    </div>
                  </div>
                  <div class="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <span class="search-play-fab flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition-transform group-hover:scale-105">
                      <Play aria-hidden="true" class="h-5 w-5 fill-current" />
                    </span>
                  </div>
                </div>
                <p class="search-heading mt-2.5 truncate text-sm font-semibold" dir="auto">{{ album.title }}</p>
                <p class="search-subtitle truncate text-xs" dir="auto">{{ getAlbumArtists(album) }}</p>
              </RouterLink>
            </div>
          </section>

          <!-- ── Playlists ── -->
          <section v-if="filteredResults.playlists.length">
            <div class="mb-4 flex items-center gap-3">
              <div class="search-section-badge search-section-badge--accent flex h-8 w-8 items-center justify-center rounded-xl">
                <ListMusic aria-hidden="true" class="h-4 w-4" />
              </div>
              <h2 class="search-heading text-lg font-bold">پلی‌لیست‌ها</h2>
              <span class="search-count-pill rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                {{ toPersianDigits(filteredResults.playlists.length) }}
              </span>
            </div>
            <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              <RouterLink
                v-for="playlist in filteredResults.playlists"
                :key="playlist.id"
                :to="{ name: 'playlist.detail', params: { id: playlist.id } }"
                class="search-grid-card group rounded-2xl p-3 transition-all"
              >
                <div class="search-media-frame relative aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="hasCover('playlist', playlist.id, playlist.coverUrl)"
                    :src="resolveUrl(playlist.coverUrl)"
                    :alt="playlist.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    @error="markCoverFailed('playlist', playlist.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-16 w-16 items-center justify-center rounded-full">
                      <ListMusic class="h-6 w-6 opacity-75" />
                    </div>
                  </div>
                </div>
                <p class="search-heading mt-2.5 truncate text-sm font-semibold" dir="auto">{{ playlist.name }}</p>
                <p class="search-subtitle truncate text-xs" dir="auto">
                  {{ playlist.description || 'پلی‌لیست' }}
                </p>
              </RouterLink>
            </div>
          </section>
        </div>
      </template>

      <!-- ═══════════════════════ DISCOVER CONTENT ═══════════════════════ -->
      <template v-else>
        <!-- Loading skeleton for discover -->
        <div v-if="discoverLoading" class="space-y-8" aria-live="polite">
          <div v-for="s in 4" :key="s">
            <Skeleton width="30%" height="1.5rem" class="rounded! bg-surface-active! mb-3!" />
            <div class="flex gap-4 overflow-hidden">
              <Skeleton
                v-for="i in 5"
                :key="i"
                shape="rect"
                size="10rem"
                class="rounded-2xl! bg-surface-hover! shrink-0"
              />
            </div>
          </div>
        </div>

        <template v-else>
          <!-- ── Trending Now ── -->
          <section v-if="popular.length" class="mt-2">
            <HomeSectionHeader
              title="پرطرفدار این روزها"
              eyebrow="محبوب"
              see-all-route="/recommendations/popular"
            />
            <HomeCarousel>
              <HomeTrackCard
                v-for="(track, i) in popular"
                :key="track.id"
                :item="track"
                :delay="i * 30"
                :is-playing="player.currentTrack.value?.id === String(track.id)"
                :is-audio-playing="player.isPlaying.value"
                badge="داغ"
                @play="playDiscoverTrack"
              />
            </HomeCarousel>
          </section>

          <!-- ── Made For You ── -->
          <section v-if="forYou.length" class="mt-12">
            <HomeSectionHeader title="پیشنهاد برای تو" eyebrow="شخصی‌سازی‌شده" />
            <HomeCarousel>
              <HomeTrackCard
                v-for="(track, i) in forYou"
                :key="track.id"
                :item="track"
                :delay="i * 30"
                :is-playing="player.currentTrack.value?.id === String(track.id)"
                :is-audio-playing="player.isPlaying.value"
                @play="playDiscoverTrack"
              />
            </HomeCarousel>
          </section>

          <!-- ── New Releases ── -->
          <section v-if="recent.length" class="mt-12">
            <HomeSectionHeader
              title="تازه‌منتشرشده‌ها"
              eyebrow="جدید"
              see-all-route="/recommendations/recent"
            />
            <HomeCarousel>
              <HomeTrackCard
                v-for="(track, i) in recent"
                :key="track.id"
                :item="track"
                :delay="i * 30"
                :is-playing="player.currentTrack.value?.id === String(track.id)"
                :is-audio-playing="player.isPlaying.value"
                @play="playDiscoverTrack"
              />
            </HomeCarousel>
          </section>

          <!-- ── Recently Played ── -->
          <section v-if="recentlyPlayedCards.length" class="mt-12">
            <HomeSectionHeader
              title="دوباره گوش بده"
              eyebrow="پخش‌های اخیر"
              see-all-route="/recently-played"
            />
            <HomeCarousel>
              <HomeTrackCard
                v-for="(item, i) in recentlyPlayedCards"
                :key="item.id"
                :item="item"
                :delay="i * 30"
                :is-playing="player.currentTrack.value?.id === String(item.id)"
                :is-audio-playing="player.isPlaying.value"
                @play="playDiscoverTrack"
              />
            </HomeCarousel>
          </section>

          <!-- ── Browse by Mood ── -->
          <section class="mt-12">
            <div class="mb-5 flex items-end justify-between gap-4">
              <div>
                <p class="search-eyebrow text-[11px] font-bold tracking-wide">حس و حال</p>
                <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">
                  مرور بر اساس حال‌وهوا
                </h2>
              </div>
              <RouterLink
                :to="{ name: 'ai.mood-explorer' }"
                class="search-link inline-flex min-h-[40px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
              >
                <span>کاوشگر حال‌وهوا</span>
                <ChevronLeft aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
              </RouterLink>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              <RouterLink
                v-for="mood in moods"
                :key="mood.value"
                :to="{ name: 'ai.mood-explorer', query: { mood: mood.value } }"
                class="search-grid-card group flex flex-col items-center gap-2.5 rounded-2xl px-3 py-4 text-center transition-all"
              >
                <div
                  class="flex h-11 w-11 items-center justify-center rounded-xl text-lg transition-transform duration-300 group-hover:scale-110"
                  :style="{ backgroundColor: mood.bg }"
                >
                  <i aria-hidden="true" :class="mood.icon" :style="{ color: mood.fg }" />
                </div>
                <span class="search-subtitle group-hover:text-primary max-w-full truncate text-xs font-bold transition-colors">
                  {{ mood.label }}
                </span>
              </RouterLink>
            </div>
          </section>

          <!-- ── Viral Hits ── -->
          <section v-if="popular.length" class="mt-12">
            <div class="mb-5">
              <p class="search-eyebrow text-[11px] font-bold tracking-wide">پربازدید</p>
              <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">منتخب‌های پرشنونده</h2>
            </div>
            <div class="grid gap-3 md:grid-cols-2">
              <button
                v-for="(track, idx) in popular.slice(0, 4)"
                :key="track.id"
                type="button"
                class="search-grid-card group flex w-full cursor-pointer items-center gap-4 rounded-2xl px-4 py-3 text-start transition-all"
                @click="playDiscoverTrack(track)"
                @contextmenu.prevent="openTrackContextMenu($event, track)"
              >
                <span class="search-subtle-text flex w-6 shrink-0 items-center justify-center text-base font-black tabular-nums">
                  {{ toPersianDigits(idx + 1) }}
                </span>
                <div class="search-media-frame h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                  <img
                    v-if="hasCover('popular', track.id, track.cover_url)"
                    :src="resolveUrl(track.cover_url)"
                    :alt="track.title"
                    loading="lazy"
                    class="h-full w-full object-cover"
                    @error="markCoverFailed('popular', track.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-8 w-8 items-center justify-center rounded-full">
                      <Music class="h-4 w-4 opacity-75" />
                    </div>
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="search-heading truncate text-sm font-bold" dir="auto">{{ track.title }}</p>
                  <p class="search-subtitle truncate text-xs" dir="auto">
                    {{ track.artist_name || 'هنرمند ناشناس' }}
                  </p>
                </div>
                <span class="search-trending-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold">
                  <span class="search-trending-dot inline-block h-1.5 w-1.5 rounded-full" aria-hidden="true" />
                  <span>پرطرفدار</span>
                </span>
              </button>
            </div>
          </section>

          <!-- ── New Albums (from unified Browse) ── -->
          <section v-if="browseAlbums.length" class="mt-12">
            <div class="mb-5 flex items-end justify-between gap-4">
              <div>
                <p class="search-eyebrow text-[11px] font-bold tracking-wide">انتشارهای اخیر</p>
                <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">آلبوم‌های تازه</h2>
              </div>
              <span class="search-subtle-text text-xs tabular-nums">
                {{ toPersianDigits(browseAlbums.length) }} آلبوم
              </span>
            </div>
            <HomeCarousel>
              <RouterLink
                v-for="album in browseAlbums"
                :key="album.id"
                :to="`/album/${album.id}`"
                class="group block w-40 shrink-0 rounded-2xl p-2 transition-colors hover:bg-surface-2/80 sm:w-44"
              >
                <div class="search-media-frame relative aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="hasCover('album', album.id, album.cover_url)"
                    :src="resolveUrl(album.cover_url)"
                    :alt="album.title"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    @error="markCoverFailed('album', album.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-16 w-16 items-center justify-center rounded-full">
                      <Disc3 class="h-6 w-6 opacity-75" />
                    </div>
                  </div>
                </div>
                <p class="search-heading mt-2.5 truncate text-sm font-bold" dir="auto">
                  {{ album.title }}
                </p>
                <p class="search-subtitle truncate text-xs" dir="auto">
                  {{ album.artist_name || 'هنرمند ناشناس' }}
                </p>
              </RouterLink>
            </HomeCarousel>
          </section>

          <!-- ── Popular Artists (from unified Browse) ── -->
          <section v-if="browseArtists.length" class="mt-12">
            <div class="mb-5">
              <p class="search-eyebrow text-[11px] font-bold tracking-wide">چهره‌های شاخص</p>
              <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">هنرمندان محبوب</h2>
            </div>
            <HomeCarousel>
              <RouterLink
                v-for="artist in browseArtists"
                :key="artist.id"
                :to="`/artist/${artist.id}`"
                class="group flex w-36 shrink-0 flex-col items-center rounded-2xl p-3 text-center transition-colors hover:bg-surface-2/80 sm:w-40"
              >
                <div class="search-avatar-frame relative h-28 w-28 overflow-hidden rounded-full ring-1 sm:h-32 sm:w-32">
                  <img
                    v-if="hasCover('artist', artist.id, artist.image_url)"
                    :src="resolveUrl(artist.image_url)"
                    :alt="artist.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    @error="markCoverFailed('artist', artist.id)"
                  />
                  <div v-else class="search-cover-fallback flex h-full w-full items-center justify-center" aria-hidden="true">
                    <div class="search-cover-fallback-ring flex h-16 w-16 items-center justify-center rounded-full">
                      <User class="h-6 w-6 opacity-75" />
                    </div>
                  </div>
                </div>
                <div class="mt-3 flex max-w-full items-center justify-center gap-1">
                  <p class="search-heading truncate text-sm font-bold" dir="auto">{{ artist.name }}</p>
                  <BadgeCheck
                    v-if="artist.is_verified"
                    aria-label="تأیید شده"
                    class="text-accent h-4 w-4 shrink-0"
                  />
                </div>
              </RouterLink>
            </HomeCarousel>
          </section>

          <!-- ── Genre Worlds ── -->
          <section class="mt-12">
            <div class="mb-5">
              <p class="search-eyebrow text-[11px] font-bold tracking-wide">دنیای سبک‌ها</p>
              <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">سبک‌های موسیقی</h2>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              <RouterLink
                v-for="genre in genreWorlds"
                :key="genre.slug"
                :to="{ name: 'search', query: { genre: genre.slug } }"
                class="genre-world-card group relative flex h-28 items-end overflow-hidden rounded-2xl p-4 transition-all duration-300"
                :style="{ background: genre.gradient }"
              >
                <span
                  aria-hidden="true"
                  class="pointer-events-none absolute top-3 inset-e-3 text-2xl opacity-45 transition-transform duration-300 group-hover:scale-125 group-hover:opacity-75"
                >
                  {{ genre.icon }}
                </span>
                <p class="relative z-10 text-base font-extrabold text-white drop-shadow-xl">
                  {{ genre.label }}
                </p>
              </RouterLink>
            </div>
          </section>

          <!-- ── From the Community ── -->
          <section v-if="feed.length" class="mt-12">
            <div class="mb-5">
              <p class="search-eyebrow text-[11px] font-bold tracking-wide">فعالیت‌ها</p>
              <h2 class="search-heading mt-0.5 text-xl font-black md:text-2xl">از جامعه میوز</h2>
            </div>
            <div class="search-surface-card rounded-2xl p-2">
              <ActivityItem v-for="item in feed" :key="item.id" :item="item" />
            </div>
          </section>
        </template>
      </template>

      <!-- ── Scroll to top ── -->
      <ScrollTop
        target="parent"
        :threshold="400"
        aria-label="بازگشت به بالای صفحه"
        class="search-scroll-top bottom-24! inset-inline-end-6! shadow-lg! lg:bottom-8!"
        icon="pi pi-arrow-up"
      />
    </div>

    <ContextMenu
      v-model:visible="ctxVisible"
      :sections="ctxSections"
      :header="ctxHeader"
      :accent-color="ctxAccent"
      :position="ctxPosition"
      aria-label="گزینه‌های آهنگ"
      @close="ctxVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import {
  BadgeCheck,
  ChevronLeft,
  Disc3,
  History,
  ListMusic,
  Loader2,
  Music,
  Play,
  PlayCircle,
  Search,
  User,
  Users,
  X,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { ActivityItemData } from '@/components/music/ActivityItem.vue'
import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { UseRequestConfig } from '@/plugins/client/types'
import type { BrowseAlbum, BrowseArtist } from '@/services/api/browse'
import type { SearchResult } from '@/services/api/catalog/search'
import type { HistoryItem } from '@/services/api/history/types'
import type { RecommendationTrack } from '@/services/api/recommendation/types'
import type { ActivityFeedItem } from '@/services/api/social/types'

import { AppEmptyState, ContextMenu } from '@/components/common'
import { HomeCarousel, HomeTrackCard } from '@/components/music'
import ActivityItem from '@/components/music/ActivityItem.vue'
import HomeSectionHeader from '@/components/music/home/HomeSectionHeader.vue'
import { usePlayer } from '@/composables/player'
import { useRecentSearches } from '@/composables/search/useRecentSearches'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { MOOD_OPTIONS } from '@/services/api/ai/types'
import { useBrowseApi } from '@/services/api/browse'
import { useSearchApi } from '@/services/api/catalog/search'
import { useHistoryApi } from '@/services/api/history'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useSocialApi } from '@/services/api/social'
import { useUserAuthStore } from '@/stores/user-auth'
import { translateGenreName } from '@/utils/genre'
import { normalizeMediaUrl } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

type CoverGroup = 'album' | 'artist' | 'playlist' | 'popular' | 'track'
interface DiscoverCardItem extends TrackContextItem {
  [key: string]: unknown
  album_title?: null | string
  artist_name?: null | string
  audio_url?: null | string
  cover_url?: null | string
  duration_seconds?: null | number
  streamUrl?: null | string
  title?: null | string
}
type SearchAlbum = SearchResult['albums'][number]
type SearchTab = 'albums' | 'all' | 'artists' | 'playlists' | 'tracks'
type SearchTrack = SearchResult['tracks'][number]

const PERSIAN_NORMALIZE: Record<string, string> = {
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

const MOOD_PERSIAN_LABELS: Record<string, string> = {
  calm: 'آرامش‌بخش',
  chill: 'ملایم و ریلکس',
  confident: 'با اعتمادبه‌نفس',
  energetic: 'پرانرژی',
  focus: 'تمرکز عمیق',
  happy: 'شاد',
  intense: 'پرقدرت و حماسی',
  romantic: 'عاشقانه',
  sad: 'احساسی',
  sleep: 'خواب و سکوت',
}

const UNKNOWN_ARTIST = 'هنرمند ناشناس'
const MIN_QUERY_LENGTH = 2
const SEARCH_DEBOUNCE_MS = 300

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

// ── Composables ──
const auth = useUserAuthStore()
const browseApi = useBrowseApi()
const historyApi = useHistoryApi()
const player = usePlayer()
const recsApi = useRecommendationsApi()
const route = useRoute()
const router = useRouter()
const searchApi = useSearchApi()
const socialApi = useSocialApi()
const browseAlbums = ref<BrowseAlbum[]>([])
const browseArtists = ref<BrowseArtist[]>([])
const { addRecentSearch, clearRecentSearches, recentSearches, removeRecentSearch } =
  useRecentSearches()

// ── Context Menu ──
const ctxTrack = ref<null | TrackContextItem>(null)
const ctxVisible = ref(false)
const ctxPosition = ref({ x: 0, y: 0 })
const {
  accentColor: ctxAccent,
  header: ctxHeader,
  sections: ctxSections,
} = useTrackContextMenu(ctxTrack, {
  onClose: () => {
    ctxVisible.value = false
  },
})

function openTrackContextMenu(e: MouseEvent, track: TrackContextItem) {
  ctxTrack.value = track
  ctxPosition.value = { x: e.clientX, y: e.clientY }
  ctxVisible.value = true
}

// ── Search state ──
const activeGenre = ref('')
const failedCovers = ref<Record<string, boolean>>({})
const hasNoResults = ref(false)
const hasSearched = ref(false)
const lastQuery = ref('')
const lastSearchedRaw = ref('')
const query = ref('')
const queryTooShort = ref(false)
const results = ref<SearchResult>({ albums: [], artists: [], playlists: [], tracks: [] })
const searchError = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)
const searchType = ref<SearchTab>('all')
const searching = ref(false)
const showRecent = ref(false)

let abortController: AbortController | null = null
let debounceTimer: null | ReturnType<typeof setTimeout> = null

// ── Discover state ──
const discoverLoading = ref(true)
const feed = ref<ActivityItemData[]>([])
const forYou = ref<RecommendationTrack[]>([])
const popular = ref<RecommendationTrack[]>([])
const recent = ref<RecommendationTrack[]>([])
const recentlyPlayed = ref<HistoryItem[]>([])

// ── Helpers ──
function createEmptyResults(): SearchResult {
  return { albums: [], artists: [], playlists: [], tracks: [] }
}

function getAlbumArtists(album: SearchAlbum): string {
  return album.artists?.map((a) => a.name).filter(Boolean).join('، ') || '—'
}

function getCount(tab: SearchTab): number {
  if (tab === 'all') {
    return (
      results.value.tracks.length +
      results.value.artists.length +
      results.value.albums.length +
      results.value.playlists.length
    )
  }
  if (tab === 'tracks') return results.value.tracks.length
  if (tab === 'artists') return results.value.artists.length
  if (tab === 'albums') return results.value.albums.length
  if (tab === 'playlists') return results.value.playlists.length
  return 0
}

function getTrackArtists(track: SearchTrack): string {
  return track.artists?.map((a) => a.name).filter(Boolean).join('، ') || UNKNOWN_ARTIST
}

function hasCover(group: CoverGroup, id: number | string, url?: null | string): boolean {
  return Boolean(resolveUrl(url) && !failedCovers.value[`${group}-${id}`])
}

function markCoverFailed(group: CoverGroup, id: number | string) {
  failedCovers.value[`${group}-${id}`] = true
}

function normalizePersianQuery(raw: string): string {
  let normalized = ''
  for (const ch of raw) {
    normalized += PERSIAN_NORMALIZE[ch] ?? ch
  }
  return normalized.trim().replace(/\s+/g, ' ')
}

function readQueryParam(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim()
  return ''
}

function resetSearchState() {
  abortController?.abort()
  abortController = null
  searching.value = false
  hasSearched.value = false
  hasNoResults.value = false
  searchError.value = false
  queryTooShort.value = false
  lastQuery.value = ''
  lastSearchedRaw.value = ''
  results.value = createEmptyResults()
  failedCovers.value = {}
}

function resolveUrl(url?: null | string): string {
  if (!url) return ''
  const normalized = normalizeMediaUrl(url)
  if (!normalized) return ''
  return normalized.startsWith('http') || normalized.startsWith('/') ? normalized : `${API_BASE}${normalized}`
}

// ── Computed ──
const activeGenreLabel = computed(() =>
  activeGenre.value ? translateGenreName(activeGenre.value, activeGenre.value) : '',
)

const activeDisplayLabel = computed(() => {
  if (!lastQuery.value && activeGenreLabel.value) return activeGenreLabel.value
  if (lastQuery.value && activeGenre.value && lastQuery.value === activeGenre.value) {
    return activeGenreLabel.value
  }
  return lastQuery.value || activeGenreLabel.value
})

const pageTitle = computed(() => {
  if (hasSearched.value && activeDisplayLabel.value) {
    return `«${activeDisplayLabel.value}»`
  }
  if (activeGenreLabel.value) {
    return `سبک ${activeGenreLabel.value}`
  }
  return 'موسیقی دلخواهت را پیدا کن'
})

const noResultsText = computed(
  () => `برای «${activeDisplayLabel.value}» نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید.`,
)

const filteredResults = computed(() => {
  if (searchType.value === 'all') return results.value
  return {
    albums: searchType.value === 'albums' ? results.value.albums : [],
    artists: searchType.value === 'artists' ? results.value.artists : [],
    playlists: searchType.value === 'playlists' ? results.value.playlists : [],
    tracks: searchType.value === 'tracks' ? results.value.tracks : [],
  }
})

const isSelectedTabEmpty = computed(() => {
  if (searchType.value === 'all') return false
  return getCount(searchType.value) === 0
})

const recentlyPlayedCards = computed<DiscoverCardItem[]>(() =>
  recentlyPlayed.value.map((item) => ({
    artist_name: item.artist_name,
    cover_url: item.track_cover_url,
    duration_seconds: item.track_duration,
    id: item.track_id,
    title: item.track_title,
  })),
)

const tabs: { label: string; value: SearchTab }[] = [
  { label: 'همه', value: 'all' },
  { label: 'آهنگ‌ها', value: 'tracks' },
  { label: 'هنرمندان', value: 'artists' },
  { label: 'آلبوم‌ها', value: 'albums' },
  { label: 'پلی‌لیست‌ها', value: 'playlists' },
]

// ── Moods ──
const moodColors: Record<string, { bg: string; fg: string }> = {
  calm: { bg: 'rgba(148,163,184,0.14)', fg: '#cbd5e1' },
  chill: { bg: 'rgba(96,165,250,0.14)', fg: '#60a5fa' },
  energetic: { bg: 'rgba(34,197,94,0.14)', fg: '#4ade80' },
  focus: { bg: 'rgba(168,85,247,0.14)', fg: '#c084fc' },
  happy: { bg: 'rgba(250,204,21,0.14)', fg: '#facc15' },
  intense: { bg: 'rgba(239,68,68,0.14)', fg: '#f87171' },
  romantic: { bg: 'rgba(244,114,182,0.14)', fg: '#f472b6' },
  sad: { bg: 'rgba(129,140,248,0.14)', fg: '#a5b4fc' },
}

const moods = MOOD_OPTIONS.slice(0, 8).map((m) => {
  const palette = moodColors[m.value] ?? { bg: 'rgba(255,255,255,0.08)', fg: '#e2e8f0' }
  return {
    bg: palette.bg,
    fg: palette.fg,
    icon: m.icon,
    label: MOOD_PERSIAN_LABELS[m.value] ?? m.label,
    value: m.value,
  }
})

// ── Genre Worlds ──
const genreWorlds = [
  { gradient: 'linear-gradient(135deg, #831843, #9d174d)', icon: '\u{1F31F}', name: 'Pop', slug: 'pop' },
  { gradient: 'linear-gradient(135deg, #7f1d1d, #991b1b)', icon: '\u{1F3B8}', name: 'Rock', slug: 'rock' },
  { gradient: 'linear-gradient(135deg, #713f12, #854d0e)', icon: '\u{1F3A4}', name: 'Hip-Hop', slug: 'hip-hop' },
  { gradient: 'linear-gradient(135deg, #0c4a6e, #075985)', icon: '\u{1F3B9}', name: 'Electronic', slug: 'electronic' },
  { gradient: 'linear-gradient(135deg, #1e1b4b, #312e81)', icon: '\u{1F3B7}', name: 'Jazz', slug: 'jazz' },
  { gradient: 'linear-gradient(135deg, #3b0764, #581c87)', icon: '\u{1F3BB}', name: 'Classical', slug: 'classical' },
  { gradient: 'linear-gradient(135deg, #831843, #9d174d)', icon: '\u{1F399}\uFE0F', name: 'R&B', slug: 'r&b' },
  { gradient: 'linear-gradient(135deg, #422006, #713f12)', icon: '\u{1FA95}', name: 'Folk', slug: 'folk' },
  { gradient: 'linear-gradient(135deg, #0f172a, #1e293b)', icon: '\u{1F30C}', name: 'Ambient', slug: 'ambient' },
  { gradient: 'linear-gradient(135deg, #78350f, #92400e)', icon: '\u{1F3EE}', name: 'Traditional', slug: 'traditional' },
].map((genre) => ({
  ...genre,
  label: translateGenreName(genre.slug, genre.name),
}))

// ── Search Actions ──
function cancelPendingDebounce() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
}

function clearGenreFilter() {
  activeGenre.value = ''
  const nextQuery = { ...route.query, genre: undefined }
  void router.replace({ query: nextQuery })
}

function clearInput() {
  cancelPendingDebounce()
  query.value = ''
  queryTooShort.value = false
  showRecent.value = true

  void router.replace({
    query: {
      ...route.query,
      q: undefined,
    },
  })

  if (activeGenre.value) {
    void executeSearch(activeGenre.value, { fromGenre: true, saveRecent: false, syncUrl: false })
  } else {
    resetSearchState()
  }

  searchInputRef.value?.focus()
}

async function executeSearch(
  rawTerm: string,
  options: { fromGenre?: boolean; saveRecent?: boolean; syncUrl?: boolean } = {},
) {
  const rawTrimmed = rawTerm.trim()
  const normalized = normalizePersianQuery(rawTrimmed)

  if (!normalized) {
    resetSearchState()
    return
  }

  if (normalized.length < MIN_QUERY_LENGTH) {
    queryTooShort.value = true
    return
  }

  queryTooShort.value = false
  searchType.value = 'all'
  lastQuery.value = rawTrimmed
  lastSearchedRaw.value = rawTrimmed
  searching.value = true
  hasSearched.value = true
  hasNoResults.value = false
  searchError.value = false
  showRecent.value = false
  failedCovers.value = {}

  if (options.saveRecent !== false && !options.fromGenre) {
    addRecentSearch(rawTrimmed)
  }

  if (options.syncUrl) {
    void router.replace({
      query: {
        ...route.query,
        q: rawTrimmed,
      },
    })
  }

  abortController?.abort()
  const currentController = new AbortController()
  abortController = currentController

  try {
    const res = await searchApi.searchCatalog(
      { limit: 20, query: normalized },
      { signal: currentController.signal } as UseRequestConfig<SearchResult>,
    )

    if (currentController.signal.aborted) return

    results.value = {
      albums: res?.albums ?? [],
      artists: res?.artists ?? [],
      playlists: res?.playlists ?? [],
      tracks: res?.tracks ?? [],
    }
    hasNoResults.value =
      !results.value.tracks.length &&
      !results.value.artists.length &&
      !results.value.albums.length &&
      !results.value.playlists.length
    searchError.value = false
  } catch (err: unknown) {
    const abortErr = err as { code?: string; name?: string }
    if (
      currentController.signal.aborted ||
      abortErr?.name === 'AbortError' ||
      abortErr?.code === 'ERR_CANCELED'
    ) {
      return
    }
    console.error('Failed to search catalog:', err)
    searchError.value = true
    hasNoResults.value = false
    results.value = createEmptyResults()
  } finally {
    if (abortController === currentController) {
      searching.value = false
    }
  }
}

// ── Discover ──
async function fetchDiscover() {
  discoverLoading.value = true
  try {
    const [popularData, browseOverview] = await Promise.all([
      recsApi.getPopular({ limit: 10 }).catch(() => ({ items: null })),
      browseApi.getOverview().catch(() => null),
    ])
    if (popularData?.items) popular.value = popularData.items
    if (browseOverview) {
      browseAlbums.value = browseOverview.albums ?? []
      browseArtists.value = browseOverview.artists ?? []
    }

    if (auth.isAuthenticated) {
      const [forYouData, recentData, feedData, historyData] = await Promise.all([
        recsApi.getForYou({ limit: 10 }).catch(() => null),
        recsApi.getRecent({ limit: 10 }).catch(() => null),
        socialApi.getFeed({ limit: 20, types: 'upload' }).catch(() => null),
        historyApi.getHistory({ limit: 10 }).catch(() => null),
      ])
      if (forYouData?.items) forYou.value = forYouData.items
      if (recentData?.items) recent.value = recentData.items
      if (feedData?.items) {
        feed.value = feedData.items.map((item: ActivityFeedItem) => ({
          action: item.type,
          avatarUrl: item.user_avatar_url,
          createdAt: item.created_at,
          id: item.id,
          targetName: item.target_name,
          targetUrl: item.target_id ? `/${item.target_type}/${item.target_id}` : null,
          userId: item.user_id,
          userName: item.user_display_name,
        }))
      }
      if (historyData?.items) recentlyPlayed.value = historyData.items
    }
  } catch (err) {
    console.error('Failed to fetch discover data:', err)
  } finally {
    discoverLoading.value = false
  }
}

function onSearchInput() {
  cancelPendingDebounce()
  const raw = query.value.trim()

  if (!raw) {
    queryTooShort.value = false
    void router.replace({
      query: {
        ...route.query,
        q: undefined,
      },
    })
    if (activeGenre.value) {
      void executeSearch(activeGenre.value, { fromGenre: true, saveRecent: false, syncUrl: false })
    } else {
      resetSearchState()
    }
    return
  }

  const normalized = normalizePersianQuery(raw)
  if (normalized.length < MIN_QUERY_LENGTH) {
    abortController?.abort()
    searching.value = false
    queryTooShort.value = true
    return
  }

  queryTooShort.value = false
  debounceTimer = setTimeout(() => {
    void executeSearch(raw, { syncUrl: true })
  }, SEARCH_DEBOUNCE_MS)
}

// ── Playback ──
function playAllSearchResults() {
  const tracks = filteredResults.value.tracks
  if (!tracks.length) return
  const queue = tracks.map((t) =>
    buildPlaybackTrack({
      albumTitle: null,
      artistName: getTrackArtists(t),
      audio_url: t.audioUrl ?? null,
      coverUrl: t.coverUrl ?? null,
      durationSeconds: t.durationSeconds ?? null,
      id: String(t.id),
      title: t.title || undefined,
    }),
  )
  void player.setQueueAndPlay(queue, 0)
}

function playDiscoverTrack(track: DiscoverCardItem) {
  void player.playTrack(
    buildPlaybackTrack({
      album_title: track.album_title ?? null,
      artist_name: track.artist_name || UNKNOWN_ARTIST,
      audio_url: track.audio_url ?? null,
      cover_url: track.cover_url ?? null,
      duration_seconds: track.duration_seconds ?? null,
      id: String(track.id),
      streamUrl: track.streamUrl ?? null,
      title: track.title ?? undefined,
    }),
  )
}

function playSearchTrack(track: SearchTrack) {
  void player.playTrack(
    buildPlaybackTrack({
      albumId: track.albumId ?? null,
      artistId: track.artistId ?? null,
      artistName: getTrackArtists(track),
      audio_url: track.audioUrl ?? null,
      coverUrl: track.coverUrl ?? null,
      durationSeconds: track.durationSeconds ?? null,
      id: String(track.id),
      title: track.title || undefined,
    }),
  )
}

function resetToDiscover() {
  cancelPendingDebounce()
  query.value = ''
  activeGenre.value = ''
  resetSearchState()
  void router.replace({
    query: {
      ...route.query,
      genre: undefined,
      q: undefined,
    },
  })
}

function retryLastSearch() {
  const target = lastSearchedRaw.value || query.value.trim() || activeGenre.value
  if (!target) return
  void executeSearch(target, {
    fromGenre: !query.value.trim() && Boolean(activeGenre.value),
    saveRecent: false,
    syncUrl: false,
  })
}

function selectRecent(recentQuery: string) {
  cancelPendingDebounce()
  query.value = recentQuery
  showRecent.value = false
  void executeSearch(recentQuery, { syncUrl: true })
}

function submitSearch() {
  cancelPendingDebounce()
  const raw = query.value.trim()
  if (!raw) {
    if (activeGenre.value) {
      void executeSearch(activeGenre.value, { fromGenre: true, saveRecent: false, syncUrl: false })
    }
    return
  }
  void executeSearch(raw, { syncUrl: true })
}

// ── Sync URL query (`q` & `genre`) without wiping either param ──
watch(
  [() => route.query.q, () => route.query.genre],
  ([rawQParam, rawGenreParam]) => {
    const rawQ = readQueryParam(rawQParam)
    const rawGenre = readQueryParam(rawGenreParam)

    activeGenre.value = rawGenre
    if (query.value.trim() !== rawQ) {
      query.value = rawQ
    }

    const effectiveTerm = rawQ || rawGenre
    if (!effectiveTerm) {
      if (hasSearched.value || searching.value) {
        resetSearchState()
      }
      queryTooShort.value = false
      return
    }

    if (normalizePersianQuery(effectiveTerm).length < MIN_QUERY_LENGTH) {
      queryTooShort.value = true
      return
    }

    if (effectiveTerm === lastSearchedRaw.value && hasSearched.value && !searchError.value) {
      return
    }

    void executeSearch(effectiveTerm, {
      fromGenre: !rawQ && Boolean(rawGenre),
      saveRecent: Boolean(rawQ),
      syncUrl: false,
    })
  },
  { immediate: true },
)

onMounted(fetchDiscover)

onBeforeUnmount(() => {
  cancelPendingDebounce()
  abortController?.abort()
})
</script>

<style scoped>
.search-eyebrow {
  color: var(--accent, var(--c-primary, #10b981));
}

.search-heading {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.search-subtitle {
  color: var(--text-secondary, var(--c-text-muted, rgba(255, 255, 255, 0.64)));
}

.search-subtle-text {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.44)));
}

.search-accent-text {
  color: var(--accent, var(--c-primary, #10b981));
}

/* Inline frosted search bar */
.search-input-shell {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  box-shadow: var(--shadow-card, 0 8px 28px rgba(0, 0, 0, 0.32));
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  --tw-ring-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 38%, transparent);
}

.search-input-shell:focus-within {
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 52%, transparent);
}

.search-input-icon {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-input {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
  caret-color: var(--accent, var(--c-primary, #10b981));
}

.search-input::placeholder {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.44)));
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

.search-clear-icon {
  background: var(--surface-active, rgba(255, 255, 255, 0.08));
  color: var(--text-secondary, rgba(255, 255, 255, 0.68));
}

.search-clear-icon:hover {
  background: color-mix(in srgb, var(--text-primary, #fff) 16%, transparent);
  color: var(--text-primary, #fff);
}

.search-submit-btn {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
}

.search-submit-btn:hover {
  background: var(--accent-hover, var(--c-primary, #34d399));
}

.search-secondary-btn {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 86%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.12)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.92)));
}

.search-secondary-btn:hover {
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 42%, transparent);
}

.search-hint {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
}

/* Genre chip */
.search-genre-chip {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 36%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-genre-chip-close:hover {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 22%, transparent);
}

/* Soft borderless surfaces */
.search-surface-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 68%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.search-grid-card {
  background: transparent;
  border: 1px solid transparent;
  transition:
    background-color 220ms ease,
    box-shadow 220ms ease,
    transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-grid-card:hover {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 72%, transparent);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
  transform: translateY(-2px);
}

.search-media-frame {
  background: var(--surface-2, var(--c-surface-container, #14151c));
  box-shadow: inset 0 0 0 1px var(--border-subtle, rgba(255, 255, 255, 0.06));
}

.search-cover-fallback {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 20%, var(--surface-2, #14151c)),
    var(--c-surface-container, var(--surface-2, #14151c)) 70%
  );
  color: var(--c-primary, var(--accent, #10b981));
}

.search-cover-fallback-ring {
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 28%, transparent);
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 10%, transparent);
}

.search-avatar-frame {
  background: var(--surface-2, var(--c-surface-container, #14151c));
  --tw-ring-color: var(--border-default, rgba(255, 255, 255, 0.1));
}

.search-grid-card:hover .search-avatar-frame {
  --tw-ring-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 52%, transparent);
}

.search-play-fab {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
}

/* Recent chips */
.search-recent-chip {
  background: var(--surface-active, rgba(255, 255, 255, 0.05));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-primary, rgba(255, 255, 255, 0.88));
}

.search-recent-chip:hover {
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 38%, transparent);
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 10%, transparent);
}

.search-recent-remove {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.5));
}

.search-recent-remove:hover {
  background: rgba(255, 255, 255, 0.12);
  color: var(--text-primary, #fff);
}

.search-muted-btn {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.5)) !important;
}

.search-muted-btn:hover {
  color: var(--text-primary, rgba(255, 255, 255, 0.92)) !important;
}

/* Filter tabs */
.search-tabs {
  scrollbar-width: none;
}

.search-tabs::-webkit-scrollbar {
  display: none;
}

.search-tab {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 72%, transparent);
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
}

.search-tab:hover:not(.is-active) {
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.search-tab.is-active {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 16%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 46%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-tab.is-empty {
  opacity: 0.55;
}

.search-tab-count {
  background: var(--surface-active, rgba(255, 255, 255, 0.08));
  color: inherit;
}

.search-tab.is-active .search-tab-count {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 20%, transparent);
}

/* Result section headers */
.search-section-badge--accent {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-section-badge--info {
  background: var(--info-subtle, rgba(59, 130, 246, 0.14));
  color: var(--info-hover, #60a5fa);
}

.search-section-badge--warm {
  background: var(--warning-subtle, rgba(245, 158, 11, 0.14));
  color: var(--warning-hover, #fbbf24);
}

.search-count-pill {
  background: var(--surface-active, rgba(255, 255, 255, 0.07));
  color: var(--text-secondary, rgba(255, 255, 255, 0.68));
}

.search-play-all {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-play-all:hover {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent);
}

.search-track-row:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
}

.search-track-row:active {
  background: var(--surface-active, rgba(255, 255, 255, 0.08));
}

.search-link {
  color: var(--text-secondary, rgba(255, 255, 255, 0.62));
}

.search-link:hover {
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
  background: color-mix(in srgb, var(--surface-2, #14151c) 80%, transparent);
}

.search-trending-pill {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-trending-dot {
  background: var(--accent, var(--c-primary, #10b981));
}

.genre-world-card:hover {
  transform: scale(1.02);
  box-shadow: var(--shadow-elevated, 0 12px 32px rgba(0, 0, 0, 0.4));
}

.search-scroll-top {
  background: var(--accent, var(--c-primary, #10b981)) !important;
  color: var(--accent-text, #050608) !important;
}

.search-scroll-top:hover {
  background: var(--accent-hover, var(--c-primary, #34d399)) !important;
}

.search-spinner {
  animation: search-spin 0.9s linear infinite;
}

@keyframes search-spin {
  to {
    transform: rotate(360deg);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .search-spinner {
    animation: none !important;
  }

  .search-input-shell,
  .search-clear-icon,
  .search-submit-btn,
  .search-secondary-btn,
  .search-grid-card,
  .search-avatar-frame,
  .search-recent-chip,
  .search-recent-remove,
  .search-tab,
  .search-play-all,
  .search-track-row,
  .search-link,
  .genre-world-card,
  .fade-enter-active,
  .fade-leave-active {
    transition: none !important;
  }

  .search-grid-card:hover,
  .genre-world-card:hover {
    transform: none !important;
  }
}
</style>
