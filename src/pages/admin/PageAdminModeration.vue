<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="گزارش‌های محتوا"
      title="نظارت و بررسی"
      description="رسیدگی به گزارش‌های کاربران، نشانه‌گذاری محتوا، مشاهده تاریخچه اقدامات و آمار نظارت."
    >
      <template #actions>
        <Button
          :loading="refreshing"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! rounded-xl! border! px-4! text-sm!"
          aria-label="بروزرسانی اطلاعات نظارت"
          @click="refreshAll"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="refreshing ? 'animate-spin motion-reduce:animate-none' : ''"
          />
          <span class="hidden sm:inline">{{ refreshing ? 'در حال بروزرسانی…' : 'بروزرسانی' }}</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <!-- Summary Stats -->
    <section
      aria-label="آمار نظارت"
      class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      <AdminStatCard
        color="blue"
        icon="pi pi-inbox"
        label="کل گزارش‌ها"
        :loading="statsLoading"
        :value="stats.total_reports"
      />
      <AdminStatCard
        color="amber"
        icon="pi pi-clock"
        label="در انتظار بررسی"
        :loading="statsLoading"
        :value="stats.pending_reports"
      />
      <AdminStatCard
        color="emerald"
        icon="pi pi-check-circle"
        label="حل‌شده امروز"
        :loading="statsLoading"
        :value="stats.resolved_today"
      />
      <AdminStatCard
        color="purple"
        icon="pi pi-flag"
        label="محتوای نشانه‌گذاری‌شده"
        :loading="statsLoading"
        :value="stats.flagged_content"
      />
    </section>

    <!-- Tabs -->
    <div
      role="tablist"
      aria-label="بخش‌های نظارت"
      class="glass-panel border-border-subtle mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border p-1.5"
    >
      <button
        v-for="tab in tabs"
        :key="tab.key"
        role="tab"
        type="button"
        :aria-selected="activeTab === tab.key"
        class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="
          activeTab === tab.key
            ? 'bg-accent-subtle text-accent border border-accent/25 font-semibold'
            : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
        "
        @click="activeTab = tab.key"
      >
        <i aria-hidden="true" :class="tab.icon" class="text-xs" />
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.badge"
          class="bg-danger-subtle text-danger rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
        >
          {{ toPersianDigits(tab.badge) }}
        </span>
      </button>
    </div>

    <!-- === TAB: QUEUE === -->
    <section v-show="activeTab === 'queue'" class="space-y-4">
      <!-- Filter & Bulk bar -->
      <div
        class="glass-panel border-border-subtle flex flex-col gap-3 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="f in typeFilters"
            :key="f.value"
            type="button"
            class="min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
            :class="
              typeFilter === f.value
                ? 'bg-accent text-accent-text border-accent font-semibold'
                : 'border-border-subtle bg-surface-1/60 text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="typeFilter = f.value"
          >
            {{ f.label }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="filteredQueue.length > 0"
            type="button"
            class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary min-h-10 rounded-xl border px-3 text-xs font-medium transition-colors motion-reduce:transition-none"
            @click="toggleSelectAll"
          >
            {{ allVisibleSelected ? 'لغو انتخاب همه' : 'انتخاب همه' }}
          </button>
          <span class="text-tertiary text-xs tabular-nums">
            {{ toPersianDigits(selectedIds.length) }} مورد انتخاب‌شده
          </span>
          <button
            v-if="selectedIds.length > 0"
            type="button"
            :disabled="bulkBusy"
            class="bg-success-subtle text-success border-success/25 hover:bg-success/20 min-h-10 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none"
            @click="bulkResolve('resolved')"
          >
            تأیید و حل‌کردن
          </button>
          <button
            v-if="selectedIds.length > 0"
            type="button"
            :disabled="bulkBusy"
            class="bg-warning-subtle text-warning border-warning/25 hover:bg-warning/20 min-h-10 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none"
            @click="bulkResolve('dismissed')"
          >
            رد گزارش‌ها
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="queueLoading" class="space-y-3">
        <div
          v-for="i in 4"
          :key="i"
          class="glass-panel border-border-subtle h-28 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <!-- Empty -->
      <AdminEmptyState
        v-else-if="filteredQueue.length === 0"
        icon="pi pi-check-circle"
        title="صف بررسی خالی است"
        :description="
          typeFilter === 'all'
            ? 'در حال حاضر هیچ گزارش در انتظار بررسی وجود ندارد.'
            : 'برای این نوع محتوا گزارش در انتظار بررسی ثبت نشده است.'
        "
      />

      <!-- Queue cards -->
      <div v-else class="space-y-3">
        <article
          v-for="report in filteredQueue"
          :key="report.id"
          class="glass-panel border-border-subtle hover:border-border-hover rounded-2xl border p-4 transition-colors motion-reduce:transition-none sm:p-5"
          :class="{ 'border-s-2 border-s-danger': isHighPriority(report) }"
        >
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div class="flex min-w-0 flex-1 items-start gap-3">
              <label class="mt-0.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  :checked="selectedIds.includes(report.id)"
                  :aria-label="`انتخاب گزارش ${shortId(report.id)}`"
                  class="accent-accent h-4.5 w-4.5 rounded"
                  @change="toggleSelect(report.id)"
                />
              </label>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="bg-danger-subtle text-danger rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  >
                    {{ reasonLabel(report.reason) }}
                  </span>
                  <span
                    class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  >
                    {{ targetLabel(report.target_type) }}
                  </span>
                  <span class="text-muted font-mono text-[11px]" dir="ltr">
                    #{{ shortId(report.target_id) }}
                  </span>
                  <span
                    v-if="isHighPriority(report)"
                    class="bg-danger/20 text-danger border-danger/30 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                  >
                    اولویت بالا
                  </span>
                </div>

                <p
                  v-if="report.description"
                  class="text-secondary mt-2 line-clamp-2 text-sm leading-relaxed"
                >
                  {{ report.description }}
                </p>

                <p class="text-tertiary mt-2 text-xs">
                  گزارش‌شده {{ timeAgo(report.created_at) }}
                  <span class="mx-1.5">·</span>
                  گزارش‌دهنده:
                  <span class="font-mono" dir="ltr">#{{ shortId(report.reporter_id) }}</span>
                </p>

                <!-- Inline resolve form -->
                <div
                  v-if="resolvingId === report.id"
                  class="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <InputText
                    v-model="resolveNote"
                    placeholder="یادداشت رسیدگی (اختیاری)…"
                    class="border-border-default! bg-surface-1/80! text-primary! placeholder:text-tertiary! min-h-11! flex-1! rounded-xl! border! px-3.5! text-xs!"
                    @keyup.esc="resolvingId = null"
                  />
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      class="bg-success-subtle text-success border-success/25 hover:bg-success/20 min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition-colors motion-reduce:transition-none"
                      @click="confirmResolve(report.id, 'resolved')"
                    >
                      حل‌شده
                    </button>
                    <button
                      type="button"
                      class="bg-warning-subtle text-warning border-warning/25 hover:bg-warning/20 min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition-colors motion-reduce:transition-none"
                      @click="confirmResolve(report.id, 'dismissed')"
                    >
                      رد گزارش
                    </button>
                    <button
                      type="button"
                      class="text-tertiary hover:text-primary min-h-11 rounded-xl px-3 text-xs font-medium"
                      @click="resolvingId = null"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex shrink-0 items-center justify-end gap-2 sm:ps-2">
              <button
                v-if="resolvingId !== report.id"
                type="button"
                title="رسیدگی به گزارش"
                :aria-label="`رسیدگی به گزارش ${shortId(report.id)}`"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-success-subtle hover:text-success hover:border-success/25 flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                @click="startResolve(report.id)"
              >
                <Check aria-hidden="true" class="h-4 w-4" />
              </button>
              <button
                type="button"
                title="نشانه‌گذاری محتوا"
                :aria-label="`نشانه‌گذاری ${targetLabel(report.target_type)}`"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-danger-subtle hover:text-danger hover:border-danger/25 flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:outline-none motion-reduce:transition-none"
                @click="openFlagDialog(report)"
              >
                <Flag aria-hidden="true" class="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- === TAB: FLAGGED === -->
    <section v-show="activeTab === 'flagged'" class="space-y-4">
      <div class="glass-panel border-border-subtle flex items-center rounded-2xl border px-4 py-2">
        <label class="text-secondary flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium">
          <input
            v-model="includeExpiredFlags"
            type="checkbox"
            class="accent-accent h-4 w-4 rounded"
            @change="fetchFlags"
          />
          نمایش نشانه‌گذاری‌های منقضی‌شده
        </label>
      </div>

      <div v-if="flagsLoading" class="space-y-3">
        <div
          v-for="i in 3"
          :key="i"
          class="glass-panel border-border-subtle h-20 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="flagItems.length === 0"
        icon="pi pi-flag"
        title="محتوای نشانه‌گذاری‌شده‌ای وجود ندارد"
        description="در حال حاضر هیچ نشانه‌گذاری فعالی روی محتواها ثبت نشده است."
      />

      <div v-else class="space-y-2.5">
        <article
          v-for="flag in flagItems"
          :key="flag.id"
          class="glass-panel border-border-subtle flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center motion-reduce:transition-none"
          :class="{ 'opacity-55': isExpired(flag) }"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="bg-danger-subtle text-danger border-danger/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            >
              <Flag aria-hidden="true" class="h-4 w-4" />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                  {{ targetLabel(flag.target_type) }}
                </span>
                <span class="text-primary text-sm font-semibold">
                  {{ flagTypeLabel(flag.flag_type) }}
                </span>
                <span class="text-muted font-mono text-[11px]" dir="ltr">
                  #{{ shortId(flag.target_id) }}
                </span>
              </div>
              <p class="text-tertiary mt-1 text-xs">
                ثبت‌شده {{ timeAgo(flag.flagged_at) }}
                <span class="mx-1.5">·</span>
                <template v-if="flag.expires_at">
                  انقضا: {{ formatDate(flag.expires_at) }}
                </template>
                <template v-else>دائمی</template>
              </p>
            </div>
          </div>

          <span
            class="self-start rounded-full px-2.5 py-1 text-[11px] font-semibold sm:self-center"
            :class="
              isExpired(flag)
                ? 'bg-surface-hover text-tertiary'
                : 'bg-danger-subtle text-danger'
            "
          >
            {{ isExpired(flag) ? 'منقضی‌شده' : 'فعال' }}
          </span>
        </article>
      </div>
    </section>

    <!-- === TAB: HISTORY === -->
    <section v-show="activeTab === 'history'" class="space-y-4">
      <div class="glass-panel border-border-subtle flex flex-wrap items-center gap-1.5 rounded-2xl border p-3">
        <button
          v-for="s in historyStatusFilters"
          :key="s.value"
          type="button"
          class="min-h-10 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
          :class="
            historyFilter === s.value
              ? 'bg-accent text-accent-text border-accent font-semibold'
              : 'border-border-subtle bg-surface-1/60 text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="selectHistoryFilter(s.value)"
        >
          {{ s.label }}
        </button>
      </div>

      <div v-if="historyLoading" class="space-y-3">
        <div
          v-for="i in 3"
          :key="i"
          class="glass-panel border-border-subtle h-20 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="historyItems.length === 0"
        icon="pi pi-history"
        title="تاریخچه‌ای ثبت نشده است"
        description="هنوز گزارشی حل یا رد نشده است."
      />

      <div v-else class="space-y-2.5">
        <article
          v-for="report in historyItems"
          :key="report.id"
          class="glass-panel border-border-subtle rounded-2xl border p-4"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              :class="
                report.status === 'resolved'
                  ? 'bg-success-subtle text-success'
                  : 'bg-warning-subtle text-warning'
              "
            >
              {{ statusLabel(report.status) }}
            </span>
            <span class="bg-danger-subtle text-danger rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
              {{ reasonLabel(report.reason) }}
            </span>
            <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
              {{ targetLabel(report.target_type) }}
            </span>
            <span class="text-muted font-mono text-[11px]" dir="ltr">
              #{{ shortId(report.target_id) }}
            </span>
          </div>

          <p v-if="report.description" class="text-secondary mt-2 line-clamp-2 text-xs leading-relaxed">
            {{ report.description }}
          </p>

          <p class="text-tertiary mt-2 text-xs">
            رسیدگی‌شده {{ timeAgo(report.resolved_at || report.created_at) }}
            <span v-if="report.resolution_note">
              <span class="mx-1.5">·</span>
              یادداشت: <span class="text-secondary">{{ report.resolution_note }}</span>
            </span>
          </p>
        </article>
      </div>
    </section>

    <!-- === TAB: ACTIONS AUDIT === -->
    <section v-show="activeTab === 'actions'" class="space-y-4">
      <div v-if="actionsLoading" class="space-y-3">
        <div
          v-for="i in 4"
          :key="i"
          class="glass-panel border-border-subtle h-18 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="actionItems.length === 0"
        icon="pi pi-list"
        title="هنوز اقدامی ثبت نشده است"
        description="لاگ اقدامات ناظران پس از رسیدگی به گزارش‌ها در این بخش نمایش داده می‌شود."
      />

      <div v-else class="space-y-2.5">
        <article
          v-for="act in actionItems"
          :key="act.id"
          class="glass-panel border-border-subtle flex flex-col justify-between gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center"
        >
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="bg-info-subtle text-info rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                {{ actionLabel(act.action) }}
              </span>
              <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                {{ targetLabel(act.target_type) }}
              </span>
              <span class="text-muted font-mono text-[11px]" dir="ltr">
                #{{ shortId(act.target_id) }}
              </span>
            </div>
            <p class="text-tertiary text-xs">
              ناظر: <span class="font-mono" dir="ltr">#{{ shortId(act.moderator_id) }}</span>
              <template v-if="act.previous_status || act.new_status">
                <span class="mx-1.5">·</span>
                {{ statusLabel(act.previous_status || 'pending') }} ←
                {{ statusLabel(act.new_status || act.action) }}
              </template>
              <template v-if="act.note">
                <span class="mx-1.5">·</span>
                <span class="text-secondary">{{ act.note }}</span>
              </template>
            </p>
          </div>
          <span class="text-tertiary shrink-0 text-xs tabular-nums">
            {{ timeAgo(act.created_at) }}
          </span>
        </article>
      </div>
    </section>

    <!-- === TAB: STATS === -->
    <section v-show="activeTab === 'stats'" class="space-y-6">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdminStatCard
          color="blue"
          icon="pi pi-users"
          label="گزارش‌دهندگان یکتا"
          :loading="statsLoading"
          :value="stats.unique_reporters"
        />
        <div class="glass-panel border-border-subtle rounded-2xl border p-5">
          <p class="text-tertiary text-xs font-medium">میانگین زمان رسیدگی</p>
          <p class="text-primary mt-2 text-3xl font-bold tabular-nums">
            {{ formatHours(stats.avg_resolution_hours) }}
          </p>
          <p class="text-tertiary mt-2 text-xs">بر اساس گزارش‌های رسیدگی‌شده</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <!-- By Reason -->
        <section
          v-if="reasonEntries.length > 0"
          class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6"
        >
          <h3 class="text-primary mb-4 text-sm font-bold">گزارش‌ها بر اساس دلیل</h3>
          <div class="space-y-3.5">
            <div
              v-for="[reason, count] in reasonEntries"
              :key="reason"
              class="flex items-center gap-3"
            >
              <span class="text-secondary w-28 shrink-0 truncate text-xs">
                {{ reasonLabel(reason) }}
              </span>
              <div class="bg-surface-hover h-3 flex-1 overflow-hidden rounded-full">
                <div
                  class="bg-danger h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                  :style="{ width: `${reasonPercent(count)}%` }"
                />
              </div>
              <span class="text-primary w-10 text-end text-xs font-semibold tabular-nums">
                {{ toPersianDigits(count) }}
              </span>
            </div>
          </div>
        </section>

        <!-- By Target Type -->
        <section
          v-if="typeEntries.length > 0"
          class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6"
        >
          <h3 class="text-primary mb-4 text-sm font-bold">گزارش‌ها بر اساس نوع محتوا</h3>
          <div class="space-y-3.5">
            <div v-for="[tt, count] in typeEntries" :key="tt" class="flex items-center gap-3">
              <span class="text-secondary w-24 shrink-0 truncate text-xs">
                {{ targetLabel(tt) }}
              </span>
              <div class="bg-surface-hover h-3 flex-1 overflow-hidden rounded-full">
                <div
                  class="bg-accent h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                  :style="{ width: `${reasonPercent(count)}%` }"
                />
              </div>
              <span class="text-primary w-10 text-end text-xs font-semibold tabular-nums">
                {{ toPersianDigits(count) }}
              </span>
            </div>
          </div>
        </section>
      </div>

      <AdminEmptyState
        v-if="!statsLoading && reasonEntries.length === 0 && typeEntries.length === 0"
        icon="pi pi-chart-bar"
        title="داده‌ای برای نمایش نمودار نیست"
        description="با ثبت گزارش‌های جدید، توزیع آماری بر اساس دلیل و نوع محتوا در این بخش نمایش داده می‌شود."
      />
    </section>

    <!-- === TAB: USER REPORTS === -->
    <section v-show="activeTab === 'user-reports'">
      <AdminUserReportsTab ref="userReportsTabRef" @update:count="userReportsCount = $event" />
    </section>

    <!-- Flag Content Dialog -->
    <Dialog
      v-model:visible="showFlagDialog"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(440px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-danger-subtle border-danger/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <Flag aria-hidden="true" class="text-danger h-4.5 w-4.5" />
          </div>
          <div class="min-w-0">
            <h3 class="text-primary text-base font-semibold">نشانه‌گذاری محتوا</h3>
            <p class="text-tertiary truncate text-xs">
              {{ flagTarget ? targetLabel(flagTarget.target_type) : '' }}
              <span class="font-mono" dir="ltr">#{{ shortId(flagTarget?.target_id || '') }}</span>
            </p>
          </div>
        </div>
      </template>

      <div class="space-y-4 py-2" dir="rtl">
        <div>
          <label for="flag-type-select" class="text-secondary mb-1.5 block text-xs font-semibold">
            نوع نشانه‌گذاری
          </label>
          <select
            id="flag-type-select"
            v-model="flagForm.flag_type"
            class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none"
          >
            <option
              v-for="opt in flagTypeOptions"
              :key="opt.value"
              :value="opt.value"
              class="bg-surface-2 text-primary"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label for="flag-duration-select" class="text-secondary mb-1.5 block text-xs font-semibold">
            مدت اعتبار
          </label>
          <select
            id="flag-duration-select"
            v-model.number="flagForm.expires_in_hours"
            class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none"
          >
            <option :value="0" class="bg-surface-2 text-primary">دائمی</option>
            <option :value="24" class="bg-surface-2 text-primary">۲۴ ساعت</option>
            <option :value="72" class="bg-surface-2 text-primary">۳ روز</option>
            <option :value="168" class="bg-surface-2 text-primary">۷ روز</option>
            <option :value="720" class="bg-surface-2 text-primary">۳۰ روز</option>
          </select>
        </div>
      </div>

      <template #footer>
        <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4" dir="rtl">
          <Button
            label="انصراف"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-4!"
            @click="showFlagDialog = false"
          />
          <Button
            label="ثبت نشانه‌گذاری"
            icon="pi pi-flag"
            :loading="flagging"
            class="bg-danger-subtle! text-danger! border-danger/25! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4! font-semibold!"
            @click="confirmFlag"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { Check, Flag, RefreshCw } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, reactive, ref } from 'vue'

import type {
  ContentFlag,
  ContentReport,
  ModerationAction,
  ModerationStats,
} from '@/services/api/moderation/types'

import { AdminEmptyState, AdminSectionHeader, AdminStatCard, AdminUserReportsTab } from '@/components/admin'
import { useModerationApi } from '@/services/api/moderation'
import { dateUtil } from '@/utils/date'
import { formatRelativeTimeAgo, toPersianDigits } from '@/utils/persian'

const dialogPt = {
  content: { class: 'bg-transparent! pt-0! px-5! pb-4!' },
  footer: { class: 'bg-transparent! border-0! px-5! pb-5! pt-0!' },
  header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const TARGET_LABELS: Record<string, string> = {
  album: 'آلبوم',
  artist: 'هنرمند',
  comment: 'نظر',
  playlist: 'پلی‌لیست',
  track: 'آهنگ',
  user: 'کاربر',
}

const REASON_LABELS: Record<string, string> = {
  copyright: 'نقض حق نشر',
  explicit: 'محتوای نامناسب بزرگسال',
  hate_speech: 'سخنان نفرت‌پراکنانه',
  inappropriate: 'محتوای نامناسب',
  misinformation: 'اطلاعات نادرست',
  other: 'سایر',
  spam: 'هرزنامه',
}

const STATUS_LABELS: Record<string, string> = {
  dismissed: 'رد‌شده',
  pending: 'در انتظار',
  resolved: 'حل‌شده',
}

const ACTION_LABELS: Record<string, string> = {
  bulk_dismissed: 'رد گروهی',
  bulk_resolved: 'حل گروهی',
  dismissed: 'رد گزارش',
  resolved: 'حل گزارش',
}

const flagTypeOptions = [
  { label: 'محتوای نامناسب', value: 'inappropriate' },
  { label: 'نقض حق نشر', value: 'copyright' },
  { label: 'هرزنامه', value: 'spam' },
  { label: 'اطلاعات نادرست', value: 'misinformation' },
  { label: 'سخنان نفرت‌پراکنانه', value: 'hate_speech' },
  { label: 'محتوای صریح / بزرگسال', value: 'explicit' },
]

const typeFilters = [
  { label: 'همه نوع‌ها', value: 'all' },
  { label: 'آهنگ', value: 'track' },
  { label: 'آلبوم', value: 'album' },
  { label: 'هنرمند', value: 'artist' },
  { label: 'پلی‌لیست', value: 'playlist' },
  { label: 'نظر', value: 'comment' },
  { label: 'کاربر', value: 'user' },
]

const historyStatusFilters = [
  { label: 'همه', value: 'all' },
  { label: 'حل‌شده', value: 'resolved' },
  { label: 'رد‌شده', value: 'dismissed' },
]

const moderationApi = useModerationApi()
const toast = useToast()

const activeTab = ref<'actions' | 'flagged' | 'history' | 'queue' | 'stats' | 'user-reports'>('queue')
const userReportsTabRef = ref<InstanceType<typeof AdminUserReportsTab> | null>(null)
const userReportsCount = ref(0)
const refreshing = ref(false)
const bulkBusy = ref(false)
const flagging = ref(false)

// Queue state
const queueItems = ref<ContentReport[]>([])
const queueLoading = ref(true)
const typeFilter = ref('all')
const selectedIds = ref<string[]>([])
const resolvingId = ref<null | string>(null)
const resolveNote = ref('')

// Flag dialog state
const showFlagDialog = ref(false)
const flagTarget = ref<ContentReport | null>(null)
const flagForm = reactive({ expires_in_hours: 0, flag_type: 'inappropriate' })

// Flags state
const flagItems = ref<ContentFlag[]>([])
const flagsLoading = ref(true)
const includeExpiredFlags = ref(false)

// History state
const historyItems = ref<ContentReport[]>([])
const historyLoading = ref(true)
const historyFilter = ref('resolved')

// Actions audit state
const actionItems = ref<ModerationAction[]>([])
const actionsLoading = ref(true)

// Stats state
const statsLoading = ref(true)
const stats = reactive<ModerationStats>({
  avg_resolution_hours: 0,
  by_reason: {},
  by_target_type: {},
  flagged_content: 0,
  pending_reports: 0,
  resolved_today: 0,
  total_reports: 0,
  unique_reporters: 0,
})

const tabs = computed(() => [
  {
    badge: queueItems.value.length || undefined,
    icon: 'pi pi-inbox',
    key: 'queue' as const,
    label: 'صف بررسی',
  },
  {
    badge: userReportsCount.value || undefined,
    icon: 'pi pi-comments',
    key: 'user-reports' as const,
    label: 'گزارش‌های کاربران',
  },
  {
    badge: flagItems.value.length || undefined,
    icon: 'pi pi-flag',
    key: 'flagged' as const,
    label: 'نشانه‌گذاری‌شده',
  },
  { icon: 'pi pi-history', key: 'history' as const, label: 'تاریخچه' },
  { icon: 'pi pi-list', key: 'actions' as const, label: 'لاگ اقدامات' },
  { icon: 'pi pi-chart-bar', key: 'stats' as const, label: 'آمار' },
])

const filteredQueue = computed(() => {
  if (typeFilter.value === 'all') return queueItems.value
  return queueItems.value.filter((r) => r.target_type === typeFilter.value)
})

const allVisibleSelected = computed(
  () =>
    filteredQueue.value.length > 0 &&
    filteredQueue.value.every((r) => selectedIds.value.includes(r.id)),
)

const reasonEntries = computed(() =>
  Object.entries(stats.by_reason ?? {}).sort((a, b) => Number(b[1]) - Number(a[1])),
)

const typeEntries = computed(() =>
  Object.entries(stats.by_target_type ?? {}).sort((a, b) => Number(b[1]) - Number(a[1])),
)

function actionLabel(action: string): string {
  return ACTION_LABELS[action] || action
}

async function bulkResolve(action: 'dismissed' | 'resolved') {
  if (selectedIds.value.length === 0) return
  bulkBusy.value = true
  const ids = [...selectedIds.value]
  try {
    await moderationApi.bulkAction(ids, action)
    queueItems.value = queueItems.value.filter((r) => !ids.includes(r.id))
    selectedIds.value = []
    toast.add({
      life: 3000,
      severity: 'success',
      summary: `${toPersianDigits(ids.length)} گزارش ${action === 'resolved' ? 'حل شد' : 'رد شد'}`,
    })
    await Promise.all([fetchHistory(), fetchActions(), fetchStats()])
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'انجام عملیات گروهی ناموفق بود' })
  } finally {
    bulkBusy.value = false
  }
}

