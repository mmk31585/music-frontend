<template>
  <div dir="rtl" class="profile-page relative mx-auto min-h-full w-full pb-6">
    <!-- Subtle Ambient Glow (contained inside center bento box) -->
    <div
      class="profile-ambient pointer-events-none absolute inset-x-0 top-0 h-[520px]"
      :style="pageAmbientStyle"
      aria-hidden="true"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-3.5 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <!-- Guest viewing own /profile without signing in -->
      <section
        v-if="isGuestSelf"
        class="profile-state-card mx-auto my-8 flex max-w-md flex-col items-center gap-4 rounded-2xl px-5 py-10 text-center sm:my-12 sm:rounded-3xl sm:px-8 sm:py-14"
      >
        <div class="state-icon-wrap flex h-16 w-16 items-center justify-center rounded-2xl">
          <Users aria-hidden="true" class="h-7 w-7" />
        </div>
        <h1 class="state-title text-xl font-black">برای دیدن پروفایل وارد شوید</h1>
        <p class="state-subtitle text-sm leading-relaxed">
          با ورود به حساب کاربری می‌توانید پروفایل، آهنگ‌های پسندیده، ادیت‌ها و دنبال‌کنندگان خود
          را مدیریت کنید.
        </p>
        <RouterLink
          :to="{ name: 'auth', query: { redirect: '/user' } }"
          class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
        >
          ورود یا ثبت‌نام
        </RouterLink>
      </section>

      <!-- Loading -->
      <div v-else-if="loading" class="space-y-6">
        <SkeletonLoader variant="hero" />
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          <SkeletonLoader v-for="i in 4" :key="i" variant="card" />
        </div>
      </div>

      <!-- Error -->
      <section
        v-else-if="error"
        class="profile-state-card mx-auto my-8 flex max-w-md flex-col items-center gap-4 rounded-2xl px-5 py-10 text-center sm:my-12 sm:rounded-3xl sm:px-8 sm:py-14"
        role="alert"
      >
        <div class="state-icon-wrap state-icon-wrap--error flex h-16 w-16 items-center justify-center rounded-2xl">
          <AlertCircle aria-hidden="true" class="h-7 w-7" />
        </div>
        <h2 class="state-title text-xl font-bold">بارگذاری پروفایل ناموفق بود</h2>
        <p class="state-subtitle text-sm">مشکلی در دریافت اطلاعات پیش آمد. دوباره امتحان کنید.</p>
        <button
          type="button"
          class="accent-btn mt-1 rounded-full px-6 py-2.5 text-sm font-bold"
          @click="fetchProfile"
        >
          تلاش دوباره
        </button>
      </section>

      <template v-else>
        <!-- ── Cinematic Hero ── -->
        <UserHero
          :avatar-url="profileAvatar"
          :banner-theme="activeBannerTheme"
          :bio="profileBio"
          :display-name="displayName"
          :follower-count="followerCount"
          :following-count="followingCount"
          :handle="profileHandle"
          :is-creator="isCreator"
          :is-following="isFollowing"
          :is-own-profile="isOwnProfile"
          :is-profile-public="effectiveProfilePublic"
          :join-date="profileJoinDate"
          :music-status="musicStatus"
          :show-now-playing="effectiveShowNowPlaying"
          @toggle-follow="toggleFollow"
          @show-followers="activeTab = 'followers'"
          @show-following="activeTab = 'following'"
          @share="handleShare"
          @edit-profile="openCustomizeDialog"
          @listen-along="handleListenAlong"
        />

        <!-- ── Stats Gallery ── -->
        <div class="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <StatCard
            v-if="isOwnProfile"
            icon="music"
            :value="toPersianDigits(playlists.length)"
            label="پلی‌لیست‌ها"
          />
          <StatCard
            v-else
            icon="music"
            :value="toPersianDigits(likedAlbums.length)"
            label="آلبوم‌های پسندیده"
          />
          <StatCard
            icon="sparkles"
            :value="toPersianDigits(userVideos.length)"
            :sub="userVideosHasMore ? 'و بیشتر' : undefined"
            label="ادیت‌ها"
          />
          <StatCard
            :icon="xpLevel === '—' ? 'award' : 'star'"
            :value="formattedXpLevel"
            :sub="xpSubLabel"
            :label="xpLevel === '—' ? 'نشان‌های دریافتی' : 'سطح کاربری'"
          />
          <StatCard
            icon="heart"
            :value="toPersianDigits(likedTracks.length)"
            label="آهنگ‌های پسندیده"
          />
        </div>

        <!-- ── Gamification Progress Strip (own profile) ── -->
        <RouterLink
          v-if="isOwnProfile && gamificationProfile"
          to="/gamification"
          class="group surface-card mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/40 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3.5">
            <div
              class="bg-spotify/15 text-spotify flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-black transition-transform duration-300 group-hover:scale-105"
            >
              {{ toPersianDigits(gamificationProfile.level || 1) }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-primary text-sm font-bold">
                  سطح {{ toPersianDigits(gamificationProfile.level || 1) }}
                  <span v-if="xpTitle" class="text-secondary font-medium">• {{ xpTitle }}</span>
                </p>
                <span class="bg-spotify/15 text-spotify rounded-full px-2 py-0.5 text-[10px] font-bold">
                  {{ toPersianDigits(badgeCount) }} نشان
                </span>
              </div>
              <div class="bg-surface-3 mt-2 h-2 w-full max-w-sm overflow-hidden rounded-full">
                <div
                  class="from-spotify to-aurora-blue h-full rounded-full bg-linear-to-r transition-all duration-700 ease-out"
                  :style="{ width: `${gamificationProgressPercent}%` }"
                />
              </div>
            </div>
          </div>
          <span
            class="text-spotify inline-flex shrink-0 items-center gap-1.5 text-xs font-bold transition-transform duration-200 group-hover:-translate-x-1"
          >
            مشاهده دستاوردها و مأموریت‌ها ←
          </span>
        </RouterLink>

        <!-- ── Tabs ── -->
        <div class="mt-8">
          <ProfileTabs
            :tabs="tabs"
            :active-tab="activeTab"
            :aria-label="`بخش‌های پروفایل ${displayName}`"
            @update:active-tab="activeTab = $event"
          />
        </div>

        <div class="mt-6 space-y-4">
          <!-- TRACKS TAB -->
          <section
            v-show="activeTab === 'tracks'"
            id="tabpanel-tracks"
            role="tabpanel"
            aria-labelledby="tab-tracks"
          >
            <!-- View toggle + privacy filter + count -->
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                <p class="profile-meta text-xs font-medium tabular-nums">
                  {{ toPersianDigits(filteredLikedTracks.length) }} آهنگ
                </p>
                <div v-if="isOwnProfile" class="view-toggle flex gap-1 rounded-xl p-1">
                  <button
                    v-for="f in trackPrivacyFilters"
                    :key="f.key"
                    type="button"
                    class="view-toggle-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors"
                    :class="trackPrivacyFilter === f.key ? 'view-toggle-btn--active' : ''"
                    @click="trackPrivacyFilter = f.key"
                  >
                    {{ f.label }}
                  </button>
                </div>
              </div>
              <div class="view-toggle flex gap-1 rounded-xl p-1">
                <button
                  type="button"
                  aria-label="نمایش شبکه‌ای"
                  :aria-pressed="trackViewMode === 'mosaic'"
                  class="view-toggle-btn flex h-10 w-10 items-center justify-center rounded-lg sm:h-auto sm:w-auto sm:p-1.5"
                  :class="trackViewMode === 'mosaic' ? 'view-toggle-btn--active' : ''"
                  @click="trackViewMode = 'mosaic'"
                >
                  <LayoutGrid aria-hidden="true" class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="نمایش فهرستی"
                  :aria-pressed="trackViewMode === 'list'"
                  class="view-toggle-btn flex h-10 w-10 items-center justify-center rounded-lg sm:h-auto sm:w-auto sm:p-1.5"
                  :class="trackViewMode === 'list' ? 'view-toggle-btn--active' : ''"
                  @click="trackViewMode = 'list'"
                >
                  <List aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>
            </div>

            <!-- MOSAIC VIEW -->
            <div
              v-if="filteredLikedTracks.length > 0 && trackViewMode === 'mosaic'"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
            >
              <article
                v-for="(track, i) in filteredLikedTracks"
                :key="track.id || track.track_id || i"
                class="profile-card group relative overflow-hidden rounded-2xl p-2.5"
              >
                <!-- Cover art -->
                <div class="cover-frame relative aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="track.cover_url"
                    :src="track.cover_url"
                    :alt="track.track_title"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Music aria-hidden="true" class="fallback-icon h-8 w-8" />
                  </div>

                  <!-- Play overlay -->
                  <div
                    class="play-overlay absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <button
                      type="button"
                      :aria-label="`پخش ${track.track_title}`"
                      class="play-circle flex h-11 w-11 items-center justify-center rounded-full"
                      @click="playLikedTrack(track)"
                    >
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </button>
                  </div>

                  <!-- Visibility badge (own profile) -->
                  <button
                    v-if="isOwnProfile"
                    type="button"
                    class="visibility-pill absolute inset-s-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-[''] sm:h-7 sm:w-7 sm:before:hidden"
                    :class="isTrackPublic(track) ? '' : 'visibility-pill--private'"
                    :title="isTrackPublic(track) ? 'عمومی — کلیک برای خصوصی کردن' : 'خصوصی — کلیک برای عمومی کردن'"
                    :aria-label="isTrackPublic(track) ? `خصوصی کردن ${track.track_title}` : `عمومی کردن ${track.track_title}`"
                    @click.stop="toggleTrackVisibility(track, i)"
                  >
                    <component
                      :is="isTrackPublic(track) ? Globe : Lock"
                      aria-hidden="true"
                      class="h-3.5 w-3.5"
                    />
                  </button>

                  <!-- More actions button -->
                  <button
                    type="button"
                    class="more-pill absolute inset-e-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full opacity-100 before:absolute before:-inset-1.5 before:content-[''] sm:h-7 sm:w-7 sm:opacity-0 sm:before:hidden sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                    :aria-label="`گزینه‌های بیشتر برای ${track.track_title}`"
                    @click.stop="openContextMenu($event, track)"
                  >
                    <MoreHorizontal aria-hidden="true" class="h-3.5 w-3.5" />
                  </button>
                </div>

                <!-- Info -->
                <div class="pt-3 pb-1">
                  <p class="card-title truncate text-sm font-semibold">
                    <bdi>{{ track.track_title }}</bdi>
                  </p>
                  <p class="card-sub truncate text-xs">
                    <bdi>{{ track.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </div>
              </article>
            </div>

            <!-- LIST VIEW -->
            <div
              v-else-if="filteredLikedTracks.length > 0 && trackViewMode === 'list'"
              class="profile-list space-y-1 rounded-2xl p-2"
            >
              <div
                v-for="(track, i) in filteredLikedTracks"
                :key="track.id || track.track_id || i"
                class="list-row group flex items-center gap-2 rounded-xl px-2.5 py-2.5 sm:gap-3 sm:px-3"
              >
                <div class="cover-frame h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                  <img
                    v-if="track.cover_url"
                    :src="track.cover_url"
                    :alt="track.track_title"
                    class="h-full w-full object-cover"
                    loading="lazy"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Music aria-hidden="true" class="fallback-icon h-4 w-4" />
                  </div>
                </div>

                <div class="min-w-0 flex-1">
                  <p class="card-title truncate text-sm font-semibold">
                    <bdi>{{ track.track_title }}</bdi>
                  </p>
                  <p class="card-sub truncate text-xs">
                    <bdi>{{ track.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </div>

                <button
                  v-if="isOwnProfile"
                  type="button"
                  class="icon-action flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8"
                  :class="isTrackPublic(track) ? '' : 'icon-action--amber'"
                  :aria-label="isTrackPublic(track) ? 'تنظیم به عنوان خصوصی' : 'تنظیم به عنوان عمومی'"
                  @click="toggleTrackVisibility(track, i)"
                >
                  <component
                    :is="isTrackPublic(track) ? Globe : Lock"
                    aria-hidden="true"
                    class="h-4 w-4"
                  />
                </button>

                <button
                  type="button"
                  class="icon-action flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8"
                  :aria-label="`گزینه‌های بیشتر برای ${track.track_title}`"
                  @click="openContextMenu($event, track)"
                >
                  <MoreHorizontal aria-hidden="true" class="h-4 w-4" />
                </button>

                <button
                  type="button"
                  :aria-label="`پخش ${track.track_title}`"
                  class="play-mini flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
                  @click="playLikedTrack(track)"
                >
                  <Play aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>
            </div>

            <!-- Empty state -->
            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <Heart aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">
                {{ isOwnProfile ? 'هنوز آهنگی نپسندیده‌اید' : 'هنوز آهنگی پسندیده نشده است' }}
              </p>
              <p v-if="isOwnProfile" class="state-subtitle max-w-sm text-sm">
                آهنگ‌های مورد علاقه‌تان را بپسندید تا در اینجا نمایش داده شوند.
              </p>
              <RouterLink
                v-if="isOwnProfile"
                :to="{ name: 'search' }"
                class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                کشف موسیقی
              </RouterLink>
            </div>
          </section>

          <!-- ALBUMS TAB -->
          <section
            v-show="activeTab === 'albums'"
            id="tabpanel-albums"
            role="tabpanel"
            aria-labelledby="tab-albums"
          >
            <div
              v-if="likedAlbums.length > 0"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
            >
              <RouterLink
                v-for="album in likedAlbums"
                :key="album.resolvedId"
                :to="{ name: 'album.detail', params: { id: album.resolvedId } }"
                class="profile-card group block rounded-2xl p-2.5"
              >
                <div class="cover-frame relative mb-3 aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="album.cover_url"
                    :src="album.cover_url"
                    :alt="album.title"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Disc3 aria-hidden="true" class="fallback-icon h-8 w-8" />
                  </div>
                  <div
                    class="play-overlay absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-200 group-focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <div class="play-circle flex h-11 w-11 items-center justify-center rounded-full">
                      <Play aria-hidden="true" class="h-5 w-5" />
                    </div>
                  </div>
                </div>
                <p class="card-title truncate text-sm font-semibold">
                  <bdi>{{ album.title }}</bdi>
                </p>
                <p class="card-sub truncate text-xs">
                  <bdi>{{ album.artist_name || 'هنرمند ناشناس' }}</bdi>
                </p>
              </RouterLink>
            </div>

            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <Disc3 aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">هنوز آلبومی پسندیده نشده است</p>
              <p v-if="isOwnProfile" class="state-subtitle max-w-sm text-sm">
                آلبوم‌های محبوبتان را ذخیره کنید تا همیشه در دسترس باشند.
              </p>
            </div>
          </section>

          <!-- EDITS TAB -->
          <section
            v-show="activeTab === 'edits'"
            id="tabpanel-edits"
            role="tabpanel"
            aria-labelledby="tab-edits"
          >
            <div v-if="userVideos.length > 0" class="grid grid-cols-2 gap-4 md:grid-cols-3">
              <VideoCard
                v-for="(video, index) in userVideos"
                :key="video.id"
                :video="video"
                @open="openVideoPlayer(index)"
              />
            </div>

            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <Clapperboard aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">
                {{ isOwnProfile ? 'هنوز ادیتی منتشر نکرده‌اید' : 'این کاربر هنوز ادیتی ندارد' }}
              </p>
              <RouterLink
                v-if="isOwnProfile"
                :to="{ name: 'app.create-edit' }"
                class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
              >
                <Plus aria-hidden="true" class="h-4 w-4" />
                ساخت ادیت
              </RouterLink>
            </div>

            <button
              v-if="userVideosHasMore"
              type="button"
              class="load-more-btn mt-4 w-full rounded-2xl py-3 text-sm font-semibold"
              @click="loadMoreVideos"
            >
              بارگذاری بیشتر
            </button>
          </section>

          <!-- PLAYLISTS TAB (own profile) -->
          <section
            v-if="isOwnProfile"
            v-show="activeTab === 'playlists'"
            id="tabpanel-playlists"
            role="tabpanel"
            aria-labelledby="tab-playlists"
          >
            <div
              v-if="playlists.length > 0"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
            >
              <RouterLink
                v-for="pl in playlists"
                :key="pl.id"
                :to="`/playlists/${pl.id}`"
                class="profile-card group relative overflow-hidden rounded-2xl p-2.5"
              >
                <div class="cover-frame relative aspect-square overflow-hidden rounded-xl">
                  <img
                    v-if="pl.cover_url"
                    :src="pl.cover_url"
                    :alt="pl.name || 'پلی‌لیست'"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <ListMusic aria-hidden="true" class="fallback-icon h-8 w-8" />
                  </div>
                </div>
                <div class="pt-3 pb-1">
                  <p class="card-title truncate text-sm font-semibold">
                    <bdi>{{ pl.name || 'پلی‌لیست بدون عنوان' }}</bdi>
                  </p>
                  <p class="card-sub truncate text-xs">
                    {{ toPersianDigits(pl.track_count ?? 0) }} آهنگ
                  </p>
                </div>
              </RouterLink>
            </div>
            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <ListMusic aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">هنوز پلی‌لیستی نساخته‌اید</p>
              <RouterLink
                to="/library"
                class="accent-btn mt-2 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
              >
                ساخت پلی‌لیست
              </RouterLink>
            </div>
          </section>

          <!-- FOLLOWERS TAB — Avatar Wall -->
          <section
            v-show="activeTab === 'followers'"
            id="tabpanel-followers"
            role="tabpanel"
            aria-labelledby="tab-followers"
          >
            <div
              v-if="followers.length > 0"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
            >
              <RouterLink
                v-for="f in followers"
                :key="f.follower_id"
                :to="{ name: 'user.profile', params: { id: f.follower_id } }"
                class="profile-card flex flex-col items-center gap-3 rounded-2xl p-5 text-center"
              >
                <div class="avatar-ring h-16 w-16 overflow-hidden rounded-full">
                  <img
                    v-if="f.avatar_url"
                    :src="f.avatar_url"
                    :alt="f.follower_name || f.follower_id"
                    class="h-full w-full object-cover"
                    loading="lazy"
                    @error="onImgError"
                  />
                  <div v-else class="avatar-fallback flex h-full w-full items-center justify-center text-lg font-bold">
                    {{ (f.follower_name || f.follower_id).charAt(0).toUpperCase() }}
                  </div>
                </div>
                <div class="w-full min-w-0">
                  <p class="card-title truncate text-sm font-semibold">
                    <bdi>{{ f.follower_name || 'کاربر میوز' }}</bdi>
                  </p>
                  <p class="card-sub mt-0.5 text-xs">
                    {{ isOwnProfile ? 'دنبال‌کننده شما' : 'دنبال‌کننده‌ها' }}
                  </p>
                </div>
              </RouterLink>
            </div>

            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <Users aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">هنوز دنبال‌کننده‌ای وجود ندارد</p>
              <p v-if="isOwnProfile" class="state-subtitle max-w-sm text-sm">
                پروفایل خود را به اشتراک بگذارید تا شنوندگان بیشتری شما را دنبال کنند.
              </p>
            </div>
          </section>

          <!-- FOLLOWING TAB — Avatar Wall -->
          <section
            v-show="activeTab === 'following'"
            id="tabpanel-following"
            role="tabpanel"
            aria-labelledby="tab-following"
          >
            <div
              v-if="following.length > 0"
              class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
            >
              <RouterLink
                v-for="f in following"
                :key="f.followed_id"
                :to="{ name: 'user.profile', params: { id: f.followed_id } }"
                class="profile-card flex flex-col items-center gap-3 rounded-2xl p-5 text-center"
              >
                <div class="avatar-ring h-16 w-16 overflow-hidden rounded-full">
                  <img
                    v-if="f.avatar_url"
                    :src="f.avatar_url"
                    :alt="f.followed_name || f.followed_id"
                    class="h-full w-full object-cover"
                    loading="lazy"
                    @error="onImgError"
                  />
                  <div v-else class="avatar-fallback flex h-full w-full items-center justify-center text-lg font-bold">
                    {{ (f.followed_name || f.followed_id).charAt(0).toUpperCase() }}
                  </div>
                </div>
                <div class="w-full min-w-0">
                  <p class="card-title truncate text-sm font-semibold">
                    <bdi>{{ f.followed_name || 'کاربر میوز' }}</bdi>
                  </p>
                  <p class="card-sub mt-0.5 text-xs">
                    {{ isOwnProfile ? 'دنبال می‌کنید' : 'دنبال‌شده‌ها' }}
                  </p>
                </div>
              </RouterLink>
            </div>

            <div v-else class="empty-card flex flex-col items-center gap-3 rounded-3xl px-6 py-16 text-center">
              <div class="state-icon-wrap flex h-14 w-14 items-center justify-center rounded-2xl">
                <UserPlus aria-hidden="true" class="h-6 w-6" />
              </div>
              <p class="state-title text-base font-bold">
                {{ isOwnProfile ? 'هنوز کسی را دنبال نمی‌کنید' : 'هنوز کسی را دنبال نکرده است' }}
              </p>
            </div>
          </section>
        </div>
      </template>

      <!-- Video player overlay -->
      <VerticalVideoPlayer
        v-if="playerOpen"
        :videos="allUserVideos"
        :start-index="playerStartIndex"
        @close="playerOpen = false"
      />
    </div>

    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="{ x: menuX, y: menuY }"
    />

    <!-- ── Customize Profile Dialog ── -->
    <Dialog
      v-model:visible="customizeDialogOpen"
      modal
      dismissable-mask
      :draggable="false"
      dir="rtl"
      aria-labelledby="customize-profile-title"
      :style="{ maxWidth: '36rem', width: 'calc(100vw - 1.5rem)' }"
      :pt="{
        closeButton: { class: 'customize-dialog-close' },
        content: { class: 'customize-dialog-content' },
        footer: { class: 'customize-dialog-footer' },
        header: { class: 'customize-dialog-header' },
        mask: { class: 'customize-profile-mask' },
        root: { class: 'customize-profile-dialog flex w-[calc(100vw-1.5rem)] max-w-xl max-h-[85dvh] flex-col overflow-hidden' },
      }"
    >
      <template #header>
        <div class="flex items-center gap-2.5">
          <span
            class="customize-header-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            :style="{
              background: `color-mix(in srgb, ${previewTheme.accent} 18%, transparent)`,
              color: previewTheme.accent,
            }"
          >
            <Sparkles aria-hidden="true" class="h-4 w-4" />
          </span>
          <div class="min-w-0">
            <h2 id="customize-profile-title" class="customize-title text-base font-black">
              سفارشی‌سازی پروفایل
            </h2>
            <p class="customize-subtitle text-xs">
              ظاهر بنر، اطلاعات نمایشی و تنظیمات حریم خصوصی خود را شخصی‌سازی کنید
            </p>
          </div>
        </div>
      </template>

      <form
        id="customize-profile-form"
        class="space-y-5 pt-1"
        dir="rtl"
        @submit.prevent="saveCustomizedProfile"
      >
        <!-- Live Mini Hero Preview -->
        <div class="customize-preview relative overflow-hidden rounded-2xl p-4">
          <div
            class="customize-preview-aurora pointer-events-none absolute inset-0"
            :style="{ background: previewTheme.aurora }"
            aria-hidden="true"
          />
          <div class="relative z-10 flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-3.5">
            <div
              class="customize-preview-avatar flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl font-black"
              :style="{
                background: `linear-gradient(135deg, color-mix(in srgb, ${previewTheme.accent} 34%, transparent), #1a1c24)`,
                borderColor: `color-mix(in srgb, ${previewTheme.accent} 55%, rgba(255,255,255,0.14))`,
              }"
            >
              <img
                v-if="profileAvatar"
                :src="profileAvatar"
                :alt="editForm.displayName || displayName"
                class="h-full w-full object-cover"
                @error="onImgError"
              />
              <span v-else>{{ (editForm.displayName || displayName).charAt(0).toUpperCase() }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="customize-preview-name truncate text-base font-black">
                  <bdi>{{ editForm.displayName.trim() || displayName }}</bdi>
                </p>
                <span
                  v-if="!editForm.profilePublic"
                  class="customize-preview-badge inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                >
                  <Lock aria-hidden="true" class="h-2.5 w-2.5" />
                  خصوصی
                </span>
              </div>
              <p v-if="editForm.username.trim()" class="customize-preview-handle truncate text-xs" dir="ltr">
                @{{ editForm.username.trim() }}
              </p>
            </div>
            <span
              class="customize-preview-pill shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
              :style="{
                background: `color-mix(in srgb, ${previewTheme.accent} 18%, transparent)`,
                borderColor: `color-mix(in srgb, ${previewTheme.accent} 38%, transparent)`,
                color: previewTheme.accent,
              }"
            >
              {{ previewTheme.label }}
            </span>
          </div>
        </div>

        <!-- Banner Theme Picker -->
        <div>
          <p id="customize-theme-label" class="customize-section-label mb-2.5 block text-xs font-bold">
            تم و حال‌وهوای بنر
          </p>
          <div
            role="radiogroup"
            aria-labelledby="customize-theme-label"
            class="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
          >
            <button
              v-for="theme in PROFILE_THEMES"
              :key="theme.id"
              type="button"
              role="radio"
              :aria-checked="editForm.bannerTheme === theme.id"
              class="theme-swatch-card group relative flex flex-col gap-2 rounded-2xl p-2.5 text-start"
              :class="editForm.bannerTheme === theme.id ? 'theme-swatch-card--active' : ''"
              :style="
                editForm.bannerTheme === theme.id
                  ? {
                      borderColor: `color-mix(in srgb, ${theme.accent} 65%, transparent)`,
                      boxShadow: `0 0 0 1px color-mix(in srgb, ${theme.accent} 35%, transparent)`,
                    }
                  : undefined
              "
              @click="editForm.bannerTheme = theme.id"
            >
              <div
                class="relative h-10 w-full overflow-hidden rounded-xl"
                :style="{ background: theme.swatch }"
              >
                <span
                  v-if="editForm.bannerTheme === theme.id"
                  class="absolute inset-e-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs"
                >
                  <Check aria-hidden="true" class="h-3 w-3" />
                </span>
              </div>
              <div class="min-w-0">
                <p class="theme-swatch-name truncate text-xs font-bold">{{ theme.label }}</p>
                <p class="theme-swatch-desc truncate text-[10px]">{{ theme.description }}</p>
              </div>
            </button>
          </div>
        </div>

        <!-- Profile Fields -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label for="customize-display-name" class="customize-field-label mb-1.5 block text-xs font-semibold">
              نام نمایشی
            </label>
            <input
              id="customize-display-name"
              v-model="editForm.displayName"
              type="text"
              maxlength="100"
              placeholder="نام نمایشی شما"
              class="customize-input min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-base sm:min-h-0 sm:text-sm"
            />
          </div>

          <div>
            <label for="customize-username" class="customize-field-label mb-1.5 block text-xs font-semibold">
              نام کاربری
            </label>
            <div class="relative">
              <span
                class="customize-input-prefix pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm"
                dir="ltr"
              >@</span>
              <input
                id="customize-username"
                v-model="editForm.username"
                type="text"
                dir="ltr"
                maxlength="30"
                placeholder="username"
                class="customize-input min-h-[44px] w-full rounded-xl py-2.5 pe-3.5 pl-8 text-base sm:min-h-0 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="customize-bio" class="customize-field-label text-xs font-semibold">
              درباره من
            </label>
            <span class="customize-counter text-[11px] tabular-nums">
              {{ toPersianDigits(editForm.bio.length) }}/{{ toPersianDigits(280) }}
            </span>
          </div>
          <textarea
            id="customize-bio"
            v-model="editForm.bio"
            rows="3"
            maxlength="280"
            placeholder="چند جمله درباره سلیقه موسیقی یا خودتان بنویسید..."
            class="customize-input w-full resize-none rounded-xl px-3.5 py-2.5 text-base leading-relaxed sm:text-sm"
          />
        </div>

        <!-- Privacy Toggles -->
        <div class="customize-privacy-box space-y-3 rounded-2xl p-4">
          <p class="customize-section-label text-xs font-bold">حریم خصوصی</p>

          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <p class="customize-toggle-title text-sm font-semibold">نمایش عمومی پروفایل</p>
              <p class="customize-toggle-desc text-xs">
                امکان مشاهده پروفایل و فعالیت‌های عمومی شما برای سایر کاربران
              </p>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="editForm.profilePublic"
              aria-label="نمایش عمومی پروفایل"
              class="profile-switch shrink-0"
              :class="editForm.profilePublic ? 'profile-switch--on' : ''"
              :style="editForm.profilePublic ? { background: previewTheme.accent } : undefined"
              @click="editForm.profilePublic = !editForm.profilePublic"
            >
              <span class="profile-switch-thumb" aria-hidden="true" />
            </button>
          </div>

          <div class="customize-divider h-px w-full" />

          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <p class="customize-toggle-title text-sm font-semibold">نمایش آهنگ در حال پخش</p>
              <p class="customize-toggle-desc text-xs">
                نمایش وضعیت پخش زنده و دکمه هم‌گوشی روی صفحه پروفایل
              </p>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="editForm.showNowPlaying"
              aria-label="نمایش آهنگ در حال پخش"
              class="profile-switch shrink-0"
              :class="editForm.showNowPlaying ? 'profile-switch--on' : ''"
              :style="editForm.showNowPlaying ? { background: previewTheme.accent } : undefined"
              @click="editForm.showNowPlaying = !editForm.showNowPlaying"
            >
              <span class="profile-switch-thumb" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p v-if="customizeError" role="alert" class="customize-error rounded-xl px-3.5 py-2.5 text-xs font-medium">
          {{ customizeError }}
        </p>
      </form>

      <template #footer>
        <div class="flex w-full flex-wrap items-center justify-between gap-2.5" dir="rtl">
          <RouterLink
            :to="{ name: 'settings' }"
            class="customize-settings-link inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:min-h-0"
            @click="customizeDialogOpen = false"
          >
            <Settings aria-hidden="true" class="h-3.5 w-3.5" />
            تنظیمات کامل
          </RouterLink>

          <div class="ms-auto flex items-center gap-2">
            <button
              type="button"
              class="customize-btn-ghost min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold sm:min-h-0"
              :disabled="savingProfile"
              @click="customizeDialogOpen = false"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="customize-profile-form"
              class="customize-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60 sm:min-h-0"
              :style="{ background: previewTheme.accent }"
              :disabled="savingProfile"
            >
              <Loader2 v-if="savingProfile" aria-hidden="true" class="h-4 w-4 animate-spin" />
              <span>{{ savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</span>
            </button>
          </div>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  Check,
  Clapperboard,
  Compass,
  Disc3,
  Globe,
  Heart,
  LayoutGrid,
  List,
  ListMusic,
  Loader2,
  Lock,
  MoreHorizontal,
  Music,
  Play,
  Plus,
  Settings,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onMounted, onUnmounted, reactive, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { ProfileThemeId } from '@/components/music/profile/profileThemes'
import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaylistListItem } from '@/services/api/playlist'
import type { UserProps } from '@/services/api/users/types'
import type { LikedTrackItem, VideoItem } from '@/services/api/video/types'

import { SkeletonLoader } from '@/components/common'
import ContextMenu from '@/components/common/ContextMenu.vue'
import ProfileTabs from '@/components/music/profile/ProfileTabs.vue'
import {
  DEFAULT_PROFILE_THEME,
  isProfileThemeId,
  PROFILE_THEMES,
  resolveProfileTheme,
} from '@/components/music/profile/profileThemes'
import StatCard from '@/components/music/profile/StatCard.vue'
import UserHero from '@/components/music/profile/UserHero.vue'
import VerticalVideoPlayer from '@/components/video/VerticalVideoPlayer.vue'
import VideoCard from '@/components/video/VideoCard.vue'
import { useAppToast } from '@/composables/useAppToast'
import { useRequest } from '@/composables/useRequest'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { useGamificationApi } from '@/services/api/gamification'
import { usePlaylistsApi } from '@/services/api/playlist'
import { useReactionsApi } from '@/services/api/reactions'
import { useSocialApi } from '@/services/api/social'
import { useUserApi } from '@/services/api/users'
import { useVideoApi } from '@/services/api/video'
import { safeLocalStorage } from '@/services/storage'
import { useUserAuthStore } from '@/stores'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

interface ExtendedProfileData extends Partial<UserProps> {
  avatarUrl?: null | string
  bio?: null | string
  createdAt?: null | string
  handle?: null | string
  is_creator?: boolean
  isCreator?: boolean
  preferences?: null | string
}

interface ExtendedUser {
  avatarUrl?: null | string
  bio?: null | string
  displayName?: null | string
  handle?: null | string
  id?: number | string
  name?: null | string
  preferences?: null | string
  username?: null | string
}

interface FollowUser {
  avatar_url?: null | string
  created_at?: string
  followed_id: string
  followed_name?: null | string
  follower_id: string
  follower_name?: null | string
}

interface GamificationSummary {
  badges: { badge?: { icon_url: string; name: string } }[]
  current_xp: number
  level: number
  next_level_xp: number
  rank: number
  title: string
  title_persian: string
  total_xp: number
}

interface LikedAlbumRow {
  album_id?: number | string
  artist_name?: null | string
  cover_url?: null | string
  id?: number | string
  resolvedId: string
  title: string
}

interface LikedTrackRow extends LikedTrackItem {
  is_public?: boolean
}

interface MusicStatusState {
  current_track_id?: null | string
  currentTrack?: null | {
    artist: string
    coverUrl: string
    id: string
    title: string
  }
  playing: boolean
  updated_at?: null | string
}

interface ParsedPreferences {
  [key: string]: unknown
  bannerTheme?: string
  profilePublic?: boolean
  showNowPlaying?: boolean
}

interface ProfileCustomizationState {
  bannerTheme: ProfileThemeId
  bio: string
  displayName: string
  profilePublic: boolean
  showNowPlaying: boolean
  username: string
}

interface RawLikedAlbum {
  album_id?: number | string
  artist_name?: null | string
  cover_url?: null | string
  id?: number | string
  title?: string
}

interface RawMusicStatus {
  current_track?: null | {
    artist?: string
    artist_name?: string
    cover_url?: string
    coverUrl?: string
    id?: string
    title?: string
  }
  current_track_id?: null | string
  playing?: boolean
}

const route = useRoute()
const router = useRouter()
const auth = useUserAuthStore()
const playerStore = usePlayerStore()
const socialApi = useSocialApi()
const reactionsApi = useReactionsApi()
const videoApi = useVideoApi()
const gamificationApi = useGamificationApi()
const playlistsApi = usePlaylistsApi()
const userApi = useUserApi()
const toast = useAppToast()

const userId = computed(() => (route.params.id ? String(route.params.id) : ''))
const targetUserId = computed(() => userId.value || String(auth.user?.id || ''))
const isOwnProfile = computed(() => !userId.value || userId.value === String(auth.user?.id || ''))
const isGuestSelf = computed(() => !userId.value && !auth.user?.id)

const loading = ref(false)
const error = ref<unknown>(null)
const activeTab = ref('tracks')
const trackViewMode = ref<'list' | 'mosaic'>('mosaic')
const trackPrivacyFilter = ref<'all' | 'private' | 'public'>('all')
const trackPrivacyFilters: Array<{ key: 'all' | 'private' | 'public'; label: string }> = [
  { key: 'all', label: 'همه' },
  { key: 'public', label: 'عمومی' },
  { key: 'private', label: 'خصوصی' },
]

const followers = ref<FollowUser[]>([])
const following = ref<FollowUser[]>([])
const followerCount = ref(0)
const followingCount = ref(0)
const isFollowing = ref(false)
const likedTracks = ref<LikedTrackRow[]>([])
const likedAlbums = ref<LikedAlbumRow[]>([])
const playlists = ref<PlaylistListItem[]>([])
const musicStatus = ref<MusicStatusState | null>(null)
const profileData = ref<ExtendedProfileData | null>(null)
const gamificationProfile = ref<GamificationSummary | null>(null)

// Edits tab
const userVideos = ref<VideoItem[]>([])
const allUserVideos = ref<VideoItem[]>([])
const userVideosOffset = ref(0)
const userVideosHasMore = ref(false)
const VIDEOS_LIMIT = 20

// Video player
const playerOpen = ref(false)
const playerStartIndex = ref(0)

// Customization dialog & saved preferences
const customizeDialogOpen = ref(false)
const savingProfile = ref(false)
const customizeError = ref('')

const savedPreferences = reactive({
  bannerTheme: DEFAULT_PROFILE_THEME as ProfileThemeId,
  bio: '' as string,
  profilePublic: true,
  showNowPlaying: true,
})

const editForm = reactive<ProfileCustomizationState>({
  bannerTheme: DEFAULT_PROFILE_THEME,
  bio: '',
  displayName: '',
  profilePublic: true,
  showNowPlaying: true,
  username: '',
})

function getPrefsStorageKey(id: string): string {
  return `muse_profile_prefs_${id}`
}

function hydratePreferencesFromSources() {
  const own = isOwnProfile.value
  const user = currentAuthUser.value
  const remoteRaw = own ? user?.preferences : profileData.value?.preferences
  const parsed = parsePreferencesJson(remoteRaw)
  const local = own && targetUserId.value ? loadLocalProfilePrefs(targetUserId.value) : null

  const themeCandidate = parsed.bannerTheme ?? local?.bannerTheme
  savedPreferences.bannerTheme = isProfileThemeId(themeCandidate)
    ? themeCandidate
    : DEFAULT_PROFILE_THEME
  savedPreferences.profilePublic =
    typeof parsed.profilePublic === 'boolean'
      ? parsed.profilePublic
      : typeof local?.profilePublic === 'boolean'
        ? local.profilePublic
        : true
  savedPreferences.showNowPlaying =
    typeof parsed.showNowPlaying === 'boolean'
      ? parsed.showNowPlaying
      : typeof local?.showNowPlaying === 'boolean'
        ? local.showNowPlaying
        : true

  if (own) {
    savedPreferences.bio = user?.bio ?? local?.bio ?? ''
  }
}

function loadLocalProfilePrefs(id: string): null | Partial<ProfileCustomizationState> {
  if (!id) return null
  return safeLocalStorage.getItem<Partial<ProfileCustomizationState>>(getPrefsStorageKey(id))
}

function parsePreferencesJson(raw?: null | string): ParsedPreferences {
  if (!raw || typeof raw !== 'string') return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as ParsedPreferences
    }
    return {}
  } catch {
    return {}
  }
}

// ── Computed ──
const currentAuthUser = computed<ExtendedUser | null>(() =>
  auth.user ? (auth.user as ExtendedUser) : null,
)

const displayName = computed(() => {
  if (isOwnProfile.value) {
    return (
      currentAuthUser.value?.displayName ||
      currentAuthUser.value?.username ||
      currentAuthUser.value?.name ||
      'کاربر میوز'
    )
  }
  return profileData.value?.full_name || profileData.value?.username || 'کاربر میوز'
})

const profileHandle = computed(() => {
  if (isOwnProfile.value) {
    return currentAuthUser.value?.handle || currentAuthUser.value?.username || null
  }
  return profileData.value?.handle || profileData.value?.username || null
})

const profileBio = computed(() => {
  if (isOwnProfile.value) {
    return currentAuthUser.value?.bio || savedPreferences.bio || null
  }
  return profileData.value?.bio || null
})

const activeBannerTheme = computed<ProfileThemeId>(() => {
  if (isOwnProfile.value && customizeDialogOpen.value) {
    return editForm.bannerTheme
  }
  return savedPreferences.bannerTheme
})

const activeProfileTheme = computed(() => resolveProfileTheme(activeBannerTheme.value))
const previewTheme = computed(() => resolveProfileTheme(editForm.bannerTheme))

const pageAmbientStyle = computed(() => ({
  background: activeProfileTheme.value.pageGlow,
}))

const effectiveProfilePublic = computed(() => savedPreferences.profilePublic)

const effectiveShowNowPlaying = computed(() =>
  isOwnProfile.value
    ? customizeDialogOpen.value
      ? editForm.showNowPlaying
      : savedPreferences.showNowPlaying
    : savedPreferences.showNowPlaying,
)

const profileAvatar = computed(() => {
  if (isOwnProfile.value) return currentAuthUser.value?.avatarUrl || null
  return profileData.value?.avatar_url || profileData.value?.avatarUrl || null
})

const profileJoinDate = computed(() => {
  return profileData.value?.created_at || profileData.value?.createdAt || null
})

const isCreator = computed(() => {
  return Boolean(profileData.value?.is_creator || profileData.value?.isCreator)
})

const badgeCount = computed(() => gamificationProfile.value?.badges?.length ?? 0)
const xpLevel = computed(() => gamificationProfile.value?.level ?? '—')
const formattedXpLevel = computed(() =>
  xpLevel.value === '—' ? '—' : toPersianDigits(xpLevel.value),
)
const xpTitle = computed(() => {
  if (!gamificationProfile.value) return ''
  return gamificationProfile.value.title_persian || gamificationProfile.value.title
})
const xpSubLabel = computed(() => {
  if (xpTitle.value) return xpTitle.value
  if (!isOwnProfile.value) return ''
  return `${toPersianDigits(badgeCount.value)} نشان`
})
const gamificationProgressPercent = computed(() => {
  const gp = gamificationProfile.value
  if (!gp || !gp.next_level_xp || gp.next_level_xp <= 0) return 0
  return Math.max(4, Math.min(100, Math.round((gp.current_xp / gp.next_level_xp) * 100)))
})

const filteredLikedTracks = computed(() => {
  if (!isOwnProfile.value) return likedTracks.value
  if (trackPrivacyFilter.value === 'public') return likedTracks.value.filter((t) => isTrackPublic(t))
  if (trackPrivacyFilter.value === 'private') return likedTracks.value.filter((t) => !isTrackPublic(t))
  return likedTracks.value
})

const tabs = computed(() => [
  { count: likedTracks.value.length, iconComponent: Music, key: 'tracks', label: 'آهنگ‌ها' },
  ...(isOwnProfile.value
    ? [{ count: playlists.value.length, iconComponent: ListMusic, key: 'playlists', label: 'پلی‌لیست‌ها' }]
    : []),
  { count: likedAlbums.value.length, iconComponent: Disc3, key: 'albums', label: 'آلبوم‌ها' },
  { count: userVideos.value.length, iconComponent: Clapperboard, key: 'edits', label: 'ادیت‌ها' },
  { count: followerCount.value, iconComponent: Users, key: 'followers', label: 'دنبال‌کننده‌ها' },
  { count: followingCount.value, iconComponent: UserPlus, key: 'following', label: 'دنبال‌شونده‌ها' },
])

// ── Data fetching ──
async function fetchProfile() {
  const targetId = targetUserId.value
  if (!targetId) {
    loading.value = false
    return
  }

  loading.value = true
  error.value = null
  const own = isOwnProfile.value

  try {
    const [
      followersData,
      followingData,
      likedTracksData,
      likedAlbumsData,
      userVideosData,
      musicStatusData,
      profile,
      gamificationProfileData,
      gamificationBadgesData,
      playlistsData,
    ] = await Promise.all([
      socialApi.getFollowers(targetId).catch(() => null),
      socialApi.getFollowing(targetId).catch(() => null),
      reactionsApi
        .getLikedTracks({ limit: 50, user_id: own ? undefined : targetId })
        .catch(() => null),
      reactionsApi
        .getLikedAlbums({ limit: 20, user_id: own ? undefined : targetId })
        .catch(() => null),
      videoApi.getUserVideos(targetId, { limit: VIDEOS_LIMIT, offset: 0 }).catch(() => null),
      own ? Promise.resolve(null) : videoApi.getMusicStatus(targetId).catch(() => null),
      userApi.getPublicUserProfile(targetId).catch(() => null),
      own ? gamificationApi.getProfile().catch(() => null) : Promise.resolve(null),
      own ? gamificationApi.getBadges().catch(() => null) : Promise.resolve(null),
      own ? playlistsApi.getMyPlaylists().catch(() => null) : Promise.resolve(null),
    ])

    playlists.value = Array.isArray(playlistsData) ? playlistsData : []

    followers.value = (followersData?.items as FollowUser[] | undefined) ?? []
    followerCount.value = followersData?.total_count ?? followers.value.length

    following.value = (followingData?.items as FollowUser[] | undefined) ?? []
    followingCount.value = followingData?.total_count ?? following.value.length

    likedTracks.value = ((likedTracksData?.items as LikedTrackRow[] | undefined) ?? []).map(
      (t) => ({
        ...t,
        is_public: t.is_public !== false,
      }),
    )

    likedAlbums.value = ((likedAlbumsData?.items as RawLikedAlbum[] | undefined) ?? [])
      .map((a) => ({
        ...a,
        resolvedId: String(a.id ?? a.album_id ?? ''),
        title: a.title || 'آلبوم بدون عنوان',
      }))
      .filter((a) => a.resolvedId.length > 0)

    if (userVideosData) {
      const items: VideoItem[] = userVideosData.items ?? []
      userVideos.value = items
      allUserVideos.value = items
      userVideosOffset.value = items.length
      userVideosHasMore.value = items.length >= VIDEOS_LIMIT
    } else {
      userVideos.value = []
      allUserVideos.value = []
      userVideosOffset.value = 0
      userVideosHasMore.value = false
    }

    if (!own && musicStatusData) {
      const ms = musicStatusData as RawMusicStatus
      if (ms.playing && ms.current_track) {
        musicStatus.value = {
          current_track_id: ms.current_track.id ?? null,
          currentTrack: {
            artist: ms.current_track.artist || ms.current_track.artist_name || '',
            coverUrl: ms.current_track.cover_url || ms.current_track.coverUrl || '',
            id: ms.current_track.id || '',
            title: ms.current_track.title || '',
          },
          playing: true,
        }
      } else if (ms.playing && ms.current_track_id) {
        musicStatus.value = {
          current_track_id: ms.current_track_id,
          currentTrack: null,
          playing: true,
        }
      } else {
        musicStatus.value = { currentTrack: null, playing: false }
      }
    } else if (!own) {
      musicStatus.value = null
    }

    profileData.value = profile ? (profile as ExtendedProfileData) : null
    hydratePreferencesFromSources()

    if (gamificationProfileData) {
      gamificationProfile.value = {
        ...gamificationProfileData,
        badges: gamificationBadgesData?.mine ?? [],
      }
    } else if (gamificationBadgesData) {
      gamificationProfile.value = {
        badges: gamificationBadgesData.mine ?? [],
        current_xp: 0,
        level: 0,
        next_level_xp: 0,
        rank: 0,
        title: '',
        title_persian: '',
        total_xp: 0,
      }
    } else {
      gamificationProfile.value = null
    }

    if (!own && auth.isAuthenticated) {
      const f = await socialApi.isFollowing(targetId).catch(() => null)
      isFollowing.value = Boolean(f?.is_following)
    } else {
      isFollowing.value = false
    }
  } catch (err) {
    error.value = err
  } finally {
    loading.value = false
  }
}

function handleListenAlong(trackId: string) {
  void playerStore.playTrackById(trackId)
}

async function handleShare() {
  const url = window.location.href
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: displayName.value,
        url,
      })
      return
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    toast.success('لینک پروفایل کپی شد.', 'اشتراک‌گذاری')
  } catch {
    toast.error('کپی کردن لینک انجام نشد.', 'خطا')
  }
}

