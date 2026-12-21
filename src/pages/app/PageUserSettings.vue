<template>
  <div dir="rtl" class="settings-page relative mx-auto min-h-full w-full pb-6">
    <!-- Subtle Ambient Glow -->
    <div class="settings-ambient pointer-events-none fixed inset-0" aria-hidden="true" />

    <div class="relative z-10 mx-auto max-w-4xl px-3.5 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div v-if="loading" class="space-y-6">
        <SkeletonLoader variant="lines" :lines="1" class="w-48" />
        <SkeletonLoader variant="lines" :lines="8" />
      </div>

      <template v-else>
        <!-- Header Card -->
        <header class="settings-hero relative mb-5 overflow-hidden rounded-2xl p-4 sm:mb-6 sm:rounded-3xl sm:p-8">
          <div class="settings-hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div class="relative z-10">
            <p class="hero-eyebrow text-xs font-bold">مدیریت حساب</p>
            <h1 class="hero-title mt-1.5 font-black">تنظیمات حساب کاربری</h1>
            <p class="hero-subtitle mt-2 text-sm">
              اطلاعات پروفایل، امنیت ورود، دستگاه‌های متصل و ترجیحات پخش خود را مدیریت کنید.
            </p>
          </div>
        </header>

        <!-- Frosted Tab Bar -->
        <div
          class="settings-tabs no-scrollbar mb-5 flex snap-x snap-proximity gap-1.5 overflow-x-auto rounded-2xl p-1.5 sm:mb-6"
          role="tablist"
          aria-label="بخش‌های تنظیمات"
        >
          <button
            v-for="tab in tabs"
            :key="tab.key"
            :id="`settings-tab-${tab.key}`"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.key"
            :aria-controls="`settings-panel-${tab.key}`"
            class="settings-tab flex min-h-[44px] flex-1 shrink-0 snap-start items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap sm:px-4 sm:text-sm"
            :class="activeTab === tab.key ? 'settings-tab--active' : 'settings-tab--idle'"
            @click="activeTab = tab.key"
          >
            <component :is="tab.icon" aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>{{ tab.label }}</span>
          </button>
        </div>

        <!-- ── Profile Tab ── -->
        <section
          v-show="activeTab === 'profile'"
          id="settings-panel-profile"
          role="tabpanel"
          aria-labelledby="settings-tab-profile"
          class="settings-card space-y-6 rounded-2xl p-4 sm:rounded-3xl sm:p-8"
        >
          <div class="flex flex-wrap items-center gap-5">
            <div class="relative shrink-0">
              <div
                class="avatar-preview flex h-20 w-20 items-center justify-center overflow-hidden rounded-full text-2xl font-black"
              >
                <img
                  v-if="displayAvatar"
                  :src="displayAvatar"
                  alt="پیش‌نمایش تصویر پروفایل"
                  class="h-full w-full object-cover"
                />
                <span v-else>{{ initials }}</span>
              </div>
              <button
                type="button"
                aria-label="تغییر تصویر پروفایل"
                class="avatar-edit-btn absolute -end-1 -bottom-1 flex h-10 w-10 items-center justify-center rounded-full before:absolute before:-inset-0.5 before:content-[''] sm:h-8 sm:w-8 sm:before:hidden"
                @click="triggerAvatarUpload"
              >
                <Pencil aria-hidden="true" class="h-3.5 w-3.5" />
              </button>
              <input
                ref="avatarInput"
                type="file"
                accept="image/*"
                aria-label="انتخاب تصویر پروفایل"
                class="hidden"
                @change="handleAvatar"
              />
            </div>

            <div class="min-w-0">
              <h2 class="section-title truncate text-xl font-bold">
                <bdi>{{ form.displayName || form.username || 'کاربر میوز' }}</bdi>
              </h2>
              <p class="section-muted text-sm" dir="ltr" style="text-align: start">
                @{{ form.username || 'username' }}
              </p>
            </div>
          </div>

          <form class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5" @submit.prevent="saveProfile">
            <div>
              <label for="settings-display-name" class="field-label mb-2 block text-xs font-semibold">
                نام نمایشی
              </label>
              <input
                id="settings-display-name"
                v-model="form.displayName"
                type="text"
                class="settings-input min-h-[44px] w-full rounded-xl px-4 py-2.5 text-base sm:min-h-0 sm:text-sm"
                placeholder="نامی که دیگران می‌بینند"
              />
            </div>

            <div>
              <label for="settings-username" class="field-label mb-2 block text-xs font-semibold">
                نام کاربری
              </label>
              <input
                id="settings-username"
                v-model="form.username"
                type="text"
                dir="ltr"
                class="settings-input min-h-[44px] w-full rounded-xl px-4 py-2.5 text-start text-base sm:min-h-0 sm:text-sm"
                placeholder="username"
              />
            </div>

            <div class="sm:col-span-2">
              <label for="settings-bio" class="field-label mb-2 block text-xs font-semibold">
                درباره من
              </label>
              <textarea
                id="settings-bio"
                v-model="form.bio"
                rows="3"
                class="settings-input w-full resize-none rounded-xl px-4 py-2.5 text-base leading-relaxed sm:text-sm"
                placeholder="چند خط درباره سلیقه موسیقی یا خودت بنویس..."
              />
            </div>

            <div>
              <label for="settings-location" class="field-label mb-2 block text-xs font-semibold">
                موقعیت مکانی
              </label>
              <input
                id="settings-location"
                v-model="form.location"
                type="text"
                class="settings-input min-h-[44px] w-full rounded-xl px-4 py-2.5 text-base sm:min-h-0 sm:text-sm"
                placeholder="تهران، ایران"
              />
            </div>

            <div>
              <label for="settings-website" class="field-label mb-2 block text-xs font-semibold">
                وب‌سایت
              </label>
              <input
                id="settings-website"
                v-model="form.website"
                type="url"
                dir="ltr"
                class="settings-input min-h-[44px] w-full rounded-xl px-4 py-2.5 text-start text-base sm:min-h-0 sm:text-sm"
                placeholder="https://example.com"
              />
            </div>

            <div class="flex flex-wrap items-center gap-3 pt-2 sm:col-span-2">
              <button
                type="submit"
                :disabled="saving"
                class="accent-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-50 sm:min-h-0 sm:w-auto"
              >
                <LoaderCircle
                  v-if="saving"
                  aria-hidden="true"
                  class="h-4 w-4 motion-safe:animate-spin"
                />
                <span>{{ saving ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</span>
              </button>
              <p
                v-if="saveMessage"
                class="text-sm font-medium"
                :class="saveError ? 'status-error' : 'status-success'"
                :role="saveError ? 'alert' : undefined"
                aria-live="polite"
              >
                {{ saveMessage }}
              </p>
            </div>
          </form>
        </section>

        <!-- ── Account & Security Tab ── -->
        <section
          v-show="activeTab === 'account'"
          id="settings-panel-account"
          role="tabpanel"
          aria-labelledby="settings-tab-account"
          class="space-y-5"
        >
          <!-- Phone / Email Identity Card -->
          <div class="settings-card rounded-2xl p-4 sm:rounded-3xl sm:p-8">
            <div class="flex items-start gap-3">
              <div class="card-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <ShieldCheck aria-hidden="true" class="h-5 w-5" />
              </div>
              <div class="min-w-0 flex-1 space-y-4">
                <div>
                  <h3 class="section-title text-base font-bold">هویت و ورود امن (OTP)</h3>
                  <p class="section-muted mt-1 text-sm leading-relaxed">
                    حساب شما با کد یک‌بارمصرف پیامکی محافظت می‌شود و نیازی به رمز عبور ثابت ندارد.
                  </p>
                </div>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div class="info-tile flex items-center justify-between gap-3 rounded-2xl p-4">
                    <div class="min-w-0">
                      <p class="section-muted text-xs font-medium">شماره موبایل</p>
                      <p class="section-title mt-1 text-sm font-semibold tabular-nums" dir="ltr" style="text-align: start">
                        {{ auth.user?.phone || 'ثبت نشده' }}
                      </p>
                    </div>
                    <button
                      type="button"
                      class="ghost-btn inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                      @click="phoneChangeOpen = true"
                    >
                      <Pencil aria-hidden="true" class="h-3 w-3" />
                      <span>تغییر شماره</span>
                    </button>
                  </div>

                  <div v-if="auth.user?.email" class="info-tile rounded-2xl p-4">
                    <p class="section-muted text-xs font-medium">ایمیل</p>
                    <p class="section-title mt-1 truncate text-sm font-semibold" dir="ltr" style="text-align: start">
                      {{ auth.user.email }}
                    </p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
                  <button
                    type="button"
                    class="ghost-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold sm:min-h-0"
                    @click="activeTab = 'sessions'"
                  >
                    <Smartphone aria-hidden="true" class="h-3.5 w-3.5" />
                    مدیریت دستگاه‌های متصل
                  </button>
                  <RouterLink
                    :to="{ name: 'privacy' }"
                    class="ghost-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold sm:min-h-0"
                  >
                    حریم خصوصی و قوانین
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>

          <!-- Support & Reports Card -->
          <div class="settings-card rounded-2xl p-4 sm:rounded-3xl sm:p-8">
            <div class="flex items-start gap-3">
              <div class="card-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <MessageSquarePlus aria-hidden="true" class="h-5 w-5" />
              </div>
              <div class="min-w-0 flex-1 space-y-4">
                <div>
                  <h3 class="section-title text-base font-bold">پشتیبانی و گزارش‌ها</h3>
                  <p class="section-muted mt-1 text-sm leading-relaxed">
                    مشکلی در پخش یا اطلاعات آثار دیده‌اید یا پیشنهادی دارید؟ می‌توانید بازخورد ثبت
                    کنید و وضعیت گزارش‌های قبلی خود را پیگیری نمایید.
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <RouterLink
                    :to="{ name: 'reports' }"
                    class="ghost-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold sm:min-h-0"
                  >
                    <FileText aria-hidden="true" class="h-3.5 w-3.5" />
                    مشاهده گزارش‌های من
                  </RouterLink>
                  <button
                    type="button"
                    class="accent-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold sm:min-h-0"
                    @click="openFeedbackDialog"
                  >
                    <MessageSquarePlus aria-hidden="true" class="h-3.5 w-3.5" />
                    ثبت بازخورد
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Danger Zone -->
          <div class="danger-card rounded-2xl p-4 sm:rounded-3xl sm:p-8">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 class="status-error text-base font-bold">حذف حساب کاربری</h3>
                <p class="section-muted mt-1.5 text-sm leading-relaxed">
                  با ثبت درخواست حذف حساب، دسترسی شما پس از دوره انتظار به صورت دائمی بسته شده و
                  تمام داده‌های مرتبط حذف خواهند شد. این عملیات غیرقابل بازگشت است.
                </p>
              </div>
              <span
                v-if="hasPendingDeletion"
                class="bg-warning-subtle text-warning border-warning/25 shrink-0 rounded-full border px-3 py-1 text-xs font-bold"
              >
                در انتظار بررسی / اجرا
              </span>
            </div>

            <div
              v-if="deletionLoading"
              class="bg-surface-hover mt-5 h-12 animate-pulse rounded-xl motion-reduce:animate-none"
            />

            <template v-else-if="hasPendingDeletion && deletionRequest">
              <div class="border-warning/25 bg-warning-subtle/50 mt-5 space-y-2 rounded-2xl border p-4 text-xs">
                <p class="text-primary font-semibold">
                  یک درخواست حذف حساب فعال برای شما ثبت شده است.
                </p>
                <p v-if="deletionRequest.createdAt" class="text-secondary tabular-nums">
                  تاریخ ثبت: {{ formatJalaliDate(deletionRequest.createdAt) }}
                </p>
                <p v-if="deletionRequest.scheduledFor" class="text-secondary tabular-nums">
                  تاریخ حذف برنامه‌ریزی‌شده: {{ formatJalaliDate(deletionRequest.scheduledFor) }}
                </p>
                <p v-if="deletionRequest.reason" class="text-secondary">
                  علت: <bdi>{{ deletionRequest.reason }}</bdi>
                </p>
              </div>

              <button
                type="button"
                :disabled="deletionBusy"
                class="ghost-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-50 sm:min-h-0 sm:w-auto"
                @click="handleCancelDeletion"
              >
                <LoaderCircle v-if="deletionBusy" aria-hidden="true" class="h-4 w-4 animate-spin" />
                <span>{{ deletionBusy ? 'در حال لغو...' : 'لغو درخواست حذف' }}</span>
              </button>
            </template>

            <template v-else>
              <button
                type="button"
                class="danger-btn mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-full px-6 py-2.5 text-sm font-bold sm:min-h-0 sm:w-auto"
                @click="openDeleteDialog"
              >
                درخواست حذف حساب
              </button>
            </template>
          </div>

          <PhoneChangeDialog
            v-model:visible="phoneChangeOpen"
            :current-phone="auth.user?.phone"
            @changed="onPhoneChanged"
          />

          <Dialog
            v-model:visible="deleteDialogOpen"
            modal
            :closable="!deletionBusy"
            :draggable="false"
            :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
            :pt="dangerDialogPt"
          >
            <template #header>
              <div dir="rtl" class="flex items-center gap-3">
                <div class="bg-danger-subtle text-danger border-danger/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <AlertTriangle aria-hidden="true" class="h-5 w-5" />
                </div>
                <h3 class="text-primary text-base font-bold">تأیید درخواست حذف حساب</h3>
              </div>
            </template>

            <div dir="rtl" class="space-y-4 py-1">
              <p class="text-secondary text-sm leading-relaxed">
                آیا مطمئن هستید؟ با تأیید این درخواست، فرایند حذف دائم حساب کاربری، پلی‌لیست‌ها و
                اطلاعات شما آغاز می‌شود. تا پیش از پایان دوره انتظار می‌توانید از همین بخش درخواست
                را لغو کنید.
              </p>

              <div>
                <label for="deletion-reason" class="text-secondary mb-1.5 block text-xs font-semibold">
                  علت حذف حساب (اختیاری)
                </label>
                <textarea
                  id="deletion-reason"
                  v-model="deletionReason"
                  rows="3"
                  placeholder="اگر مایل هستید، دلیل خود را بنویسید تا به بهبود میوز کمک کنید..."
                  class="settings-input w-full resize-none rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
                />
              </div>

              <label class="text-secondary flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                <input
                  v-model="deletionConfirmed"
                  type="checkbox"
                  class="accent-danger mt-0.5 h-4 w-4 shrink-0"
                />
                <span>متوجه هستم که حذف حساب کاربری پس از نهایی‌شدن غیرقابل بازگشت است.</span>
              </label>

              <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4">
                <button
                  type="button"
                  :disabled="deletionBusy"
                  class="ghost-btn min-h-11 rounded-full px-5 text-xs font-semibold disabled:opacity-50"
                  @click="deleteDialogOpen = false"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  :disabled="!deletionConfirmed || deletionBusy"
                  class="bg-danger hover:bg-danger-hover inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold text-white transition disabled:opacity-40"
                  @click="submitDeletionRequest"
                >
                  <LoaderCircle v-if="deletionBusy" aria-hidden="true" class="h-4 w-4 animate-spin" />
                  <span>{{ deletionBusy ? 'در حال ثبت...' : 'ثبت درخواست حذف' }}</span>
                </button>
              </div>
            </div>
          </Dialog>
        </section>

        <!-- ── Connected Devices Tab ── -->
        <section
          v-show="activeTab === 'sessions'"
          id="settings-panel-sessions"
          role="tabpanel"
          aria-labelledby="settings-tab-sessions"
        >
          <ConnectedDevices />
        </section>

        <!-- ── Preferences Tab ── -->
        <section
          v-show="activeTab === 'preferences'"
          id="settings-panel-preferences"
          role="tabpanel"
          aria-labelledby="settings-tab-preferences"
          class="space-y-5"
        >
          <div class="settings-card rounded-2xl p-4 sm:rounded-3xl sm:p-8">
            <h3 class="section-title mb-5 text-base font-bold">نمایش و پخش</h3>
            <div class="space-y-5">
              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">چیدمان فارسی (راست‌به‌چپ)</p>
                  <p class="section-muted mt-0.5 text-xs">
                    فعال‌سازی جهت راست‌به‌چپ و زبان فارسی در رابط کاربری
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.rtl"
                  aria-label="چیدمان فارسی راست‌به‌چپ"
                  class="toggle-switch shrink-0"
                  :class="preferences.rtl ? 'toggle-switch--on' : ''"
                  @click="toggleRtl"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">اسکرول خودکار متن آهنگ</p>
                  <p class="section-muted mt-0.5 text-xs">
                    جابه‌جایی خودکار خطوط ترانه همگام با پخش
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.lyricsAutoscroll"
                  aria-label="اسکرول خودکار متن آهنگ"
                  class="toggle-switch shrink-0"
                  :class="preferences.lyricsAutoscroll ? 'toggle-switch--on' : ''"
                  @click="preferences.lyricsAutoscroll = !preferences.lyricsAutoscroll"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">محتوای صریح</p>
                  <p class="section-muted mt-0.5 text-xs">
                    اجازه پخش آهنگ‌های دارای برچسب محتوای صریح
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.explicitContent"
                  aria-label="محتوای صریح"
                  class="toggle-switch shrink-0"
                  :class="preferences.explicitContent ? 'toggle-switch--on' : ''"
                  @click="preferences.explicitContent = !preferences.explicitContent"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>
            </div>
          </div>

          <TastePreferencesPanel />

          <div class="settings-card rounded-2xl p-4 sm:rounded-3xl sm:p-8">
            <h3 class="section-title mb-5 text-base font-bold">اعلان‌ها</h3>
            <div class="space-y-5">
              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">آثار جدید</p>
                  <p class="section-muted mt-0.5 text-xs">
                    اطلاع‌رسانی هنگام انتشار آهنگ جدید از هنرمندان دنبال‌شده
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.notifyReleases"
                  aria-label="اعلان آثار جدید"
                  class="toggle-switch shrink-0"
                  :class="preferences.notifyReleases ? 'toggle-switch--on' : ''"
                  @click="preferences.notifyReleases = !preferences.notifyReleases"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">فعالیت‌های اجتماعی</p>
                  <p class="section-muted mt-0.5 text-xs">
                    اطلاع‌رسانی درباره دنبال کردن، اشتراک‌گذاری و پسندیدن
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.notifySocial"
                  aria-label="اعلان فعالیت‌های اجتماعی"
                  class="toggle-switch shrink-0"
                  :class="preferences.notifySocial ? 'toggle-switch--on' : ''"
                  @click="preferences.notifySocial = !preferences.notifySocial"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">پیشنهادهای شخصی‌سازی‌شده</p>
                  <p class="section-muted mt-0.5 text-xs">
                    پیشنهاد آهنگ‌ها و پلی‌لیست‌های تازه متناسب با سلیقه شنیداری شما
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.notifyDiscovery"
                  aria-label="اعلان پیشنهادهای شخصی‌سازی‌شده"
                  class="toggle-switch shrink-0"
                  :class="preferences.notifyDiscovery ? 'toggle-switch--on' : ''"
                  @click="preferences.notifyDiscovery = !preferences.notifyDiscovery"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">اخبار و کمپین‌های میوز</p>
                  <p class="section-muted mt-0.5 text-xs">
                    معرفی قابلیت‌های جدید و رویدادهای موسیقی (اختیاری)
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.notifyMarketing"
                  aria-label="اعلان اخبار و کمپین‌ها"
                  class="toggle-switch shrink-0"
                  :class="preferences.notifyMarketing ? 'toggle-switch--on' : ''"
                  @click="preferences.notifyMarketing = !preferences.notifyMarketing"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>

              <div class="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
                <div class="min-w-0">
                  <p class="section-title text-sm font-semibold">ساعات سکوت (۲۳:۰۰ تا ۰۸:۰۰)</p>
                  <p class="section-muted mt-0.5 text-xs">
                    توقف اعلان‌های غیرضروری در ساعات استراحت شبانه
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="preferences.quietHoursEnabled"
                  aria-label="ساعات سکوت"
                  class="toggle-switch shrink-0"
                  :class="preferences.quietHoursEnabled ? 'toggle-switch--on' : ''"
                  @click="preferences.quietHoursEnabled = !preferences.quietHoursEnabled"
                >
                  <span class="toggle-thumb" />
                </button>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              :disabled="prefSaving"
              class="accent-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-50 sm:min-h-0 sm:w-auto"
              @click="savePreferences"
            >
              <LoaderCircle
                v-if="prefSaving"
                aria-hidden="true"
                class="h-4 w-4 motion-safe:animate-spin"
              />
              <span>{{ prefSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات' }}</span>
            </button>
            <p
              v-if="prefMessage"
              class="text-sm font-medium"
              :class="prefError ? 'status-error' : 'status-success'"
              :role="prefError ? 'alert' : undefined"
              aria-live="polite"
            >
              {{ prefMessage }}
            </p>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AlertTriangle,
  FileText,
  LoaderCircle,
  MessageSquarePlus,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  User,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { ConnectedDevices, PhoneChangeDialog, TastePreferencesPanel } from '@/components/account'
import { SkeletonLoader } from '@/components/common'
import { useAppToast } from '@/composables/useAppToast'
import { useReportDialog } from '@/composables/useReportDialog'
import { useRequest } from '@/composables/useRequest'
import { type DeletionRequest, useAuthApi } from '@/services/api/auth'
import { safeLocalStorage } from '@/services/storage'
import { useUserAuthStore } from '@/stores'
import { useLocaleStore } from '@/stores/locale'
import { formatJalaliDate } from '@/utils/persian'

type SettingsTabKey = 'account' | 'preferences' | 'profile' | 'sessions'

const auth = useUserAuthStore()
const authApi = useAuthApi()
const toast = useAppToast()
const reportDialog = useReportDialog()
const localeStore = useLocaleStore()
const { locale: i18nLocale } = useI18n()

const phoneChangeOpen = ref(false)
const deletionLoading = ref(false)
const deletionBusy = ref(false)
const deletionRequest = ref<DeletionRequest | null>(null)
const deleteDialogOpen = ref(false)
const deletionReason = ref('')
const deletionConfirmed = ref(false)

const dangerDialogPt = {
  content: { class: 'bg-transparent! px-5! pb-5! pt-3!' },
  header: { class: 'bg-transparent! border-b! border-border-subtle! px-5! py-4!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-3xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const hasPendingDeletion = computed(() => {
  const status = deletionRequest.value?.status?.toUpperCase()
  return Boolean(deletionRequest.value && status !== 'CANCELLED' && status !== 'COMPLETED')
})

const activeTab = ref<SettingsTabKey>('profile')
const tabs = [
  { icon: User, key: 'profile' as const, label: 'پروفایل' },
  { icon: ShieldCheck, key: 'account' as const, label: 'حساب و امنیت' },
  { icon: Smartphone, key: 'sessions' as const, label: 'دستگاه‌های متصل' },
  { icon: SlidersHorizontal, key: 'preferences' as const, label: 'ظاهر و پخش' },
]

const saving = ref(false)
const saveMessage = ref('')
const saveError = ref(false)
const prefSaving = ref(false)
const prefMessage = ref('')
const prefError = ref(false)
const avatarInput = ref<HTMLInputElement | null>(null)
const previewAvatar = ref('')
const loading = ref(true)

const form = reactive({
  bio: '',
  displayName: '',
  location: '',
  username: '',
  website: '',
})

const preferences = reactive({
  explicitContent: true,
  lyricsAutoscroll: true,
  notifyDiscovery: true,
  notifyMarketing: false,
  notifyReleases: true,
  notifySocial: true,
  quietHoursEnabled: true,
  rtl: localeStore.locale === 'fa',
})

const displayAvatar = computed(() => {
  if (previewAvatar.value) return previewAvatar.value
  return auth.user?.avatarUrl || ''
})

const initials = computed(() => {
  const name = auth.user?.displayName || auth.user?.username || auth.user?.name || '؟'
  const words = name.split(/\s+/).filter(Boolean)
  return words.length >= 2
    ? `${words[0]![0]!}${words[words.length - 1]![0]!}`.toUpperCase()
    : name.slice(0, 2).toUpperCase()
})

function parsePreferencesJson(raw?: null | string): Record<string, unknown> {
  if (!raw || typeof raw !== 'string') return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return {}
  } catch {
    return {}
  }
}

function syncFormFromUser() {
  const user = auth.user
  if (!user) return
  form.displayName = user.displayName || ''
  form.username = user.username || ''
  form.bio = user.bio || ''
  form.location = user.location || ''
  form.website = user.website || ''
}

function syncPreferencesFromUser() {
  const parsed = parsePreferencesJson(auth.user?.preferences)
  if (typeof parsed.explicitContent === 'boolean') {
    preferences.explicitContent = parsed.explicitContent
  }
  if (typeof parsed.lyricsAutoscroll === 'boolean') {
    preferences.lyricsAutoscroll = parsed.lyricsAutoscroll
  }
  if (typeof parsed.notifyReleases === 'boolean') {
    preferences.notifyReleases = parsed.notifyReleases
  }
  if (typeof parsed.notifySocial === 'boolean') {
    preferences.notifySocial = parsed.notifySocial
  }
  if (typeof parsed.notifyDiscovery === 'boolean') {
    preferences.notifyDiscovery = parsed.notifyDiscovery
  }
  if (typeof parsed.notifyMarketing === 'boolean') {
    preferences.notifyMarketing = parsed.notifyMarketing
  }
  if (typeof parsed.quietHoursEnabled === 'boolean') {
    preferences.quietHoursEnabled = parsed.quietHoursEnabled
  }
  preferences.rtl = typeof parsed.rtl === 'boolean' ? parsed.rtl : localeStore.locale === 'fa'
}

watch(
  () => auth.user,
  () => {
    syncFormFromUser()
    syncPreferencesFromUser()
  },
)

onMounted(() => {
  syncFormFromUser()
  syncPreferencesFromUser()
  loading.value = false
  void fetchDeletionRequest()
})

onBeforeUnmount(() => {
  if (previewAvatar.value) {
    URL.revokeObjectURL(previewAvatar.value)
  }
})

async function fetchDeletionRequest() {
  deletionLoading.value = true
  try {
    deletionRequest.value = await authApi.getDeletionRequest()
  } catch {
    deletionRequest.value = null
  } finally {
    deletionLoading.value = false
  }
}

function openDeleteDialog() {
  deletionReason.value = ''
  deletionConfirmed.value = false
  deleteDialogOpen.value = true
}

async function submitDeletionRequest() {
  if (!deletionConfirmed.value || deletionBusy.value) return
  deletionBusy.value = true
  try {
    deletionRequest.value = await authApi.createDeletionRequest({
      reason: deletionReason.value.trim() || undefined,
    })
    deleteDialogOpen.value = false
    toast.warn('درخواست حذف حساب کاربری شما ثبت شد.', 'ثبت درخواست')
  } catch (err) {
    toast.apiError(err, 'ثبت درخواست حذف حساب انجام نشد.')
  } finally {
    deletionBusy.value = false
  }
}

async function handleCancelDeletion() {
  if (deletionBusy.value) return
  deletionBusy.value = true
  try {
    await authApi.cancelDeletionRequest()
    deletionRequest.value = null
    toast.success('درخواست حذف حساب با موفقیت لغو شد.', 'لغو شد')
  } catch (err) {
    toast.apiError(err, 'لغو درخواست حذف انجام نشد.')
  } finally {
    deletionBusy.value = false
  }
}

function openFeedbackDialog() {
  reportDialog.openFeedback({ area: 'ACCOUNT' })
}

async function onPhoneChanged() {
  await auth.me().catch(() => null)
}

function handleAvatar(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (previewAvatar.value) {
    URL.revokeObjectURL(previewAvatar.value)
  }
  previewAvatar.value = URL.createObjectURL(file)
  toast.info('پیش‌نمایش نمایش داده شد؛ ذخیره تصویر پروفایل به‌زودی فعال می‌شود.', 'به‌زودی')
}

async function savePreferences() {
  prefSaving.value = true
  prefMessage.value = ''
  prefError.value = false
  try {
    const existingPrefs = parsePreferencesJson(auth.user?.preferences)
    const mergedPrefs = JSON.stringify({ ...existingPrefs, ...preferences })
    await useRequest('/users/me/profile', {
      data: { preferences: mergedPrefs },
      method: 'PUT',
    })
    const prevUser = auth.user
    const refreshed = await auth.me().catch(() => null)
    const baseUser = refreshed ?? prevUser
    if (baseUser) {
      const nextUser = {
        ...baseUser,
        preferences: refreshed?.preferences ?? mergedPrefs,
      }
      auth.user = nextUser
      safeLocalStorage.setItem('user_auth', nextUser)
    }
    prefMessage.value = 'تنظیمات با موفقیت ذخیره شد.'
    toast.success('تنظیمات با موفقیت ذخیره شد.', 'موفق')
    setTimeout(() => {
      prefMessage.value = ''
    }, 3000)
  } catch {
    prefError.value = true
    prefMessage.value = 'ذخیره تنظیمات انجام نشد. دوباره تلاش کنید.'
  } finally {
    prefSaving.value = false
  }
}

async function saveProfile() {
  saving.value = true
  saveMessage.value = ''
  saveError.value = false
  try {
    await useRequest('/users/me/profile', {
      data: {
        bio: form.bio || undefined,
        displayName: form.displayName || undefined,
        location: form.location || undefined,
        username: form.username || undefined,
        website: form.website || undefined,
      },
      method: 'PUT',
    })
    await auth.me()
    saveMessage.value = 'تغییرات پروفایل ذخیره شد.'
    toast.success('پروفایل با موفقیت به‌روزرسانی شد.', 'موفق')
    setTimeout(() => {
      saveMessage.value = ''
    }, 3000)
  } catch (e) {
    saveError.value = true
    saveMessage.value =
      e instanceof Error ? e.message : 'به‌روزرسانی پروفایل انجام نشد. دوباره تلاش کنید.'
  } finally {
    saving.value = false
  }
}

function toggleRtl() {
  const nextRtl = !preferences.rtl
  preferences.rtl = nextRtl
  const nextLocale = nextRtl ? 'fa' : 'en'
  localeStore.locale = nextLocale
  i18nLocale.value = nextLocale
  document.documentElement.lang = nextLocale
  document.documentElement.dir = nextRtl ? 'rtl' : 'ltr'
  try {
    localStorage.setItem('muse-locale', nextLocale)
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('locale-change', { detail: { locale: nextLocale } }))
}

function triggerAvatarUpload() {
  avatarInput.value?.click()
}
</script>

<style scoped>
.settings-page {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.settings-ambient {
  background: radial-gradient(
    ellipse 65% 45% at 75% 0%,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 10%, transparent),
    transparent 65%
  );
}

.settings-hero {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.settings-hero-glow {
  background: radial-gradient(
    circle at 85% 20%,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent),
    transparent 52%
  );
}

.hero-eyebrow {
  color: var(--accent, var(--c-primary, #10b981));
}

.hero-title {
  font-size: clamp(1.65rem, 3.8vw, 2.5rem);
  line-height: 1.25;
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.hero-subtitle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.62));
}

.settings-tabs {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 24px rgba(0, 0, 0, 0.2));
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.settings-tabs::-webkit-scrollbar {
  display: none;
}

.settings-tab {
  border: 1px solid transparent;
  transition:
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.settings-tab--active {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 34%, transparent);
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.settings-tab--idle {
  color: var(--text-secondary, rgba(255, 255, 255, 0.56));
}

.settings-tab--idle:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.93)));
}

