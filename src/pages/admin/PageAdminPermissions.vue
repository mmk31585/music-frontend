<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="مدیریت دسترسی (RBAC)"
      title="سطوح دسترسی"
      description="پیکربندی نقش‌ها، تخصیص مجوزها و مدیریت استثناهای دسترسی برای هر کاربر."
    >
      <template #actions>
        <Button
          :loading="loading"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! rounded-xl! border! px-4! text-sm!"
          aria-label="بروزرسانی نقش‌ها و مجوزها"
          @click="loadData"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="loading ? 'animate-spin motion-reduce:animate-none' : ''"
          />
          <span class="hidden sm:inline">بروزرسانی</span>
        </Button>
        <Button
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4! text-sm! font-semibold!"
          @click="openCreateRole"
        >
          <Plus aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>نقش جدید</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <!-- Summary Stats -->
    <section
      aria-label="آمار دسترسی‌ها"
      class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
    >
      <AdminStatCard
        color="blue"
        icon="pi pi-shield"
        label="کل نقش‌ها"
        :loading="loading"
        :value="roles.length"
      />
      <AdminStatCard
        color="emerald"
        icon="pi pi-key"
        label="کل مجوزها"
        :loading="loading"
        :value="allPermissions.length"
      />
      <AdminStatCard
        color="amber"
        icon="pi pi-lock"
        label="نقش‌های سیستمی"
        :loading="loading"
        :value="systemRolesCount"
      />
    </section>

    <!-- Tabs -->
    <div
      role="tablist"
      aria-label="بخش‌های مدیریت دسترسی"
      class="glass-panel border-border-subtle mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border p-1.5"
    >
      <button
        role="tab"
        type="button"
        :aria-selected="activeSection === 'roles'"
        class="inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="
          activeSection === 'roles'
            ? 'bg-accent-subtle text-accent border border-accent/25 font-semibold'
            : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
        "
        @click="activeSection = 'roles'"
      >
        <Shield aria-hidden="true" class="h-4 w-4" />
        <span>نقش‌ها و مجوزها</span>
      </button>
      <button
        role="tab"
        type="button"
        :aria-selected="activeSection === 'users'"
        class="inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="
          activeSection === 'users'
            ? 'bg-accent-subtle text-accent border border-accent/25 font-semibold'
            : 'text-secondary hover:bg-surface-hover hover:text-primary border border-transparent'
        "
        @click="activeSection = 'users'"
      >
        <UserCog aria-hidden="true" class="h-4 w-4" />
        <span>استثناهای کاربران</span>
      </button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading && activeSection === 'roles'" class="space-y-4">
      <div
        v-for="i in 3"
        :key="i"
        class="glass-panel border-border-subtle h-32 animate-pulse rounded-2xl border motion-reduce:animate-none"
      />
    </div>

    <!-- === ROLES SECTION === -->
    <section v-show="!loading && activeSection === 'roles'" class="space-y-4">
      <AdminEmptyState
        v-if="roles.length === 0"
        icon="pi pi-shield"
        title="نقشی یافت نشد"
        description="هنوز نقشی در سیستم ثبت نشده است."
      />

      <article
        v-for="role in roles"
        :key="role.id"
        class="glass-panel border-border-subtle hover:border-border-hover rounded-2xl border p-5 transition-colors motion-reduce:transition-none sm:p-6"
      >
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-primary text-lg font-bold">{{ roleLabel(role) }}</h2>
              <span
                v-if="role.isSystemRole"
                class="bg-warning-subtle text-warning border-warning/25 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              >
                سیستمی
              </span>
              <span
                v-if="!role.isActive"
                class="bg-danger-subtle text-danger rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              >
                غیرفعال
              </span>
            </div>

            <p class="text-tertiary text-xs">
              شناسه:
              <span class="text-secondary font-mono" dir="ltr">{{ role.slug }}</span>
              <span class="mx-1.5">·</span>
              سطح سلسله‌مراتب:
              <span class="text-secondary font-semibold tabular-nums">
                {{ toPersianDigits(role.hierarchyLevel) }}
              </span>
              <span class="mx-1.5">·</span>
              <span class="tabular-nums">{{ toPersianDigits(role.permissions.length) }} مجوز</span>
            </p>

            <p v-if="role.description" class="text-secondary pt-1 text-xs leading-relaxed">
              {{ role.description }}
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <Button
              severity="secondary"
              class="border-border-default! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl! border! px-4! text-xs! font-medium!"
              @click="startEditRole(role)"
            >
              <Pencil aria-hidden="true" class="h-3.5 w-3.5" />
              <span>ویرایش مجوزها</span>
            </Button>
            <button
              v-if="!role.isSystemRole"
              type="button"
              title="حذف نقش"
              :aria-label="`حذف نقش ${roleLabel(role)}`"
              class="border-danger/20 bg-danger-subtle/50 text-danger hover:bg-danger-subtle flex h-11 w-11 items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:outline-none motion-reduce:transition-none"
              @click="confirmDeleteRole(role)"
            >
              <Trash2 aria-hidden="true" class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div v-if="role.permissions.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="perm in role.permissions"
            :key="perm"
            :title="permissionLabel(perm)"
            class="border-border-subtle bg-surface-1/70 text-secondary rounded-full border px-3 py-1 font-mono text-xs"
            dir="ltr"
          >
            {{ perm }}
          </span>
        </div>
        <p v-else class="text-muted text-xs italic">
          هنوز مجوزی به این نقش تخصیص داده نشده است.
        </p>
      </article>
    </section>

    <!-- === USER OVERRIDES SECTION === -->
    <section v-show="activeSection === 'users'" class="space-y-6">
      <div class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-5">
        <label for="perm-user-search" class="text-secondary mb-2 block text-xs font-semibold">
          جستجوی کاربر برای مدیریت نقش و استثناها
        </label>
        <div class="relative">
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3.5 h-4 w-4 -translate-y-1/2"
          />
          <InputText
            id="perm-user-search"
            v-model="searchQuery"
            placeholder="نام، نام کاربری، ایمیل یا شماره موبایل کاربر را وارد کنید…"
            class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! focus:border-accent/50! min-h-11! w-full! rounded-xl! border! ps-10! pe-4! text-sm!"
            @focus="showSuggestions = userSuggestions.length > 0"
            @blur="closeSuggestions"
          />

          <div
            v-if="showSuggestions && userSuggestions.length > 0"
            class="glass-elevated border-border-strong bg-surface-popover/95 absolute inset-x-0 z-20 mt-2 overflow-hidden rounded-2xl border py-1.5 shadow-2xl"
          >
            <button
              v-for="u in userSuggestions"
              :key="u.id"
              type="button"
              class="hover:bg-surface-hover flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-start text-sm transition-colors motion-reduce:transition-none"
              @mousedown.prevent="selectUser(u)"
            >
              <span
                class="bg-accent-subtle text-accent border-accent/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
              >
                {{ (u.display_name || u.username || '؟').slice(0, 1) }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate font-medium">
                  {{ u.display_name || u.username || u.email || u.phone }}
                </p>
                <p class="text-tertiary truncate text-xs">
                  <span dir="ltr">{{ u.email || u.phone || '—' }}</span>
                  <span class="mx-1.5">·</span>
                  {{ roleSlugLabel(u.role) }}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div v-if="searchLoading" class="flex items-center justify-center gap-2 py-12">
        <Loader2
          aria-hidden="true"
          class="text-accent h-5 w-5 animate-spin motion-reduce:animate-none"
        />
        <span class="text-secondary text-sm">در حال دریافت دسترسی‌های کاربر…</span>
      </div>

      <AdminEmptyState
        v-else-if="!selectedUser"
        icon="pi pi-user"
        title="کاربری انتخاب نشده است"
        description="برای مشاهده مجوزها، تخصیص نقش یا ثبت استثنای دسترسی، ابتدا یک کاربر را جستجو و انتخاب کنید."
      />

      <div
        v-else-if="userAccess"
        class="glass-panel border-border-subtle space-y-6 rounded-2xl border p-5 sm:p-6"
      >
        <!-- User Header -->
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex min-w-0 items-center gap-3.5">
            <span
              class="bg-accent-subtle text-accent border-accent/25 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-base font-bold"
            >
              {{ (selectedUser.display_name || selectedUser.username || '؟').slice(0, 1) }}
            </span>
            <div class="min-w-0">
              <h3 class="text-primary truncate text-lg font-bold">
                {{ selectedUser.display_name || selectedUser.username || 'کاربر' }}
              </h3>
              <p class="text-tertiary truncate text-xs" dir="ltr">
                {{ selectedUser.email || selectedUser.phone || '—' }}
              </p>
            </div>
          </div>

          <span
            class="self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-center"
            :class="
              selectedUser.is_active
                ? 'bg-success-subtle text-success'
                : 'bg-danger-subtle text-danger'
            "
          >
            {{ selectedUser.is_active ? 'حساب فعال' : 'حساب غیرفعال' }}
          </span>
        </div>

        <!-- Access summary grid -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="border-border-subtle bg-surface-1/60 rounded-xl border p-3.5">
            <p class="text-tertiary text-[11px]">نقش فعلی</p>
            <p class="text-primary mt-1 text-sm font-bold">
              {{ roleSlugLabel(userAccess.roleSlug) }}
            </p>
          </div>
          <div class="border-border-subtle bg-surface-1/60 rounded-xl border p-3.5">
            <p class="text-tertiary text-[11px]">سطح سلسله‌مراتب</p>
            <p class="text-primary mt-1 text-sm font-bold tabular-nums">
              {{ toPersianDigits(userAccess.roleLevel) }}
            </p>
          </div>
          <div class="border-border-subtle bg-surface-1/60 rounded-xl border p-3.5">
            <p class="text-tertiary text-[11px]">تعداد مجوزهای مؤثر</p>
            <p class="text-primary mt-1 text-sm font-bold tabular-nums">
              {{ toPersianDigits(userAccess.permissions.length) }}
            </p>
          </div>
        </div>

        <!-- Assign / Remove Role -->
        <div class="border-border-subtle space-y-2.5 border-t pt-5">
          <h4 class="text-primary text-sm font-bold">تغییر نقش RBAC</h4>
          <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              v-model="assignRoleSlug"
              aria-label="انتخاب نقش برای کاربر"
              class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 flex-1 rounded-xl border px-3.5 text-sm outline-none sm:max-w-xs"
            >
              <option value="" class="bg-surface-2 text-primary">انتخاب نقش…</option>
              <option
                v-for="r in roles"
                :key="r.slug"
                :value="r.slug"
                class="bg-surface-2 text-primary"
              >
                {{ roleLabel(r) }} ({{ r.slug }})
              </option>
            </select>
            <Button
              label="تخصیص نقش"
              :disabled="!assignRoleSlug"
              :loading="roleActionBusy"
              class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4! text-xs! font-semibold!"
              @click="doAssignUserRole"
            />
          </div>
        </div>

        <!-- Effective permissions -->
        <div class="border-border-subtle space-y-2.5 border-t pt-5">
          <h4 class="text-primary text-sm font-bold">
            مجوزهای فعال ({{ toPersianDigits(userAccess.permissions.length) }})
          </h4>
          <div v-if="userAccess.permissions.length > 0" class="flex flex-wrap gap-2">
            <span
              v-for="p in userAccess.permissions"
              :key="p"
              :title="permissionLabel(p)"
              class="border-border-subtle bg-surface-1/70 text-secondary rounded-full border px-3 py-1 font-mono text-xs"
              dir="ltr"
            >
              {{ p }}
            </span>
          </div>
          <p v-else class="text-muted text-xs italic">مجوزی برای این کاربر ثبت نشده است.</p>
        </div>

        <!-- Grant override form -->
        <div class="border-border-subtle space-y-3 border-t pt-5">
          <h4 class="text-primary text-sm font-bold">اعطای استثنای دسترسی</h4>
          <div class="grid grid-cols-1 gap-2.5 md:grid-cols-[1fr_1.2fr_auto]">
            <select
              v-model="grantForm.permSlug"
              aria-label="انتخاب مجوز"
              class="border-border-default bg-surface-1 text-primary focus:border-accent/50 min-h-11 rounded-xl border px-3.5 text-sm outline-none"
            >
              <option value="" class="bg-surface-2 text-primary">انتخاب مجوز…</option>
              <option
                v-for="p in allPermissions"
                :key="p.slug"
                :value="p.slug"
                class="bg-surface-2 text-primary"
              >
                {{ p.label || p.slug }} ({{ p.slug }})
              </option>
            </select>
            <InputText
              v-model="grantForm.reason"
              placeholder="دلیل اعطای دسترسی (حداقل ۳ کاراکتر)…"
              aria-label="دلیل اعطای مجوز"
              class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! min-h-11! rounded-xl! border! px-3.5! text-sm!"
            />
            <Button
              label="اعطای مجوز"
              :disabled="!grantForm.permSlug || grantForm.reason.trim().length < 3"
              :loading="overrideBusy"
              class="bg-success-subtle! text-success! border-success/25! hover:bg-success/20! min-h-11! rounded-xl! border! px-4! text-xs! font-semibold!"
              @click="doGrantOverride"
            />
          </div>
        </div>

        <!-- Existing overrides -->
        <div class="border-border-subtle space-y-2.5 border-t pt-5">
          <h4 class="text-primary text-sm font-bold">
            استثناهای ثبت‌شده ({{ toPersianDigits(userOverrides.length) }})
          </h4>

          <div
            v-if="userOverrides.length === 0"
            class="border-border-subtle bg-surface-1/40 text-muted rounded-xl border p-4 text-center text-xs"
          >
            هیچ استثنایی برای این کاربر ثبت نشده است.
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="o in userOverrides"
              :key="o.id"
              class="border-border-subtle bg-surface-1/60 flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 sm:flex-row sm:items-center"
            >
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-primary font-mono text-xs font-semibold" dir="ltr">
                    {{ o.permSlug }}
                  </span>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    :class="
                      o.granted
                        ? 'bg-success-subtle text-success'
                        : 'bg-danger-subtle text-danger'
                    "
                  >
                    {{ o.granted ? 'اعطا‌شده' : 'لغو‌شده' }}
                  </span>
                </div>
                <p v-if="o.reason" class="text-secondary text-xs">{{ o.reason }}</p>
                <p class="text-tertiary text-[11px] tabular-nums">
                  ثبت‌شده: {{ formatDate(o.grantedAt) }}
                  <span v-if="o.expiresAt">
                    <span class="mx-1.5">·</span>
                    انقضا: {{ formatDate(o.expiresAt) }}
                  </span>
                </p>
              </div>

              <button
                v-if="o.granted"
                type="button"
                :disabled="overrideBusy"
                class="bg-danger-subtle/60 text-danger border-danger/20 hover:bg-danger-subtle min-h-10 self-start rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 sm:self-center motion-reduce:transition-none"
                @click="revokeOverride(o.permSlug)"
              >
                لغو مجوز
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Edit Role Permissions Dialog -->
    <Dialog
      v-model:visible="showEditRoleDialog"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(680px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
      @hide="cancelEdit"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-accent-subtle border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <Shield aria-hidden="true" class="text-accent h-4.5 w-4.5" />
          </div>
          <div class="min-w-0">
            <h3 class="text-primary truncate text-base font-semibold">
              مجوزهای نقش «{{ editingRole ? roleLabel(editingRole) : '' }}»
            </h3>
            <p class="text-tertiary text-xs tabular-nums">
              {{ toPersianDigits(editingPermissions.length) }} مجوز انتخاب شده است
            </p>
          </div>
        </div>
      </template>

      <div class="max-h-[60vh] space-y-5 overflow-y-auto py-2 pe-1" dir="rtl">
        <div
          v-if="editingPermissions.length === 0"
          class="bg-warning-subtle border-warning/25 text-warning rounded-xl border px-3.5 py-2.5 text-xs"
        >
          برای ذخیره، حداقل باید یک مجوز برای این نقش انتخاب شده باشد.
        </div>

        <div v-for="cat in permissionCategories" :key="cat" class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <p class="text-secondary text-xs font-bold">{{ categoryLabel(cat) }}</p>
            <button
              type="button"
              class="text-accent hover:text-accent-hover text-[11px] font-semibold"
              @click="toggleCategoryPermissions(cat)"
            >
              {{ isCategoryAllSelected(cat) ? 'حذف همه این دسته' : 'انتخاب همه این دسته' }}
            </button>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              v-for="perm in permissionsByCategory(cat)"
              :key="perm.slug"
              type="button"
              :title="perm.description || perm.label"
              class="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
              :class="
                editingPermissions.includes(perm.slug)
                  ? 'bg-accent-subtle border-accent/40 text-accent font-semibold'
                  : 'border-border-subtle bg-surface-1/60 text-secondary hover:bg-surface-hover hover:text-primary'
              "
              dir="ltr"
              @click="togglePermission(perm.slug)"
            >
              {{ perm.slug }}
            </button>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4" dir="rtl">
          <Button
            label="انصراف"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-4!"
            @click="showEditRoleDialog = false"
          />
          <Button
            label="ذخیره مجوزها"
            :disabled="editingPermissions.length === 0"
            :loading="saving"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! font-semibold!"
            @click="saveRolePermissions"
          />
        </div>
      </template>
    </Dialog>

    <!-- Create Role Dialog -->
    <Dialog
      v-model:visible="showCreateRoleDialog"
      modal
      closable
      :draggable="false"
      :style="{ width: 'min(480px, calc(100vw - 2rem))' }"
      :pt="dialogPt"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div
            class="bg-accent-subtle border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <Plus aria-hidden="true" class="text-accent h-4.5 w-4.5" />
          </div>
          <div>
            <h3 class="text-primary text-base font-semibold">ایجاد نقش جدید</h3>
            <p class="text-tertiary text-xs">تعریف نقش سفارشی برای سطح‌بندی دسترسی</p>
          </div>
        </div>
      </template>

      <div class="space-y-4 py-2" dir="rtl">
        <div>
          <label for="new-role-label" class="text-secondary mb-1.5 block text-xs font-semibold">
            نام نمایشی نقش
          </label>
          <InputText
            id="new-role-label"
            v-model="newRoleForm.label"
            placeholder="مثلاً: ویرایشگر کاتالوگ"
            class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! border! px-3.5! text-sm!"
          />
        </div>

        <div>
          <label for="new-role-slug" class="text-secondary mb-1.5 block text-xs font-semibold">
            شناسه سیستمی (Slug انگلیسی)
          </label>
          <InputText
            id="new-role-slug"
            v-model="newRoleForm.slug"
            dir="ltr"
            placeholder="catalog_editor"
            class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! border! px-3.5! font-mono! text-sm!"
          />
        </div>

        <div>
          <label for="new-role-level" class="text-secondary mb-1.5 block text-xs font-semibold">
            سطح سلسله‌مراتب (۰ تا ۹۹۹۹)
          </label>
          <InputText
            id="new-role-level"
            v-model="newRoleForm.hierarchyLevel"
            type="number"
            min="0"
            max="9999"
            class="border-border-default! bg-surface-1/70! text-primary! min-h-11! w-full! rounded-xl! border! px-3.5! text-sm! tabular-nums!"
          />
        </div>

        <div>
          <label for="new-role-desc" class="text-secondary mb-1.5 block text-xs font-semibold">
            توضیحات (اختیاری)
          </label>
          <InputText
            id="new-role-desc"
            v-model="newRoleForm.description"
            placeholder="توضیح کوتاه درباره مسئولیت‌های این نقش"
            class="border-border-default! bg-surface-1/70! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! border! px-3.5! text-sm!"
          />
        </div>
      </div>

      <template #footer>
        <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4" dir="rtl">
          <Button
            label="انصراف"
            severity="secondary"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:text-primary! min-h-11! rounded-xl! border! px-4!"
            @click="showCreateRoleDialog = false"
          />
          <Button
            label="ایجاد نقش"
            :disabled="!canCreateRole"
            :loading="creatingRole"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! font-semibold!"
            @click="submitCreateRole"
          />
        </div>
      </template>
    </Dialog>

    <!-- Delete Role Confirm -->
    <AdminDeleteConfirm
      v-model="showDeleteRoleDialog"
      title="حذف نقش"
      :item-name="deleteRoleTarget ? roleLabel(deleteRoleTarget) : ''"
      :deleting="deletingRole"
      @confirm="executeDeleteRole"
    />
  </div>
</template>

<script setup lang="ts">
import { Loader2, Pencil, Plus, RefreshCw, Search, Shield, Trash2, UserCog } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'

import type { AdminUser } from '@/services/api/auth/types'
import type {
  Permission,
  RoleWithPermissions,
  UserAccess,
  UserPermissionOverride,
} from '@/services/api/permissions/types'

import {
  AdminDeleteConfirm,
  AdminEmptyState,
  AdminSectionHeader,
  AdminStatCard,
} from '@/components/admin'
import { useAuthApi } from '@/services/api/auth'
import { usePermissionsApi } from '@/services/api/permissions'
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

const ROLE_SLUG_LABELS: Record<string, string> = {
  admin: 'مدیر',
  creator: 'سازنده',
  curator: 'کیوریتور',
  listener: 'شنونده',
  moderator: 'ناظر',
  user: 'شنونده',
}

const CATEGORY_LABELS: Record<string, string> = {
  admin: 'مدیریت سامانه',
  analytics: 'آمار و تحلیل',
  catalog: 'کاتالوگ',
  content: 'محتوا',
  contributions: 'مشارکت‌ها',
  moderation: 'نظارت',
  permissions: 'سطوح دسترسی',
  social: 'اجتماعی',
  upload: 'بارگذاری',
  users: 'کاربران',
}

const api = usePermissionsApi()
const authApi = useAuthApi()
const toast = useToast()

const roles = ref<RoleWithPermissions[]>([])
const allPermissions = ref<Permission[]>([])
const loading = ref(true)
const activeSection = ref<'roles' | 'users'>('roles')

const systemRolesCount = computed(() => roles.value.filter((r) => r.isSystemRole).length)
const permissionCategories = computed(() => [...new Set(allPermissions.value.map((p) => p.category))])

// Role editing
const showEditRoleDialog = ref(false)
const editingRole = ref<null | RoleWithPermissions>(null)
const editingPermissions = ref<string[]>([])
const saving = ref(false)

// Create / Delete role
const showCreateRoleDialog = ref(false)
const creatingRole = ref(false)
const newRoleForm = reactive({
  description: '',
  hierarchyLevel: '20',
  label: '',
  slug: '',
})
const canCreateRole = computed(
  () => newRoleForm.label.trim().length >= 2 && newRoleForm.slug.trim().length >= 2,
)

const showDeleteRoleDialog = ref(false)
const deleteRoleTarget = ref<null | RoleWithPermissions>(null)
const deletingRole = ref(false)

// User overrides
const searchQuery = ref('')
const userSuggestions = ref<AdminUser[]>([])
const showSuggestions = ref(false)
const selectedUser = ref<AdminUser | null>(null)
const userAccess = ref<null | UserAccess>(null)
const userOverrides = ref<UserPermissionOverride[]>([])
const searchLoading = ref(false)
const overrideBusy = ref(false)
const roleActionBusy = ref(false)
const assignRoleSlug = ref('')
const grantForm = reactive({ permSlug: '', reason: '' })
let searchTimer: null | ReturnType<typeof setTimeout> = null

function cancelEdit() {
  editingRole.value = null
  editingPermissions.value = []
}

function categoryLabel(cat: string): string {
  return CATEGORY_LABELS[cat.toLowerCase()] || cat
}

function closeSuggestions() {
  setTimeout(() => {
    showSuggestions.value = false
  }, 150)
}

function confirmDeleteRole(role: RoleWithPermissions) {
  deleteRoleTarget.value = role
  showDeleteRoleDialog.value = true
}

async function doAssignUserRole() {
  if (!selectedUser.value || !assignRoleSlug.value) return
  roleActionBusy.value = true
  try {
    await api.assignUserRole(selectedUser.value.id, assignRoleSlug.value)
    toast.add({ life: 3000, severity: 'success', summary: 'نقش کاربر با موفقیت تخصیص داده شد' })
    await loadUserPerms(selectedUser.value.id)
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'تخصیص نقش ناموفق بود' })
  } finally {
    roleActionBusy.value = false
  }
}

