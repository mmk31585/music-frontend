import { type Pinia } from 'pinia'
import { type App, createApp, readonly, ref } from 'vue'

import PiPPlayerContent from '@/components/music/player/PiPPlayerContent.vue'

import { useDocumentPictureInPicture } from './useDocumentPictureInPicture'

const initialized = ref(false)
let api: null | ReturnType<typeof useDocumentPictureInPicture> = null
let mountedApp: App | null = null

export function usePlayerPiPController() {
  if (!initialized.value) {
    api = useDocumentPictureInPicture({
      copyStyles: false, // PiPPlayerContent uses inline styles — no need to copy app CSS
      height: 220,
      onClose: () => {
        destroyMountedApp()
      },
      title: 'Now Playing',
      width: 380,
    })
    initialized.value = true
  }

  if (!api) {
    throw new Error('PiP controller failed to initialize.')
  }

  function destroyMountedApp() {
    if (mountedApp) {
      mountedApp.unmount()
      mountedApp = null
    }
  }

  async function safeOpen(): Promise<Window> {
    destroyMountedApp()
    const pipWin = await api!.open()

    // Mount PiPPlayerContent directly into the PiP window using createApp.
    // Vue's Teleport doesn't work cross-document, so we mount a mini Vue
    // app that shares the main app's Pinia instance (so stores are shared).
    if (api!.mountEl.value) {
      const pinia = getMainPinia()
      if (!pinia) {
        api!.close()
        throw new Error('Pinia not initialized. The PiP player needs the main app Pinia instance.')
      }
      mountedApp = createApp(PiPPlayerContent, {
        onClose: () => {
          api!.close()
          destroyMountedApp()
        },
      })
      mountedApp.use(pinia)
      mountedApp.mount(api!.mountEl.value)
    }

    return pipWin
  }

  function safeClose() {
    destroyMountedApp()
    api!.close()
  }

  async function toggle() {
    if (api!.isOpen.value) {
      safeClose()
    } else {
      await safeOpen()
    }
  }

  return {
    close: safeClose,
    isOpen: readonly(api.isOpen),
    isSupported: readonly(api.isSupported),
    mountEl: readonly(api.mountEl),
    open: safeOpen,
    toggle,
  }
}

function getMainPinia(): null | Pinia {
  return (window as any).__PINIA__ ?? null
}
