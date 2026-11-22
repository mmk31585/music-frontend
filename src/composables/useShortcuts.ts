import { onMounted, onUnmounted } from 'vue'

interface ShortcutDef {
  alt?: boolean
  ctrl?: boolean
  description?: string
  handler: (e: KeyboardEvent) => void
  key: string
  meta?: boolean
  prevent?: boolean
  shift?: boolean
}

export function usePlayerShortcuts(handlers: {
  next?: () => void
  previous?: () => void
  seekBackward?: () => void
  seekForward?: () => void
  toggleMute?: () => void
  togglePlay?: () => void
  toggleRepeat?: () => void
  toggleShuffle?: () => void
  volumeDown?: () => void
  volumeUp?: () => void
}) {
  const shortcuts: ShortcutDef[] = [
    { description: 'Play/Pause', handler: () => handlers.togglePlay?.(), key: ' ' },
    { description: 'Seek forward 5s', handler: () => handlers.seekForward?.(), key: 'ArrowRight' },
    { description: 'Seek backward 5s', handler: () => handlers.seekBackward?.(), key: 'ArrowLeft' },
    { description: 'Volume up', handler: () => handlers.volumeUp?.(), key: 'ArrowUp' },
    { description: 'Volume down', handler: () => handlers.volumeDown?.(), key: 'ArrowDown' },
    { description: 'Next track', handler: () => handlers.next?.(), key: 'n' },
    { description: 'Previous track', handler: () => handlers.previous?.(), key: 'p' },
    { description: 'Toggle mute', handler: () => handlers.toggleMute?.(), key: 'm' },
    { description: 'Toggle shuffle', handler: () => handlers.toggleShuffle?.(), key: 's' },
    { description: 'Toggle repeat', handler: () => handlers.toggleRepeat?.(), key: 'r' },
  ].filter((s) => s.handler) as ShortcutDef[]

  useShortcuts(shortcuts)
}

export function useShortcuts(shortcuts: ShortcutDef[]) {
  function onKeydown(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

    for (const s of shortcuts) {
      const ctrlOrMeta = s.ctrl || s.meta
      const matchCtrl = ctrlOrMeta ? e.ctrlKey || e.metaKey : true
      const matchShift = s.shift ? e.shiftKey : !e.shiftKey
      const matchAlt = s.alt ? e.altKey : !e.altKey
      const matchKey = e.key.toLowerCase() === s.key.toLowerCase()

      if (matchKey && matchCtrl && matchShift && matchAlt) {
        if (matchCtrl && e.ctrlKey !== e.metaKey && !!s.meta !== !!s.ctrl) continue
        if (s.prevent !== false) e.preventDefault()
        s.handler(e)
        return
      }
    }
  }

  onMounted(() => document.addEventListener('keydown', onKeydown))
  onUnmounted(() => document.removeEventListener('keydown', onKeydown))
}