async function doGrantOverride() {
  if (!userAccess.value || !grantForm.permSlug || grantForm.reason.trim().length < 3) return
  overrideBusy.value = true
  try {
    await api.grantPermission(userAccess.value.userId, grantForm.permSlug, grantForm.reason.trim())
    toast.add({ life: 3000, severity: 'success', summary: 'استثنای دسترسی ثبت شد' })
    grantForm.permSlug = ''
    grantForm.reason = ''
    await loadUserPerms(userAccess.value.userId)
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ثبت استثنای دسترسی ناموفق بود' })
  } finally {
    overrideBusy.value = false
  }
}

async function executeDeleteRole() {
  if (!deleteRoleTarget.value) return
  deletingRole.value = true
  try {
    await api.deleteRole(deleteRoleTarget.value.slug)
    toast.add({ life: 3000, severity: 'success', summary: 'نقش با موفقیت حذف شد' })
    showDeleteRoleDialog.value = false
    deleteRoleTarget.value = null
    await loadData()
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'حذف نقش ناموفق بود' })
  } finally {
    deletingRole.value = false
  }
}

function formatDate(dateStr: string): string {
  return dateUtil.toPersianDate(dateStr)
}

function isCategoryAllSelected(cat: string): boolean {
  const catPerms = permissionsByCategory(cat)
  return catPerms.length > 0 && catPerms.every((p) => editingPermissions.value.includes(p.slug))
}

