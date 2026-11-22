import { z } from 'zod'

export const MoodTagSchema = z.object({
  confidence: z.number(),
  name: z.string(),
  track_id: z.string(),
})

export const MoodResponseSchema = z.object({
  acousticness: z.number(),
  danceability: z.number(),
  energy: z.number(),
  instrumentalness: z.number(),
  liveness: z.number(),
  mood_tags: z.array(MoodTagSchema).nullable().optional().default([]),
  speechiness: z.number(),
  tempo: z.number(),
  track_id: z.string(),
  valence: z.number(),
})

export type AITrackItem = z.infer<typeof AITrackItemSchema>

export type MoodResponse = z.infer<typeof MoodResponseSchema>

export const AITrackItemSchema = z.object({
  artist: z.string().optional(),
  cover_url: z.string().optional(),
  duration: z.number().optional(),
  energy: z.number().optional(),
  id: z.string().catch(''),
  title: z.string().catch(''),
  valence: z.number().optional(),
})

export const AIPlaylistResponseSchema = z.object({
  description: z.string().catch(''),
  generated_at: z.string().catch(''),
  id: z.string().catch(''),
  name: z.string().catch(''),
  tracks: z.array(AITrackItemSchema).nullable().optional().default([]),
})

export type AIPlaylistResponse = z.infer<typeof AIPlaylistResponseSchema>

export const TrackMetaSchema = z.object({
  album: z.string().optional(),
  artist: z.string().optional(),
  artist_id: z.string().optional(),
  cover_url: z.string().optional(),
  duration: z.number().optional(),
  energy: z.number().optional(),
  genre: z.string().optional(),
  id: z.string(),
  title: z.string(),
  valence: z.number().optional(),
  year: z.number().optional(),
})

export interface AnalyzeMoodPayload {
  track_id: string
}

export interface EmbeddingPayload {
  track_ids: string[]
}

export interface GeneratePlaylistPayload {
  activity?: string
  exclude_ids?: string[]
  genre?: string
  limit?: number
  mood?: string
  prompt: string
  seed_track_id?: string
}

export type TrackMeta = z.infer<typeof TrackMetaSchema>

export const EmbeddingResponseSchema = z.object({
  dimensions: z.number(),
  model_version: z.string(),
  track_id: z.string(),
  vector: z.array(z.number()).optional(),
})

export type EmbeddingResponse = z.infer<typeof EmbeddingResponseSchema>

export const MOOD_OPTIONS = [
  { icon: 'pi pi-bolt', label: 'Energetic', value: 'energetic' },
  { icon: 'pi pi-sun', label: 'Happy', value: 'happy' },
  { icon: 'pi pi-cloud', label: 'Chill', value: 'chill' },
  { icon: 'pi pi-moon', label: 'Calm', value: 'calm' },
  { icon: 'pi pi-flag', label: 'Sad', value: 'sad' },
  { icon: 'pi pi-eye', label: 'Focus', value: 'focus' },
  { icon: 'pi pi-heart', label: 'Romantic', value: 'romantic' },
  { icon: 'pi pi-trophy', label: 'Intense', value: 'intense' },
  { icon: 'pi pi-star', label: 'Confident', value: 'confident' },
  { icon: 'pi pi-moon', label: 'Sleep', value: 'sleep' },
] as const

export const ACTIVITY_OPTIONS = [
  { icon: 'pi pi-bolt', label: 'Workout', value: 'workout' },
  { icon: 'pi pi-book', label: 'Studying', value: 'studying' },
  { icon: 'pi pi-users', label: 'Party', value: 'party' },
  { icon: 'pi pi-car', label: 'Commuting', value: 'commuting' },
  { icon: 'pi pi-sparkles', label: 'Cooking', value: 'cooking' },
  { icon: 'pi pi-play', label: 'Gaming', value: 'gaming' },
  { icon: 'pi pi-inbox', label: 'Relaxing', value: 'relaxing' },
  { icon: 'pi pi-arrow-right', label: 'Running', value: 'running' },
] as const
