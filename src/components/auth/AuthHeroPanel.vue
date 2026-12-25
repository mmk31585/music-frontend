<template>
  <div
    class="bg-surface-900 text-primary relative hidden h-screen overflow-hidden p-10 lg:flex lg:flex-col lg:justify-between"
  >
    <!-- Smooth wave background -->
    <div class="wave-bg pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <svg class="absolute inset-0 block h-full w-full opacity-60" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M0 60 Q 25 80 50 60 Q 75 40 100 60 L 100 0 L 0 0 Z" fill="var(--accent)" />
        <path
          d="M0 50 Q 30 70 50 50 Q 70 30 100 50 L 100 0 L 0 0 Z"
          fill="var(--accent)"
          style="animation: wave 8s ease-in-out infinite alternate-reverse; opacity: 0.3"
        />
        <path
          d="M0 70 Q 40 50 50 70 Q 60 90 100 70 L 100 0 L 0 0 Z"
          fill="var(--accent)"
          style="animation: wave 12s ease-in-out infinite alternate-reverse; opacity: 0.15"
        />
      </svg>
    </div>

    <!-- Main content -->
    <div class="relative z-10 flex h-full flex-col justify-between p-6 lg:p-10">
      <!-- Brand -->
      <div class="flex items-center gap-3">
        <div
          class="bg-surface-2 border-border-subtle flex h-10 w-10 items-center justify-center rounded-xl border shadow-lg"
          :style="{ boxShadow: '0 8px 32px var(--accent-glow)' }"
        >
          <img
            src="/assets/brand/logo/muse-symbol.svg"
            alt="MUSE"
            class="h-6 w-6 object-contain"
          />
        </div>
        <h1 class="text-lg font-bold tracking-tight">{{ $t('app.name') }}</h1>
      </div>

      <!-- Hero text -->
      <div class="animate-fade-up mb-10">
        <h2 class="font-display max-w-md text-5xl leading-[1.1] font-extrabold tracking-tight">
          <span class="text-gradient">Feel every beat</span>
        </h2>
        <p class="text-tertiary mt-2 text-sm">هر نت یک داستان، هر آهنگ یک خاطره</p>
      </div>

      <!-- Footer -->
      <div class="text-tertiary mt-6 flex items-center gap-2 text-xs">
        <span class="bg-accent inline-block h-1 w-1 animate-pulse rounded-full" />
        <span>© 2026 MUSE — Music streaming reimagined</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.text-gradient {
  background: linear-gradient(135deg, var(--accent) 0%, var(--info) 50%, var(--accent-hover) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.wave-bg path {
  filter: blur(40px);
}

@keyframes wave {
  0% {
    transform: translateX(-100px) translateY(0);
  }
  100% {
    transform: translateX(100px) translateY(-20px);
  }
}

.animate-fade-up {
  animation: fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes aurora-pulse {
  0% {
    transform: scale(1);
    opacity: 0.4;
  }
  50% {
    transform: scale(1.15);
    opacity: 0.6;
  }
  100% {
    transform: scale(1);
    opacity: 0.4;
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-fade-up {
    animation: none !important;
    opacity: 1;
    transform: none;
  }
}
</style>
