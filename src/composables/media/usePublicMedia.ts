import { computed } from 'vue'

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
const apiBase = API_BASE

/**
 * Centralized public media URL builder.
 *
 * Provides a single source of truth for constructing public media URLs
 * (cover images, audio streams) that are served without authentication
 * through the backend's `/public/media/*` endpoints.
 *
 * Using this composable instead of inline string concatenation ensures
 * consistent base URL handling across all components and prevents
 * drift when the API base path changes.
 */
export function usePublicMedia() {
  const coverUrl = (trackId: string | number | null | undefined): string | undefined => {
    if (!trackId) return undefined
    return `${API_BASE}/public/media/cover/${trackId}`
  }

  const audioUrl = (trackId: string | number | null | undefined): string | undefined => {
    if (!trackId) return undefined
    return `${API_BASE}/public/media/audio/${trackId}`
  }

  return {
    apiBase,
    coverUrl,
    audioUrl,
  }
}
