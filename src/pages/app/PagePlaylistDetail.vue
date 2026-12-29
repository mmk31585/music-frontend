<template>
  <div dir="rtl" class="relative min-h-full w-full pb-28">
    <!-- Subtle Ambient Glow (cover-derived atmospheric backdrop like FullscreenPlayer) -->
    <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <img
        v-if="heroBackdropUrl"
        :src="heroBackdropUrl"
        alt=""
        class="h-full w-full scale-110 object-cover opacity-22 transition-opacity duration-500 md:opacity-16"
        style="filter: blur(90px) saturate(1.8)"
      />
      <div class="from-black/55 via-black/70 to-black/95 absolute inset-0 bg-linear-to-b" />
    </div>
    <div class="playlist-ambient pointer-events-none fixed inset-0" aria-hidden="true" />

    <div class="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
      <!-- Back link -->
      <div class="mb-4">
        <RouterLink
          to="/library?tab=playlists"
          class="text-secondary hover:text-primary inline-flex items-center gap-1.5 rounded-full py-1 text-xs font-semibold transition"
        >
          <ArrowRight aria-hidden="true" class="h-4 w-4" />
          <span>بازگشت به کتابخانه</span>
        </RouterLink>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="space-y-6" aria-busy="true">
        <div class="glass-panel flex flex-col gap-6 rounded-3xl p-6 md:flex-row md:items-end">
          <div class="shimmer h-48 w-48 shrink-0 rounded-2xl sm:h-56 sm:w-56" />
          <div class="flex-1 space-y-3">
            <div class="shimmer h-5 w-28 rounded-full" />
            <div class="shimmer h-10 w-64 rounded-xl" />
            <div class="shimmer h-4 w-52 rounded-lg" />
            <div class="flex gap-2 pt-2">
              <div class="shimmer h-11 w-28 rounded-full" />
              <div class="shimmer h-11 w-32 rounded-full" />
            </div>
          </div>
        </div>
        <div class="space-y-2">
          <div v-for="i in 5" :key="i" class="shimmer h-14 rounded-2xl" />
        </div>
      </div>

      <!-- Error -->
      <div
        v-else-if="error"
        class="glass-panel flex flex-col items-center gap-4 rounded-3xl px-6 py-20 text-center"
      >
        <div
          class="bg-surface-2 border-border-subtle text-tertiary flex h-16 w-16 items-center justify-center rounded-2xl border"
        >
          <AlertCircle aria-hidden="true" class="h-8 w-8" />
        </div>
        <h2 class="text-primary text-xl font-bold">پلی‌لیست پیدا نشد</h2>
        <p class="text-tertiary max-w-sm text-sm">
          ممکن است این پلی‌لیست حذف شده باشد یا دسترسی مشاهده آن محدود شده باشد.
        </p>
        <RouterLink
          to="/library?tab=playlists"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
        >
          بازگشت به پلی‌لیست‌ها
        </RouterLink>
      </div>

      <!-- ── Content ── -->
      <template v-else-if="playlist">
        <header
          class="flex flex-col gap-5 rounded-3xl px-1 pt-2 pb-4 md:flex-row md:items-end md:gap-6 md:border md:border-white/[0.06] md:bg-white/[0.03] md:p-7 md:backdrop-blur-xl lg:gap-8"
        >
          <!-- Cover (centered large artwork on mobile matching FullscreenPlayer) -->
          <div
            class="bg-surface-2 group relative mx-auto aspect-square w-[min(70vw,248px)] shrink-0 overflow-hidden rounded-[24px] border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.55)] md:mx-0 md:h-52 md:w-52 md:rounded-2xl lg:h-56 lg:w-56"
          >
            <CoverImage
              v-if="playlist.cover_url"
              :src="playlist.cover_url"
              :alt="playlist.name"
              :label="playlist.name"
              variant="playlist"
              fallback-size="lg"
              container-class="h-full w-full"
            />
            <PlaylistCoverGrid
              v-else-if="tracks.length > 0"
              :covers="trackCoverUrls"
              :label="playlist.name"
              class="h-full w-full"
            />
            <ArtworkFallback
              v-else
              :label="playlist.name"
              variant="playlist"
              size="lg"
            />

            <!-- Edit cover overlay (owner only) -->
            <div
              v-if="isOwner"
              class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100"
              :class="uploadingCover ? 'opacity-100' : ''"
            >
              <button
                type="button"
                :disabled="uploadingCover"
                class="flex cursor-pointer flex-col items-center gap-1.5 text-white"
                :aria-label="playlist.cover_url ? 'تغییر تصویر کاور' : 'افزودن تصویر کاور'"
                @click="triggerCoverUpload"
              >
                <div class="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                  <Loader2 v-if="uploadingCover" aria-hidden="true" class="h-5 w-5 animate-spin" />
                  <Camera v-else aria-hidden="true" class="h-5 w-5" />
                </div>
                <span class="text-xs font-bold">
                  {{
                    uploadingCover
                      ? 'در حال بارگذاری…'
                      : playlist.cover_url
                        ? 'تغییر کاور'
                        : 'افزودن کاور'
                  }}
                </span>
              </button>
              <button
                v-if="playlist.cover_url"
                type="button"
                class="cursor-pointer rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-sm transition hover:bg-white/25"
                @click.stop="resetDefaultCover"
              >
                کاور پیش‌فرض
              </button>
            </div>

            <input
              ref="coverFileInput"
              type="file"
              accept="image/*"
              class="hidden"
              @change="onCoverFileSelected"
            />
          </div>

          <!-- Info -->
          <div class="min-w-0 flex-1 text-center md:text-start">
            <div class="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span class="text-accent text-xs font-bold">پلی‌لیست</span>

              <button
                v-if="isOwner"
                type="button"
                :disabled="togglingVisibility"
                :aria-label="playlist.is_public ? 'تغییر وضعیت به خصوصی' : 'تغییر وضعیت به عمومی'"
                :title="playlist.is_public ? 'کلیک برای خصوصی کردن' : 'کلیک برای عمومی کردن'"
                class="bg-surface-2 border-border-subtle text-secondary hover:border-accent/40 hover:text-primary inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition disabled:opacity-60"
                @click="toggleVisibility"
              >
                <Loader2 v-if="togglingVisibility" aria-hidden="true" class="h-3 w-3 animate-spin" />
                <Globe v-else-if="playlist.is_public" aria-hidden="true" class="h-3 w-3 text-accent" />
                <Lock v-else aria-hidden="true" class="h-3 w-3" />
                <span>{{ playlist.is_public ? 'عمومی' : 'خصوصی' }}</span>
              </button>
              <span
                v-else
                class="bg-surface-2 border-border-subtle text-secondary inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              >
                <Globe v-if="playlist.is_public" aria-hidden="true" class="h-3 w-3 text-accent" />
                <Lock v-else aria-hidden="true" class="h-3 w-3" />
                <span>{{ playlist.is_public ? 'عمومی' : 'خصوصی' }}</span>
              </span>

              <span
                v-if="playlist.is_collaborative"
                class="bg-info-subtle border-info/30 text-info-hover inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              >
                <Users aria-hidden="true" class="h-3 w-3" />
                <span>همکاری</span>
              </span>
            </div>

            <h1 class="text-primary mt-2 text-2xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              <bdi>{{ playlist.name }}</bdi>
            </h1>

            <p
              v-if="playlist.description"
              class="text-secondary mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed md:mx-0"
            >
              <bdi>{{ playlist.description }}</bdi>
            </p>

            <div
              class="text-tertiary mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-medium tabular-nums sm:text-sm md:justify-start"
            >
              <span>{{ toPersianDigits(tracks.length) }} آهنگ</span>
              <span v-if="totalDurationSeconds > 0">• {{ formatTimePersian(totalDurationSeconds) }}</span>
              <span v-if="timeAgo">• به‌روزرسانی: {{ timeAgo }}</span>
              <span v-if="collaborators.length">
                • {{ toPersianDigits(collaborators.length) }} همکار
              </span>
            </div>

            <!-- Action buttons (clean FullscreenPlayer-inspired hierarchy on mobile + labeled pills on md+) -->
            <div class="mt-5 flex flex-col gap-3 md:mt-6 md:flex-row md:flex-wrap md:items-center md:gap-2.5">
              <div class="flex items-center justify-center gap-3 md:justify-start md:gap-2.5">
                <button
                  type="button"
                  :disabled="!tracks.length"
                  class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[48px] max-w-[200px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-[0_8px_24px_var(--accent-glow)] transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 md:min-h-10 md:flex-initial"
                  @click="playAll"
                >
                  <Play aria-hidden="true" class="h-4.5 w-4.5 fill-current" />
                  <span>پخش</span>
                </button>

                <button
                  type="button"
                  :disabled="!tracks.length"
                  class="text-primary inline-flex min-h-[48px] max-w-[160px] flex-1 items-center justify-center gap-2 rounded-full border border-white/14 bg-white/8 px-5 py-2.5 text-sm font-semibold backdrop-blur-md transition hover:bg-white/14 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 md:min-h-10 md:flex-initial"
                  @click="playShuffled"
                >
                  <Shuffle aria-hidden="true" class="h-4 w-4" />
                  <span>تصادفی</span>
                </button>
              </div>

              <!-- Secondary actions: crisp 44x44 icon circles on mobile, labeled pills on md+ -->
              <div v-if="isOwner" class="flex items-center justify-center gap-2 md:flex-wrap md:justify-start">
                <button
                  type="button"
                  aria-label="ویرایش پلی‌لیست"
                  title="ویرایش"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/6 text-white/80 backdrop-blur-md transition hover:bg-white/12 hover:text-white active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="openEditDialog"
                >
                  <Pencil aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">ویرایش</span>
                </button>

                <button
                  type="button"
                  aria-label="اشتراک‌گذاری"
                  title="اشتراک‌گذاری"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/6 text-white/80 backdrop-blur-md transition hover:bg-white/12 hover:text-white active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="openShareDialog"
                >
                  <Share2 aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">اشتراک</span>
                </button>

                <button
                  type="button"
                  :aria-label="playlist.is_collaborative ? 'غیرفعال کردن همکاری' : 'فعال کردن همکاری'"
                  :title="playlist.is_collaborative ? 'همکاری فعال' : 'همکاری'"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border backdrop-blur-md transition active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  :class="
                    playlist.is_collaborative
                      ? 'bg-info-subtle border-info/40 text-info-hover'
                      : 'border-white/10 bg-white/6 text-white/80 hover:bg-white/12 hover:text-white'
                  "
                  @click="toggleCollaborative"
                >
                  <Users aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">{{ playlist.is_collaborative ? 'همکاری فعال' : 'همکاری' }}</span>
                </button>

                <button
                  v-if="isOwner || playlist.permissions?.can_view_history"
                  type="button"
                  aria-label="اعضا و تاریخچه"
                  title="اعضا و تاریخچه"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/6 text-white/80 backdrop-blur-md transition hover:bg-white/12 hover:text-white active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="collabDialogVisible = true"
                >
                  <User aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">اعضا و تاریخچه</span>
                </button>

                <button
                  type="button"
                  aria-label="حذف پلی‌لیست"
                  title="حذف"
                  class="border-danger/30 bg-danger-muted text-danger-hover hover:bg-danger-subtle inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border backdrop-blur-md transition active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="deleteDialogVisible = true"
                >
                  <Trash2 aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">حذف</span>
                </button>
              </div>
              <div v-else class="flex items-center justify-center gap-2 md:flex-wrap md:justify-start">
                <button
                  type="button"
                  aria-label="اشتراک‌گذاری"
                  title="اشتراک‌گذاری"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/6 text-white/80 backdrop-blur-md transition hover:bg-white/12 hover:text-white active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="openShareDialog"
                >
                  <Share2 aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">اشتراک</span>
                </button>
                <button
                  v-if="playlist.permissions?.can_view_history"
                  type="button"
                  aria-label="اعضا و تاریخچه"
                  title="اعضا و تاریخچه"
                  class="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/6 text-white/80 backdrop-blur-md transition hover:bg-white/12 hover:text-white active:scale-95 md:h-10 md:w-auto md:px-4 md:text-xs md:font-semibold"
                  @click="collabDialogVisible = true"
                >
                  <Users aria-hidden="true" class="h-4 w-4" />
                  <span class="hidden md:inline">اعضا و تاریخچه</span>
                </button>
              </div>
            </div>

            <!-- Collaborators -->
            <div
              v-if="isOwner && collaborators.length"
              class="mt-4 flex flex-wrap justify-center gap-2 md:justify-start"
            >
              <div
                v-for="c in collaborators"
                :key="String(c.user_id)"
                class="bg-surface-2/80 border-border-subtle text-secondary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
              >
                <User aria-hidden="true" class="h-3 w-3" />
                <span>
                  {{ c.is_creator ? 'شما' : `کاربر ${toPersianDigits(String(c.user_id))}` }}
                </span>
              </div>
            </div>
          </div>
        </header>

        <!-- ── Tracks Section ── -->
        <section class="mt-8">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-primary text-lg font-bold">آهنگ‌های پلی‌لیست</h2>
            <div class="flex items-center gap-2">
              <button
                v-if="canEdit && tracks.length"
                type="button"
                class="bg-surface-2 border-border-subtle text-primary hover:bg-surface-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition"
                @click="showAddTrack = true"
              >
                <Plus aria-hidden="true" class="h-3.5 w-3.5" />
                <span>افزودن آهنگ</span>
              </button>
            </div>
          </div>

          <div
            v-if="tracks.length"
            class="glass-panel overflow-hidden rounded-2xl p-1.5 sm:p-2"
            aria-live="polite"
          >
            <div
              v-for="(item, index) in tracks"
              :key="item.playlist_track_id"
              :draggable="canEdit"
              class="group hover:bg-surface-hover flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition sm:gap-3 sm:px-3"
              :class="{
                'opacity-50': dragIndex === index,
                'border-accent border-t-2': dropTargetIndex === index,
              }"
              @dragstart="onDragStart(index)"
              @dragover.prevent="onDragOver(index)"
              @dragleave="onDragLeave(index)"
              @drop="onDrop(index)"
              @dragend="onDragEnd"
              @contextmenu.prevent="openContextMenu($event, item)"
            >
              <!-- Drag handle -->
              <span
                v-if="canEdit"
                class="text-muted flex w-5 shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
                aria-hidden="true"
              >
                <GripVertical class="h-4 w-4 opacity-40 transition group-hover:opacity-100" />
              </span>

              <!-- Track number / play icon -->
              <span class="flex w-6 shrink-0 items-center justify-center">
                <span class="text-tertiary text-xs font-bold tabular-nums group-hover:hidden">
                  {{ toPersianDigits(index + 1) }}
                </span>
                <button
                  type="button"
                  :aria-label="`پخش ${item.title}`"
                  class="text-primary hidden group-hover:block"
                  @click="playTrack(index)"
                >
                  <Play aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </span>

              <!-- Cover -->
              <div
                class="bg-surface-2 border-border-subtle relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
              >
                <CoverImage
                  :src="item.cover_url"
                  :alt="item.title"
                  :label="item.title"
                  variant="track"
                  fallback-size="xs"
                  container-class="h-full w-full"
                />
                <button
                  type="button"
                  :aria-label="`پخش ${item.title}`"
                  class="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"
                  @click="playTrack(index)"
                >
                  <Play aria-hidden="true" class="h-3.5 w-3.5 text-white" />
                </button>
              </div>

              <!-- Track info -->
              <div class="min-w-0 flex-1 text-start">
                <p class="text-primary truncate text-sm font-semibold">
                  <bdi>{{ item.title }}</bdi>
                </p>
                <p class="text-tertiary truncate text-xs">
                  <bdi>{{ item.artist_name || 'هنرمند ناشناس' }}</bdi>
                  <span v-if="playlist?.is_collaborative && item.added_by_username" class="mx-1 opacity-75">
                    · افزوده: {{ item.added_by_username }}
                  </span>
                </p>
              </div>

              <!-- Accessible Up/Down Reorder -->
              <div v-if="canEdit && tracks.length > 1" class="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  :disabled="index === 0"
                  aria-label="انتقال به بالا"
                  class="text-tertiary hover:bg-surface-3 hover:text-primary flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition disabled:opacity-25"
                  @click="moveTrack(index, index - 1)"
                >
                  <ChevronUp aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  :disabled="index === tracks.length - 1"
                  aria-label="انتقال به پایین"
                  class="text-tertiary hover:bg-surface-3 hover:text-primary flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition disabled:opacity-25"
                  @click="moveTrack(index, index + 1)"
                >
                  <ChevronDown aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>

              <!-- Duration -->
              <span class="text-tertiary shrink-0 text-xs tabular-nums">
                {{ item.duration_seconds && item.duration_seconds > 0 ? formatTimePersian(item.duration_seconds) : '—' }}
              </span>

              <!-- Remove -->
              <button
                v-if="canEdit"
                type="button"
                :aria-label="`حذف ${item.title} از پلی‌لیست`"
                class="text-tertiary hover:bg-danger-subtle hover:text-danger-hover shrink-0 rounded-full p-2 opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                @click="handleRemoveTrack(resolveTrackId(item))"
              >
                <X aria-hidden="true" class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Inviting Empty State -->
          <div
            v-else
            class="border-border-default bg-surface-1/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center"
          >
            <div
              class="bg-surface-2 border-border-subtle text-accent flex h-16 w-16 items-center justify-center rounded-2xl border"
            >
              <ListMusic aria-hidden="true" class="h-7 w-7" />
            </div>
            <h3 class="text-primary text-lg font-bold">این پلی‌لیست هنوز خالی است</h3>
            <p class="text-tertiary max-w-md text-sm leading-relaxed">
              آهنگ‌های مورد علاقه‌ات را جستجو کن و به این پلی‌لیست اضافه کن، یا به بخش کشف موسیقی سر بزن.
            </p>
            <div class="mt-2 flex flex-wrap items-center justify-center gap-2.5">
              <button
                v-if="canEdit"
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[42px] items-center gap-2 rounded-full px-6 py-2 text-sm font-bold transition"
                @click="showAddTrack = true"
              >
                <Plus aria-hidden="true" class="h-4 w-4" />
                <span>افزودن آهنگ</span>
              </button>
              <RouterLink
                to="/search"
                class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 inline-flex min-h-[42px] items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition"
              >
                <Compass aria-hidden="true" class="h-4 w-4" />
                <span>کشف موسیقی</span>
              </RouterLink>
              <RouterLink
                to="/"
                class="text-secondary hover:text-primary inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition"
              >
                <span>صفحه اصلی</span>
              </RouterLink>
            </div>
          </div>

          <!-- Smart Track Suggestions (empty or short playlists) -->
          <div
            v-if="canEdit && tracks.length < 5 && (suggestionsLoading || availableSuggestions.length > 0)"
            class="mt-8"
          >
            <div class="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
                  <Sparkles aria-hidden="true" class="h-4 w-4" />
                </div>
                <div>
                  <h3 class="text-primary text-base font-bold">پیشنهاد برای تکمیل پلی‌لیست</h3>
                  <p class="text-tertiary text-xs">با یک کلیک آهنگ‌های پیشنهادی را اضافه کن</p>
                </div>
              </div>
              <button
                type="button"
                :disabled="suggestionsLoading"
                class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-50"
                @click="loadSuggestions"
              >
                <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" :class="suggestionsLoading ? 'animate-spin' : ''" />
                <span>تازه‌سازی</span>
              </button>
            </div>

            <div v-if="suggestionsLoading" class="glass-panel space-y-2 rounded-2xl p-3">
              <div v-for="i in 4" :key="`sug-sk-${i}`" class="shimmer h-14 rounded-xl" />
            </div>

            <div v-else class="glass-panel divide-border-subtle divide-y overflow-hidden rounded-2xl p-1.5 sm:p-2">
              <div
                v-for="s in availableSuggestions"
                :key="s.id"
                class="hover:bg-surface-hover flex items-center gap-3 rounded-xl px-2.5 py-2 transition sm:px-3"
              >
                <div class="bg-surface-2 border-border-subtle h-10 w-10 shrink-0 overflow-hidden rounded-lg border">
                  <CoverImage
                    :src="s.cover_url"
                    :alt="s.title"
                    :label="s.title"
                    variant="track"
                    fallback-size="xs"
                    container-class="h-full w-full"
                  />
                </div>
                <div class="min-w-0 flex-1 text-start">
                  <p class="text-primary truncate text-sm font-semibold">
                    <bdi>{{ s.title }}</bdi>
                  </p>
                  <p class="text-tertiary truncate text-xs">
                    <bdi>{{ s.artist_name || 'هنرمند ناشناس' }}</bdi>
                  </p>
                </div>
                <span class="text-tertiary hidden shrink-0 text-xs tabular-nums sm:inline">
                  {{ s.duration_seconds && s.duration_seconds > 0 ? formatTimePersian(s.duration_seconds) : '—' }}
                </span>
                <button
                  type="button"
                  :disabled="addingSuggestionIds.has(s.id)"
                  class="bg-surface-2 border-border-default hover:border-accent/50 hover:bg-accent hover:text-accent-text text-primary inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border px-3.5 py-1 text-xs font-bold transition disabled:opacity-50"
                  @click="addSuggestedTrack(s)"
                >
                  <Loader2 v-if="addingSuggestionIds.has(s.id)" aria-hidden="true" class="h-3.5 w-3.5 animate-spin" />
                  <Plus v-else aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>افزودن</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>

    <!-- ════════════════════════════════════════ -->
    <!-- EDIT DETAILS DIALOG                      -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="editDialogVisible"
      :modal="true"
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'detail-dialog flex w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] flex-col overflow-hidden rounded-3xl',
        header: 'detail-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'detail-dialog-content min-h-0 flex-1 overflow-y-auto p-0',
        mask: 'detail-dialog-mask',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
            <Pencil aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="text-primary text-sm font-bold">ویرایش جزئیات پلی‌لیست</span>
        </div>
      </template>

      <form dir="rtl" class="space-y-4 p-4 sm:space-y-5 sm:p-6" @submit.prevent="saveDetails">
        <div>
          <label for="edit-playlist-name" class="text-secondary mb-2 block text-xs font-semibold">
            نام پلی‌لیست
          </label>
          <input
            id="edit-playlist-name"
            v-model="editName"
            type="text"
            placeholder="نام پلی‌لیست"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-base outline-none transition sm:min-h-10 sm:text-sm"
          />
        </div>

        <div>
          <label
            for="edit-playlist-description"
            class="text-secondary mb-2 block text-xs font-semibold"
          >
            توضیحات (اختیاری)
          </label>
          <textarea
            id="edit-playlist-description"
            v-model="editDescription"
            rows="3"
            placeholder="توضیح کوتاهی درباره این پلی‌لیست…"
            class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent w-full resize-none rounded-xl border px-4 py-2.5 text-base outline-none transition sm:text-sm"
          />
        </div>

        <div
          class="bg-surface-2/60 border-border-subtle flex items-center justify-between gap-3 rounded-2xl border px-4 py-3"
        >
          <div class="min-w-0">
            <label
              for="edit-playlist-public"
              class="text-primary block cursor-pointer text-sm font-semibold"
            >
              {{ editIsPublic ? 'پلی‌لیست عمومی' : 'پلی‌لیست خصوصی' }}
            </label>
            <p class="text-tertiary mt-0.5 text-xs">
              {{
                editIsPublic
                  ? 'همه کاربران می‌توانند این پلی‌لیست را ببینند.'
                  : 'فقط خودت به این پلی‌لیست دسترسی داری.'
              }}
            </p>
          </div>
          <ToggleSwitch v-model="editIsPublic" input-id="edit-playlist-public" />
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition sm:min-h-9"
            @click="editDialogVisible = false"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="!editName.trim() || savingDetails"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <Loader2 v-if="savingDetails" aria-hidden="true" class="h-3.5 w-3.5 animate-spin" />
            <span>{{ savingDetails ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</span>
          </button>
        </div>
      </form>
    </Dialog>

    <!-- ════════════════════════════════════════ -->
    <!-- SHARE DIALOG                             -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="shareDialogVisible"
      :modal="true"
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'detail-dialog flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl',
        header: 'detail-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'detail-dialog-content p-4 sm:p-6',
        mask: 'detail-dialog-mask',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
            <Share2 aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="text-primary text-sm font-bold">اشتراک‌گذاری پلی‌لیست</span>
        </div>
      </template>

      <div dir="rtl" class="space-y-4">
        <p v-if="!playlist?.is_public" class="bg-warning-subtle border-warning/25 text-warning-hover rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed">
          این پلی‌لیست در حال حاضر خصوصی است. برای اینکه دیگران بتوانند آن را باز کنند، وضعیت آن را از بخش «ویرایش جزئیات» به عمومی تغییر بده.
        </p>

        <div>
          <label for="share-playlist-url" class="text-secondary mb-2 block text-xs font-semibold">
            لینک پلی‌لیست
          </label>
          <div class="flex items-center gap-2">
            <input
              id="share-playlist-url"
              :value="shareUrl"
              readonly
              dir="ltr"
              class="bg-surface-2/80 border-border-default text-secondary min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 text-xs outline-none"
            />
            <button
              type="button"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition"
              @click="copyShareLink"
            >
              <Check v-if="copiedShareLink" aria-hidden="true" class="h-3.5 w-3.5" />
              <Copy v-else aria-hidden="true" class="h-3.5 w-3.5" />
              <span>{{ copiedShareLink ? 'کپی شد' : 'کپی لینک' }}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          class="border-accent/40 bg-accent/12 text-accent hover:bg-accent/20 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition"
          @click="openPlaylistShareStudio"
        >
          <Sparkles aria-hidden="true" class="h-4 w-4" />
          <span>ساخت کارت اشتراک‌گذاری</span>
        </button>

        <button
          v-if="canNativeShare"
          type="button"
          class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition"
          @click="nativeShare"
        >
          <Share2 aria-hidden="true" class="h-4 w-4" />
          <span>اشتراک‌گذاری با برنامه‌ها</span>
        </button>
      </div>
    </Dialog>

    <!-- ════════════════════════════════════════ -->
    <!-- DELETE CONFIRM DIALOG                    -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="deleteDialogVisible"
      :modal="true"
      :closable="!deletingPlaylist"
      :dismissable-mask="!deletingPlaylist"
      :draggable="false"
      dir="rtl"
      aria-labelledby="detail-delete-playlist-title"
      aria-describedby="detail-delete-playlist-desc"
      :style="{ maxWidth: '26rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: {
          class: 'detail-dialog flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl',
          role: 'alertdialog',
        },
        header: 'detail-dialog-header shrink-0 border-b px-4 py-3.5 sm:px-6 sm:py-4',
        content: 'detail-dialog-content px-4 py-4 sm:px-6 sm:py-5',
        footer: 'detail-dialog-footer shrink-0 border-t px-4 py-3 sm:px-6 sm:py-4',
        mask: 'detail-dialog-mask',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-danger/15 border-danger/25 text-danger-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
            <Trash2 aria-hidden="true" class="h-4 w-4" />
          </div>
          <h2 id="detail-delete-playlist-title" class="text-primary text-sm font-bold">
            حذف پلی‌لیست
          </h2>
        </div>
      </template>

      <div id="detail-delete-playlist-desc" dir="rtl" class="space-y-2">
        <p class="text-secondary text-sm leading-relaxed">
          آیا از حذف پلی‌لیست
          <strong class="text-primary font-bold">
            <bdi>«{{ playlist?.name }}»</bdi>
          </strong>
          مطمئن هستی؟ این عمل قابل بازگشت نیست.
        </p>
        <p v-if="tracks.length" class="text-tertiary text-xs tabular-nums">
          این پلی‌لیست شامل {{ toPersianDigits(tracks.length) }} آهنگ است.
        </p>
      </div>

      <template #footer>
        <div dir="rtl" class="flex w-full items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="bg-surface-2 border-border-subtle text-secondary hover:bg-surface-3 hover:text-primary min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 sm:min-h-9"
            @click="deleteDialogVisible = false"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="deletingPlaylist"
            class="bg-danger hover:bg-danger-hover inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white transition disabled:opacity-50 sm:min-h-9"
            @click="confirmDeletePlaylist"
          >
            <Loader2 v-if="deletingPlaylist" aria-hidden="true" class="h-3.5 w-3.5 animate-spin" />
            <span>{{ deletingPlaylist ? 'در حال حذف…' : 'حذف پلی‌لیست' }}</span>
          </button>
        </div>
      </template>
    </Dialog>

    <!-- ════════════════════════════════════════ -->
    <!-- ADD TRACK DIALOG                         -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      :visible="showAddTrack"
      modal
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '31rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'detail-dialog overflow-hidden rounded-3xl',
        header: 'detail-dialog-header border-b px-4 py-3.5 sm:px-5',
        content: 'detail-dialog-content p-0',
        mask: 'detail-dialog-mask',
      }"
      @update:visible="showAddTrack = $event"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="bg-accent/15 text-accent flex h-8 w-8 items-center justify-center rounded-xl">
            <Search aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="text-primary text-sm font-bold">افزودن آهنگ</span>
        </div>
      </template>

      <div dir="rtl" class="flex max-h-[70vh] flex-col">
        <div class="shrink-0 p-3">
          <div class="relative">
            <Search
              aria-hidden="true"
              class="text-tertiary pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2"
            />
            <input
              v-model="addTrackQuery"
              type="search"
              placeholder="جستجوی آهنگ یا هنرمند…"
              aria-label="جستجوی آهنگ برای افزودن به پلی‌لیست"
              class="bg-surface-2/80 border-border-default text-primary placeholder:text-tertiary focus:border-accent w-full rounded-xl border py-2.5 ps-9 pe-3 text-sm outline-none transition"
              @input="onAddTrackSearch"
            />
          </div>
        </div>

        <div class="flex-1 overflow-y-auto px-2 pb-2">
          <div v-if="addTrackLoading" class="flex items-center justify-center py-12">
            <Loader2 aria-hidden="true" class="text-accent h-5 w-5 animate-spin" />
          </div>

          <div
            v-else-if="addTrackResults.length === 0 && addTrackQuery.trim()"
            class="flex flex-col items-center gap-2 py-12 text-center"
          >
            <Search aria-hidden="true" class="text-tertiary h-6 w-6" />
            <p class="text-tertiary text-sm">آهنگی با این عبارت پیدا نشد</p>
          </div>

          <div
            v-else-if="!addTrackQuery.trim()"
            class="flex flex-col items-center gap-2 py-12 text-center"
          >
            <Music aria-hidden="true" class="text-tertiary h-6 w-6" />
            <p class="text-tertiary text-sm">برای جستجوی آهنگ‌ها تایپ کن</p>
          </div>

          <button
            v-for="t in addTrackResults"
            :key="t.id"
            type="button"
            :disabled="addingTrackId === t.id"
            class="hover:bg-surface-hover flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition disabled:opacity-50"
            @click="addSelectedTrack(t)"
          >
            <div
              class="bg-surface-2 border-border-subtle relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
            >
              <CoverImage
                :src="t.coverUrl"
                :alt="t.title"
                :label="t.title"
                variant="track"
                fallback-size="xs"
                container-class="h-full w-full"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-semibold">
                <bdi>{{ t.title }}</bdi>
              </p>
              <p class="text-tertiary truncate text-xs">
                <bdi>{{ getSearchTrackArtist(t) }}</bdi>
              </p>
            </div>
            <span class="text-tertiary shrink-0 text-xs tabular-nums">
              {{ formatTimePersian(t.durationSeconds) }}
            </span>
            <Loader2
              v-if="addingTrackId === t.id"
              aria-hidden="true"
              class="text-accent h-4 w-4 shrink-0 animate-spin"
            />
            <Plus v-else aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </Dialog>

    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="{ x: menuX, y: menuY }"
    />

    <PlaylistCollabDialog
      v-model:visible="collabDialogVisible"
      :members="collabMembers"
      :activities="collabActivities"
      :can-manage-members="Boolean(playlist?.permissions?.can_manage_members ?? isOwner)"
      :current-user-role="playlist?.current_user?.role"
      :is-owner="isOwner"
      :inviting="invitingMember"
      :loading-members="loadingCollabMembers"
      :loading-activities="loadingCollabActivities"
      @load-members="loadCollabMembers"
      @load-activities="loadCollabActivities"
      @invite="handleInviteMember"
      @change-role="handleChangeMemberRole"
      @remove-member="handleRemoveMember"
      @leave="handleLeavePlaylist"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Globe,
  GripVertical,
  ListMusic,
  Loader2,
  Lock,
  Music,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { SearchResult } from '@/services/api/catalog/search'
