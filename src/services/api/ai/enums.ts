export enum AIApiRoutes {
  ANALYZE_MOOD = '/ai/moods',
  GENERATE_EMBEDDING = '/ai/embeddings',
  GENERATE_PLAYLIST = '/ai/playlists/generate',
  GET_MOOD = '/ai/moods/:trackId',
  SIMILAR_BY_EMBEDDING = '/ai/similar/embedding/:trackId',
  SIMILAR_BY_MOOD = '/ai/similar/mood/:trackId',
}
