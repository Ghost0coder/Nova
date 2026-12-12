import { useEffect, useRef } from 'react';

interface DawWaveformCanvasProps {
  audioBuffer: AudioBuffer | null;
  fallbackPeaks: number[];
  trimStartSec: number;
  durationSec: number;
  clipVolume: number;
  trackVolume: number;
  normalizeGain: number;
  normalized: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  widthPx: number;
  heightPx: number;
  primaryColor: string;
  secondaryColor: string;
  isSelected: boolean;
  isMuted: boolean;
  playbackProgressRatio: number | null; // 0..1 when playhead is inside clip
}

interface SampleSlice {
  min: number;
  max: number;
  rms: number;
}

export function DawWaveformCanvas({
  audioBuffer,
  fallbackPeaks,
  trimStartSec,
  durationSec,
  clipVolume,
  trackVolume,
  normalizeGain,
  normalized,
  fadeInSec,
  fadeOutSec,
  widthPx,
  heightPx,
  primaryColor,
  secondaryColor,
  isSelected,
  isMuted,
  playbackProgressRatio,
}: DawWaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const safeW = Math.max(24, Math.floor(widthPx));
    const safeH = Math.max(36, Math.floor(heightPx));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.floor(safeW * dpr);
    canvas.height = Math.floor(safeH * dpr);
    canvas.style.width = `${safeW}px`;
    canvas.style.height = `${safeH}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, safeW, safeH);

    // 2px stride (1.5px crisp vertical bar + 0.5px breathing gap) for genuine DAW waveform density
    const stride = 2.25;
    const barCount = Math.max(16, Math.floor(safeW / stride));
    const barWidth = 1.5;
    const slices: SampleSlice[] = [];

    if (audioBuffer && audioBuffer.length > 0 && audioBuffer.duration > 0) {
      const sampleRate = audioBuffer.sampleRate;
      const startSample = Math.max(0, Math.floor(trimStartSec * sampleRate));
      const endSample = Math.min(
        audioBuffer.length,
        Math.floor((trimStartSec + durationSec) * sampleRate)
      );
      const totalSliceSamples = Math.max(barCount, endSample - startSample);
      const samplesPerBar = totalSliceSamples / barCount;

      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;

      let peakNorm = 0.001;
      for (let i = 0; i < barCount; i += 1) {
        const s0 = startSample + Math.floor(i * samplesPerBar);
        const s1 = Math.min(endSample, startSample + Math.ceil((i + 1) * samplesPerBar));
        const step = Math.max(1, Math.floor((s1 - s0) / 36));
        let minV = 0;
        let maxV = 0;
        let sumSq = 0;
        let count = 0;

        for (let j = s0; j < s1; j += step) {
          const v = ch1 ? (ch0[j] + ch1[j]) * 0.5 : ch0[j];
          if (v < minV) minV = v;
          if (v > maxV) maxV = v;
          sumSq += v * v;
          count += 1;
        }

        const absMax = Math.max(Math.abs(minV), Math.abs(maxV));
        if (absMax > peakNorm) peakNorm = absMax;

        slices.push({
          min: minV,
          max: maxV,
          rms: count > 0 ? Math.sqrt(sumSq / count) : 0,
        });
      }

      // Subtle normalization toward visual headroom if buffer is quiet
      const autoScale = peakNorm < 0.72 ? Math.min(1.6, 0.88 / peakNorm) : 1;
      for (let i = 0; i < slices.length; i += 1) {
        slices[i].min *= autoScale;
        slices[i].max *= autoScale;
        slices[i].rms *= autoScale;
      }
    } else {
      // Fallback high-detail organic envelope derived from fallbackPeaks while decoding
      const len = Math.max(1, fallbackPeaks.length);
      for (let i = 0; i < barCount; i += 1) {
        const ratio = i / Math.max(1, barCount - 1);
        const fIdx = Math.min(len - 1, Math.floor(ratio * len));
        const base = fallbackPeaks[fIdx] ?? 0.35;
        const posEnv = base * (0.75 + 0.25 * Math.sin(i * 0.43));
        const negEnv = -base * (0.72 + 0.28 * Math.cos(i * 0.37));
        slices.push({
          min: negEnv,
          max: posEnv,
          rms: base * 0.58,
        });
      }
    }

    const midY = safeH / 2;
    const maxHalfH = safeH * 0.45;
    const gainScale = Math.min(
      1.35,
      clipVolume * (0.35 + 0.65 * Math.min(1.25, trackVolume)) * (normalized ? normalizeGain : 1)
    );

    // Subtle horizontal 0 dB center axis hairline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, Math.round(midY) - 0.5, safeW, 1);

    // Main outer waveform gradient (subtle track gradient e.g. Cyan->Blue, Green->Mint, Purple->Orange)
    const peakGrad = ctx.createLinearGradient(0, 0, 0, safeH);
    peakGrad.addColorStop(0, secondaryColor);
    peakGrad.addColorStop(0.5, primaryColor);
    peakGrad.addColorStop(1, secondaryColor);

    const coreGrad = ctx.createLinearGradient(0, 0, 0, safeH);
    coreGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
    coreGrad.addColorStop(0.5, secondaryColor);
    coreGrad.addColorStop(1, 'rgba(255,255,255,0.42)');

    const safeDur = Math.max(0.5, durationSec);
    const playedBarLimit =
      playbackProgressRatio !== null ? Math.floor(playbackProgressRatio * barCount) : -1;

    for (let i = 0; i < slices.length; i += 1) {
      const tInClip = (i / Math.max(1, slices.length - 1)) * safeDur;
      let fadeFactor = 1;
      if (fadeInSec > 0.05 && tInClip < fadeInSec) {
        fadeFactor *= Math.max(0.06, tInClip / fadeInSec);
      }
      if (fadeOutSec > 0.05 && safeDur - tInClip < fadeOutSec) {
        fadeFactor *= Math.max(0.06, (safeDur - tInClip) / fadeOutSec);
      }

      const effGain = gainScale * fadeFactor;
      const topAmt = Math.min(1, Math.max(0.04, Math.abs(slices[i].max) * effGain));
      const botAmt = Math.min(1, Math.max(0.04, Math.abs(slices[i].min) * effGain));
      const rmsAmt = Math.min(topAmt, Math.max(0.02, slices[i].rms * effGain * 0.92));

      const x = i * stride;
      const topY = midY - topAmt * maxHalfH;
      const botY = midY + botAmt * maxHalfH;
      const rmsTopY = midY - rmsAmt * maxHalfH;
      const rmsBotY = midY + rmsAmt * maxHalfH;

      const isPlayed = playedBarLimit >= 0 && i <= playedBarLimit;

      // Outer peak amplitude bar
      ctx.globalAlpha = isMuted ? 0.35 : isSelected ? 0.96 : isPlayed ? 1 : 0.82;
      ctx.fillStyle = peakGrad;
      ctx.fillRect(x, topY, barWidth, Math.max(1.5, botY - topY));

      // Brighter inner RMS density band (characteristic DAW look)
      ctx.globalAlpha = isMuted ? 0.2 : isSelected || isPlayed ? 0.85 : 0.52;
      ctx.fillStyle = coreGrad;
      ctx.fillRect(x, rmsTopY, barWidth, Math.max(1, rmsBotY - rmsTopY));
    }

    ctx.globalAlpha = 1;
  }, [
    audioBuffer,
    fallbackPeaks,
    trimStartSec,
    durationSec,
    clipVolume,
    trackVolume,
    normalizeGain,
    normalized,
    fadeInSec,
    fadeOutSec,
    widthPx,
    heightPx,
    primaryColor,
    secondaryColor,
    isSelected,
    isMuted,
    playbackProgressRatio,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-waveform-canvas="true"
      className="pointer-events-none block h-full w-full"
    />
  );
}