async function loadData() {
  loading.value = true
  try {
    const [perms, roleList] = await Promise.all([api.listPermissions(), api.listRoles()])
    allPermissions.value = perms
    roles.value = roleList
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت نقش‌ها و مجوزها' })
  } finally {
    loading.value = false
  }
}

async function loadUserPerms(userId: string) {
  searchLoading.value = true
  try {
    const [access, overrides] = await Promise.all([
      api.getUserAccess(userId),
      api.getUserOverrides(userId),
    ])
    userAccess.value = access
    assignRoleSlug.value = access?.roleSlug || ''
    userOverrides.value = overrides
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'خطا در دریافت دسترسی‌های کاربر' })
  } finally {
    searchLoading.value = false
  }
}

function openCreateRole() {
  newRoleForm.slug = ''
  newRoleForm.label = ''
  newRoleForm.description = ''
  newRoleForm.hierarchyLevel = '20'
  showCreateRoleDialog.value = true
}

function permissionLabel(slug: string): string {
  const found = allPermissions.value.find((p) => p.slug === slug)
  return found?.label || slug
}

function permissionsByCategory(cat: string): Permission[] {
  return allPermissions.value.filter((p) => p.category === cat)
}

async function revokeOverride(permSlug: string) {
  if (!userAccess.value) return
  overrideBusy.value = true
  try {
    await api.revokePermission(userAccess.value.userId, permSlug)
    toast.add({ life: 3000, severity: 'success', summary: 'مجوز با موفقیت لغو شد' })
    await loadUserPerms(userAccess.value.userId)
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'لغو مجوز ناموفق بود' })
  } finally {
    overrideBusy.value = false
  }
}