async function confirmFlag() {
  if (!flagTarget.value) return
  flagging.value = true
  try {
    await moderationApi.flagContent({
      expires_in_hours: flagForm.expires_in_hours > 0 ? flagForm.expires_in_hours : undefined,
      flag_type: flagForm.flag_type,
      target_id: flagTarget.value.target_id,
      target_type: flagTarget.value.target_type,
    })
    showFlagDialog.value = false
    toast.add({ life: 3000, severity: 'success', summary: 'محتوا با موفقیت نشانه‌گذاری شد' })
    await Promise.all([fetchFlags(), fetchStats()])
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ثبت نشانه‌گذاری ناموفق بود' })
  } finally {
    flagging.value = false
  }
}

async function confirmResolve(id: string, status: 'dismissed' | 'resolved') {
  try {
    await moderationApi.resolveReport(id, status, resolveNote.value.trim() || undefined)
    queueItems.value = queueItems.value.filter((r) => r.id !== id)
    selectedIds.value = selectedIds.value.filter((s) => s !== id)
    resolvingId.value = null
    resolveNote.value = ''
    toast.add({
      life: 3000,
      severity: 'success',
      summary: status === 'resolved' ? 'گزارش حل شد' : 'گزارش رد شد',
    })
    await Promise.all([fetchHistory(), fetchActions(), fetchStats()])
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ثبت نتیجه رسیدگی ناموفق بود' })
  }
}

