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
  bgBase: string;
  bgMid: string;
  bgSurface: string;
  bgSurfaceElevated: string;
  bgChrome: string;
  bgGlowTop: string;
  bgGlowBottom: string;
  bgGlowCenter: string;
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
    bgBase: '#071422',
    bgMid: '#0D253A',
    bgSurface: 'rgba(11, 29, 46, 0.74)',
    bgSurfaceElevated: 'rgba(15, 39, 62, 0.86)',
    bgChrome: 'rgba(7, 19, 32, 0.88)',
    bgGlowTop: 'rgba(57, 198, 211, 0.30)',
    bgGlowBottom: 'rgba(45, 212, 191, 0.22)',
    bgGlowCenter: 'rgba(57, 198, 211, 0.14)',
  },
  {
    id: 'rock',
    name: 'Rock',
    subtitle: 'Rock & alternative',
    primary: '#FF7548',
    secondary: '#FFAA55',
    glow: '#FF754855',
    imageUrl: rockImg,
    bgBase: '#160907',
    bgMid: '#2A110A',
    bgSurface: 'rgba(34, 15, 11, 0.74)',
    bgSurfaceElevated: 'rgba(46, 20, 14, 0.86)',
    bgChrome: 'rgba(20, 8, 6, 0.88)',
    bgGlowTop: 'rgba(255, 117, 72, 0.32)',
    bgGlowBottom: 'rgba(220, 48, 38, 0.25)',
    bgGlowCenter: 'rgba(255, 140, 66, 0.14)',
  },
  {
    id: 'romance',
    name: 'Romance',
    subtitle: 'Romantic & warm',
    primary: '#F36AB5',
    secondary: '#FF9ACB',
    glow: '#F36AB555',
    imageUrl: romanceImg,
    bgBase: '#180814',
    bgMid: '#2D0E23',
    bgSurface: 'rgba(36, 13, 30, 0.74)',
    bgSurfaceElevated: 'rgba(49, 18, 41, 0.86)',
    bgChrome: 'rgba(22, 7, 18, 0.88)',
    bgGlowTop: 'rgba(243, 106, 181, 0.34)',
    bgGlowBottom: 'rgba(219, 39, 119, 0.26)',
    bgGlowCenter: 'rgba(255, 154, 203, 0.15)',
  },
  {
    id: 'sad',
    name: 'Sad',
    subtitle: 'Emotional & melancholic',
    primary: '#668FEA',
    secondary: '#9BB9FF',
    glow: '#668FEA55',
    imageUrl: sadImg,
    bgBase: '#081024',
    bgMid: '#111E40',
    bgSurface: 'rgba(14, 24, 52, 0.74)',
    bgSurfaceElevated: 'rgba(19, 33, 69, 0.86)',
    bgChrome: 'rgba(8, 15, 34, 0.88)',
    bgGlowTop: 'rgba(102, 143, 234, 0.30)',
    bgGlowBottom: 'rgba(79, 70, 229, 0.24)',
    bgGlowCenter: 'rgba(155, 185, 255, 0.14)',
  },
  {
    id: 'calm',
    name: 'Calm',
    subtitle: 'Peaceful & soothing',
    primary: '#62C98A',
    secondary: '#A1E5B5',
    glow: '#62C98A55',
    imageUrl: calmImg,
    bgBase: '#061610',
    bgMid: '#0B281D',
    bgSurface: 'rgba(10, 32, 24, 0.74)',
    bgSurfaceElevated: 'rgba(14, 44, 33, 0.86)',
    bgChrome: 'rgba(6, 20, 15, 0.88)',
    bgGlowTop: 'rgba(98, 201, 138, 0.30)',
    bgGlowBottom: 'rgba(16, 185, 129, 0.24)',
    bgGlowCenter: 'rgba(161, 229, 181, 0.14)',
  },
  {
    id: 'energetic',
    name: 'Energetic',
    subtitle: 'High-energy drive',
    primary: '#F5B942',
    secondary: '#FFD778',
    glow: '#F5B94255',
    imageUrl: energeticImg,
    bgBase: '#161207',
    bgMid: '#281F0B',
    bgSurface: 'rgba(34, 27, 11, 0.74)',
    bgSurfaceElevated: 'rgba(46, 36, 15, 0.86)',
    bgChrome: 'rgba(20, 16, 6, 0.88)',
    bgGlowTop: 'rgba(245, 185, 66, 0.30)',
    bgGlowBottom: 'rgba(234, 88, 12, 0.24)',
    bgGlowCenter: 'rgba(255, 215, 120, 0.14)',
  },
  {
    id: 'party',
    name: 'Party',
    subtitle: 'Dance & nightlife',
    primary: '#A66BFA',
    secondary: '#D0A6FF',
    glow: '#A66BFA55',
    imageUrl: partyImg,
    bgBase: '#120822',
    bgMid: '#210F3D',
    bgSurface: 'rgba(28, 13, 50, 0.74)',
    bgSurfaceElevated: 'rgba(38, 18, 67, 0.86)',
    bgChrome: 'rgba(16, 7, 30, 0.88)',
    bgGlowTop: 'rgba(166, 107, 250, 0.34)',
    bgGlowBottom: 'rgba(217, 70, 239, 0.25)',
    bgGlowCenter: 'rgba(208, 166, 255, 0.15)',
  },
  {
    id: 'focus',
    name: 'Focus',
    subtitle: 'Deep concentration',
    primary: '#49A9E8',
    secondary: '#8AD4FF',
    glow: '#49A9E855',
    imageUrl: focusImg,
    bgBase: '#071324',
    bgMid: '#0D2240',
    bgSurface: 'rgba(11, 27, 51, 0.74)',
    bgSurfaceElevated: 'rgba(16, 37, 69, 0.86)',
    bgChrome: 'rgba(7, 17, 33, 0.88)',
    bgGlowTop: 'rgba(73, 169, 232, 0.32)',
    bgGlowBottom: 'rgba(56, 189, 248, 0.24)',
    bgGlowCenter: 'rgba(138, 212, 255, 0.14)',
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
