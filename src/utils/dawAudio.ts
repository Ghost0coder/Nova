import { DawClip, DawMediaItem, DawTrack } from '../types/daw';
import { Track } from '../types/music';
import { getOrCreateTrackAudioUrl } from './synthAudio';

/**
 * Extracts real normalized PCM amplitude peaks from a decoded Web Audio buffer.
 */
export function extractRealWaveformPeaks(buffer: AudioBuffer, bars = 240): number[] {
  const channelCount = buffer.numberOfChannels;
  if (channelCount === 0 || buffer.length === 0) {
    return Array.from({ length: bars }, () => 0.15);
  }

  const ch0 = buffer.getChannelData(0);
  const ch1 = channelCount > 1 ? buffer.getChannelData(1) : null;
  const blockSize = Math.max(1, Math.floor(buffer.length / bars));
  const rawPeaks: number[] = [];
  let maxAmp = 0.001;

  for (let i = 0; i < bars; i += 1) {
    const start = i * blockSize;
    const end = Math.min(buffer.length, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 48));
    let peak = 0;

    for (let j = start; j < end; j += step) {
      const s = ch1 ? (Math.abs(ch0[j]) + Math.abs(ch1[j])) * 0.5 : Math.abs(ch0[j]);
      if (s > peak) peak = s;
    }

    if (peak > maxAmp) maxAmp = peak;
    rawPeaks.push(peak);
  }

  // Normalize slightly for crisp visual contrast while staying faithful to true dynamics
  return rawPeaks.map((p) => Number(Math.max(0.08, Math.min(1, p / maxAmp)).toFixed(3)));
}

/**
 * Computes gain multiplier needed to bring an AudioBuffer peak close to -0.5 dBFS.
 */
export function computeNormalizeGain(buffer: AudioBuffer): number {
  let maxPeak = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
    const data = buffer.getChannelData(ch);
    const step = Math.max(1, Math.floor(data.length / 20000));
    for (let i = 0; i < data.length; i += step) {
      const a = Math.abs(data[i]);
      if (a > maxPeak) maxPeak = a;
    }
  }
  if (maxPeak < 0.01) return 1;
  return Number(Math.min(2.5, 0.92 / maxPeak).toFixed(2));
}

/**
 * Decodes an AudioBuffer cleanly from either a media item URL or a Nova catalog track.
 */
export async function decodeMediaBuffer(
  ctx: BaseAudioContext,
  media: DawMediaItem,
  catalogTracks: Track[]
): Promise<AudioBuffer | null> {
  const catalogTrack = catalogTracks.find((t) => t.id === media.sourceTrackId);
  const url = media.audioUrl || (catalogTrack ? getOrCreateTrackAudioUrl(catalogTrack) : undefined);
  if (!url) return null;

  const response = await fetch(url);
  if (!response.ok) return null;
  const arrayBuffer = await response.arrayBuffer();
  return await ctx.decodeAudioData(arrayBuffer);
}

/**
 * Slices cached whole-media peaks cleanly to match trimmed/split clip boundaries.
 */
export function slicePeaksForClip(
  mediaPeaks: number[],
  trimStartSec: number,
  durationSec: number,
  totalDurationSec: number
): number[] {
  if (mediaPeaks.length === 0 || totalDurationSec <= 0) return [0.25, 0.4, 0.3];
  const startRatio = Math.max(0, Math.min(0.98, trimStartSec / totalDurationSec));
  const endRatio = Math.max(
    startRatio + 0.02,
    Math.min(1, (trimStartSec + durationSec) / totalDurationSec)
  );
  const startIdx = Math.floor(startRatio * mediaPeaks.length);
  const endIdx = Math.max(startIdx + 2, Math.ceil(endRatio * mediaPeaks.length));
  return mediaPeaks.slice(startIdx, endIdx);
}

/**
 * Encodes an AudioBuffer (mono or stereo) into a standard 16-bit PCM WAV Blob.
 */
