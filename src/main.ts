import { createPinia } from 'pinia'

import './assets/css/main.css'

import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import { createApp } from 'vue'

import { useTheme } from '@/composables/useTheme'
import i18n from '@/locales'
import { useAccessibilityStore } from '@/stores/accessibility'
import { getPrimeLocale, useLocaleStore } from '@/stores/locale'
import { AppPreset } from '@/utils'

import App from './App.vue'
import LayoutEmpty from './components/layouts/LayoutEmpty.vue'
import LayoutMusicApp from './layouts/LayoutMusicApp.vue'
import router from './router'

// Preload core local fonts only (regular + bold) to minimize mobile startup contention
const fontUrls = [
  new URL('@/assets/fonts/iranyekanwebregular.woff2', import.meta.url).href,
  new URL('@/assets/fonts/iranyekanwebbold.woff2', import.meta.url).href,
]
for (const href of fontUrls) {
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'font'
  link.type = 'font/woff2'
  link.href = href
  link.crossOrigin = 'anonymous'
  document.head.appendChild(link)
}

const app = createApp(App)
const pinia = createPinia()

// Dev-only: unregister stale service workers to eliminate console noise and dev server conflicts
if (import.meta.env.DEV) {
  window.addEventListener('load', () => {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister())
        console.log('[Muse Dev] Unregistered stale service worker to clear console noise')
      })
    }
  })
}

// Optional Google Analytics 4 (env-gated: zero requests/cookies when VITE_GA_MEASUREMENT_ID is unset)
const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim()
if (gaId && typeof window !== 'undefined' && /^G-[A-Z0-9]+$/i.test(gaId)) {
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`
  document.head.appendChild(script)
  const w = window as unknown as {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
  w.dataLayer = w.dataLayer || []
  w.gtag = (...args: unknown[]) => {
    w.dataLayer!.push(args)
  }
  w.gtag('js', new Date())
  w.gtag('config', gaId, { send_page_view: false })
  router.afterEach((to) => {
    w.gtag?.('event', 'page_view', {
      page_path: to.fullPath,
      page_title: document.title,
    })
  })
}

// Expose Pinia globally so the PiP controller (which mounts a separate
// Vue app into the Document Picture-in-Picture window) can share the
// same reactive store instances.
;(window as any).__PINIA__ = pinia

app.use(pinia)
app.use(i18n)

void (async () => {
  // ── Initialize theme, accessibility, and locale from saved preference ──
  useTheme()
  useAccessibilityStore()
  const localeStore = useLocaleStore()
  const initialLocale = localeStore.locale

  app
    .use(router)
    .use(PrimeVue, {
      ripple: true,
      theme: {
        locale: getPrimeLocale(initialLocale),
        options: {
          cssLayer: {
            name: 'primevue',
            order: 'theme, base, primevue',
          },
          darkModeSelector: '.app-dark',
        },
        preset: AppPreset,
        rtl: initialLocale === 'fa',
      },
    })
    .use(ToastService)

  // ── React to locale changes ────────────────────────────────────────
  // Update PrimeVue locale when the user switches languages.
  window.addEventListener('locale-change', ((e: CustomEvent) => {
    const { locale } = e.detail
    const primevue = app.config.globalProperties.$primevue
    if (primevue) {
      ;(primevue.config as Record<string, unknown>).locale = getPrimeLocale(locale)
      ;(primevue.config as Record<string, unknown>).rtl = locale === 'fa'
    }
  }) as EventListener)

  app.component('layout-empty', LayoutEmpty)
  app.component('layout-app', LayoutMusicApp)
  app.mount('#app')
})()
