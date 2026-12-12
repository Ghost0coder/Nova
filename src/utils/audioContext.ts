/**
 * Shared Web Audio API context and decoded AudioBuffer cache across Nova workspaces.
 * Prevents duplicate AudioContext allocations and repeated audio synthesis/decoding
 * when navigating between pages or re-entering Studio / Mixing.
 */

let sharedAudioCtx: AudioContext | null = null;
let sharedDecodeOfflineCtx: OfflineAudioContext | null = null;

export const decodedAudioBufferCache = new Map<string, AudioBuffer>();
export const decodedPeaksCache = new Map<string, number[]>();
export const decodedNormalizeCache = new Map<string, number>();
export const failedAudioDecodeIds = new Set<string>();

/**
 * Returns the single shared live AudioContext, resuming cleanly if suspended.
 */
export function getSharedAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioContext();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Returns a lightweight BaseAudioContext strictly for non-playback `decodeAudioData`
 * without waking or blocking live hardware playback until the user starts audio.
 */
export function getSharedDecodeContext(): BaseAudioContext {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  if (!sharedDecodeOfflineCtx) {
    sharedDecodeOfflineCtx = new OfflineAudioContext(1, 1024, 44100);
  }
  return sharedDecodeOfflineCtx;
}