.settings-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 20px 56px rgb(0 0 0 / 26%));
}

.section-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.section-muted {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
}

.field-label {
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
}

.avatar-preview {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
  border: 2px solid var(--border-default, rgba(255, 255, 255, 0.1));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.avatar-edit-btn {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  border: 2px solid var(--surface-1, #0e0f14);
  transition:
    background-color 160ms ease,
    transform 120ms ease;
}

.avatar-edit-btn:hover {
  background: var(--accent-hover, #34d399);
}

.avatar-edit-btn:active {
  transform: scale(0.94);
}

.settings-input {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 82%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
  outline: none;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.settings-input::placeholder {
  color: var(--text-muted, rgba(255, 255, 255, 0.34));
}

.settings-input:focus {
  background: var(--surface-2, #14151c);
  border-color: var(--accent, var(--c-primary, #10b981));
  box-shadow: 0 0 0 2px var(--accent-subtle, rgba(16, 185, 129, 0.16));
}

.card-icon {
  background: var(--accent-subtle, color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent));
  color: var(--accent, var(--c-primary, #10b981));
}

.info-tile {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 72%, transparent);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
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

.ghost-btn {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 80%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.09)));
  color: var(--text-primary, rgba(255, 255, 255, 0.9));
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.ghost-btn:hover {
  background: var(--surface-3, #1a1c24);
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
}

.danger-card {
  background: color-mix(in srgb, var(--danger, #ef4444) 6%, var(--surface-1, #0e0f14));
  backdrop-filter: blur(18px);
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 24%, transparent);
}

.danger-btn {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 36%, transparent);
  color: var(--danger-hover, #f87171);
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.danger-btn:hover {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.14));
  border-color: color-mix(in srgb, var(--danger, #ef4444) 52%, transparent);
}

.status-success {
  color: var(--success, #10b981);
}

.status-error {
  color: var(--danger-hover, #f87171);
}

/* Accessible RTL-aware pill toggle switch */
.toggle-switch {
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

.toggle-switch::before {
  content: '';
  position: absolute;
  inset: -10px -4px;
}

.toggle-switch--on {
  background: var(--accent, var(--c-primary, #10b981));
  border-color: transparent;
}

.toggle-thumb {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  transform: translateX(0);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

[dir='rtl'] .toggle-switch--on .toggle-thumb {
  transform: translateX(-20px);
}

[dir='ltr'] .toggle-switch--on .toggle-thumb {
  transform: translateX(20px);
}

.settings-tab:focus-visible,
.avatar-edit-btn:focus-visible,
.accent-btn:focus-visible,
.ghost-btn:focus-visible,
.danger-btn:focus-visible,
.toggle-switch:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .settings-tab,
  .avatar-edit-btn,
  .settings-input,
  .accent-btn,
  .ghost-btn,
  .danger-btn,
  .toggle-switch,
  .toggle-thumb {
    transition: none;
  }
  .accent-btn:active:not(:disabled),
  .avatar-edit-btn:active {
    transform: none;
  }
}
</style>
