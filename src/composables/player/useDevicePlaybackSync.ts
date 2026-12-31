import { onUnmounted, watch } from 'vue'

import type { PlaybackTrack } from '@/services/api/player'
import type { PlaybackSnapshot, RemotePlaybackCommand } from '@/stores/device'

import { usePlayerApi } from '@/services/api/player'
import { useUserAuthStore } from '@/stores'
import { useDeviceStore } from '@/stores/device'
import { usePlayerStore } from '@/stores/player'

export function buildPlaybackSnapshot(): PlaybackSnapshot {
  const playerStore = usePlayerStore()
  const deviceStore = useDeviceStore()
  const track = playerStore.currentTrack
  return {
    activeDeviceId: deviceStore.currentDeviceId,
    artist: track?.artistName ?? null,
    coverUrl: track?.coverUrl ?? null,
    durationMs: Math.round((playerStore.duration || 0) * 1000),
    isPlaying: playerStore.isPlaying,
    positionMs: Math.round((playerStore.currentTime || 0) * 1000),
    queueTrackIds: playerStore.queue.map((t) => String(t.id)).slice(0, 50),
    repeatMode: playerStore.repeatMode,
    shuffle: playerStore.shuffleMode !== 'off',
    shuffleMode: playerStore.shuffleMode,
    title: track?.title ?? null,
    trackId: track?.id ?? null,
  }
}

export function useDevicePlaybackSync() {
  const authStore = useUserAuthStore()
  const deviceStore = useDeviceStore()
  const playerStore = usePlayerStore()

  deviceStore.registerTransferRequestHandler(async (req) => {
    try {
      const snap = req.snapshot
      if (snap?.trackId) {
        const isSwitchingTrack = playerStore.currentTrack?.id !== snap.trackId
        if (Array.isArray(snap.queueTrackIds) && snap.queueTrackIds.length > 0) {
          const playerApi = usePlayerApi()
          const uniqueIds = Array.from(
            new Set(snap.queueTrackIds.map((id) => String(id).trim()).filter(Boolean)),
          ).slice(0, 50)
          if (!uniqueIds.includes(snap.trackId)) {
            uniqueIds.unshift(snap.trackId)
          }
          const resolved = await Promise.allSettled(
            uniqueIds.map((id) => playerApi.getPlaybackTrack(id)),
          )
          const fullQueue: PlaybackTrack[] = []
          for (const res of resolved) {
            if (res.status === 'fulfilled' && res.value) {
              fullQueue.push(res.value)
            }
          }
          if (fullQueue.length > 0) {
            const startIndex = Math.max(
              0,
              fullQueue.findIndex((t) => t.id === snap.trackId),
            )
            await playerStore.setQueueAndPlay(fullQueue, startIndex)
          } else if (isSwitchingTrack) {
            await playerStore.playTrackById(snap.trackId)
          }
        } else if (isSwitchingTrack) {
          await playerStore.playTrackById(snap.trackId)
        }
        if (snap.shuffleMode) {
          playerStore.setShuffleMode(snap.shuffleMode)
        } else if (typeof snap.shuffle === 'boolean') {
          playerStore.setShuffleMode(snap.shuffle ? 'queue' : 'off')
        }
        if (snap.repeatMode === 'off' || snap.repeatMode === 'all' || snap.repeatMode === 'one') {
          playerStore.setRepeatMode(snap.repeatMode)
        }
        if (typeof snap.positionMs === 'number' && snap.positionMs > 1500) {
          playerStore.seek(snap.positionMs / 1000)
        }
        if (snap.isPlaying === false) {
          playerStore.pause()
        } else if (!playerStore.isPlaying) {
          await playerStore.resume()
        }
      }
      deviceStore.sendTransferAck(true, req.transferId, undefined, req.sourceDeviceId)
      deviceStore.broadcastPlaybackState(buildPlaybackSnapshot())
    } catch {
      deviceStore.sendTransferAck(
        false,
        req.transferId,
        'خطا در شروع پخش روی دستگاه مقصد',
        req.sourceDeviceId,
      )
    }
  })

  deviceStore.registerTransferCompletedHandler(() => {
    if (playerStore.isPlaying) {
      playerStore.pause()
    }
  })

  deviceStore.registerRemoteCommandHandler(
    async ({
      command,
      payload,
    }: {
      command: RemotePlaybackCommand
      payload?: Record<string, unknown>
    }) => {
      try {
        switch (command) {
          case 'NEXT':
            await playerStore.playNext()
            break
          case 'PAUSE':
            playerStore.pause()
            break
          case 'PLAY':
            if (typeof payload?.trackId === 'string' && payload.trackId) {
              await playerStore.playTrackById(payload.trackId)
            } else {
              await playerStore.resume()
            }
            break
          case 'PREVIOUS':
            await playerStore.playPrevious()
            break
          case 'RESUME':
            await playerStore.resume()
            break
          case 'SEEK':
            if (typeof payload?.positionMs === 'number') {
              playerStore.seek(payload.positionMs / 1000)
            } else if (typeof payload?.positionSeconds === 'number') {
              playerStore.seek(payload.positionSeconds)
            }
            break
          case 'SET_REPEAT':
            if (typeof payload?.repeatMode === 'string') {
              playerStore.setRepeatMode(payload.repeatMode as typeof playerStore.repeatMode)
            }
            break
          case 'SET_SHUFFLE':
            if (
              payload?.shuffleMode === 'off' ||
              payload?.shuffleMode === 'queue' ||
              payload?.shuffleMode === 'catalog' ||
              payload?.shuffleMode === 'similar'
            ) {
              playerStore.setShuffleMode(payload.shuffleMode)
            } else if (typeof payload?.shuffle === 'boolean') {
              playerStore.setShuffleMode(payload.shuffle ? 'queue' : 'off')
            }
            break
          case 'SET_VOLUME':
            if (typeof payload?.volume === 'number') {
              playerStore.setVolume(payload.volume)
            }
            break
        }
        deviceStore.broadcastPlaybackState(buildPlaybackSnapshot())
      } catch {
        // Ignore remote command failures on receiver side.
      }
    },
  )

  const stopWatch = watch(
    [() => playerStore.currentTrack?.id, () => playerStore.isPlaying],
    () => {
      if (
        authStore.isAuthenticated &&
        (deviceStore.wsConnected || deviceStore.wsPolling) &&
        playerStore.currentTrack
      ) {
        deviceStore.broadcastPlaybackState(buildPlaybackSnapshot())
      }
    },
  )

  // Periodically publish current position while playing so other devices see accurate progress.
  const stateSyncTimer =
    typeof setInterval !== 'undefined'
      ? setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return
          if (
            authStore.isAuthenticated &&
            (deviceStore.wsConnected || (deviceStore.wsPolling && deviceStore.hasOtherDevices)) &&
            playerStore.isPlaying &&
            playerStore.currentTrack
          ) {
            deviceStore.broadcastPlaybackState(buildPlaybackSnapshot())
          }
        }, 12000)
      : null

  onUnmounted(() => {
    stopWatch()
    if (stateSyncTimer) clearInterval(stateSyncTimer)
    deviceStore.registerTransferRequestHandler(null)
    deviceStore.registerTransferCompletedHandler(null)
    deviceStore.registerRemoteCommandHandler(null)
  })
}