import type {
  CollaboratorResponse,
  PlaylistActivity,
  PlaylistMember,
  PlaylistTrackItem,
} from '@/services/api/playlist'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import CoverImage from '@/components/common/CoverImage.vue'
import { PlaylistCoverGrid } from '@/components/music'
import PlaylistCollabDialog from '@/components/music/playlist/PlaylistCollabDialog.vue'
import { usePlaylistDetail } from '@/composables/catalog/usePlaylistDetail'
import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAppToast } from '@/composables/useAppToast'
import { useCollaborativePlaylist } from '@/composables/useCollaborativePlaylist'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useSearchApi } from '@/services/api/catalog/search'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useMediaApi } from '@/services/api/media'
import { normalizePlaylistTrackId, usePlaylistsApi } from '@/services/api/playlist'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { wsClient } from '@/services/socket'
import { usePlayerStore } from '@/stores/player'
import { useUserAuthStore } from '@/stores/user-auth'
import { normalizeMediaUrl } from '@/utils/helpers'
import {
  formatRelativeTimeAgo,
  formatTimePersian,
  toPersianDigits,
} from '@/utils/persian'

type SearchTrackItem = SearchResult['tracks'][number]

const route = useRoute()
const router = useRouter()
const toast = useAppToast()
const { openShareStudio } = useSocialShare()
const playlistId = String(route.params.id)