function isTrackPublic(track: LikedTrackRow): boolean {
  return track.is_public !== false
}

async function loadMoreVideos() {
  if (!userVideosHasMore.value || !targetUserId.value) return
  try {
    const data = await videoApi.getUserVideos(targetUserId.value, {
      limit: VIDEOS_LIMIT,
      offset: userVideosOffset.value,
    })
    if (data?.items?.length) {
      const newItems = data.items as VideoItem[]
      userVideos.value = [...userVideos.value, ...newItems]
      allUserVideos.value = [...allUserVideos.value, ...newItems]
      userVideosOffset.value += newItems.length
      userVideosHasMore.value = newItems.length >= VIDEOS_LIMIT
    } else {
      userVideosHasMore.value = false
    }
  } catch {
    userVideosHasMore.value = false
  }
}

// ── Actions ──
function openCustomizeDialog() {
  customizeError.value = ''
  const user = currentAuthUser.value
  editForm.displayName = user?.displayName || user?.name || ''
  editForm.username = user?.username || user?.handle || ''
  editForm.bio = user?.bio ?? savedPreferences.bio ?? ''
  editForm.bannerTheme = savedPreferences.bannerTheme
  editForm.profilePublic = savedPreferences.profilePublic
  editForm.showNowPlaying = savedPreferences.showNowPlaying
  customizeDialogOpen.value = true
}

