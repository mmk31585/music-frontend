import { storeToRefs } from 'pinia'

import { usePlayerStore } from '@/stores/player'

// Module-level guard so the player engine is initialized exactly once,
// even though usePlayer() is called by many components/pages.
let initialized = false

export function usePlayer() {
  const player = usePlayerStore()
  const state = storeToRefs(player)

  if (!initialized) {
    initialized = true
    player.initialize()
    console.log("[usePlayer] initialize called")
  }

  return {
    ...state,

    addToQueue: player.addToQueue,
    appendQueueAndPlay: player.appendQueueAndPlay,
    clearSleepTimer: player.clearSleepTimer,
    pause: player.pause,

    playNext: player.playNext,
    playNextInQueue: player.playNextInQueue,
    playPrevious: player.playPrevious,

    playTrack: player.playTrack,
    playTrackById: player.playTrackById,

    remainingShuffledQueue: player.remainingShuffledQueue,
    resume: player.resume,

    seek: player.seek,
    seekPercent: player.seekPercent,

    setCrossfadeDuration: player.setCrossfadeDuration,
    setPlaybackRate: player.setPlaybackRate,
    setQueueAndPlay: player.setQueueAndPlay,
    setRepeatMode: player.setRepeatMode,
    setShuffleMode: player.setShuffleMode,
    setSleepTimer: player.setSleepTimer,
    setVolume: player.setVolume,
    stop: player.stop,
    toggleMute: player.toggleMute,
    toggleRepeat: player.toggleRepeat,
    toggleShuffle: player.toggleShuffle,
    toggleTrack: player.toggleTrack,
    updateQueue: player.updateQueue,
  }
}
