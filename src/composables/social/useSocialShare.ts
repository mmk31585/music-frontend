import { useToast } from 'primevue/usetoast'

interface Shareable {
  artistName?: null | string
  coverUrl?: null | string
  id: number | string
  title: string
  type: 'album' | 'artist' | 'playlist' | 'track' | 'video'
}

export function useSocialShare() {
  const toast = useToast()

  function getShareUrl(item: Shareable): string {
    const base = window.location.origin
    switch (item.type) {
      case 'album':
        return `${base}/album/${item.id}`
      case 'artist':
        return `${base}/artist/${item.id}`
      case 'playlist':
        return `${base}/playlists/${item.id}`
      case 'track':
        return `${base}/track/${item.id}`
      case 'video':
        return `${base}/video/${item.id}`
    }
    return ''
  }

  function getShareText(item: Shareable): string {
    switch (item.type) {
      case 'album':
        return `💿 ${item.title}${item.artistName ? ` — ${item.artistName}` : ''}`
      case 'artist':
        return `🎤 ${item.title}`
      case 'playlist':
        return `📋 ${item.title}`
      case 'track':
        return `🎵 ${item.title}${item.artistName ? ` — ${item.artistName}` : ''}`
      case 'video':
        return `🎬 ${item.title}`
    }
    return ''
  }

  async function copyLink(item: Shareable): Promise<boolean> {
    const url = getShareUrl(item)
    try {
      await navigator.clipboard.writeText(url)
      toast.add({
        detail: `${item.title} link copied to clipboard`,
        life: 2500,
        severity: 'success',
        summary: 'Link copied',
      })
      return true
    } catch {
      toast.add({
        detail: 'Could not copy link to clipboard',
        life: 3000,
        severity: 'error',
        summary: 'Failed to copy',
      })
      return false
    }
  }

  function shareNative(item: Shareable) {
    const url = getShareUrl(item)
    const text = getShareText(item)
    if (navigator.share) {
      navigator.share({ text, title: item.title, url }).catch(() => {})
    } else {
      copyLink(item)
    }
  }

  return { copyLink, getShareText, getShareUrl, shareNative }
}
