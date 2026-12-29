import { describe, expect, it, vi } from 'vitest'

import {
  notifyPreviewStarted,
  notifyPreviewStopped,
  registerPreviewStopper,
  useSharedAudioPreview,
} from '@/composables/admin/useSharedAudioPreview'

describe('useSharedAudioPreview coordinator', () => {
  it('stops all other registered previews when a new owner starts playing', () => {
    const stopA = vi.fn()
    const stopB = vi.fn()
    const unregA = registerPreviewStopper('owner-a', stopA)
    const unregB = registerPreviewStopper('owner-b', stopB)

    const { activeOwnerId } = useSharedAudioPreview()

    notifyPreviewStarted('owner-a')
    expect(activeOwnerId.value).toBe('owner-a')
    expect(stopA).not.toHaveBeenCalled()
    expect(stopB).toHaveBeenCalledTimes(1)

    notifyPreviewStarted('owner-b')
    expect(activeOwnerId.value).toBe('owner-b')
    expect(stopA).toHaveBeenCalledTimes(1)
    expect(stopB).toHaveBeenCalledTimes(1)

    notifyPreviewStopped('owner-a')
    expect(activeOwnerId.value).toBe('owner-b')

    notifyPreviewStopped('owner-b')
    expect(activeOwnerId.value).toBeNull()

    unregA()
    unregB()
  })

  it('clears activeOwnerId when the active owner unregisters', () => {
    const unreg = registerPreviewStopper('temp-owner', vi.fn())
    const { activeOwnerId } = useSharedAudioPreview()

    notifyPreviewStarted('temp-owner')
    expect(activeOwnerId.value).toBe('temp-owner')

    unreg()
    expect(activeOwnerId.value).toBeNull()
  })
})
