export type DeckId = 'A' | 'B';

export interface DjHotCue {
  slot: number; // 1..4
  timeSec: number;
  color: string;
}

export interface DjEqState {
  low: number; // -24 to +12 dB
  mid: number; // -24 to +12 dB
  high: number; // -24 to +12 dB
}

export interface DjDeckState {
  id: DeckId;
  mediaId: string | null;
  title: string;
  artist: string;
  format: string;
  artworkUrl?: string;
  coverGradient?: string;
  baseBpm: number;
  musicalKey: string;
  durationSec: number;
  currentTimeSec: number;
  isPlaying: boolean;
  volume: number; // 0 to 1
  gainDb: number; // -12 to +12 dB
  eq: DjEqState;
  filterValue: number; // -1 (LPF) to +1 (HPF), 0 = neutral
  tempoPct: number; // -50 to +50 %
  keyLock: boolean;
  vinylMode: boolean; // true = platter scratches, false = bends pitch
  cuePointSec: number;
  hotCues: DjHotCue[];
  loopActive: boolean;
  loopBeats: number; // 0.5, 1, 2, 4, 8
  loopStartSec: number;
  loopEndSec: number;
  jogAngleDeg: number;
  scratchVelocity: number; // deg/s when scratching
  error?: string | null;
}

export interface DjMeterReading {
  left: number; // 0..1 RMS
  right: number; // 0..1 RMS
  peakLeft: number; // 0..1 peak hold
  peakRight: number; // 0..1 peak hold
  clip: boolean;
}

export interface DjAudioBandSnapshot {
  rms: number;
  truePeak: number;
  lowEnergy: number;
  midEnergy: number;
  highEnergy: number;
}