function openVideoPlayer(index: number) {
  playerStartIndex.value = index
  playerOpen.value = true
}

function playLikedTrack(track: LikedTrackRow) {
  const trackId = String(track.track_id || track.id)
  void playerStore.playTrackById(trackId)
}

async function saveCustomizedProfile() {
  customizeError.value = ''

  const trimmedUsername = editForm.username.trim()
  if (trimmedUsername && !/^[a-zA-Z0-9_]{3,30}$/.test(trimmedUsername)) {
    customizeError.value =
      'نام کاربری باید بین ۳ تا ۳۰ نویسه و فقط شامل حروف انگلیسی، اعداد و زیرخط (_) باشد.'
    return
  }

  const trimmedDisplayName = editForm.displayName.trim()
  const trimmedBio = editForm.bio.trim()

  const existingPrefs = parsePreferencesJson(currentAuthUser.value?.preferences)
  const mergedPrefs = {
    ...existingPrefs,
    bannerTheme: editForm.bannerTheme,
    profilePublic: editForm.profilePublic,
    showNowPlaying: editForm.showNowPlaying,
  }
  const prefsJson = JSON.stringify(mergedPrefs)

  savingProfile.value = true
  try {
    await useRequest('/users/me/profile', {
      data: {
        bio: trimmedBio,
        displayName: trimmedDisplayName || undefined,
        preferences: prefsJson,
        username: trimmedUsername || undefined,
      },
      method: 'PUT',
    })

    // Keep local state immediately synchronized (backend /auth/me may omit extended fields)
    savedPreferences.bannerTheme = editForm.bannerTheme
    savedPreferences.bio = trimmedBio
    savedPreferences.profilePublic = editForm.profilePublic
    savedPreferences.showNowPlaying = editForm.showNowPlaying

    const uid = targetUserId.value
    if (uid) {
      safeLocalStorage.setItem(getPrefsStorageKey(uid), {
        bannerTheme: editForm.bannerTheme,
        bio: trimmedBio,
        displayName: trimmedDisplayName,
        profilePublic: editForm.profilePublic,
        showNowPlaying: editForm.showNowPlaying,
        username: trimmedUsername,
      })
    }

    const prevUser = currentAuthUser.value
    const refreshed = await auth.me().catch(() => null)
    const baseUser = refreshed ?? prevUser
    if (baseUser) {
      const nextUser = {
        ...baseUser,
        bio: trimmedBio || null,
        displayName: trimmedDisplayName || baseUser.displayName || baseUser.username || null,
        preferences: prefsJson,
        username: trimmedUsername || baseUser.username || null,
      }
      auth.user = nextUser as typeof auth.user
      safeLocalStorage.setItem('user_auth', nextUser)
    }

    toast.success('پروفایل با موفقیت به‌روزرسانی شد.', 'سفارشی‌سازی پروفایل')
    customizeDialogOpen.value = false
  } catch (err) {
    customizeError.value =
      err instanceof Error ? err.message : 'ذخیره تغییرات پروفایل انجام نشد. دوباره تلاش کنید.'
  } finally {
    savingProfile.value = false
  }
}

