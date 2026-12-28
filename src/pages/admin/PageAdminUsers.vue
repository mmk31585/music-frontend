<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="مدیریت حساب‌ها"
      title="کاربران"
      description="مشاهده، جستجو و مدیریت حساب کاربران، نقش‌های دسترسی و وضعیت فعالیت در پلتفرم."
    >
      <template #actions>
        <span
          class="bg-info-subtle text-info border-info/20 inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tabular-nums"
        >
          <Users aria-hidden="true" class="h-3.5 w-3.5" />
          {{ toPersianDigits(total) }} کاربر
        </span>
        <Button
          :loading="loading"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! rounded-xl! border! px-4! text-sm!"
          aria-label="بروزرسانی فهرست کاربران"
          @click="fetchUsers()"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="loading ? 'animate-spin motion-reduce:animate-none' : ''"
          />
          <span class="hidden sm:inline">بروزرسانی</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <!-- Summary Stats -->
    <section
      aria-label="آمار کاربران"
      class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      <AdminStatCard
        color="blue"
        icon="pi pi-users"
        label="کل کاربران"
        :loading="loading"
        :value="total"
        hint="مطابق فیلترهای فعلی"
      />
      <AdminStatCard
        color="emerald"
        icon="pi pi-check-circle"
        label="فعال (این صفحه)"
        :loading="loading"
        :value="pageStats.active"
        :hint="`از ${toPersianDigits(users.length)} کاربر نمایش‌داده‌شده`"
      />
      <AdminStatCard
        color="amber"
        icon="pi pi-ban"
        label="غیرفعال (این صفحه)"
        :loading="loading"
        :value="pageStats.inactive"
        hint="نیازمند بررسی یا بازیابی"
      />
      <AdminStatCard
        color="purple"
        icon="pi pi-verified"
        label="تأیید‌شده (این صفحه)"
        :loading="loading"
        :value="pageStats.verified"
        hint="ایمیل تأیید‌شده"
      />
    </section>

    <!-- Filters Toolbar -->
    <div class="glass-panel border-border-subtle mb-6 space-y-4 rounded-2xl border p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="relative w-full lg:max-w-sm">
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3.5 h-4 w-4 -translate-y-1/2"
          />
          <InputText
            v-model="searchQuery"
            placeholder="جستجوی نام، ایمیل، موبایل یا نام کاربری…"
            aria-label="جستجوی کاربران"
            class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! focus:border-accent/50! min-h-11! w-full! rounded-xl! border! ps-10! pe-4! text-sm!"
            @input="onSearchInput"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Status filter -->
          <div
            role="group"
            aria-label="فیلتر وضعیت"
            class="border-border-subtle bg-surface-1/60 flex flex-wrap items-center gap-1 rounded-xl border p-1"
          >
            <button
              v-for="opt in statusOptions"
              :key="opt.value"
              type="button"
              class="min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
              :class="
                statusFilter === opt.value
                  ? 'bg-accent-subtle text-accent border border-accent/25'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
              "
              @click="selectStatusFilter(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>

          <!-- Mobile sort selector -->
          <select
            v-model="mobileSortValue"
            aria-label="مرتب‌سازی کاربران"
            class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 rounded-xl border px-3 text-xs font-medium outline-none md:hidden"
            @change="onMobileSortChange"
          >
            <option value="created_at:desc" class="bg-surface-2 text-primary">
              جدیدترین عضویت
            </option>
            <option value="created_at:asc" class="bg-surface-2 text-primary">
              قدیمی‌ترین عضویت
            </option>
            <option value="display_name:asc" class="bg-surface-2 text-primary">
              نام نمایشی (صعودی)
            </option>
            <option value="role:asc" class="bg-surface-2 text-primary">
              نقش (صعودی)
            </option>
            <option value="is_active:desc" class="bg-surface-2 text-primary">
              وضعیت (فعال ابتدا)
            </option>
          </select>

          <button
            v-if="hasActiveFilters"
            type="button"
            class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary min-h-11 rounded-xl border px-3.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
            @click="resetFilters"
          >
            پاک‌کردن فیلترها
          </button>
        </div>
      </div>

      <!-- Role filter chips -->
      <div
        role="group"
        aria-label="فیلتر نقش"
        class="flex flex-wrap items-center gap-1.5"
      >
        <span class="text-tertiary me-1 text-xs font-medium">نقش:</span>
        <button
          v-for="opt in roleOptions"
          :key="opt.value"
          type="button"
          class="min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
          :class="
            roleFilter === opt.value
              ? 'bg-accent text-accent-text border-accent font-semibold'
              : 'border-border-subtle bg-surface-1/50 text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="selectRoleFilter(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Users List Container -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Loading skeleton -->
      <div v-if="loading" class="divide-y divide-border-subtle">
        <div v-for="i in 6" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div
            class="bg-surface-active h-10 w-10 shrink-0 animate-pulse rounded-full motion-reduce:animate-none"
          />
          <div class="min-w-0 flex-1 space-y-2">
            <div
              class="bg-surface-active h-4 w-40 max-w-full animate-pulse rounded-lg motion-reduce:animate-none"
            />
            <div
              class="bg-surface-hover h-3 w-52 max-w-full animate-pulse rounded-lg motion-reduce:animate-none"
            />
          </div>
          <div
            class="bg-surface-hover hidden h-6 w-20 animate-pulse rounded-full motion-reduce:animate-none sm:block"
          />
          <div
            class="bg-surface-hover hidden h-6 w-16 animate-pulse rounded-full motion-reduce:animate-none md:block"
          />
        </div>
      </div>

      <!-- Error state -->
      <AdminEmptyState
        v-else-if="loadError"
        icon="pi pi-exclamation-triangle"
        title="خطا در دریافت کاربران"
        description="ارتباط با سرور برای دریافت فهرست کاربران برقرار نشد. لطفاً دوباره تلاش کنید."
      >
        <template #action>
          <Button
            label="تلاش مجدد"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! font-semibold!"
            @click="fetchUsers()"
          />
        </template>
      </AdminEmptyState>

      <!-- Empty states -->
      <AdminEmptyState
        v-else-if="users.length === 0 && !hasActiveFilters"
        icon="pi pi-users"
        title="هنوز کاربری ثبت نشده است"
        description="پس از ثبت‌نام کاربران در پلتفرم، اطلاعات آن‌ها در این بخش نمایش داده می‌شود."
      />

      <AdminEmptyState
        v-else-if="users.length === 0"
        icon="pi pi-search"
        title="نتیجه‌ای یافت نشد"
        :description="filterDescription"
      >
        <template #action>
          <Button
            label="پاک‌کردن فیلترها"
            severity="secondary"
            class="border-border-default! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl! border! px-5!"
            @click="resetFilters"
          />
        </template>
      </AdminEmptyState>

      <!-- Data views -->
      <template v-else>
        <!-- Mobile Card List (< md) -->
        <div class="divide-border-subtle divide-y md:hidden">
          <article
            v-for="u in users"
            :key="u.id"
            class="hover:bg-surface-hover/50 space-y-3 p-4 transition-colors motion-reduce:transition-none"
          >
            <div class="flex items-start gap-3">
              <div
                class="bg-accent-subtle text-accent border-accent/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
              >
                {{ initials(u) }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <p class="text-primary truncate text-sm font-semibold">
                    {{ displayLabel(u) }}
                  </p>
                  <span
                    v-if="u.id === currentUserId"
                    class="bg-info-subtle text-info rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  >
                    شما
                  </span>
                </div>
                <p
                  class="text-secondary mt-0.5 truncate text-xs"
                  dir="ltr"
                  :class="'text-start'"
                >
                  {{ primaryContact(u) }}
                </p>
                <p v-if="u.username" class="text-tertiary mt-0.5 truncate font-mono text-[11px]" dir="ltr">
                  @{{ u.username }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <span
                class="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                :class="roleClass(u.role)"
              >
                {{ roleLabel(u.role) }}
              </span>
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                :class="
                  u.is_active
                    ? 'bg-success-subtle text-success'
                    : 'bg-danger-subtle text-danger'
                "
              >
                {{ u.is_active ? 'فعال' : 'غیرفعال' }}
              </span>
              <span
                v-if="u.email_verified"
                class="bg-info-subtle text-info inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
              >
                <Check aria-hidden="true" class="h-3 w-3" />
                ایمیل تأیید‌شده
              </span>
              <span class="text-tertiary ms-auto text-[11px] tabular-nums">
                {{ formatDate(u.created_at) }}
              </span>
            </div>

            <div class="flex items-center gap-2 pt-1">
              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-surface-hover hover:text-primary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                :aria-label="`مشاهده جزئیات ${displayLabel(u)}`"
                @click="viewUser(u)"
              >
                <Eye aria-hidden="true" class="h-3.5 w-3.5" />
                جزئیات
              </button>
              <button
                type="button"
                class="border-border-subtle bg-surface-1/70 text-secondary hover:bg-surface-hover hover:text-primary inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                :aria-label="`ویرایش ${displayLabel(u)}`"
                @click="openEdit(u)"
              >
                <Pencil aria-hidden="true" class="h-3.5 w-3.5" />
                ویرایش
              </button>
              <button
                type="button"
                :disabled="u.id === currentUserId"
                class="border-danger/20 bg-danger-subtle/50 text-danger hover:bg-danger-subtle inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
                :title="u.id === currentUserId ? 'امکان حذف حساب فعلی وجود ندارد' : 'حذف کاربر'"
                :aria-label="`حذف ${displayLabel(u)}`"
                @click="confirmDelete(u)"
              >
                <Trash2 aria-hidden="true" class="h-4 w-4" />
              </button>
            </div>
          </article>
        </div>

        <!-- Desktop Table (md+) -->
        <div class="hidden overflow-x-auto md:block">
          <table class="admin-table min-w-[780px]">
            <thead>
              <tr>
                <th
                  class="hover:text-primary cursor-pointer select-none"
                  @click="toggleSort('display_name')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    کاربر
                    <i
                      v-if="sortBy === 'display_name'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th
                  class="hover:text-primary cursor-pointer select-none"
                  @click="toggleSort('email')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    اطلاعات تماس
                    <i
                      v-if="sortBy === 'email'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th
                  class="hover:text-primary cursor-pointer select-none"
                  @click="toggleSort('username')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    نام کاربری
                    <i
                      v-if="sortBy === 'username'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th
                  class="hover:text-primary cursor-pointer select-none"
                  @click="toggleSort('role')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    نقش
                    <i
                      v-if="sortBy === 'role'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th
                  class="hover:text-primary cursor-pointer select-none"
                  @click="toggleSort('is_active')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    وضعیت
                    <i
                      v-if="sortBy === 'is_active'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th
                  class="hover:text-primary hidden cursor-pointer select-none lg:table-cell"
                  @click="toggleSort('created_at')"
                >
                  <span class="inline-flex items-center gap-1.5">
                    تاریخ عضویت
                    <i
                      v-if="sortBy === 'created_at'"
                      aria-hidden="true"
                      :class="sortIcon"
                      class="text-accent text-[10px]"
                    />
                  </span>
                </th>
                <th class="text-end">عملیات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td>
                  <div class="flex items-center gap-3">
                    <div
                      class="bg-accent-subtle text-accent border-accent/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                    >
                      {{ initials(u) }}
                    </div>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <p class="text-primary truncate text-sm font-medium">
                          {{ displayLabel(u) }}
                        </p>
                        <span
                          v-if="u.id === currentUserId"
                          class="bg-info-subtle text-info rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          شما
                        </span>
                      </div>
                      <div class="mt-0.5 flex items-center gap-1.5">
                        <span
                          v-if="u.email_verified"
                          class="bg-info-subtle text-info inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                        >
                          <Check aria-hidden="true" class="h-2.5 w-2.5" />
                          تأیید‌شده
                        </span>
                        <span v-else class="text-muted text-[10px]">
                          تأیید‌نشده
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="min-w-0 space-y-0.5 text-end" dir="ltr">
                    <p v-if="u.email" class="text-secondary truncate text-xs">{{ u.email }}</p>
                    <p v-if="u.phone" class="text-tertiary truncate font-mono text-xs tabular-nums">
                      {{ toPersianDigits(u.phone) }}
                    </p>
                    <p v-if="!u.email && !u.phone" class="text-muted text-xs">—</p>
                  </div>
                </td>
                <td>
                  <span v-if="u.username" class="text-secondary font-mono text-xs" dir="ltr">
                    @{{ u.username }}
                  </span>
                  <span v-else class="text-muted text-xs">—</span>
                </td>
                <td>
                  <span
                    class="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
                    :class="roleClass(u.role)"
                  >
                    {{ roleLabel(u.role) }}
                  </span>
                </td>
                <td>
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    :class="
                      u.is_active
                        ? 'bg-success-subtle text-success'
                        : 'bg-danger-subtle text-danger'
                    "
                  >
                    {{ u.is_active ? 'فعال' : 'غیرفعال' }}
                  </span>
                </td>
                <td class="hidden tabular-nums lg:table-cell">
                  {{ formatDate(u.created_at) }}
                </td>
                <td class="text-end">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      title="مشاهده جزئیات"
                      :aria-label="`مشاهده جزئیات ${displayLabel(u)}`"
                      class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                      @click="viewUser(u)"
                    >
                      <Eye aria-hidden="true" class="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="ویرایش کاربر"
                      :aria-label="`ویرایش ${displayLabel(u)}`"
                      class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
                      @click="openEdit(u)"
                    >
                      <Pencil aria-hidden="true" class="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      :disabled="u.id === currentUserId"
                      :title="u.id === currentUserId ? 'امکان حذف حساب فعلی وجود ندارد' : 'حذف کاربر'"
                      :aria-label="`حذف ${displayLabel(u)}`"
                      class="border-border-subtle text-danger/75 hover:bg-danger-subtle hover:text-danger flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 motion-reduce:transition-none"
                      @click="confirmDelete(u)"
                    >
                      <Trash2 aria-hidden="true" class="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div
          class="border-border-subtle flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row sm:px-5"
        >
          <span class="text-tertiary text-xs tabular-nums">
            صفحه {{ toPersianDigits(page) }} از {{ toPersianDigits(totalPages) }}
            <span class="mx-1">·</span>
            مجموع {{ toPersianDigits(total) }} کاربر
          </span>
          <div class="flex items-center gap-1">
            <button
              type="button"
              :disabled="page <= 1"
              aria-label="صفحه قبلی"
              class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
              @click="goToPage(page - 1)"
            >
              <ChevronRight aria-hidden="true" class="h-4 w-4" />
            </button>
            <button
              v-for="p in visiblePages"
              :key="p"
              type="button"
              :aria-current="p === page ? 'page' : undefined"
              class="flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-xs font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
              :class="
                p === page
                  ? 'bg-accent text-accent-text'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary'
              "
              @click="goToPage(p)"
            >
              {{ toPersianDigits(p) }}
            </button>
            <button
              type="button"
              :disabled="page >= totalPages"
              aria-label="صفحه بعدی"
              class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
              @click="goToPage(page + 1)"
            >
              <ChevronLeft aria-hidden="true" class="h-4 w-4" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Edit User Dialog -->
    <Dialog
      v-model:visible="showEditDialog"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(480px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-info-subtle border-info/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <User aria-hidden="true" class="text-info h-4.5 w-4.5" />
          </div>
          <div class="min-w-0">
            <h3 class="text-primary truncate text-base font-semibold">ویرایش کاربر</h3>
            <p class="text-tertiary truncate text-xs">
              {{ editTarget ? displayLabel(editTarget) : '' }}
            </p>
          </div>
        </div>
      </template>

      <div class="space-y-4 py-2" dir="rtl">
        <div
          v-if="isEditingSelf"
          class="bg-warning-subtle border-warning/25 text-warning rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
        >
          برای جلوگیری از قفل‌شدن دسترسی، تغییر نقش و وضعیت فعال‌بودن حساب کاربری خودتان غیرفعال است.
        </div>

        <div>
          <p id="edit-role-label" class="text-secondary mb-2 block text-xs font-semibold">
            نقش کاربری
          </p>
          <div role="group" aria-labelledby="edit-role-label" class="flex flex-wrap gap-2">
            <button
              v-for="r in editableRoles"
              :key="r.value"
              type="button"
              :disabled="isEditingSelf"
              class="min-h-11 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
              :class="
                editRole === r.value
                  ? 'bg-accent-subtle border-accent/40 text-accent font-semibold'
                  : 'border-border-subtle bg-surface-1/60 text-secondary hover:bg-surface-hover hover:text-primary'
              "
              @click="editRole = r.value"
            >
              {{ r.label }}
            </button>
          </div>
        </div>

        <label
          class="border-border-subtle bg-surface-1/60 flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3"
          :class="isEditingSelf ? 'cursor-not-allowed opacity-50' : ''"
        >
          <div class="min-w-0">
            <p class="text-primary text-sm font-medium">حساب فعال</p>
            <p class="text-tertiary text-xs">اجازه ورود و استفاده از پلتفرم</p>
          </div>
          <span class="relative inline-flex h-6 w-11 shrink-0 items-center">
            <input
              v-model="editActive"
              :disabled="isEditingSelf"
              type="checkbox"
              class="peer sr-only"
            />
            <span
              class="bg-surface-active peer-checked:bg-accent absolute inset-0 rounded-full transition-colors motion-reduce:transition-none"
            />
            <span
              class="bg-primary absolute inset-s-1 h-4 w-4 rounded-full transition-all peer-checked:inset-s-6 motion-reduce:transition-none"
            />
          </span>
        </label>

        <label
          class="border-border-subtle bg-surface-1/60 flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3"
        >
          <div class="min-w-0">
            <p class="text-primary text-sm font-medium">تأیید ایمیل</p>
            <p class="text-tertiary text-xs">ثبت ایمیل این کاربر به‌عنوان تأیید‌شده</p>
          </div>
          <span class="relative inline-flex h-6 w-11 shrink-0 items-center">
            <input v-model="editEmailVerified" type="checkbox" class="peer sr-only" />
            <span
              class="bg-surface-active peer-checked:bg-info absolute inset-0 rounded-full transition-colors motion-reduce:transition-none"
            />
            <span
              class="bg-primary absolute inset-s-1 h-4 w-4 rounded-full transition-all peer-checked:inset-s-6 motion-reduce:transition-none"
            />
          </span>
        </label>
      </div>

      <template #footer>
        <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4" dir="rtl">
          <Button
            label="انصراف"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-4!"
            @click="showEditDialog = false"
          />
          <Button
            label="ذخیره تغییرات"
            :loading="saving"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! font-semibold!"
            @click="saveEdit"
          />
        </div>
      </template>
    </Dialog>

    <!-- User Detail Dialog -->
    <Dialog
      v-model:visible="showDetailDialog"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-info-subtle border-info/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <Eye aria-hidden="true" class="text-info h-4.5 w-4.5" />
          </div>
          <div class="min-w-0">
            <h3 class="text-primary truncate text-base font-semibold">
              {{ userDetail ? displayLabel(userDetail) : 'جزئیات کاربر' }}
            </h3>
            <p class="text-tertiary text-xs">مشخصات، اعتبار و سطح دسترسی</p>
          </div>
        </div>
      </template>

      <div v-if="detailLoading" class="flex items-center justify-center py-12" dir="rtl">
        <Loader2
          aria-hidden="true"
          class="text-accent h-6 w-6 animate-spin motion-reduce:animate-none"
        />
      </div>

      <div v-else-if="userDetail" class="divide-border-subtle divide-y" dir="rtl">
        <div class="flex items-center gap-4 pb-4">
          <div
            class="bg-accent-subtle text-accent border-accent/25 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border text-lg font-bold"
          >
            {{ initials(userDetail) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-primary truncate text-lg font-bold">
              {{ displayLabel(userDetail) }}
            </p>
            <p v-if="userDetail.email" class="text-secondary truncate text-xs text-end" dir="ltr">
              {{ userDetail.email }}
            </p>
            <p v-if="userDetail.phone" class="text-tertiary truncate font-mono text-xs text-end" dir="ltr">
              {{ toPersianDigits(userDetail.phone) }}
            </p>
          </div>
        </div>

        <dl class="space-y-3 py-4 text-sm">
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">نام کاربری</dt>
            <dd class="text-primary font-mono text-xs" dir="ltr">
              {{ userDetail.username ? `@${userDetail.username}` : '—' }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">نقش</dt>
            <dd>
              <span
                class="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                :class="roleClass(userDetail.role)"
              >
                {{ roleLabel(userDetail.role) }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">وضعیت حساب</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  userDetail.is_active
                    ? 'bg-success-subtle text-success'
                    : 'bg-danger-subtle text-danger'
                "
              >
                {{ userDetail.is_active ? 'فعال' : 'غیرفعال' }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">وضعیت ایمیل</dt>
            <dd>
              <span
                v-if="userDetail.email_verified"
                class="bg-info-subtle text-info inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              >
                <CheckCircle aria-hidden="true" class="h-3.5 w-3.5" />
                تأیید‌شده
              </span>
              <span v-else class="text-muted text-xs">تأیید‌نشده</span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">تاریخ عضویت</dt>
            <dd class="text-secondary text-xs tabular-nums">
              {{ formatDate(userDetail.created_at) }}
            </dd>
          </div>
          <div v-if="userDetail.updated_at" class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">آخرین بروزرسانی</dt>
            <dd class="text-secondary text-xs tabular-nums">
              {{ formatDate(userDetail.updated_at) }}
            </dd>
          </div>
        </dl>

        <!-- Reputation -->
        <dl v-if="userReputation" class="space-y-3 py-4 text-sm">
          <p class="text-accent text-xs font-bold">اعتبار و اعتماد</p>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">سطح اعتماد</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="tierClass(userReputation.tier)"
              >
                {{ userReputation.tierLabel || tierLabel(userReputation.tier) }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">امتیاز اعتماد</dt>
            <dd class="text-primary font-semibold tabular-nums">
              {{ toPersianDigits(userReputation.trustScore ?? 0) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">مشارکت‌های پذیرفته‌شده</dt>
            <dd class="text-primary tabular-nums">
              {{ toPersianDigits(userReputation.acceptedContributions ?? 0) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">سهمیه بارگذاری</dt>
            <dd class="text-primary tabular-nums">
              {{ toPersianDigits(userReputation.uploadSlots ?? 0) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">انتشار خودکار</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="
                  userReputation.autoPublish
                    ? 'bg-success-subtle text-success'
                    : 'bg-surface-hover text-tertiary'
                "
              >
                {{ userReputation.autoPublish ? 'بله' : 'خیر' }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">دسترسی بازبینی</dt>
            <dd>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="
                  userReputation.canReview
                    ? 'bg-success-subtle text-success'
                    : 'bg-surface-hover text-tertiary'
                "
              >
                {{ userReputation.canReview ? 'بله' : 'خیر' }}
              </span>
            </dd>
          </div>
        </dl>

        <!-- Permissions -->
        <dl v-if="userPermissions" class="space-y-3 pt-4 text-sm">
          <p class="text-accent text-xs font-bold">دسترسی سیستمی</p>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">نقش RBAC</dt>
            <dd class="bg-surface-hover text-primary rounded-full px-2.5 py-0.5 text-xs font-medium">
              {{ roleLabel(userPermissions.roleSlug || '') }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-tertiary">تعداد مجوزها</dt>
            <dd class="text-primary tabular-nums">
              {{ toPersianDigits(userPermissions.permissions?.length ?? 0) }} مجوز فعال
            </dd>
          </div>
        </dl>
      </div>

      <p v-else class="text-tertiary py-8 text-center text-sm" dir="rtl">
        اطلاعات کاربر در دسترس نیست.
      </p>

      <template #footer>
        <div class="border-border-subtle flex justify-end border-t pt-4" dir="rtl">
          <Button
            label="بستن"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-5!"
            @click="showDetailDialog = false"
          />
        </div>
      </template>
    </Dialog>

    <!-- Delete Confirmation Dialog -->
    <AdminDeleteConfirm
      v-model="showDeleteDialog"
      title="حذف کاربر"
      :item-name="deleteTarget ? displayLabel(deleteTarget) : ''"
      :deleting="deleting"
      @confirm="deleteUser"
    />
  </div>
</template>

<script setup lang="ts">
import {
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
} from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { AdminUser } from '@/services/api/auth/types'
import type { UserAccess } from '@/services/api/permissions/types'
import type { ReputationSummary } from '@/services/api/reputation/types'

import {
  AdminDeleteConfirm,
  AdminEmptyState,
  AdminSectionHeader,
  AdminStatCard,
} from '@/components/admin'
import { useAuthApi } from '@/services/api/auth'
import { usePermissionsApi } from '@/services/api/permissions'
import { useReputationApi } from '@/services/api/reputation'
import { useUserAuthStore } from '@/stores/user-auth'
import { dateUtil } from '@/utils/date'
import { toPersianDigits } from '@/utils/persian'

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

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدیر',
  creator: 'سازنده',
  curator: 'کیوریتور',
  listener: 'شنونده',
  moderator: 'ناظر',
  user: 'شنونده',
}

const TIER_LABELS: Record<string, string> = {
  contributor: 'مشارکت‌کننده',
  elite: 'نخبه',
  legend: 'افسانه‌ای',
  newcomer: 'تازه‌وارد',
  trusted: 'معتمد',
  verified: 'تأیید‌شده',
}

const roleOptions = [
  { label: 'همه نقش‌ها', value: '' },
  { label: 'شنونده', value: 'listener' },
  { label: 'سازنده', value: 'creator' },
  { label: 'کیوریتور', value: 'curator' },
  { label: 'ناظر', value: 'moderator' },
  { label: 'مدیر', value: 'admin' },
]

const editableRoles = roleOptions.filter((r) => r.value !== '')

const statusOptions = [
  { label: 'همه', value: '' },
  { label: 'فعال', value: 'active' },
  { label: 'غیرفعال', value: 'inactive' },
]

const { adminDeleteUser, adminGetUser, adminListUsers, adminUpdateUser } = useAuthApi()
const { getUserReputation } = useReputationApi()
const { getUserAccess } = usePermissionsApi()
const authStore = useUserAuthStore()
const toast = useToast()

const currentUserId = computed(() => String(authStore.user?.id ?? ''))

const users = ref<AdminUser[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const loadError = ref(false)
const saving = ref(false)
const deleting = ref(false)
const searchQuery = ref('')
const roleFilter = ref('')
const statusFilter = ref('')
const sortBy = ref('created_at')
const sortOrder = ref<'asc' | 'desc'>('desc')
const mobileSortValue = ref('created_at:desc')
let searchTimer: null | ReturnType<typeof setTimeout> = null

const hasActiveFilters = computed(
  () => Boolean(searchQuery.value.trim() || roleFilter.value || statusFilter.value),
)

const pageStats = computed(() => {
  let active = 0
  let inactive = 0
  let verified = 0
  for (const u of users.value) {
    if (u.is_active) active++
    else inactive++
    if (u.email_verified) verified++
  }
  return { active, inactive, verified }
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

const visiblePages = computed(() => {
  const pages: number[] = []
  const tp = totalPages.value
  const cp = page.value
  let start = Math.max(1, cp - 2)
  let end = Math.min(tp, cp + 2)
  if (end - start < 4) {
    if (start === 1) end = Math.min(tp, start + 4)
    else start = Math.max(1, end - 4)
  }
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

const sortIcon = computed(() =>
  sortOrder.value === 'desc' ? 'pi pi-sort-amount-down' : 'pi pi-sort-amount-up-alt',
)

const filterDescription = computed(() => {
  const parts: string[] = []
  if (searchQuery.value.trim()) parts.push(`عبارت «${searchQuery.value.trim()}»`)
  if (roleFilter.value) parts.push(`نقش «${roleLabel(roleFilter.value)}»`)
  if (statusFilter.value === 'active') parts.push('وضعیت «فعال»')
  else if (statusFilter.value === 'inactive') parts.push('وضعیت «غیرفعال»')
  return `هیچ کاربری مطابق ${parts.join('، ') || 'شرایط انتخاب‌شده'} یافت نشد.`
})

const showEditDialog = ref(false)
const editTarget = ref<AdminUser | null>(null)
const editRole = ref('listener')
const editActive = ref(true)
const editEmailVerified = ref(false)

const isEditingSelf = computed(
  () => Boolean(editTarget.value && editTarget.value.id === currentUserId.value),
)

const showDetailDialog = ref(false)
const userDetail = ref<AdminUser | null>(null)
const userReputation = ref<null | ReputationSummary>(null)
const userPermissions = ref<null | UserAccess>(null)
const detailLoading = ref(false)

const showDeleteDialog = ref(false)
const deleteTarget = ref<AdminUser | null>(null)

function confirmDelete(u: AdminUser) {
  if (u.id === currentUserId.value) return
  deleteTarget.value = u
  showDeleteDialog.value = true
}

async function deleteUser() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminDeleteUser(deleteTarget.value.id)
    toast.add({ life: 3000, severity: 'success', summary: 'کاربر با موفقیت حذف شد' })
    showDeleteDialog.value = false
    deleteTarget.value = null
    await fetchUsers()
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message || 'حذف کاربر ناموفق بود'
    toast.add({ life: 4500, severity: 'error', summary: msg })
  } finally {
    deleting.value = false
  }
}

function displayLabel(u: AdminUser): string {
  return u.display_name || u.username || u.email || u.phone || 'کاربر بدون نام'
}

async function fetchUsers() {
  loading.value = true
  loadError.value = false
  try {
    const params: Record<string, unknown> = {
      page: page.value,
      page_size: pageSize.value,
      sort_by: sortBy.value,
      sort_order: sortOrder.value,
    }
    if (searchQuery.value.trim()) params.search = searchQuery.value.trim()
    if (roleFilter.value) params.role = roleFilter.value
    if (statusFilter.value === 'active') params.is_active = true
    else if (statusFilter.value === 'inactive') params.is_active = false
    const res = await adminListUsers(params)
    users.value = Array.isArray(res?.items) ? res.items : []
    total.value = Number(res?.total ?? 0)
    page.value = Number(res?.page ?? 1)
  } catch (err: unknown) {
    loadError.value = true
    users.value = []
    const msg = (err as { message?: string })?.message || 'خطا در دریافت فهرست کاربران'
    toast.add({ life: 4500, severity: 'error', summary: msg })
  } finally {
    loading.value = false
  }
}

function formatDate(dateStr: string): string {
  return dateUtil.toPersianDate(dateStr)
}

function goToPage(p: number) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  fetchUsers()
}

function initials(u: AdminUser): string {
  const name = u.display_name || u.username || u.email || u.phone || '؟'
  return name.trim().slice(0, 2).toUpperCase()
}

function onMobileSortChange() {
  const [col, ord] = mobileSortValue.value.split(':')
  sortBy.value = col || 'created_at'
  sortOrder.value = ord === 'asc' ? 'asc' : 'desc'
  page.value = 1
  fetchUsers()
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchUsers()
  }, 300)
}

function openEdit(u: AdminUser) {
  editTarget.value = u
  editRole.value = u.role === 'user' ? 'listener' : u.role || 'listener'
  editActive.value = u.is_active !== false
  editEmailVerified.value = u.email_verified === true
  showEditDialog.value = true
}

function primaryContact(u: AdminUser): string {
  if (u.email) return u.email
  if (u.phone) return toPersianDigits(u.phone)
  return 'بدون اطلاعات تماس'
}

function resetFilters() {
  searchQuery.value = ''
  roleFilter.value = ''
  statusFilter.value = ''
  page.value = 1
  fetchUsers()
}

function roleClass(role: string): string {
  if (role === 'admin') return 'bg-warning-subtle text-warning border-warning/25'
  if (role === 'moderator') return 'bg-info-subtle text-info border-info/25'
  if (role === 'curator') return 'bg-purple-500/12 text-purple-300 border-purple-500/25'
  if (role === 'creator') return 'bg-accent-subtle text-accent border-accent/25'
  return 'bg-surface-hover text-secondary border-border-subtle'
}

function roleLabel(role: string): string {
  return ROLE_LABELS[role] || role || 'شنونده'
}

async function saveEdit() {
  if (!editTarget.value) return
  saving.value = true
  try {
    const payload: Record<string, unknown> = {
      email_verified: editEmailVerified.value,
    }
    if (!isEditingSelf.value) {
      payload.role = editRole.value
      payload.is_active = editActive.value
    }
    await adminUpdateUser(editTarget.value.id, payload)
    toast.add({ life: 3000, severity: 'success', summary: 'اطلاعات کاربر با موفقیت ذخیره شد' })
    showEditDialog.value = false
    await fetchUsers()
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message || 'بروزرسانی اطلاعات کاربر ناموفق بود'
    toast.add({ life: 4500, severity: 'error', summary: msg })
  } finally {
    saving.value = false
  }
}

function selectRoleFilter(val: string) {
  roleFilter.value = val
  page.value = 1
  fetchUsers()
}

function selectStatusFilter(val: string) {
  statusFilter.value = val
  page.value = 1
  fetchUsers()
}

function tierClass(tier?: string): string {
  if (!tier) return 'bg-surface-hover text-secondary'
  const map: Record<string, string> = {
    contributor: 'bg-info-subtle text-info',
    elite: 'bg-warning-subtle text-warning',
    legend: 'bg-warning-subtle text-warning',
    newcomer: 'bg-surface-hover text-secondary',
    trusted: 'bg-success-subtle text-success',
    verified: 'bg-purple-500/12 text-purple-300',
  }
  return map[tier.toLowerCase()] || 'bg-surface-hover text-secondary'
}

function tierLabel(tier?: string): string {
  if (!tier) return '—'
  return TIER_LABELS[tier.toLowerCase()] || tier
}

function toggleSort(col: string) {
  if (sortBy.value === col) {
    sortOrder.value = sortOrder.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortBy.value = col
    sortOrder.value = 'desc'
  }
  mobileSortValue.value = `${sortBy.value}:${sortOrder.value}`
  fetchUsers()
}

async function viewUser(u: AdminUser) {
  showDetailDialog.value = true
  detailLoading.value = true
  userDetail.value = null
  userReputation.value = null
  userPermissions.value = null
  try {
    const [user, rep, access] = await Promise.all([
      adminGetUser(u.id),
      getUserReputation(u.id).catch(() => null),
      getUserAccess(u.id).catch(() => null),
    ])
    userDetail.value = user ?? null
    userReputation.value = rep ?? null
    userPermissions.value = access ?? null
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت جزئیات کاربر' })
  } finally {
    detailLoading.value = false
  }
}

onMounted(fetchUsers)

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
