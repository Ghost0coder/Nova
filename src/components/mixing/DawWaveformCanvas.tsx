import { memo, useEffect, useMemo, useRef } from 'react';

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

const STRIDE = 2.25;
const BAR_WIDTH = 1.5;

export const DawWaveformCanvas = memo(function DawWaveformCanvas({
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
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const lastSizeRef = useRef({ w: 0, h: 0, dpr: 0 });

  const safeW = Math.max(24, Math.floor(widthPx));
  const safeH = Math.max(36, Math.floor(heightPx));

  // Extract PCM / fallback slices ONLY when audio geometry changes (never on playback ticks)
  const slices = useMemo<SampleSlice[]>(() => {
    const barCount = Math.max(16, Math.floor(safeW / STRIDE));
    const result: SampleSlice[] = [];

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
        const step = Math.max(1, Math.floor((s1 - s0) / 32));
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

        result.push({
          min: minV,
          max: maxV,
          rms: count > 0 ? Math.sqrt(sumSq / count) : 0,
        });
      }

      const autoScale = peakNorm < 0.72 ? Math.min(1.6, 0.88 / peakNorm) : 1;
      for (let i = 0; i < result.length; i += 1) {
        result[i].min *= autoScale;
        result[i].max *= autoScale;
        result[i].rms *= autoScale;
      }
      return result;
    }

    if (fallbackPeaks.length > 0) {
      const len = fallbackPeaks.length;
      for (let i = 0; i < barCount; i += 1) {
        const ratio = i / Math.max(1, barCount - 1);
        const fIdx = Math.min(len - 1, Math.floor(ratio * len));
        const base = fallbackPeaks[fIdx] ?? 0.25;
        result.push({
          min: -base,
          max: base,
          rms: base * 0.62,
        });
      }
    }
    return result;
  }, [audioBuffer, fallbackPeaks, trimStartSec, durationSec, safeW]);

  // Cache rendered base waveform into an offscreen canvas (rebuilt only when clip appearance changes)
  useEffect(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement('canvas');
    }
    const offscreen = offscreenRef.current;
    offscreen.width = Math.floor(safeW * dpr);
    offscreen.height = Math.floor(safeH * dpr);

    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, safeW, safeH);

    const midY = safeH / 2;
    const maxHalfH = safeH * 0.45;
    const gainScale = Math.min(
      1.35,
      clipVolume * (0.35 + 0.65 * Math.min(1.25, trackVolume)) * (normalized ? normalizeGain : 1)
    );

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, Math.round(midY) - 0.5, safeW, 1);

    if (slices.length === 0) return;

    const peakGrad = ctx.createLinearGradient(0, 0, 0, safeH);
    peakGrad.addColorStop(0, secondaryColor);
    peakGrad.addColorStop(0.5, primaryColor);
    peakGrad.addColorStop(1, secondaryColor);

    const coreGrad = ctx.createLinearGradient(0, 0, 0, safeH);
    coreGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
    coreGrad.addColorStop(0.5, secondaryColor);
    coreGrad.addColorStop(1, 'rgba(255,255,255,0.42)');

    const safeDur = Math.max(0.5, durationSec);
    ctx.fillStyle = peakGrad;
    ctx.globalAlpha = isMuted ? 0.35 : isSelected ? 0.96 : 0.82;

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
      const x = i * STRIDE;
      const topY = midY - topAmt * maxHalfH;
      const botY = midY + botAmt * maxHalfH;
      ctx.fillRect(x, topY, BAR_WIDTH, Math.max(1.5, botY - topY));
    }

    ctx.fillStyle = coreGrad;
    ctx.globalAlpha = isMuted ? 0.2 : isSelected ? 0.82 : 0.52;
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
      const rmsAmt = Math.min(topAmt, Math.max(0.02, slices[i].rms * effGain * 0.92));
      const x = i * STRIDE;
      ctx.fillRect(x, midY - rmsAmt * maxHalfH, BAR_WIDTH, Math.max(1, rmsAmt * maxHalfH * 2));
    }
    ctx.globalAlpha = 1;
  }, [
    slices,
    safeW,
    safeH,
    durationSec,
    clipVolume,
    trackVolume,
    normalizeGain,
    normalized,
    fadeInSec,
    fadeOutSec,
    primaryColor,
    secondaryColor,
    isSelected,
    isMuted,
  ]);

  // Lightweight composite pass for playback progress highlight (no bitmap realloc on playhead tick)
  useEffect(() => {
    const canvas = canvasRef.current;
    const offscreen = offscreenRef.current;
    if (!canvas || !offscreen) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (
      lastSizeRef.current.w !== safeW ||
      lastSizeRef.current.h !== safeH ||
      lastSizeRef.current.dpr !== dpr
    ) {
      canvas.width = Math.floor(safeW * dpr);
      canvas.height = Math.floor(safeH * dpr);
      canvas.style.width = `${safeW}px`;
      canvas.style.height = `${safeH}px`;
      lastSizeRef.current = { w: safeW, h: safeH, dpr };
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, safeW, safeH);
    ctx.drawImage(offscreen, 0, 0, safeW, safeH);

    if (playbackProgressRatio !== null && playbackProgressRatio > 0) {
      const playedW = Math.min(safeW, playbackProgressRatio * safeW);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(0, 0, playedW, safeH);
    }
  }, [
    slices,
    safeW,
    safeH,
    durationSec,
    clipVolume,
    trackVolume,
    normalizeGain,
    normalized,
    fadeInSec,
    fadeOutSec,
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
});