async function toggleFollow() {
  if (!userId.value || isOwnProfile.value) return
  if (!auth.isAuthenticated) {
    void router.push({ name: 'auth', query: { redirect: route.fullPath } })
    return
  }

  try {
    if (isFollowing.value) {
      await socialApi.unfollow(userId.value)
      isFollowing.value = false
      followerCount.value = Math.max(0, followerCount.value - 1)
    } else {
      await socialApi.follow(userId.value)
      isFollowing.value = true
      followerCount.value += 1
    }
  } catch {
    toast.error('تغییر وضعیت دنبال کردن انجام نشد.', 'خطا')
  }
}

async function toggleTrackVisibility(track: LikedTrackRow, _index: number) {
  const newVisibility: 'private' | 'public' = isTrackPublic(track) ? 'private' : 'public'
  const trackId = String(track.track_id || track.id)
  const realIndex = likedTracks.value.findIndex((t) => String(t.track_id || t.id) === trackId)
  if (realIndex === -1) return
  const prev = likedTracks.value[realIndex]!.is_public
  likedTracks.value[realIndex] = { ...track, is_public: newVisibility === 'public' }
  try {
    await videoApi.setLikeVisibility(trackId, { visibility: newVisibility })
    toast.success(
      newVisibility === 'public' ? 'آهنگ عمومی شد.' : 'آهنگ خصوصی شد.',
      'موفق',
    )
  } catch {
    likedTracks.value[realIndex] = { ...track, is_public: prev }
    toast.error('تغییر وضعیت نمایش آهنگ انجام نشد.', 'خطا')
  }
}