const {
  deletePlaylist: remove,
  error,
  fetchPlaylist,
  loading,
  playlist,
  removeTrack,
  tracks,
} = usePlaylistDetail(playlistId)
const playerStore = usePlayerStore()
const auth = useUserAuthStore()
const playlistsApi = usePlaylistsApi()
const mediaApi = useMediaApi()
const searchApi = useSearchApi()
const tracksApi = useTracksApi()
const recommendationsApi = useRecommendationsApi()

interface SuggestedTrack {
  artist_name: null | string
  audio_url: null | string
  cover_url: null | string
  duration_seconds: null | number
  id: string
  title: string
}

const togglingVisibility = ref(false)
const suggestions = ref<SuggestedTrack[]>([])
const suggestionsLoading = ref(false)
const addingSuggestionIds = ref<Set<string>>(new Set())

function resolveTrackId(item: PlaylistTrackItem): string {
  return normalizePlaylistTrackId(item)
}

const existingTrackIds = computed(() => new Set(tracks.value.map((t) => resolveTrackId(t)).filter(Boolean)))
const availableSuggestions = computed(() =>
  suggestions.value.filter((s) => s.id && !existingTrackIds.value.has(s.id)).slice(0, 6),
)

const collaborators = ref<CollaboratorResponse[]>([])
const isCollaborator = ref(false)
const dragIndex = ref(-1)
const dropTargetIndex = ref(-1)

