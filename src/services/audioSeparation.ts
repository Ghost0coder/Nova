import { Track } from '../types/music';

export type SeparationTarget =
  | 'bgm_instrumental'
  | 'vocals_acapella'
  | 'specific_instrument'
  | 'karaoke_version';

export type SpecificInstrumentStem =
  | 'drums'
  | 'bass'
  | 'guitar'
  | 'piano'
  | 'other';

export interface InstrumentStemChoice {
  id: SpecificInstrumentStem;
  label: string;
  description: string;
}

export const SPECIFIC_INSTRUMENT_STEMS: InstrumentStemChoice[] = [
  { id: 'drums', label: 'Drums', description: 'Kick, snare, hats & percussion bus' },
  { id: 'bass', label: 'Bass', description: 'Sub-bass & electric/synth bassline' },
  { id: 'guitar', label: 'Guitar', description: 'Acoustic & electric guitar layers' },
  { id: 'piano', label: 'Piano', description: 'Piano, keys & harmonic pads' },
  {
    id: 'other',
    label: 'Other available instruments',
    description: 'Strings, synths, brass & residual instrument stems',
  },
];

export interface SeparationJobRequest {
  track: Track;
  target: SeparationTarget;
  instruments?: SpecificInstrumentStem[];
  outputFormat: 'mp3' | 'wav' | 'flac';
}

export interface SeparationEngineCapabilities {
  backendConnected: boolean;
  engineName: string;
  supportedTargets: SeparationTarget[];
  statusMessage: string;
}

export interface SeparationJobResponse {
  available: boolean;
  status: 'unavailable' | 'queued' | 'completed';
  target: SeparationTarget;
  label: string;
  reason: string;
}

/**
 * Stage 1 Frontend Architecture:
 * Exposes capability discovery and typed job dispatch for future AI stem
 * separation backend integration without fabricating fake separated audio files.
 */
export function getAudioSeparationCapabilities(): SeparationEngineCapabilities {
  return {
    backendConnected: false,
    engineName: 'Nova AI Stem Engine (Pending Backend Integration)',
    supportedTargets: [
      'bgm_instrumental',
      'vocals_acapella',
      'specific_instrument',
      'karaoke_version',
    ],
    statusMessage:
      'AI audio separation processing is not yet available in Stage 1 (frontend-only). Connect the Nova AI processing API in Stage 2 to generate separated stems.',
  };
}

const TARGET_LABELS: Record<SeparationTarget, string> = {
  bgm_instrumental: 'BGM / Instrumental',
  vocals_acapella: 'Vocals (Acapella)',
  specific_instrument: 'Specific Instrument Stem',
  karaoke_version: 'Karaoke Version',
};

export async function requestAudioSeparation(
  request: SeparationJobRequest
): Promise<SeparationJobResponse> {
  const capabilities = getAudioSeparationCapabilities();
  const baseLabel = TARGET_LABELS[request.target];
  const detail =
    request.target === 'specific_instrument' && request.instruments?.length
      ? `${baseLabel} (${request.instruments.join(', ')})`
      : baseLabel;

  // Stage 1: Do not synthesize or download fake separated audio files.
  if (!capabilities.backendConnected) {
    return {
      available: false,
      status: 'unavailable',
      target: request.target,
      label: detail,
      reason: `${detail} requires AI stem separation processing, which is not yet available in Stage 1.`,
    };
  }

  return {
    available: false,
    status: 'unavailable',
    target: request.target,
    label: detail,
    reason: capabilities.statusMessage,
  };
}