async function fetchActions() {
  actionsLoading.value = true
  try {
    const data = await moderationApi.getActions({ limit: 50 })
    actionItems.value = Array.isArray(data?.items) ? data.items : []
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت لاگ اقدامات' })
  } finally {
    actionsLoading.value = false
  }
}

async function fetchFlags() {
  flagsLoading.value = true
  try {
    const data = await moderationApi.getFlags({ expired: includeExpiredFlags.value, limit: 50 })
    flagItems.value = Array.isArray(data?.items) ? data.items : []
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت نشانه‌گذاری‌ها' })
  } finally {
    flagsLoading.value = false
  }
}

async function fetchHistory() {
  historyLoading.value = true
  try {
    if (historyFilter.value === 'all') {
      const [resolved, dismissed] = await Promise.all([
        moderationApi.getReportsByStatus('resolved', { limit: 25 }),
        moderationApi.getReportsByStatus('dismissed', { limit: 25 }),
      ])
      historyItems.value = [
        ...(Array.isArray(resolved?.items) ? resolved.items : []),
        ...(Array.isArray(dismissed?.items) ? dismissed.items : []),
      ].sort(
        (a, b) =>
          new Date(b.resolved_at || b.created_at).getTime() -
          new Date(a.resolved_at || a.created_at).getTime(),
      )
    } else {
      const data = await moderationApi.getReportsByStatus(historyFilter.value, { limit: 50 })
      historyItems.value = Array.isArray(data?.items) ? data.items : []
    }
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت تاریخچه نظارت' })
  } finally {
    historyLoading.value = false
  }
}

