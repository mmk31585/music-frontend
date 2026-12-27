import { ref } from 'vue'

import { useAppToast } from '@/composables/useAppToast'

export interface Shareable {
  artistName?: null | string
  coverUrl?: null | string
  id: number | string
  lyricLines?: string[]
  subtitle?: string
  title: string
  type: 'album' | 'artist' | 'moment' | 'playlist' | 'track' | 'video'
}

const shareStudioOpen = ref(false)
const shareStudioTarget = ref<null | Shareable>(null)

export function useSocialShare() {
  const toast = useAppToast()

  function getShareUrl(item: Shareable, withRef = true): string {
    const base = typeof window !== 'undefined' ? window.location.origin : ''
    let path = ''
    switch (item.type) {
      case 'album':
        path = `/album/${item.id}`
        break
      case 'artist':
        path = `/artist/${item.id}`
        break
      case 'moment':
      case 'track':
        path = `/track/${item.id}`
        break
      case 'playlist':
        path = `/playlist/${item.id}`
        break
      case 'video':
        path = `/video/${item.id}`
        break
    }
    if (!path) return ''
    return withRef ? `${base}${path}?ref=share` : `${base}${path}`
  }

  function getShareText(item: Shareable): string {
    switch (item.type) {
      case 'album':
        return `💿 آلبوم «${item.title}»${item.artistName ? ` از ${item.artistName}` : ''} — گوش بده در میوز`
      case 'artist':
        return `🎤 آهنگ‌های «${item.title}» در میوز`
      case 'moment': {
        const quote = item.lyricLines?.filter((l) => l.trim()).slice(0, 2).join('\n')
        return quote
          ? `«${quote}»\n\n🎵 ${item.title}${item.artistName ? ` — ${item.artistName}` : ''}\n🎧 شنیدن در میوز`
          : `✨ لحظه‌ای با «${item.title}»${item.artistName ? ` — ${item.artistName}` : ''} در میوز`
      }
      case 'playlist':
        return `🎶 پلی‌لیست «${item.title}» در میوز`
      case 'track':
        return `🎵 در حال گوش دادن به «${item.title}»${item.artistName ? ` از ${item.artistName}` : ''} — شنیدن در میوز`
      case 'video':
        return `🎬 ویدیو «${item.title}» در میوز`
    }
    return ''
  }

  async function copyLink(item: Shareable): Promise<boolean> {
    const url = getShareUrl(item)
    try {
      await navigator.clipboard.writeText(url)
      toast.success('لینک اشتراک‌گذاری کپی شد')
      return true
    } catch {
      toast.error('کپی کردن لینک انجام نشد')
      return false
    }
  }

  function shareNative(item: Shareable) {
    const url = getShareUrl(item)
    const text = getShareText(item)
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ text, title: item.title, url }).catch(() => {})
    } else {
      void copyLink(item)
    }
  }

  function openShareStudio(item: Shareable) {
    shareStudioTarget.value = { ...item }
    shareStudioOpen.value = true
  }

  function closeShareStudio() {
    shareStudioOpen.value = false
  }

  return {
    closeShareStudio,
    copyLink,
    getShareText,
    getShareUrl,
    openShareStudio,
    shareNative,
    shareStudioOpen,
    shareStudioTarget,
  }
}
