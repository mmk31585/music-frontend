import { z } from 'zod'

/**
 * Search-specific schemas match the backend search module's camelCase DTOs.
 * The catalog API uses snake_case, but the search module uses camelCase.
 * These are kept separate to avoid confusion.
 */

const SearchTrackArtistSchema = z.object({
  artistId: z.string().optional(),
  name: z.string(),
  position: z.number().optional(),
  role: z.string().optional(),
  slug: z.string().optional(),
})

const SearchGenreSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().optional(),
})

const SearchTrackSchema = z.object({
  albumId: z.string().nullable().optional(),
  artistId: z.string().nullable().optional(),
  artists: z.array(SearchTrackArtistSchema).optional(),
  audioUrl: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  durationSeconds: z.number().default(0),
  explicit: z.boolean().default(false),
  genres: z.array(SearchGenreSchema).optional(),
  id: z.string(),
  isPublic: z.boolean().optional().default(true),
  playCount: z.number().default(0),
  slug: z.string().optional(),
  title: z.string(),
  trackNumber: z.number().nullable().optional(),
})

const SearchAlbumSchema = z.object({
  artistId: z.string().nullable().optional(),
  artists: z.array(SearchTrackArtistSchema).optional(),
  coverUrl: z.string().nullable().optional(),
  id: z.string(),
  releaseDate: z.string().nullable().optional(),
  slug: z.string().optional(),
  title: z.string(),
})

const SearchArtistSchema = z.object({
  bio: z.string().nullable().optional(),
  id: z.string(),
  imageUrl: z.string().nullable().optional(),
  isVerified: z.boolean().default(false),
  monthlyListeners: z.number().default(0),
  name: z.string(),
  slug: z.string().optional(),
})

const SearchPlaylistSchema = z.object({
  coverUrl: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  id: z.string(),
  isPublic: z.boolean().nullable().optional(),
  name: z.string(),
  userId: z.string().nullable().optional(),
})

export const SearchResultSchema = z.object({
  albums: z.array(SearchAlbumSchema).optional().default([]),
  artists: z.array(SearchArtistSchema).optional().default([]),
  playlists: z.array(SearchPlaylistSchema).optional().default([]),
  query: z.string().optional(),
  tracks: z.array(SearchTrackSchema).optional().default([]),
})

export interface SearchParams {
  genre?: string
  limit?: number
  query: string
  type?: 'albums' | 'all' | 'artists' | 'tracks'
}

export type SearchResult = z.infer<typeof SearchResultSchema>
