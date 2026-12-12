export interface DawTrack {
  id: string;
  name: string;
  volume: number; // 0 to 1.25
  pan: number; // -1 to 1
  muted: boolean;
  solo: boolean;
  color: string;
}

export interface DawMediaItem {
  id: string;
  name: string;
  durationSec: number;
  sizeBytes: number;
  format: string;
  sourceTrackId?: string;
  audioUrl?: string;
  isRecording?: boolean;
  peaks: number[];
  normalizeGain: number;
  color: string;
}

export interface DawClip {
  id: string;
  trackId: string;
  mediaId: string;
  name: string;
  startSec: number; // position on timeline
  trimStartSec: number; // offset inside media source
  durationSec: number; // clip length on timeline
  maxMediaDurationSec: number;
  volume: number; // 0 to 1.5
  pan: number; // -1 to 1
  fadeInSec: number;
  fadeOutSec: number;
  normalize: boolean;
  peaks: number[];
  color: string;
}

export interface DawSnapshot {
  projectName: string;
  tracks: DawTrack[];
  clips: DawClip[];
}

export type MediaFilter = 'all' | 'used' | 'unused';