const coverFileInput = ref<HTMLInputElement | null>(null)
const uploadingCover = ref(false)

// Edit details state
const editDialogVisible = ref(false)
const editName = ref('')
const editDescription = ref('')
const editIsPublic = ref(false)
const savingDetails = ref(false)

// Share dialog state
const shareDialogVisible = ref(false)
const copiedShareLink = ref(false)
let copyResetTimer: null | ReturnType<typeof setTimeout> = null

// Delete dialog state
const deleteDialogVisible = ref(false)
const deletingPlaylist = ref(false)

// Add Track state
const showAddTrack = ref(false)
const addTrackQuery = ref('')
const addTrackLoading = ref(false)
const addTrackResults = ref<SearchTrackItem[]>([])
const addingTrackId = ref<null | string>(null)
let addTrackDebounce: null | ReturnType<typeof setTimeout> = null

const isOwner = computed(() => {
  if (!playlist.value) return false
  return playlist.value.user_id === String(auth.user?.id)
})

const canEdit = computed(
  () => Boolean(playlist.value?.permissions?.can_edit_tracks) || isOwner.value || isCollaborator.value,
)

const trackCoverUrls = computed(() => tracks.value.map((t) => t.cover_url))

const heroBackdropUrl = computed(() => {
  const raw = playlist.value?.cover_url || trackCoverUrls.value.find(Boolean) || null
  return normalizeMediaUrl(raw)
})

