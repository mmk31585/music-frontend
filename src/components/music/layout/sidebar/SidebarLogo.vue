<template>
  <RouterLink
    to="/"
    aria-label="صفحه اصلی MUSE"
    class="sidebar-logo group flex items-center gap-3 rounded-xl px-1.5 py-1.5 focus-visible:outline-none"
  >
    <div class="muse-brand-mark flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
      <img
        src="/assets/brand/logo/muse-symbol.svg"
        alt=""
        aria-hidden="true"
        class="h-6 w-6 object-contain"
      />
    </div>
    <div class="flex min-w-0 flex-col">
      <div class="text-primary text-[15px] leading-tight font-bold tracking-[0.22em]">MUSE</div>
      <div class="muse-subtitle mt-0.5 text-[11px] font-medium">پلتفرم موسیقی</div>
    </div>
  </RouterLink>
</template>

<style scoped>
.sidebar-logo {
  transition:
    background-color 180ms ease,
    transform 150ms ease;
}

.sidebar-logo:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.04));
}

.sidebar-logo:focus-visible {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 45%, transparent);
}

.muse-brand-mark {
  background: var(--c-primary-container, var(--accent-subtle, color-mix(in srgb, var(--accent, #10b981) 14%, transparent)));
  border: 1px solid color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 24%, transparent);
  box-shadow: 0 4px 16px -6px var(--accent-glow, rgba(16, 185, 129, 0.28));
  color: var(--c-primary, var(--accent, #10b981));
  font-size: 20px;
  line-height: 1;
  transition:
    box-shadow 200ms ease,
    transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.sidebar-logo:hover .muse-brand-mark {
  box-shadow: 0 6px 22px -6px var(--accent-glow, rgba(16, 185, 129, 0.42));
  transform: scale(1.04);
}

.muse-subtitle {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-logo,
  .muse-brand-mark {
    transition: none !important;
  }
}
</style>
