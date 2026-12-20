import {
  // BarChart3,
  // Bell,
  // Bot,
  // Clock,
  // Compass,
  // CreditCard,
  // Home,
  Library,
  // Search,
  Settings,
  // ShieldCheck,
  // Smile,
  // Sparkles,
  // TrendingUp,
  // Trophy,
  // Upload,
  User,
  // UserPlus,
  // Video,
} from 'lucide-vue-next'

import type { NavSection } from './types'

export const navSections: NavSection[] = [
  {
    id: 'main',
    items: [
      { icon: Library, id: 'library', label: 'کتابخانه', section: 'main', to: '/library' },
      {
        children: [
          { icon: Settings, id: 'settings', label: 'تنظیمات', section: 'main', to: '/settings' },
        ],
        icon: User,
        id: 'profile',
        label: 'پروفایل',
        section: 'main',
        to: '/user',
      },
    ],
    label: 'منو',
  },
  // Future navigation sections (commented out for now — enable when ready):
  // {
  //   id: 'discover',
  //   items: [
  //     { icon: Home, id: 'home', label: 'خانه', section: 'discover', to: '/' },
  //     { icon: Search, id: 'search', label: 'جستجو', section: 'discover', to: '/search' },
  //     { icon: Sparkles, id: 'for-you', label: 'ویژه تو', section: 'discover', to: '/recommendations/for-you' },
  //     { icon: TrendingUp, id: 'trending', label: 'پرطرفدارها', section: 'discover', to: '/recommendations/popular' },
  //     { icon: Video, id: 'music-videos', label: 'ویدیوها', section: 'discover', to: '/videos' },
  //   ],
  //   label: 'کشف موسیقی',
  // },
  // {
  //   id: 'your-music',
  //   items: [
  //     { icon: Clock, id: 'recently-played', label: 'تاریخچه پخش', section: 'your-music', to: '/recently-played' },
  //     { icon: Upload, id: 'upload', label: 'آپلود آهنگ', permissions: 'auth', section: 'your-music', to: '/contributions' },
  //   ],
  //   label: 'کتابخانه من',
  // },
  // {
  //   id: 'community',
  //   items: [
  //     { icon: Compass, id: 'explore', label: 'کاوش', section: 'community', to: '/explore' },
  //     { icon: UserPlus, id: 'social', label: 'دوستان', permissions: 'auth', section: 'community', to: '/social' },
  //     { icon: Bell, id: 'notifications', label: 'اعلان‌ها', permissions: 'auth', section: 'community', to: '/notifications' },
  //   ],
  //   label: 'جامعه',
  // },
  // {
  //   id: 'ai',
  //   items: [
  //     { icon: Bot, id: 'ai-playlist', label: 'پلی‌لیست هوشمند', permissions: 'auth', section: 'ai', to: '/ai/playlist-generator' },
  //     { icon: Smile, id: 'mood-finder', label: 'حال‌وهوا', section: 'ai', to: '/ai/mood-explorer' },
  //   ],
  //   label: 'هوش مصنوعی',
  // },
  // {
  //   id: 'creator',
  //   items: [
  //     { icon: BarChart3, id: 'creator-dashboard', label: 'پنل هنرمند', permissions: 'auth', section: 'creator', to: '/creator-dashboard' },
  //     { icon: TrendingUp, id: 'analytics', label: 'آمار و تحلیل', permissions: 'auth', section: 'creator', to: '/stats' },
  //     { icon: Trophy, id: 'gamification', label: 'دستاوردها', permissions: 'auth', section: 'creator', to: '/gamification' },
  //   ],
  //   label: 'تولیدکنندگان',
  // },
  // {
  //   id: 'settings',
  //   items: [
  //     { icon: CreditCard, id: 'subscription', label: 'اشتراک', permissions: 'auth', section: 'settings', to: '/subscription' },
  //     { icon: ShieldCheck, id: 'privacy', label: 'حریم خصوصی', section: 'settings', to: '/privacy' },
  //   ],
  //   label: 'حساب و تنظیمات',
  // },
]