function roleLabel(role: RoleWithPermissions): string {
  return role.label || roleSlugLabel(role.slug)
}

function roleSlugLabel(slug: string): string {
  return ROLE_SLUG_LABELS[slug] || slug || '—'
}

async function saveRolePermissions() {
  if (!editingRole.value || editingPermissions.value.length === 0) return
  saving.value = true
  try {
    await api.setRolePermissions(editingRole.value.slug, editingPermissions.value)
    editingRole.value.permissions = [...editingPermissions.value]
    toast.add({ life: 3000, severity: 'success', summary: 'مجوزهای نقش ذخیره شد' })
    showEditRoleDialog.value = false
    cancelEdit()
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ذخیره مجوزهای نقش ناموفق بود' })
  } finally {
    saving.value = false
  }
}

function selectUser(user: AdminUser) {
  selectedUser.value = user
  searchQuery.value = user.display_name || user.username || user.email || user.phone || ''
  showSuggestions.value = false
  loadUserPerms(user.id)
}

function startEditRole(role: RoleWithPermissions) {
  editingRole.value = role
  editingPermissions.value = [...(role.permissions ?? [])]
  showEditRoleDialog.value = true
}

async function submitCreateRole() {
  if (!canCreateRole.value) return
  creatingRole.value = true
  try {
    await api.createRole({
      description: newRoleForm.description.trim() || undefined,
      hierarchyLevel: Number(newRoleForm.hierarchyLevel) || 0,
      label: newRoleForm.label.trim(),
      slug: newRoleForm.slug.trim().toLowerCase(),
    })
    toast.add({ life: 3000, severity: 'success', summary: 'نقش جدید ایجاد شد' })
    showCreateRoleDialog.value = false
    await loadData()
  } catch {
    toast.add({ life: 4000, severity: 'error', summary: 'ایجاد نقش جدید ناموفق بود' })
  } finally {
    creatingRole.value = false
  }
}

function toggleCategoryPermissions(cat: string) {
  const catPerms = permissionsByCategory(cat).map((p) => p.slug)
  if (isCategoryAllSelected(cat)) {
    const removeSet = new Set(catPerms)
    editingPermissions.value = editingPermissions.value.filter((s) => !removeSet.has(s))
  } else {
    editingPermissions.value = [...new Set([...editingPermissions.value, ...catPerms])]
  }
}

function togglePermission(slug: string) {
  const idx = editingPermissions.value.indexOf(slug)
  if (idx >= 0) editingPermissions.value.splice(idx, 1)
  else editingPermissions.value.push(slug)
}

watch(searchQuery, (val) => {
  if (searchTimer) clearTimeout(searchTimer)
  const trimmed = val.trim()
  if (trimmed.length < 2) {
    userSuggestions.value = []
    showSuggestions.value = false
    return
  }
  searchTimer = setTimeout(async () => {
    try {
      const res = await authApi.adminListUsers({ page_size: 10, search: trimmed })
      userSuggestions.value = Array.isArray(res?.items) ? res.items : []
      showSuggestions.value = userSuggestions.value.length > 0
    } catch {
      userSuggestions.value = []
      showSuggestions.value = false
    }
  }, 250)
})

onMounted(loadData)

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