async function fetchQueue() {
  queueLoading.value = true
  try {
    const data = await moderationApi.getPendingReports({ limit: 50 })
    queueItems.value = Array.isArray(data?.items) ? data.items : []
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت صف بررسی' })
  } finally {
    queueLoading.value = false
  }
}

async function fetchStats() {
  statsLoading.value = true
  try {
    const data = await moderationApi.getStats()
    if (data?.stats) Object.assign(stats, data.stats)
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت آمار نظارت' })
  } finally {
    statsLoading.value = false
  }
}

function flagTypeLabel(flagType: string): string {
  return REASON_LABELS[flagType] || flagType
}

function formatDate(dateStr: string): string {
  return dateUtil.toPersianDate(dateStr)
}

function formatHours(h: number): string {
  if (!h || h <= 0) return '—'
  if (h < 1) return `${toPersianDigits(Math.round(h * 60))} دقیقه`
  return `${toPersianDigits(h.toFixed(1))} ساعت`
}

function isExpired(flag: ContentFlag): boolean {
  if (!flag.expires_at) return false
  return new Date(flag.expires_at) < new Date()
}

function isHighPriority(r: ContentReport): boolean {
  return ['copyright', 'explicit', 'hate_speech'].includes(r.reason)
}

function openFlagDialog(report: ContentReport) {
  flagTarget.value = report
  flagForm.flag_type = 'inappropriate'
  flagForm.expires_in_hours = 0
  showFlagDialog.value = true
}