export function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels || 1);
  const sampleRate = buffer.sampleRate;
  const frameCount = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = frameCount * blockAlign;
  const arrayBuf = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels = Array.from({ length: numChannels }, (_, idx) => buffer.getChannelData(idx));
  let offset = 44;
  for (let i = 0; i < frameCount; i += 1) {
    for (let c = 0; c < numChannels; c += 1) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuf], { type: 'audio/wav' });
}

/**
 * Renders the multi-track project offline through Web Audio OfflineAudioContext,
 * preserving every clip offset, trim, split, fade envelope, normalize, pan, mute, solo, and master level.
 */
export async function renderDawMixToWavBlob({
  tracks,
  clips,
  mediaItems,
  catalogTracks,
  bufferCache,
  masterVolume,
  masterMuted,
}: {
  tracks: DawTrack[];
  clips: DawClip[];
  mediaItems: DawMediaItem[];
  catalogTracks: Track[];
  bufferCache: Map<string, AudioBuffer>;
  masterVolume: number;
  masterMuted: boolean;
}): Promise<Blob> {
  const sampleRate = 44100;
  const hasSolo = tracks.some((t) => t.solo);

  const audibleClips = clips.filter((clip) => {
    const tr = tracks.find((t) => t.id === clip.trackId);
    if (!tr) return false;
    return !tr.muted && (!hasSolo || tr.solo);
  });

  const projectEndSec = Math.max(
    4,
    clips.reduce((max, c) => Math.max(max, c.startSec + c.durationSec), 0)
  );
  const totalSamples = Math.ceil(projectEndSec * sampleRate);

  const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);
  const masterGain = offlineCtx.createGain();
  masterGain.gain.value = masterMuted ? 0 : masterVolume;
  masterGain.connect(offlineCtx.destination);

  for (const clip of audibleClips) {
    const track = tracks.find((t) => t.id === clip.trackId);
    const media = mediaItems.find((m) => m.id === clip.mediaId);
    if (!track || !media) continue;

    let buf = bufferCache.get(media.id) ?? null;
    if (!buf) {
      try {
        buf = await decodeMediaBuffer(offlineCtx, media, catalogTracks);
        if (buf) bufferCache.set(media.id, buf);
      } catch {
        buf = null;
      }
    }
    if (!buf) continue;

    const source = offlineCtx.createBufferSource();
    source.buffer = buf;

    const normMultiplier = clip.normalize ? media.normalizeGain || 1.2 : 1;
    const baseGain = Math.max(0, clip.volume * track.volume * normMultiplier);

    const clipGain = offlineCtx.createGain();
    const t0 = Math.max(0, clip.startSec);
    const playableDur = Math.max(0.05, Math.min(clip.durationSec, buf.duration - clip.trimStartSec));
    const tEnd = t0 + playableDur;

    const fadeIn = Math.min(clip.fadeInSec, playableDur * 0.48);
    const fadeOut = Math.min(clip.fadeOutSec, playableDur * 0.48);

    if (fadeIn > 0.01) {
      clipGain.gain.setValueAtTime(0.0001, t0);
      clipGain.gain.linearRampToValueAtTime(baseGain, t0 + fadeIn);
    } else {
      clipGain.gain.setValueAtTime(baseGain, t0);
    }

    if (fadeOut > 0.01) {
      const fadeOutStart = Math.max(t0 + fadeIn, tEnd - fadeOut);
      clipGain.gain.setValueAtTime(baseGain, fadeOutStart);
      clipGain.gain.linearRampToValueAtTime(0.0001, tEnd);
    }

    const panner = offlineCtx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, clip.pan + track.pan));

    source.connect(clipGain);
    clipGain.connect(panner);
    panner.connect(masterGain);

    source.start(t0, Math.max(0, clip.trimStartSec), playableDur);
  }

  const renderedBuffer = await offlineCtx.startRendering();
  return encodeAudioBufferToWav(renderedBuffer);
}