// Reflect local player state on own profile
watchEffect(() => {
  if (!isOwnProfile.value) return
  const track = playerStore.currentTrack
  const playing = playerStore.isPlaying
  if (track) {
    musicStatus.value = {
      current_track_id: track.id,
      currentTrack: {
        artist: track.artistName ?? '',
        coverUrl: track.coverUrl ?? '',
        id: track.id,
        title: track.title,
      },
      playing,
    }
  } else {
    musicStatus.value = { currentTrack: null, playing: false }
  }
})

watch(targetUserId, (nextId, prevId) => {
  if (nextId && nextId !== prevId) {
    activeTab.value = 'tracks'
    void fetchProfile()
  }
})

const STATUS_POLL_MS = 12_000
let statusPollTimer: ReturnType<typeof setInterval> | undefined

async function refreshRemoteMusicStatus() {
  if (isOwnProfile.value || !targetUserId.value || !savedPreferences.showNowPlaying) return
  const ms = (await videoApi.getMusicStatus(targetUserId.value).catch(() => null)) as RawMusicStatus | null
  if (!ms) return
  if (ms.playing && ms.current_track) {
    musicStatus.value = {
      current_track_id: ms.current_track.id ?? null,
      currentTrack: {
        artist: ms.current_track.artist || ms.current_track.artist_name || '',
        coverUrl: ms.current_track.cover_url || ms.current_track.coverUrl || '',
        id: ms.current_track.id || '',
        title: ms.current_track.title || '',
      },
      playing: true,
    }
  } else {
    musicStatus.value = { currentTrack: null, playing: false }
  }
}

