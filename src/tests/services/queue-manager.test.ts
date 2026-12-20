import { describe, expect, it } from 'vitest'

import type { PlaybackTrack } from '@/services/api/player'

import { QueueManager } from '@/services/player/queue-manager'

const makeTrack = (id: string, title?: string): PlaybackTrack => ({
  artistName: 'Test Artist',
  id,
  streamUrl: `http://example.com/${id}.mp3`,
  title: title ?? `Track ${id}`,
})

describe('QueueManager', () => {
  describe('addToQueue', () => {
    it('appends tracks to the end of the queue', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      expect(qm.all().map((t) => t.id)).toEqual(['t1', 't2'])
    })

    it('does not change the current index when queue is empty', () => {
      const qm = new QueueManager()
      expect(qm.currentIndex()).toBe(-1)
      qm.addToQueue(makeTrack('t1'))
      expect(qm.currentIndex()).toBe(-1)
    })
  })

  describe('setCurrent', () => {
    it('marks a track as current and pushes to history', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t2'))
      expect(qm.currentIndex()).toBe(1)
      expect(qm.getCurrent()?.id).toBe('t2')
      expect(qm.getHistory().length).toBeGreaterThan(0)
    })

    it('does not push duplicate history entry for same current track', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      const historyLen = qm.getHistory().length
      qm.setCurrent(makeTrack('t1'))
      expect(qm.getHistory().length).toBe(historyLen)
    })

    it('prepends track not in queue', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.setCurrent(makeTrack('t2'))
      expect(qm.currentIndex()).toBe(0)
      expect(qm.getCurrent()?.id).toBe('t2')
      expect(qm.all().map((t) => t.id)).toEqual(['t2', 't1'])
    })
  })

  describe('next', () => {
    it('advances to the next track and updates index', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      const next = qm.next()
      expect(next?.id).toBe('t2')
      expect(qm.currentIndex()).toBe(1)
    })

    it('returns null when already at the end of the queue', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      expect(qm.next()).toBeNull()
      expect(qm.currentIndex()).toBe(0)
    })

    it('returns null when queue is empty', () => {
      const qm = new QueueManager()
      expect(qm.next()).toBeNull()
      expect(qm.currentIndex()).toBe(-1)
    })

    it('pushes current position to history before advancing', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      const history = qm.getHistory()
      expect(history.some((h) => h.trackId === 't1')).toBe(true)
    })
  })

  describe('previous', () => {
    it('navigates back via history when history exists', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next() // now at t2
      const prev = qm.previous()
      expect(prev?.id).toBe('t1')
      expect(qm.currentIndex()).toBe(0)
    })

    it('falls back to linear previous when history is empty', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t2'))
      qm.clearHistory()
      const prev = qm.previous()
      expect(prev?.id).toBe('t1')
      expect(qm.currentIndex()).toBe(0)
    })

    it('returns null at index 0 with no history', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.clearHistory()
      expect(qm.previous()).toBeNull()
      expect(qm.currentIndex()).toBe(0)
    })
  })

  describe('playNext', () => {
    it('inserts track as next to play without changing current', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t1'))
      qm.playNext(makeTrack('t2'))
      const next = qm.getNext()
      expect(next?.id).toBe('t2')
      expect(qm.currentIndex()).toBe(0)
    })
  })

  describe('reorderQueue', () => {
    it('updates current index when current track is moved', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t2'))
      qm.reorderQueue(1, 2)
      expect(qm.currentIndex()).toBe(2)
      expect(qm.getCurrent()?.id).toBe('t2')
    })

    it('decrements index when track before current moves after current', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t3'))
      qm.reorderQueue(0, 2)
      expect(qm.currentIndex()).toBe(1)
    })

    it('increments index when track after current moves before current', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t1'))
      qm.reorderQueue(2, 0)
      expect(qm.currentIndex()).toBe(1)
    })
  })

  describe('replaceAll', () => {
    it('replaces queue and preserves current track index when found', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t2'))
      qm.replaceAll([makeTrack('t1'), makeTrack('t2'), makeTrack('t4')])
      expect(qm.currentIndex()).toBe(1)
      expect(qm.getCurrent()?.id).toBe('t2')
    })

    it('sets index to 0 when current track is not found', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t2'))
      qm.replaceAll([makeTrack('t9')])
      expect(qm.currentIndex()).toBe(0)
      expect(qm.getCurrent()?.id).toBe('t9')
    })

    it('clears history on replaceAll', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      expect(qm.getHistory().length).toBeGreaterThan(0)
      qm.replaceAll([makeTrack('t1')])
      expect(qm.getHistory().length).toBe(0)
    })
  })

  describe('setQueue', () => {
    it('sets queue and index with bounds clamping', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setQueue([makeTrack('a'), makeTrack('b'), makeTrack('c')], 1)
      expect(qm.currentIndex()).toBe(1)
      expect(qm.getCurrent()?.id).toBe('b')
    })

    it('clamps index to valid range', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.setQueue([makeTrack('a')], 100)
      expect(qm.currentIndex()).toBe(0)
    })

    it('clears history on setQueue', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      expect(qm.getHistory().length).toBeGreaterThan(0)
      qm.setQueue([makeTrack('t1')])
      expect(qm.getHistory().length).toBe(0)
    })
  })

  describe('clear', () => {
    it('clears queue, index, and history', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      qm.clear()
      expect(qm.all()).toEqual([])
      expect(qm.currentIndex()).toBe(-1)
      expect(qm.getCurrent()).toBeNull()
      expect(qm.getHistory()).toEqual([])
    })
  })

  describe('currentIndex invariants', () => {
    it('index never exceeds queue length', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.setCurrent(makeTrack('t1'))
      qm.next()
      qm.next()
      expect(qm.currentIndex()).toBeLessThan(qm.all().length)
      expect(qm.currentIndex()).toBeGreaterThanOrEqual(0)
    })

    it('index is -1 when queue is empty', () => {
      const qm = new QueueManager()
      expect(qm.currentIndex()).toBe(-1)
    })

    it('getCurrent returns null when index is -1', () => {
      const qm = new QueueManager()
      expect(qm.getCurrent()).toBeNull()
    })
  })

  describe('currentIndex consistency across operations', () => {
    it('maintains correct index after add then setCurrent', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.addToQueue(makeTrack('t3'))
      qm.addToQueue(makeTrack('t4'))
      qm.setCurrent(makeTrack('t2'))
      expect(qm.currentIndex()).toBe(1)
      qm.addToQueue(makeTrack('t5'))
      qm.setCurrent(makeTrack('t4'))
      expect(qm.currentIndex()).toBe(3)
    })

    it('history does not contain consecutive duplicate entries', () => {
      const qm = new QueueManager()
      qm.addToQueue(makeTrack('t1'))
      qm.addToQueue(makeTrack('t2'))
      qm.setCurrent(makeTrack('t1'))
      qm.next() // at t2
      qm.previous() // back to t1
      qm.next() // to t2 again
      const history = qm.getHistory()
      // At most one entry per track ID per contiguous stay
      const t2Entries = history.filter((h) => h.trackId === 't2')
      expect(t2Entries.length).toBeLessThanOrEqual(2)
    })
  })
})
