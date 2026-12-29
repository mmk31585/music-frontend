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
  artists: z.array(SearchTrackArtistSchema).nullable().optional().transform((v) => v ?? []),
  audioUrl: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  durationSeconds: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  explicit: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  genres: z.array(SearchGenreSchema).nullable().optional().transform((v) => v ?? []),
  id: z.union([z.string(), z.number()]).transform(String),
  isPublic: z.boolean().nullable().optional().transform((v) => v ?? true),
  playCount: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  slug: z.string().nullable().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
  trackNumber: z.number().nullable().optional(),
})

const SearchAlbumSchema = z.object({
  artistId: z.string().nullable().optional(),
  artists: z.array(SearchTrackArtistSchema).nullable().optional().transform((v) => v ?? []),
  coverUrl: z.string().nullable().optional(),
  id: z.union([z.string(), z.number()]).transform(String),
  releaseDate: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
})

const SearchArtistSchema = z.object({
  bio: z.string().nullable().optional(),
  id: z.union([z.string(), z.number()]).transform(String),
  imageUrl: z.string().nullable().optional(),
  isVerified: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  monthlyListeners: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  name: z.string().nullable().optional().transform((v) => v ?? ''),
  slug: z.string().nullable().optional(),
})

const SearchPlaylistSchema = z.object({
  coverUrl: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  id: z.union([z.string(), z.number()]).transform(String),
  isPublic: z.boolean().nullable().optional(),
  name: z.string().nullable().optional().transform((v) => v ?? ''),
  userId: z.string().nullable().optional(),
})

export const SearchResultSchema = z.object({
  albums: z.array(SearchAlbumSchema).nullable().optional().catch([]).transform((v) => v ?? []),
  artists: z.array(SearchArtistSchema).nullable().optional().catch([]).transform((v) => v ?? []),
  playlists: z.array(SearchPlaylistSchema).nullable().optional().catch([]).transform((v) => v ?? []),
  query: z.string().nullable().optional(),
  tracks: z.array(SearchTrackSchema).nullable().optional().catch([]).transform((v) => v ?? []),
})

export interface SearchParams {
  genre?: string
  limit?: number
  query: string
  type?: 'albums' | 'all' | 'artists' | 'tracks'
}

export type SearchResult = z.infer<typeof SearchResultSchema>
