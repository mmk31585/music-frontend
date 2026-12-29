import { describe, expect, it, vi } from 'vitest'

const { mockUseRequest } = vi.hoisted(() => ({
  mockUseRequest: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/composables/useRequest', () => ({
  useRequest: mockUseRequest,
}))

import {
  ImportApiRoutes,
  importSpotifyMetadata,
  SpotifyMetadataImportResponseSchema,
  useImportApi,
} from '@/services/api/importcmd'

describe('importcmd Spotify metadata API', () => {
  it('exposes the canonical SPOTIFY_METADATA route', () => {
    expect(ImportApiRoutes.SPOTIFY_METADATA).toBe('/admin/import/spotify-metadata')
  })

  it('sends trimmed url and optional limit via POST with schema validation', async () => {
    mockUseRequest.mockClear()

    await importSpotifyMetadata({
      limit: 25,
      url: '  https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M  ',
    })

    expect(mockUseRequest).toHaveBeenCalledWith(
      '/admin/import/spotify-metadata',
      {
        data: {
          limit: 25,
          url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
        },
        method: 'POST',
      },
      {
        schema: SpotifyMetadataImportResponseSchema,
        silent: true,
      },
    )
  })

  it('omits limit when not provided and is exposed on useImportApi()', async () => {
    mockUseRequest.mockClear()

    await useImportApi().importSpotifyMetadata({
      url: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT',
    })

    expect(mockUseRequest).toHaveBeenCalledWith(
      '/admin/import/spotify-metadata',
      {
        data: {
          url: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT',
        },
        method: 'POST',
      },
      {
        schema: SpotifyMetadataImportResponseSchema,
        silent: true,
      },
    )
  })

  it('parses full and resilient minimal responses via SpotifyMetadataImportResponseSchema', () => {
    const full = SpotifyMetadataImportResponseSchema.parse({
      created: 2,
      drafts: [
        { artist: 'Shajarian', id: 'draft_1', status: 'pending_review', title: 'Morgh-e Sahar' },
        { artist: 'Kayhan Kalhor', duplicate: true, title: 'Silent City' },
        { artist: 'Unknown', error: 'missing metadata', title: 'Bad Track' },
      ],
      failed: 1,
      kind: 'playlist',
      name: 'Tehran Nights',
      skipped_duplicates: 1,
      total: 4,
    })

    expect(full.kind).toBe('playlist')
    expect(full.name).toBe('Tehran Nights')
    expect(full.drafts).toHaveLength(3)
    expect(full.drafts[1]?.duplicate).toBe(true)

    const minimal = SpotifyMetadataImportResponseSchema.parse({
      created: 1,
      drafts: null,
      failed: 0,
      kind: 'track',
      name: null,
      skipped_duplicates: 0,
      total: 1,
    })

    expect(minimal.kind).toBe('track')
    expect(minimal.name).toBeUndefined()
    expect(minimal.drafts).toEqual([])

    expect(() =>
      SpotifyMetadataImportResponseSchema.parse({
        created: 0,
        failed: 0,
        kind: 'album',
        skipped_duplicates: 0,
        total: 0,
      }),
    ).toThrow()
  })
})
