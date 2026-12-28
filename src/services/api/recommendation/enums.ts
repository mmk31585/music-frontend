export enum RecommendationApiRoutes {
  BEST = '/recommendations/best',
  BY_ARTIST = '/recommendations/artist/:artistId',
  BY_GENRE = '/recommendations/genre/:genre',
  DISCOVER_WEEKLY = '/recommendations/discover-weekly',
  FOR_YOU = '/recommendations/for-you',
  HOME = '/recommendations/home',
  PERSONALIZED = '/recommendations/personalized',
  POPULAR = '/recommendations/popular',
  RECENT = '/recommendations/recent',
  SIMILAR = '/recommendations/similar/:trackId',
  STATS = '/recommendations/stats',
}
