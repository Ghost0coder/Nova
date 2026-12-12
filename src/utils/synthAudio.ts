import { Track } from '../types/music';

/**
 * Generates a real playable WAV Blob URL in memory for sample tracks
 * so HTMLAudioElement playback, seeking, volume, and downloads work cleanly
 * with zero backend or external APIs.
 */
const synthUrlCache = new Map<string, string>();

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function getOrCreateTrackAudioUrl(track: Track): string {
  if (track.audioUrl) return track.audioUrl;
  const cached = synthUrlCache.get(track.id);
  if (cached) return cached;

  const sampleRate = 22050;
  // Render exact track duration (capped at 45s for fast instant synthesis while matching player clock)
  const renderSeconds = Math.min(Math.max(track.duration, 16), 36);
  const totalSamples = Math.floor(sampleRate * renderSeconds);
  const samples = new Float32Array(totalSamples);

  const preset = track.synthPreset ?? {
    baseFreq: 196,
    chordOffsets: [0, 3, 7, 10],
    tempo: track.bpm || 110,
    timbre: 'pad' as const,
  };

  const beatDuration = 60 / preset.tempo;
  const chordDuration = beatDuration * 4;
  const progression = [0, -2, -4, 3];

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    const chordIdx = Math.floor(t / chordDuration) % progression.length;
    const rootSemis = progression[chordIdx];
    const beatPos = (t % beatDuration) / beatDuration;
    const envelope = Math.exp(-beatPos * 2.2) * 0.45 + 0.55;

    let sum = 0;
    for (let c = 0; c < preset.chordOffsets.length; c += 1) {
      const semi = rootSemis + preset.chordOffsets[c];
      const freq = preset.baseFreq * Math.pow(2, semi / 12);
      const phase = 2 * Math.PI * freq * t;

      if (preset.timbre === 'pulse') {
        sum += Math.sin(phase) * 0.65 + Math.sin(phase * 2) * 0.22;
      } else if (preset.timbre === 'bright') {
        sum += Math.sin(phase) * 0.6 + Math.sin(phase * 1.5) * 0.2 + Math.sin(phase * 3) * 0.12;
      } else if (preset.timbre === 'warm') {
        sum += Math.sin(phase) * 0.75 + Math.sin(phase * 0.5) * 0.25;
      } else {
        sum += Math.sin(phase) * 0.7 + Math.sin(phase * 2.01) * 0.18;
      }
    }

    // Gentle rhythmic pulse, bass root & natural phrase/section dynamics for authentic audio waveforms
    const bassFreq = (preset.baseFreq / 2) * Math.pow(2, rootSemis / 12);
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-beatPos * 3.5) * 0.35;

    const sectionPhase = (t / renderSeconds);
    const sectionDynamics =
      0.42 +
      0.38 * Math.sin(Math.PI * sectionPhase) +
      0.24 * Math.sin(2 * Math.PI * sectionPhase * 2.5 + preset.baseFreq * 0.03) +
      0.16 * Math.exp(-((t % (beatDuration * 2)) * 5.5));

    // Fade in/out edges cleanly
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, (renderSeconds - t) / 0.6);

    samples[i] =
      ((sum / preset.chordOffsets.length) * envelope * 0.45 + bass) *
      Math.max(0.18, Math.min(1.15, sectionDynamics)) *
      fadeIn *
      fadeOut;
  }

  const blob = encodeWav(samples, sampleRate);
  const url = URL.createObjectURL(blob);
  synthUrlCache.set(track.id, url);
  return url;
}

/**
 * Extracts embedded ID3v2 APIC cover artwork from an MP3/audio file header if present.
 */
async function extractEmbeddedArtwork(file: File): Promise<string | undefined> {
  try {
    const headerSlice = await file.slice(0, 512 * 1024).arrayBuffer();
    const bytes = new Uint8Array(headerSlice);
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
      return undefined;
    }

    const version = bytes[3];
    const tagSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);

    let offset = 10;
    const limit = Math.min(bytes.length, 10 + tagSize);

    while (offset + 10 < limit) {
      const frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      const frameSize =
        version === 4
          ? ((bytes[offset + 4] & 0x7f) << 21) |
            ((bytes[offset + 5] & 0x7f) << 14) |
            ((bytes[offset + 6] & 0x7f) << 7) |
            (bytes[offset + 7] & 0x7f)
          : (bytes[offset + 4] << 24) |
            (bytes[offset + 5] << 16) |
            (bytes[offset + 6] << 8) |
            bytes[offset + 7];

      const dataStart = offset + 10;
      const dataEnd = Math.min(bytes.length, dataStart + frameSize);

      if (frameId === 'APIC' && frameSize > 4 && dataEnd > dataStart) {
        let pos = dataStart;
        const encoding = bytes[pos++];
        let mime = '';
        while (pos < dataEnd && bytes[pos] !== 0) {
          mime += String.fromCharCode(bytes[pos++]);
        }
        pos += 1; // null terminator
        pos += 1; // picture type

        // Skip description string
        if (encoding === 1 || encoding === 2) {
          while (pos + 1 < dataEnd && !(bytes[pos] === 0 && bytes[pos + 1] === 0)) {
            pos += 2;
          }
          pos += 2;
        } else {
          while (pos < dataEnd && bytes[pos] !== 0) {
            pos += 1;
          }
          pos += 1;
        }

        if (pos < dataEnd) {
          const imgBytes = bytes.slice(pos, dataEnd);
          const blob = new Blob([imgBytes], { type: mime || 'image/jpeg' });
          return URL.createObjectURL(blob);
        }
      }

      if (frameSize <= 0) break;
      offset += 10 + frameSize;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function readAudioFileMetadata(
  file: File
): Promise<{
  audioUrl: string;
  duration: number;
  title: string;
  format: string;
  artworkUrl?: string;
}> {
  const audioUrl = URL.createObjectURL(file);
  const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const extMatch = file.name.match(/\.([^/.]+)$/);
  const format = extMatch ? extMatch[1].toUpperCase() : 'AUDIO';

  const [duration, artworkUrl] = await Promise.all([
    new Promise<number>((resolve) => {
      const audio = new Audio();
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : 180;
        resolve(dur);
      };
      audio.onerror = () => resolve(180);
      audio.src = audioUrl;
    }),
    extractEmbeddedArtwork(file),
  ]);

  return {
    audioUrl,
    duration,
    title: cleanName || 'Untitled Audio',
    format,
    artworkUrl,
  };
}