const totalDurationSeconds = computed(() =>
  tracks.value.reduce((sum, item) => sum + (item.duration_seconds ?? 0), 0),
)

const timeAgo = computed(() => {
  if (!playlist.value?.updated_at) return ''
  return formatRelativeTimeAgo(playlist.value.updated_at)
})

const shareUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/playlist/${playlistId}`
  }
  return `/playlist/${playlistId}`
})

const canNativeShare = computed(
  () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
)

async function copyShareLink() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl.value)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl.value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copiedShareLink.value = true
    toast.success('لینک پلی‌لیست کپی شد.', 'موفق')
    if (copyResetTimer) clearTimeout(copyResetTimer)
    copyResetTimer = setTimeout(() => {
      copiedShareLink.value = false
    }, 2000)
  } catch {
    toast.error('کپی لینک انجام نشد.', 'خطا')
  }
}

function getSearchTrackArtist(track: SearchTrackItem): string {
  return track.artists?.[0]?.name || 'هنرمند ناشناس'
}

async function moveTrack(fromIndex: number, toIndex: number) {
  if (fromIndex < 0 || toIndex < 0 || toIndex >= tracks.value.length || fromIndex === toIndex) {
    return
  }

  const reordered = [...tracks.value]
  const [moved] = reordered.splice(fromIndex, 1)
  if (!moved) return
  reordered.splice(toIndex, 0, moved)
  tracks.value = reordered

  try {
    await playlistsApi.reorderTracks(
      playlistId,
      resolveTrackId(moved),
      toIndex + 1,
      playlist.value?.version,
    )
    if (playlist.value && typeof playlist.value.version === 'number') {
      playlist.value.version += 1
    }
  } catch (err: any) {
    await fetchPlaylist()
    if (err?.response?.status === 409) {
      toast.info('تغییر هم‌زمان تشخیص داده شد؛ فهرست به‌روزرسانی شد.', 'همگام‌سازی')
    } else {
      toast.error('تغییر ترتیب آهنگ‌ها انجام نشد.', 'خطا')
    }
  }
}

async function nativeShare() {
  if (!playlist.value || !canNativeShare.value) return
  try {
    await navigator.share({
      text: playlist.value.description || `پلی‌لیست ${playlist.value.name} در موز`,
      title: playlist.value.name,
      url: shareUrl.value,
    })
  } catch {
    // User cancelled share sheet
  }
}

function notifyLibraryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('library-updated'))
  }
}

// ── Cover upload ──
async function onCoverFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !playlist.value) return

  uploadingCover.value = true
  try {
    const uploaded = await mediaApi.uploadAdminMedia('playlistCover', file, undefined, {
      onUploadProgress() {
        // Upload progress hook kept for future bar support
      },
    })
    const url = uploaded.url || uploaded.file_url || uploaded.fileUrl || uploaded.path
    if (!url) throw new Error('No URL returned from upload')

    await playlistsApi.updatePlaylist(playlistId, { cover_url: url })
    playlist.value.cover_url = url
    notifyLibraryUpdated()
    toast.success('تصویر کاور به‌روزرسانی شد.', 'موفق')
  } catch {
    toast.error('بارگذاری کاور انجام نشد.', 'خطا')
  } finally {
    uploadingCover.value = false
    input.value = ''
  }
}

// ── Drag & Drop ──
function onDragEnd() {
  dragIndex.value = -1
  dropTargetIndex.value = -1
}

function onDragLeave(index: number) {
  if (dropTargetIndex.value === index) dropTargetIndex.value = -1
}

function onDragOver(index: number) {
  if (dragIndex.value === index) return
  dropTargetIndex.value = index
}

function onDragStart(index: number) {
  dragIndex.value = index
}

async function onDrop(targetIndex: number) {
  if (dragIndex.value < 0 || dragIndex.value === targetIndex) {
    onDragEnd()
    return
  }

  await moveTrack(dragIndex.value, targetIndex)
  onDragEnd()
}

// ── Edit Details ──
function openEditDialog() {
  if (!playlist.value) return
  editName.value = playlist.value.name
  editDescription.value = playlist.value.description ?? ''
  editIsPublic.value = playlist.value.is_public
  editDialogVisible.value = true
}

// ── Share ──
function openPlaylistShareStudio() {
  if (!playlist.value) return
  shareDialogVisible.value = false
  openShareStudio({
    coverUrl: playlist.value.cover_url || trackCoverUrls.value.find(Boolean) || null,
    id: playlistId,
    subtitle: tracks.value.length > 0 ? `${toPersianDigits(tracks.value.length)} آهنگ` : undefined,
    title: playlist.value.name,
    type: 'playlist',
  })
}

function openShareDialog() {
  copiedShareLink.value = false
  shareDialogVisible.value = true
}

async function resetDefaultCover() {
  if (!playlist.value) return
  try {
    await playlistsApi.updatePlaylist(playlistId, {
      cover_url: null,
      is_public: playlist.value.is_public,
      name: playlist.value.name,
    })
    playlist.value.cover_url = null
    notifyLibraryUpdated()
    toast.success('کاور به حالت پیش‌فرض (موزاییک آهنگ‌ها) بازگشت.', 'موفق')
  } catch {
    toast.error('تغییر کاور انجام نشد.', 'خطا')
  }
}

async function saveDetails() {
  const name = editName.value.trim()
  if (!playlist.value || !name || savingDetails.value) return
  savingDetails.value = true
  try {
    const description = editDescription.value.trim() || null
    const updated = await playlistsApi.updatePlaylist(playlistId, {
      description,
      is_public: editIsPublic.value,
      name,
    })
    playlist.value = {
      ...playlist.value,
      description: updated?.description ?? description,
      is_public: updated?.is_public ?? editIsPublic.value,
      name: updated?.name ?? name,
      updated_at: updated?.updated_at ?? new Date().toISOString(),
    }
    editDialogVisible.value = false
    notifyLibraryUpdated()
    toast.success('جزئیات پلی‌لیست ذخیره شد.', 'موفق')
  } catch {
    toast.error('ذخیره تغییرات انجام نشد.', 'خطا')
  } finally {
    savingDetails.value = false
  }
}

function triggerCoverUpload() {
  coverFileInput.value?.click()
}

// ── Collaborative ──
const collabHelper = useCollaborativePlaylist(
  playlistId,
  () => {
    void fetchPlaylist()
  },
  () => {
    void fetchPlaylist()
  },
  () => {
    void fetchPlaylist()
  },
  () => {
    void fetchPlaylist()
  },
)

const collabDialogVisible = ref(false)
const collabMembers = ref<PlaylistMember[]>([])
const collabActivities = ref<PlaylistActivity[]>([])
const loadingCollabMembers = ref(false)
const loadingCollabActivities = ref(false)
const invitingMember = ref(false)

// ── Add / Remove / Delete / Visibility / Suggestions ──
async function toggleVisibility() {
  if (!playlist.value || !isOwner.value || togglingVisibility.value) return
  const prev = playlist.value.is_public
  const next = !prev
  togglingVisibility.value = true
  playlist.value.is_public = next
  try {
    const updated = await playlistsApi.updatePlaylist(playlistId, {
      is_public: next,
      name: playlist.value.name,
    })
    playlist.value.is_public = updated?.is_public ?? next
    notifyLibraryUpdated()
    toast.success(
      playlist.value.is_public ? 'پلی‌لیست عمومی شد.' : 'پلی‌لیست خصوصی شد.',
      'موفق',
    )
  } catch {
    playlist.value.is_public = prev
    toast.error('تغییر وضعیت نمایش پلی‌لیست انجام نشد.', 'خطا')
  } finally {
    togglingVisibility.value = false
  }
}

async function loadSuggestions() {
  if (!canEdit.value || tracks.value.length >= 5) return
  suggestionsLoading.value = true
  try {
    const seedId = tracks.value.length > 0 ? resolveTrackId(tracks.value[0]!) : ''
    let rawItems: Array<Record<string, any>> = []
    if (seedId) {
      const similar = await recommendationsApi.getSimilar(seedId, { limit: 12 }).catch(() => null)
      rawItems = Array.isArray(similar?.items) ? (similar.items as Array<Record<string, any>>) : []
    }
    if (rawItems.length < 6) {
      const randomTracks = await tracksApi.getRandomTracks({ limit: 12 }).catch(() => null)
      if (Array.isArray(randomTracks)) {
        rawItems = [...rawItems, ...(randomTracks as Array<Record<string, any>>)]
      }
    }
    const seen = new Set<string>()
    const normalized: SuggestedTrack[] = []
    for (const item of rawItems) {
      const tid = String(item.track_id ?? item.id ?? item.track?.id ?? '').trim()
      if (!tid || seen.has(tid)) continue
      seen.add(tid)
      normalized.push({
        artist_name: item.artist_name ?? item.artistName ?? item.artists?.[0]?.name ?? null,
        audio_url: item.audio_url ?? item.audioUrl ?? null,
        cover_url: item.cover_url ?? item.coverUrl ?? null,
        duration_seconds: item.duration_seconds ?? item.durationSeconds ?? null,
        id: tid,
        title: item.title ?? item.track_title ?? 'آهنگ بدون عنوان',
      })
    }
    suggestions.value = normalized
  } catch {
    suggestions.value = []
  } finally {
    suggestionsLoading.value = false
  }
}

async function addSuggestedTrack(track: SuggestedTrack) {
  if (addingSuggestionIds.value.has(track.id)) return
  if (existingTrackIds.value.has(track.id)) return

  const nextAdding = new Set(addingSuggestionIds.value)
  nextAdding.add(track.id)
  addingSuggestionIds.value = nextAdding

  const optimisticItem: PlaylistTrackItem = {
    added_by: auth.user?.id ? String(auth.user.id) : null,
    added_by_username: auth.user?.username ?? null,
    album_title: null,
    artist_name: track.artist_name,
    audio_url: track.audio_url,
    cover_url: track.cover_url,
    duration_seconds: track.duration_seconds,
    id: track.id,
    playlist_track_id: `opt-${track.id}-${Date.now()}`,
    position: tracks.value.length + 1,
    title: track.title,
    track_id: track.id,
  }
  tracks.value = [...tracks.value, optimisticItem]

  try {
    await playlistsApi.addTrack(playlistId, { track_id: track.id })
    if (playlist.value && typeof playlist.value.version === 'number') {
      playlist.value.version += 1
    }
    toast.success(`«${track.title}» اضافه شد.`, 'موفق')
    notifyLibraryUpdated()
    void fetchPlaylist()
  } catch {
    tracks.value = tracks.value.filter((t) => t.playlist_track_id !== optimisticItem.playlist_track_id)
    toast.error('افزودن آهنگ انجام نشد.', 'خطا')
  } finally {
    const done = new Set(addingSuggestionIds.value)
    done.delete(track.id)
    addingSuggestionIds.value = done
  }
}

async function addSelectedTrack(track: SearchTrackItem) {
  const trackId = String(track.id)
  if (!trackId) return
  if (existingTrackIds.value.has(trackId)) {
    toast.info('این آهنگ قبلاً در پلی‌لیست وجود دارد.', 'اطلاعات')
    return
  }

  addingTrackId.value = trackId
  const optimisticItem: PlaylistTrackItem = {
    added_by: auth.user?.id ? String(auth.user.id) : null,
    added_by_username: auth.user?.username ?? null,
    album_title: null,
    artist_name: getSearchTrackArtist(track),
    audio_url: track.audioUrl ?? null,
    cover_url: track.coverUrl ?? null,
    duration_seconds: track.durationSeconds ?? null,
    id: trackId,
    playlist_track_id: `opt-${trackId}-${Date.now()}`,
    position: tracks.value.length + 1,
    title: track.title,
    track_id: trackId,
  }
  tracks.value = [...tracks.value, optimisticItem]

  try {
    await playlistsApi.addTrack(playlistId, { track_id: trackId })
    toast.success('آهنگ به پلی‌لیست اضافه شد.', 'موفق')
    showAddTrack.value = false
    addTrackQuery.value = ''
    addTrackResults.value = []
    await fetchPlaylist()
    notifyLibraryUpdated()
  } catch {
    tracks.value = tracks.value.filter((t) => t.playlist_track_id !== optimisticItem.playlist_track_id)
    toast.error('افزودن آهنگ انجام نشد.', 'خطا')
  } finally {
    addingTrackId.value = null
  }
}

async function confirmDeletePlaylist() {
  if (deletingPlaylist.value) return
  deletingPlaylist.value = true
  try {
    const deleted = await remove()
    if (deleted) {
      deleteDialogVisible.value = false
      notifyLibraryUpdated()
      toast.success('پلی‌لیست حذف شد.', 'موفق')
      await router.push('/library?tab=playlists')
    }
  } finally {
    deletingPlaylist.value = false
  }
}

async function handleChangeMemberRole(userId: string, role: 'EDITOR' | 'VIEWER') {
  try {
    await playlistsApi.changeMemberRole(playlistId, userId, role)
    await loadCollabMembers()
    toast.success('نقش عضو به‌روزرسانی شد.', 'موفق')
  } catch {
    toast.error('تغییر نقش انجام نشد.', 'خطا')
  }
}

async function handleInviteMember(username: string, role: 'EDITOR' | 'VIEWER') {
  invitingMember.value = true
  try {
    await playlistsApi.inviteMember(playlistId, { role, username })
    toast.success(`دعوت برای ${username} ارسال شد.`, 'موفق')
    await loadCollabActivities()
  } catch {
    toast.error('ارسال دعوت انجام نشد (نام کاربری را بررسی کنید).', 'خطا')
  } finally {
    invitingMember.value = false
  }
}

async function handleLeavePlaylist() {
  try {
    await playlistsApi.leavePlaylist(playlistId)
    collabDialogVisible.value = false
    toast.info('از پلی‌لیست مشترک خارج شدید.', 'اطلاعات')
    await router.push('/library?tab=playlists')
  } catch {
    toast.error('خروج از پلی‌لیست انجام نشد.', 'خطا')
  }
}

async function handleRemoveMember(userId: string) {
  try {
    await playlistsApi.removeMember(playlistId, userId)
    await loadCollabMembers()
    toast.success('عضو از پلی‌لیست حذف شد.', 'موفق')
  } catch {
    toast.error('حذف عضو انجام نشد.', 'خطا')
  }
}

async function handleRemoveTrack(trackId: string) {
  const prevCount = tracks.value.length
  await removeTrack(trackId)
  if (tracks.value.length < prevCount) {
    notifyLibraryUpdated()
  }
}

async function loadCollabActivities() {
  loadingCollabActivities.value = true
  try {
    const res = await playlistsApi.listActivities(playlistId, { limit: 30, offset: 0 })
    collabActivities.value = Array.isArray(res) ? res : []
  } catch {
    collabActivities.value = []
  } finally {
    loadingCollabActivities.value = false
  }
}

async function loadCollabMembers() {
  loadingCollabMembers.value = true
  try {
    const res = await playlistsApi.listMembers(playlistId)
    collabMembers.value = Array.isArray(res) ? res : []
  } catch {
    collabMembers.value = []
  } finally {
    loadingCollabMembers.value = false
  }
}

function onAddTrackSearch() {
  if (addTrackDebounce) clearTimeout(addTrackDebounce)
  const q = addTrackQuery.value.trim()
  if (!q) {
    addTrackResults.value = []
    return
  }
  addTrackDebounce = setTimeout(async () => {
    addTrackLoading.value = true
    try {
      const res = await searchApi.searchCatalog({ limit: 10, query: q, type: 'tracks' })
      addTrackResults.value = res?.tracks || []
    } catch {
      addTrackResults.value = []
    } finally {
      addTrackLoading.value = false
    }
  }, 300)
}

// ── Playback ──
function playAll() {
  if (tracks.value.length) playTrack(0)
}

function playShuffled() {
  if (!tracks.value.length) return
  const shuffled = [...tracks.value]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = shuffled[i]!
    shuffled[i] = shuffled[j]!
    shuffled[j] = current
  }
  const queue = mapToPlaybackTracks(
    shuffled.map((t) => ({ ...t, id: resolveTrackId(t) })),
  )
  void playerStore.setQueueAndPlay(queue, 0)
}

function playTrack(index: number) {
  const queue = mapToPlaybackTracks(
    tracks.value.map((t) => ({ ...t, id: resolveTrackId(t) })),
  )
  void playerStore.setQueueAndPlay(queue, index)
}

async function toggleCollaborative() {
  if (!playlist.value) return
  try {
    const newVal = !playlist.value.is_collaborative
    await playlistsApi.setCollaborative(playlistId, newVal)
    playlist.value.is_collaborative = newVal
    toast.success(
      newVal ? 'حالت همکاری فعال شد.' : 'حالت همکاری غیرفعال شد.',
      'موفق',
    )
  } catch {
    toast.error('تغییر وضعیت همکاری انجام نشد.', 'خطا')
  }
}

// ── Context menu ──
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, item: PlaylistTrackItem) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = {
    album_title: item.album_title ?? null,
    artist_name: item.artist_name ?? null,
    cover_url: item.cover_url ?? null,
    duration_seconds: item.duration_seconds ?? null,
    id: resolveTrackId(item),
    title: item.title,
  }
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))

onMounted(async () => {
  await fetchPlaylist()
  wsClient.connect()
  collabHelper.setup()
  const collabData = await playlistsApi.listCollaborators(playlistId).catch(() => null)
  if (collabData) {
    collaborators.value = Array.isArray(collabData) ? collabData : []
    isCollaborator.value = collaborators.value.some(
      (c) => String(c.user_id) === String(auth.user?.id) && c.is_creator,
    )
  }
  if (canEdit.value && tracks.value.length < 5) {
    void loadSuggestions()
  }
})

onUnmounted(() => {
  collabHelper.teardown()
  if (addTrackDebounce) clearTimeout(addTrackDebounce)
  if (copyResetTimer) clearTimeout(copyResetTimer)
})
</script>

<style scoped>
.playlist-ambient {
  background: radial-gradient(
    ellipse 65% 42% at 75% 0%,
    color-mix(in srgb, var(--accent, #10b981) 9%, transparent),
    transparent 65%
  );
}

.playlist-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, #10b981) 14%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
}

:global(.detail-dialog-mask) {
  background: rgba(5, 5, 7, 0.72) !important;
  backdrop-filter: blur(10px) !important;
}

:global(.detail-dialog) {
  background: color-mix(in srgb, var(--surface-dialog, #141720) 94%, transparent) !important;
  backdrop-filter: blur(24px) !important;
  border: 1px solid var(--border-default, rgba(255, 255, 255, 0.1)) !important;
  box-shadow: var(--shadow-dialog, 0 28px 80px rgba(0, 0, 0, 0.6)) !important;
  color: var(--text-primary, rgba(255, 255, 255, 0.94)) !important;
}

:global(.detail-dialog .detail-dialog-header),
:global(.detail-dialog .detail-dialog-footer) {
  background: transparent !important;
  border-color: var(--border-subtle, rgba(255, 255, 255, 0.06)) !important;
}

:global(.detail-dialog .detail-dialog-content) {
  background: transparent !important;
  -webkit-overflow-scrolling: touch;
}
</style>