function reasonLabel(reason: string): string {
  return REASON_LABELS[reason] || reason
}

function reasonPercent(count: number): number {
  const total = stats.total_reports || 1
  return Math.min(100, Math.max(2, (count / total) * 100))
}

async function refreshAll() {
  refreshing.value = true
  await Promise.all([
    fetchQueue(),
    fetchFlags(),
    fetchHistory(),
    fetchActions(),
    fetchStats(),
    userReportsTabRef.value?.refresh?.(),
  ])
  refreshing.value = false
}

function selectHistoryFilter(val: string) {
  historyFilter.value = val
  fetchHistory()
}

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id
}

function startResolve(id: string) {
  resolvingId.value = id
  resolveNote.value = ''
}

function statusLabel(status: string): string {
  return STATUS_LABELS[status] || status
}

function targetLabel(target: string): string {
  return TARGET_LABELS[target] || target
}

function timeAgo(dateStr: string): string {
  return formatRelativeTimeAgo(dateStr)
}

function toggleSelect(id: string) {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) selectedIds.value.splice(idx, 1)
  else selectedIds.value.push(id)
}

function toggleSelectAll() {
  if (allVisibleSelected.value) {
    const visibleIds = new Set(filteredQueue.value.map((r) => r.id))
    selectedIds.value = selectedIds.value.filter((id) => !visibleIds.has(id))
  } else {
    const merged = new Set([...selectedIds.value, ...filteredQueue.value.map((r) => r.id)])
    selectedIds.value = [...merged]
  }
}

onMounted(refreshAll)
</script>
