import chillImg from '../assets/mood-chill.jpg';
import rockImg from '../assets/mood-rock.jpg';
import romanceImg from '../assets/mood-romance.jpg';
import sadImg from '../assets/mood-sad.jpg';
import calmImg from '../assets/mood-calm.jpg';
import energeticImg from '../assets/mood-energetic.jpg';
import partyImg from '../assets/mood-party.jpg';
import focusImg from '../assets/mood-focus.jpg';
import { MoodId } from '../types/music';

export interface MoodThemeConfig {
  id: MoodId;
  name: string;
  subtitle: string;
  primary: string;
  secondary: string;
  glow: string;
  imageUrl: string;
}

export const DEFAULT_MOOD: MoodId = 'chill';

export const MOOD_THEMES: MoodThemeConfig[] = [
  {
    id: 'chill',
    name: 'Chill',
    subtitle: 'Relaxing & laid-back',
    primary: '#39C6D3',
    secondary: '#78E5E8',
    glow: '#39C6D355',
    imageUrl: chillImg,
  },
  {
    id: 'rock',
    name: 'Rock',
    subtitle: 'Rock & alternative',
    primary: '#FF7548',
    secondary: '#FFAA55',
    glow: '#FF754855',
    imageUrl: rockImg,
  },
  {
    id: 'romance',
    name: 'Romance',
    subtitle: 'Romantic & warm',
    primary: '#F36AB5',
    secondary: '#FF9ACB',
    glow: '#F36AB555',
    imageUrl: romanceImg,
  },
  {
    id: 'sad',
    name: 'Sad',
    subtitle: 'Emotional & melancholic',
    primary: '#668FEA',
    secondary: '#9BB9FF',
    glow: '#668FEA55',
    imageUrl: sadImg,
  },
  {
    id: 'calm',
    name: 'Calm',
    subtitle: 'Peaceful & soothing',
    primary: '#62C98A',
    secondary: '#A1E5B5',
    glow: '#62C98A55',
    imageUrl: calmImg,
  },
  {
    id: 'energetic',
    name: 'Energetic',
    subtitle: 'High-energy drive',
    primary: '#F5B942',
    secondary: '#FFD778',
    glow: '#F5B94255',
    imageUrl: energeticImg,
  },
  {
    id: 'party',
    name: 'Party',
    subtitle: 'Dance & nightlife',
    primary: '#A66BFA',
    secondary: '#D0A6FF',
    glow: '#A66BFA55',
    imageUrl: partyImg,
  },
  {
    id: 'focus',
    name: 'Focus',
    subtitle: 'Deep concentration',
    primary: '#49A9E8',
    secondary: '#8AD4FF',
    glow: '#49A9E855',
    imageUrl: focusImg,
  },
];

export const MOOD_THEME_MAP: Record<MoodId, MoodThemeConfig> = MOOD_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodId, MoodThemeConfig>
);

export function isValidMoodId(value: string | null): value is MoodId {
  return Boolean(value && value in MOOD_THEME_MAP);
}
