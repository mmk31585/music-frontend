import type { RouteLocationNormalizedLoaded } from 'vue-router'

import { computed, watch } from 'vue'

const browseItems = [
  { icon: 'pi pi-home', label: 'خانه', to: '/' },
  { icon: 'pi pi-search', label: 'جستجو', to: '/search' },
  { icon: 'pi pi-star', label: 'پیشنهادها', to: '/recommendations' },
]

const libraryItems = [
  { icon: 'pi pi-bookmark', label: 'کتابخانه', to: '/library' },
  { icon: 'pi pi-list', label: 'پلی‌لیست‌ها', to: '/playlists' },
  { icon: 'pi pi-history', label: 'تاریخچه پخش', to: '/recently-played' },
]

const socialItems = [
  { icon: 'pi pi-compass', label: 'کاوش', to: '/explore' },
  { icon: 'pi pi-users', label: 'جامعه', to: '/social' },
  { icon: 'pi pi-bell', label: 'اعلان‌ها', to: '/notifications' },
]

const moreItems = [
  { icon: 'pi pi-user', label: 'پروفایل', to: '/profile' },
  { icon: 'pi pi-cog', label: 'تنظیمات', to: '/settings' },
  { icon: 'pi pi-sparkles', label: 'کشف حال‌وهوا', to: '/ai/mood-explorer' },
  { icon: 'pi pi-sync', label: 'پلی‌لیست هوشمند', to: '/ai/playlist-generator' },
  { icon: 'pi pi-credit-card', label: 'اشتراک', to: '/subscription' },
  { icon: 'pi pi-trophy', label: 'دستاوردها', to: '/gamification' },
  { icon: 'pi pi-cloud-upload', label: 'مشارکت‌ها', to: '/contributions' },
  { icon: 'pi pi-chart-bar', label: 'پنل هنرمند', to: '/creator-dashboard' },
]

const pageTitleMap: Record<string, string> = {
  '/': 'خانه',
  '/ai/mood-explorer': 'کشف حال‌وهوا',
  '/ai/playlist-generator': 'پلی‌لیست هوشمند',
  '/browse': 'مرور موسیقی',
  '/contributions': 'مشارکت‌ها',
  '/create-edit': 'ساخت و ویرایش',
  '/creator-dashboard': 'پنل هنرمند',
  '/discover': 'کشف موسیقی',
  '/explore': 'کاوش',
  '/gamification': 'دستاوردها',
  '/library': 'کتابخانه',
  '/notifications': 'اعلان‌ها',
  '/playlists': 'پلی‌لیست‌ها',
  '/privacy': 'حریم خصوصی و قوانین',
  '/profile': 'پروفایل',
  '/recently-played': 'تاریخچه پخش',
  '/recommendations': 'پیشنهادها',
  '/recommendations/best': 'برترین‌ها',
  '/recommendations/for-you': 'ویژه تو',
  '/recommendations/popular': 'پرطرفدارها',
  '/recommendations/recent': 'جدیدترین‌ها',
  '/reports': 'گزارش‌ها و بازخوردها',
  '/search': 'جستجو',
  '/settings': 'تنظیمات',
  '/social': 'جامعه',
  '/social/clubs/browse': 'باشگاه‌های موسیقی',
  '/stats': 'آمار شنیدن',
  '/subscription': 'اشتراک',
  '/upload': 'آپلود آهنگ',
  '/upload/review': 'بازبینی آپلود',
  '/user': 'پروفایل',
  '/videos': 'ویدیوها',
}

const allNavItems = [...browseItems, ...libraryItems, ...socialItems, ...moreItems]

export function usePageMeta(route: RouteLocationNormalizedLoaded) {
  const activeNavBase = computed(() => {
    const path = route.path
    if (path === '/user' || path.startsWith('/user/')) {
      return '/profile'
    }
    for (const item of allNavItems) {
      if (item.to === '/' ? path === '/' : path.startsWith(item.to)) {
        return item.to
      }
    }
    return null
  })

  const pageTitle = computed(() => {
    const path = route.path
    let bestMatch = 'میوز'
    let bestLength = 0

    for (const [prefix, title] of Object.entries(pageTitleMap)) {
      if ((prefix === '/' ? path === '/' : path.startsWith(prefix)) && prefix.length > bestLength) {
        bestMatch = title
        bestLength = prefix.length
      }
    }

    if (path.startsWith('/playlist/')) return 'پلی‌لیست'
    if (path.startsWith('/track/')) return 'آهنگ'
    if (path.startsWith('/album/')) return 'آلبوم'
    if (path.startsWith('/artist/')) return 'هنرمند'
    if (path === '/user' || path.startsWith('/user/')) return 'پروفایل'
    if (path.startsWith('/music-video/')) return 'ویدیو'
    if (path.startsWith('/social/parties/') || path.startsWith('/social/party/')) {
      return 'مهمانی شنیدن'
    }
    if (path.startsWith('/social/rooms/') || path.startsWith('/social/room/')) {
      return 'اتاق زنده'
    }
    if (
      (path.startsWith('/social/clubs/') && path !== '/social/clubs/browse') ||
      path.startsWith('/social/club/')
    ) {
      return 'باشگاه موسیقی'
    }

    return bestMatch
  })

  watch(
    pageTitle,
    (title) => {
      // Never downgrade a rich SEO title (set by applyRouteSeo) to the short header label "خانه — میوز".
      if (!title || title === 'میوز' || title === 'خانه') {
        if (!document.title || document.title === 'میوز' || document.title.length < 20) {
          document.title = 'میوز (MUSE) — پخش آنلاین موسیقی فارسی و بین‌المللی'
        }
        return
      }
      if (!document.title || document.title.length < 20 || !document.title.includes(title)) {
        document.title = `${title} — میوز (MUSE)`
      }
    },
    { immediate: true },
  )

  return {
    activeNavBase,
    browseItems,
    libraryItems,
    moreItems,
    pageTitle,
    socialItems,
  }
}