onMounted(() => {
  hydratePreferencesFromSources()
  void fetchProfile()
  statusPollTimer = setInterval(() => {
    void refreshRemoteMusicStatus()
  }, STATUS_POLL_MS)
})

onUnmounted(() => {
  clearInterval(statusPollTimer)
})

// ── Context menu ──
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: LikedTrackRow) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = {
    artist_name: track.artist_name ?? null,
    cover_url: track.cover_url ?? null,
    id: track.id ?? track.track_id,
    title: track.track_title ?? null,
  }
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>

<style scoped>
.profile-page {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.profile-ambient {
  transition: background 320ms ease;
}

.profile-state-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 84%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.state-icon-wrap {
  background: color-mix(in srgb, var(--surface-2, #14151c) 90%, transparent);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06));
  color: var(--text-tertiary, rgba(255, 255, 255, 0.48));
}

.state-icon-wrap--error {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  border-color: color-mix(in srgb, var(--danger, #ef4444) 24%, transparent);
  color: var(--danger-hover, #f87171);
}

.state-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.state-subtitle,
.profile-meta {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
}

.view-toggle {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 84%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

.view-toggle-btn {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.45));
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.view-toggle-btn:hover {
  color: var(--text-primary, rgba(255, 255, 255, 0.85));
}

.view-toggle-btn--active {
  background: var(--surface-3, #1a1c24);
  color: var(--accent, var(--c-primary, #10b981));
}

.profile-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 78%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 24px rgba(0, 0, 0, 0.22));
  transition:
    transform 190ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 190ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 190ms cubic-bezier(0.22, 1, 0.36, 1);
}

.profile-card:hover {
  transform: translateY(-2px);
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 86%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 28%, var(--border-default, rgba(255, 255, 255, 0.1)));
}

.profile-list {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 78%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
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

.fallback-icon {
  color: var(--text-muted, rgba(255, 255, 255, 0.28));
}

.card-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.card-sub {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.46)));
}

.play-overlay {
  background: rgba(0, 0, 0, 0.22);
}

@media (min-width: 640px) {
  .play-overlay {
    background: rgba(0, 0, 0, 0.44);
  }
}

.play-circle,
.play-mini {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  transition:
    background-color 160ms ease,
    transform 120ms ease;
}

.play-circle:hover,
.play-mini:hover {
  background: var(--accent-hover, #34d399);
}

.play-circle:active,
.play-mini:active {
  transform: scale(0.95);
}

.visibility-pill,
.more-pill {
  background: rgba(12, 13, 18, 0.78);
  backdrop-filter: blur(8px);
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1));
  color: var(--text-secondary, rgba(255, 255, 255, 0.75));
  transition:
    background-color 160ms ease,
    opacity 160ms ease,
    color 160ms ease;
}

.visibility-pill:hover,
.more-pill:hover {
  background: rgba(20, 21, 28, 0.94);
  color: var(--text-primary, #fff);
}

.visibility-pill--private {
  border-color: color-mix(in srgb, var(--warning, #f59e0b) 35%, transparent);
  color: var(--warning-hover, #fbbf24);
}

.icon-action {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.5));
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.icon-action:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.08));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.icon-action--amber {
  color: var(--warning-hover, #fbbf24);
}

.avatar-ring {
  border: 2px solid var(--border-default, rgba(255, 255, 255, 0.1));
  background: var(--surface-2, #14151c);
}

.avatar-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
  color: var(--text-primary, rgba(255, 255, 255, 0.9));
}

.empty-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 72%, transparent);
  border: 1px dashed var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
}

.accent-btn {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}

.accent-btn:hover {
  background: var(--accent-hover, #34d399);
}

.accent-btn:active {
  transform: scale(0.97);
}

.load-more-btn {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 80%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.load-more-btn:hover {
  background: var(--surface-2, #14151c);
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.view-toggle-btn:focus-visible,
.play-circle:focus-visible,
.play-mini:focus-visible,
.visibility-pill:focus-visible,
.more-pill:focus-visible,
.icon-action:focus-visible,
.accent-btn:focus-visible,
.load-more-btn:focus-visible,
.profile-card:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .profile-ambient,
  .view-toggle-btn,
  .profile-card,
  .list-row,
  .play-overlay,
  .play-circle,
  .play-mini,
  .visibility-pill,
  .more-pill,
  .icon-action,
  .accent-btn,
  .load-more-btn {
    transition: none;
  }
  .profile-card:hover {
    transform: none;
  }
  .accent-btn:active,
  .play-circle:active,
  .play-mini:active {
    transform: none;
  }
}

/* ── Teleported Customize Profile Dialog (frosted RTL dark-luxury) ── */
:global(.customize-profile-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.customize-profile-dialog) {
  display: flex !important;
  flex-direction: column !important;
  max-height: 85dvh !important;
  background: color-mix(in srgb, var(--surface-dialog, var(--c-surface, #12131a)) 92%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1))) !important;
  border-radius: 1.5rem !important;
  box-shadow: var(--shadow-card, 0 28px 80px rgba(0, 0, 0, 0.6)) !important;
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94))) !important;
  overflow: hidden !important;
}

:global(.customize-profile-dialog .customize-dialog-header) {
  flex-shrink: 0;
  background: transparent !important;
  border-bottom: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06))) !important;
  padding: 0.95rem 1rem !important;
}

:global(.customize-profile-dialog .customize-dialog-content) {
  flex: 1 1 auto;
  min-height: 0;
  background: transparent !important;
  padding: 1rem !important;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

:global(.customize-profile-dialog .customize-dialog-footer) {
  flex-shrink: 0;
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 55%, transparent) !important;
  border-top: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06))) !important;
  padding: 0.85rem 1rem !important;
}

