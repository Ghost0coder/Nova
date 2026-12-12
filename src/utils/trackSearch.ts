import { MOOD_THEME_MAP, MOOD_THEMES, MoodThemeConfig } from '../data/moodThemes';
import { MoodId, Track } from '../types/music';

const MOOD_SEARCH_KEYWORDS: Record<MoodId, string[]> = {
  chill: ['chill', 'lo-fi', 'lofi', 'relax', 'relaxing', 'soft', 'laid-back', 'peaceful'],
  rock: ['rock', 'alternative', 'hard rock', 'guitar', 'alt'],
  romance: ['romance', 'romantic', 'love', 'melody', 'ballad'],
  sad: ['sad', 'emotional', 'heartbreak', 'melancholic', 'melancholy'],
  calm: ['calm', 'peaceful', 'acoustic', 'meditation', 'soothing', 'zen'],
  energetic: ['energetic', 'energy', 'high-energy', 'upbeat', 'workout', 'running'],
  party: ['party', 'dance', 'edm', 'club', 'house', 'nightlife'],
  focus: ['focus', 'instrumental', 'ambient', 'concentration', 'study', 'coding'],
};

/**
 * Returns the MoodThemeConfig matching a user search query (exact name, id, or vibe keyword).
 */
export function findMatchingMood(query: string): MoodThemeConfig | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  // Prefer direct prefix/exact match on mood id or display name first
  const direct = MOOD_THEMES.find(
    (m) => m.id === q || m.name.toLowerCase() === q || m.name.toLowerCase().startsWith(q)
  );
  if (direct) return direct;

  // Otherwise match against curated vibe keywords
  for (const mood of MOOD_THEMES) {
    const keywords = MOOD_SEARCH_KEYWORDS[mood.id] ?? [];
    if (keywords.some((kw) => kw.includes(q) || q.includes(kw))) {
      return mood;
    }
  }

  return null;
}

/**
 * Checks whether a track matches a search query across title, artist, genre, album, or mood tags.
 */
export function matchesTrackQuery(track: Track, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  if (
    track.title.toLowerCase().includes(q) ||
    track.artist.toLowerCase().includes(q) ||
    track.genre.toLowerCase().includes(q) ||
    track.album.toLowerCase().includes(q)
  ) {
    return true;
  }

  const matchedMood = findMatchingMood(q);
  if (matchedMood && track.moods?.includes(matchedMood.id)) {
    return true;
  }

  return Boolean(
    track.moods?.some((moodId) => {
      const theme = MOOD_THEME_MAP[moodId];
      const keywords = MOOD_SEARCH_KEYWORDS[moodId] ?? [];
      return (
        moodId.includes(q) ||
        theme.name.toLowerCase().includes(q) ||
        keywords.some((kw) => kw.includes(q))
      );
    })
  );
}
