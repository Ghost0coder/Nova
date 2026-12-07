export type PageId =
  | 'home'
  | 'library'
  | 'studio'
  | 'mixing'
  | 'profile';

export type LibrarySection = 'all' | 'liked' | 'playlists' | 'downloads';

export type RepeatMode = 'off' | 'all' | 'one';

export type MoodId =
  | 'chill'
  | 'rock'
  | 'romance'
  | 'sad'
  | 'calm'
  | 'energetic'
  | 'party'
  | 'focus';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  moods?: MoodId[];
  duration: number; // in seconds
  bpm: number;
  musicalKey: string;
  coverGradient: string;
  artworkUrl?: string;
  accentColor: string;
  audioUrl?: string;
  isUploaded?: boolean;
  fileSizeBytes?: number;
  fileFormat?: string;
  fileName?: string;
  trending?: boolean;
  plays?: number;
  lyrics?: { time: number; text: string }[];
  synthPreset?: {
    baseFreq: number;
    chordOffsets: number[];
    tempo: number;
    timbre: 'pad' | 'pulse' | 'warm' | 'bright';
  };
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number;
  genre: string;
  coverGradient: string;
  trackIds: string[];
}

export interface Artist {
  id: string;
  name: string;
  specialty: string;
  followers: string;
  avatarGradient: string;
  verified: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverGradient: string;
  trackIds: string[];
  createdAt: string;
}

export type DownloadStatus = 'completed' | 'downloading' | 'paused' | 'queued';

export interface DownloadItem {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  format: string;
  sizeBytes: number;
  progress: number; // 0 to 100
  status: DownloadStatus;
  downloadedAt: string;
  isUploadedSource?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
  category: 'studio' | 'download' | 'mix' | 'system';
}

export interface MixTrack {
  id: string;
  name: string;
  sourceTrackId?: string;
  audioUrl?: string;
  color: string;
  volume: number; // 0 to 1
  pan: number; // -1 to 1
  muted: boolean;
  solo: boolean;
  startOffsetSec: number; // timeline start position
  durationSec: number;
  peaks: number[];
}

export interface UserProfile {
  name: string;
  handle: string;
  email: string;
  bio: string;
  role: string;
  plan: string;
  audioQuality: 'lossless' | 'high' | 'standard';
  exportFormat: 'wav' | 'flac' | 'mp3';
  crossfadeSeconds: number;
  lowLatencyAudio: boolean;
  autoNormalize: boolean;
  emailAlerts: boolean;
  studioAlerts: boolean;
}