:global(.customize-profile-dialog .customize-dialog-close) {
  min-width: 44px;
  min-height: 44px;
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5))) !important;
  border-radius: 0.75rem !important;
  transition:
    background-color 150ms ease,
    color 150ms ease !important;
}

@media (min-width: 640px) {
  :global(.customize-profile-dialog .customize-dialog-header) {
    padding: 1.15rem 1.35rem !important;
  }
  :global(.customize-profile-dialog .customize-dialog-content) {
    padding: 1.1rem 1.35rem 1.25rem !important;
  }
  :global(.customize-profile-dialog .customize-dialog-footer) {
    padding: 0.9rem 1.35rem !important;
  }
  :global(.customize-profile-dialog .customize-dialog-close) {
    min-width: auto;
    min-height: auto;
  }
}

:global(.customize-profile-dialog .customize-dialog-close:hover) {
  background: var(--surface-hover, rgba(255, 255, 255, 0.08)) !important;
  color: var(--text-primary, rgba(255, 255, 255, 0.95)) !important;
}

:global(.customize-profile-dialog .customize-title),
:global(.customize-profile-dialog .customize-preview-name),
:global(.customize-profile-dialog .theme-swatch-name),
:global(.customize-profile-dialog .customize-toggle-title) {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

:global(.customize-profile-dialog .customize-subtitle),
:global(.customize-profile-dialog .customize-preview-handle),
:global(.customize-profile-dialog .customize-preview-meta),
:global(.customize-profile-dialog .theme-swatch-desc),
:global(.customize-profile-dialog .customize-toggle-desc),
:global(.customize-profile-dialog .customize-counter) {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
}

:global(.customize-profile-dialog .customize-section-label),
:global(.customize-profile-dialog .customize-field-label) {
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
}

:global(.customize-profile-dialog .customize-preview) {
  background: color-mix(in srgb, var(--surface-1, #0e0f14) 86%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.07)));
}

:global(.customize-profile-dialog .customize-preview-aurora) {
  transition: background 280ms ease;
}

:global(.customize-profile-dialog .customize-preview-avatar) {
  border: 2px solid rgba(255, 255, 255, 0.14);
  color: var(--text-primary, rgba(255, 255, 255, 0.95));
}

:global(.customize-profile-dialog .customize-preview-badge) {
  background: color-mix(in srgb, var(--warning, #f59e0b) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--warning, #f59e0b) 32%, transparent);
  color: var(--warning-hover, #fbbf24);
}

:global(.customize-profile-dialog .customize-preview-pill) {
  border: 1px solid transparent;
}

:global(.customize-profile-dialog .theme-swatch-card) {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 70%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    transform 140ms ease;
}

:global(.customize-profile-dialog .theme-swatch-card:hover) {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 88%, transparent);
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
}

:global(.customize-profile-dialog .theme-swatch-card:focus-visible) {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

:global(.customize-profile-dialog .customize-input) {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 82%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
  outline: none;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

:global(.customize-profile-dialog .customize-input::placeholder) {
  color: var(--text-muted, rgba(255, 255, 255, 0.34));
}

:global(.customize-profile-dialog .customize-input:focus) {
  background: var(--surface-2, #14151c);
  border-color: var(--accent, var(--c-primary, #10b981));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 18%, transparent);
}

:global(.customize-profile-dialog .customize-input-prefix) {
  color: var(--text-muted, rgba(255, 255, 255, 0.4));
}

:global(.customize-profile-dialog .customize-privacy-box) {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 62%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

:global(.customize-profile-dialog .customize-divider) {
  background: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
}

:global(.customize-profile-dialog .profile-switch) {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 44px;
  height: 24px;
  padding: 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface-4, #21232d) 92%, transparent);
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1));
  transition:
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

:global(.customize-profile-dialog .profile-switch::before) {
  content: '';
  position: absolute;
  inset: -10px -4px;
}

:global(.customize-profile-dialog .profile-switch--on) {
  border-color: transparent;
}

:global(.customize-profile-dialog .profile-switch-thumb) {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  transform: translateX(0);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

:global([dir='rtl'] .customize-profile-dialog .profile-switch--on .profile-switch-thumb) {
  transform: translateX(-20px);
}

:global([dir='ltr'] .customize-profile-dialog .profile-switch--on .profile-switch-thumb) {
  transform: translateX(20px);
}

:global(.customize-profile-dialog .profile-switch:focus-visible),
:global(.customize-profile-dialog .customize-btn-ghost:focus-visible),
:global(.customize-profile-dialog .customize-btn-primary:focus-visible),
:global(.customize-profile-dialog .customize-settings-link:focus-visible) {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

:global(.customize-profile-dialog .customize-error) {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 28%, transparent);
  color: var(--danger-hover, #f87171);
}

:global(.customize-profile-dialog .customize-settings-link) {
  color: var(--text-secondary, rgba(255, 255, 255, 0.68));
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

:global(.customize-profile-dialog .customize-settings-link:hover) {
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

:global(.customize-profile-dialog .customize-btn-ghost) {
  background: color-mix(in srgb, var(--surface-2, #14151c) 82%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  color: var(--text-primary, rgba(255, 255, 255, 0.9));
  transition:
    background-color 150ms ease,
    border-color 150ms ease;
}

:global(.customize-profile-dialog .customize-btn-ghost:hover:not(:disabled)) {
  background: var(--surface-3, #1a1c24);
  border-color: var(--border-strong, rgba(255, 255, 255, 0.18));
}

:global(.customize-profile-dialog .customize-btn-primary) {
  color: var(--accent-text, #050608);
  transition:
    filter 150ms ease,
    transform 120ms ease;
}

:global(.customize-profile-dialog .customize-btn-primary:hover:not(:disabled)) {
  filter: brightness(1.08);
}

:global(.customize-profile-dialog .customize-btn-primary:active:not(:disabled)) {
  transform: scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  :global(.customize-profile-dialog .customize-preview-aurora),
  :global(.customize-profile-dialog .theme-swatch-card),
  :global(.customize-profile-dialog .customize-input),
  :global(.customize-profile-dialog .profile-switch),
  :global(.customize-profile-dialog .profile-switch-thumb),
  :global(.customize-profile-dialog .customize-settings-link),
  :global(.customize-profile-dialog .customize-btn-ghost),
  :global(.customize-profile-dialog .customize-btn-primary),
  :global(.customize-profile-dialog .customize-dialog-close) {
    transition: none !important;
  }
  :global(.customize-profile-dialog .customize-btn-primary:active:not(:disabled)) {
    transform: none !important;
  }
}
</style>
