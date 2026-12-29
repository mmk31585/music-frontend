/**
 * IndexedDB storage layer for offline audio tracks and offline sync outbox.
 * Never stores large audio blobs in localStorage.
 */

export interface OfflineOutboxOp {
  createdAt: number
  id: string
  trackId: string
  type: 'like_track' | 'unlike_track'
}

export type OfflineTrackMeta = Omit<OfflineTrackRecord, 'audioBlob'>

export interface OfflineTrackRecord {
  albumTitle?: null | string
  artistName: string
  audioBlob: Blob
  coverUrl?: null | string
  downloadedAt: number
  durationSeconds?: null | number
  id: string
  mimeType: string
  sizeBytes: number
  title: string
}

const DB_NAME = 'muse-offline-db'
const DB_VERSION = 1
const TRACKS_STORE = 'tracks'
const OUTBOX_STORE = 'outbox'

export async function clearAllOfflineTracks(): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    tx.objectStore(TRACKS_STORE).clear()
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear offline tracks'))
  })
}

export async function deleteOfflineTrackRecord(id: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    tx.objectStore(TRACKS_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete offline track'))
  })
}

export async function enqueueOutboxOp(op: OfflineOutboxOp): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, 'readwrite')
    tx.objectStore(OUTBOX_STORE).put(op)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to enqueue offline op'))
  })
}

export async function estimateOfflineStorage(): Promise<{
  persisted: boolean
  quotaBytes: number
  usageBytes: number
}> {
  let usageBytes = 0
  let quotaBytes = 0
  let persisted = false
  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate()
        usageBytes = est.usage ?? 0
        quotaBytes = est.quota ?? 0
      }
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted()
      }
    } catch {
      // Ignore storage estimate errors
    }
  }
  return { persisted, quotaBytes, usageBytes }
}

export async function getOfflineTrackRecord(id: string): Promise<null | OfflineTrackRecord> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readonly')
      const req = tx.objectStore(TRACKS_STORE).get(id)
      req.onsuccess = () => resolve((req.result as OfflineTrackRecord | undefined) ?? null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

export async function listOfflineTrackIds(): Promise<string[]> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readonly')
      const req = tx.objectStore(TRACKS_STORE).getAllKeys()
      req.onsuccess = () => {
        const keys = (req.result as IDBValidKey[] | undefined) ?? []
        resolve(keys.map(String))
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

export async function listOfflineTracksMeta(): Promise<OfflineTrackMeta[]> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readonly')
      const req = tx.objectStore(TRACKS_STORE).getAll()
      req.onsuccess = () => {
        const rows = (req.result as OfflineTrackRecord[] | undefined) ?? []
        resolve(
          rows
            .map(({ audioBlob: _blob, ...meta }) => meta)
            .sort((a, b) => b.downloadedAt - a.downloadedAt),
        )
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

export async function listOutboxOps(): Promise<OfflineOutboxOp[]> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, 'readonly')
      const req = tx.objectStore(OUTBOX_STORE).getAll()
      req.onsuccess = () => resolve((req.result as OfflineOutboxOp[] | undefined) ?? [])
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

export async function removeOutboxOp(id: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, 'readwrite')
    tx.objectStore(OUTBOX_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to remove outbox op'))
  })
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    try {
      return await navigator.storage.persist()
    } catch {
      return false
    }
  }
  return false
}

export async function saveOfflineTrackRecord(record: OfflineTrackRecord): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    tx.objectStore(TRACKS_STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save offline track'))
  })
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        db.createObjectStore(TRACKS_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'))
  })
}
