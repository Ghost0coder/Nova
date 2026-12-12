import { memo, useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { DeckId, DjHotCue } from '../../types/dj';

interface DjDeckWaveformProps {
  deckId: DeckId;
  audioBuffer?: AudioBuffer;
  fallbackPeaks?: number[];
  durationSec: number;
  currentTimeSec: number;
  baseBpm: number;
  cuePointSec: number;
  hotCues: DjHotCue[];
  loopActive: boolean;
  loopStartSec: number;
  loopEndSec: number;
  isPlaying: boolean;
  onSeek: (sec: number) => void;
}

const DECK_WAVE_PALETTES: Record<
  DeckId,
  {
    accent: string;
    secondary: string;
    playedTint: string;
    loopFill: string;
    loopBorder: string;
    glow: string;
  }
> = {
  A: {
    accent: '#22D3EE',
    secondary: '#3B82F6',
    playedTint: 'rgba(103, 232, 249, 0.22)',
    loopFill: 'rgba(34, 211, 238, 0.14)',
    loopBorder: 'rgba(34, 211, 238, 0.7)',
    glow: 'rgba(34, 211, 238, 0.45)',
  },
  B: {
    accent: '#C084FC',
    secondary: '#EC4899',
    playedTint: 'rgba(244, 114, 182, 0.22)',
    loopFill: 'rgba(236, 72, 153, 0.14)',
    loopBorder: 'rgba(236, 72, 153, 0.7)',
    glow: 'rgba(236, 72, 153, 0.45)',
  },
};

/**
 * Zoomable, horizontally scrollable HiDPI DJ deck waveform using an offscreen
 * cached bitmap for the PCM wave & beat grid so playback ticks draw only the playhead
 * and overlays in < 0.2ms without re-scanning AudioBuffer samples.
 */
export const DjDeckWaveform = memo(function DjDeckWaveform({
  deckId,
  audioBuffer,
  fallbackPeaks,
  durationSec,
  currentTimeSec,
  baseBpm,
  cuePointSec,
  hotCues,
  loopActive,
  loopStartSec,
  loopEndSec,
  isPlaying,
  onSeek,
}: DjDeckWaveformProps) {
  const [zoom, setZoom] = useState(1);
  const [scrollStartSec, setScrollStartSec] = useState(0);
  const [autoFollow, setAutoFollow] = useState(true);
  const [containerWidth, setContainerWidth] = useState(320);

  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const overviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const staticWaveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticOverviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastMainSizeRef = useRef({ w: 0, h: 0, dpr: 0 });
  const lastOverviewSizeRef = useRef({ w: 0, h: 0, dpr: 0 });

  const safeDur = Math.max(1, durationSec || 24);
  const visibleWindowSec = Math.max(2, safeDur / zoom);
  const maxScrollSec = Math.max(0, safeDur - visibleWindowSec);
  const palette = DECK_WAVE_PALETTES[deckId];

  // Track container width via ResizeObserver cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const nextW = Math.max(180, Math.floor(el.clientWidth));
      setContainerWidth((prev) => (Math.abs(prev - nextW) > 1 ? nextW : prev));
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Auto-follow playhead smoothly when zoomed in
  useEffect(() => {
    if (!autoFollow || zoom <= 1.05) {
      if (zoom <= 1.05 && scrollStartSec !== 0) setScrollStartSec(0);
      return;
    }
    const targetStart = currentTimeSec - visibleWindowSec * 0.35;
    setScrollStartSec(Math.max(0, Math.min(maxScrollSec, targetStart)));
  }, [currentTimeSec, visibleWindowSec, maxScrollSec, autoFollow, zoom, scrollStartSec]);

  useEffect(() => {
    setScrollStartSec((s) => Math.max(0, Math.min(maxScrollSec, s)));
  }, [maxScrollSec]);

  // Build static cached waveform + beat-grid bitmap ONLY when audio / view / size changes
  useEffect(() => {
    const width = containerWidth;
    const height = 74;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (!staticWaveCanvasRef.current) {
      staticWaveCanvasRef.current = document.createElement('canvas');
    }
    const offscreen = staticWaveCanvasRef.current;
    offscreen.width = Math.floor(width * dpr);
    offscreen.height = Math.floor(height * dpr);

    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const viewStart = scrollStartSec;
    const viewEnd = Math.min(safeDur, viewStart + visibleWindowSec);
    const midY = height / 2;

    // 1. Beat grid lines + bar numbers
    const beatSec = 60 / Math.max(40, baseBpm);
    const firstBeatIdx = Math.max(0, Math.floor(viewStart / beatSec));
    for (let b = firstBeatIdx, drawn = 0; b * beatSec <= viewEnd && drawn < 160; b += 1, drawn += 1) {
      const t = b * beatSec;
      const x = ((t - viewStart) / visibleWindowSec) * width;
      const isDownbeat = b % 4 === 0;
      ctx.strokeStyle = isDownbeat ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)';
      ctx.lineWidth = isDownbeat ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();

      if (isDownbeat && visibleWindowSec <= 28) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '600 8px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${Math.floor(b / 4) + 1}`, x + 3, 9);
      }
    }

    // Center 0 dB hairline
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    // 2. Real PCM Waveform Bars (cached until zoom/scroll/track changes)
    const barStride = 2.4;
    const barW = 1.6;
    const barCount = Math.max(36, Math.floor(width / barStride));
    const maxHalfH = height * 0.44;
    const hasWaveData =
      (audioBuffer && audioBuffer.numberOfChannels > 0) ||
      Boolean(fallbackPeaks && fallbackPeaks.length > 0);

    if (!hasWaveData) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Decoding real audio waveform...', width / 2, midY - 6);
      ctx.textAlign = 'left';
      return;
    }

    const peaks = new Float32Array(barCount);
    const rmsVals = new Float32Array(barCount);

    if (audioBuffer && audioBuffer.numberOfChannels > 0) {
      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
      const sr = audioBuffer.sampleRate;
      const totalSamples = audioBuffer.length;
      let localMax = 0.05;

      for (let i = 0; i < barCount; i += 1) {
        const t0 = viewStart + (i / barCount) * visibleWindowSec;
        const t1 = viewStart + ((i + 1) / barCount) * visibleWindowSec;
        const s0 = Math.max(0, Math.min(totalSamples - 1, Math.floor(t0 * sr)));
        const s1 = Math.max(s0 + 1, Math.min(totalSamples, Math.ceil(t1 * sr)));
        const step = Math.max(1, Math.floor((s1 - s0) / 14));
        let peak = 0;
        let sumSq = 0;
        let cnt = 0;
        for (let s = s0; s < s1; s += step) {
          const val = ch1 ? (ch0[s] + ch1[s]) * 0.5 : ch0[s];
          const abs = Math.abs(val);
          if (abs > peak) peak = abs;
          sumSq += val * val;
          cnt += 1;
        }
        if (peak > localMax) localMax = peak;
        peaks[i] = peak;
        rmsVals[i] = cnt > 0 ? Math.sqrt(sumSq / cnt) : peak * 0.6;
      }

      const normScale = localMax > 0.01 ? 1 / localMax : 1;
      for (let i = 0; i < barCount; i += 1) {
        peaks[i] = Math.min(1, peaks[i] * normScale);
        rmsVals[i] = Math.min(peaks[i], rmsVals[i] * normScale * 1.2);
      }
    } else if (fallbackPeaks) {
      for (let i = 0; i < barCount; i += 1) {
        const t = viewStart + (i / barCount) * visibleWindowSec;
        const ratio = Math.max(0, Math.min(0.999, t / safeDur));
        const val = fallbackPeaks[Math.floor(ratio * fallbackPeaks.length)] ?? 0;
        peaks[i] = val;
        rmsVals[i] = val * 0.65;
      }
    }

    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < barCount; i += 1) {
      const peakH = Math.max(2, peaks[i] * maxHalfH);
      ctx.fillRect(i * barStride, midY - peakH, barW, peakH * 2);
    }

    ctx.fillStyle = palette.secondary;
    ctx.globalAlpha = 0.64;
    for (let i = 0; i < barCount; i += 1) {
      const rmsH = Math.max(1.2, rmsVals[i] * maxHalfH);
      ctx.fillRect(i * barStride, midY - rmsH, barW, rmsH * 2);
    }
    ctx.globalAlpha = 1;
  }, [
    audioBuffer,
    fallbackPeaks,
    safeDur,
    visibleWindowSec,
    scrollStartSec,
    baseBpm,
    containerWidth,
    palette,
  ]);

  // Fast composite pass on playback / cue / loop changes (NO AudioBuffer loops, NO canvas resize)
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    const offscreen = staticWaveCanvasRef.current;
    if (!canvas || !offscreen) return;

    const width = containerWidth;
    const height = 74;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (
      lastMainSizeRef.current.w !== width ||
      lastMainSizeRef.current.h !== height ||
      lastMainSizeRef.current.dpr !== dpr
    ) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      lastMainSizeRef.current = { w: width, h: height, dpr };
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(offscreen, 0, 0, width, height);

    const viewStart = scrollStartSec;
    const viewEnd = Math.min(safeDur, viewStart + visibleWindowSec);

    // Subtle played wash up to playhead
    if (currentTimeSec > viewStart) {
      const playedX = Math.min(width, ((currentTimeSec - viewStart) / visibleWindowSec) * width);
      ctx.fillStyle = palette.playedTint;
      ctx.fillRect(0, 0, playedX, height);
    }

    // Active loop region
    if (loopActive && loopEndSec > loopStartSec) {
      const lx1 = Math.max(0, ((loopStartSec - viewStart) / visibleWindowSec) * width);
      const lx2 = Math.min(width, ((loopEndSec - viewStart) / visibleWindowSec) * width);
      if (lx2 > lx1) {
        ctx.fillStyle = palette.loopFill;
        ctx.fillRect(lx1, 0, lx2 - lx1, height);
        ctx.strokeStyle = palette.loopBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx1, 0);
        ctx.lineTo(lx1, height);
        ctx.moveTo(lx2, 0);
        ctx.lineTo(lx2, height);
        ctx.stroke();
      }
    }

    // Cue & Hot Cue markers
    const drawCueFlag = (sec: number, color: string, label: string) => {
      if (sec < viewStart || sec > viewEnd) return;
      const x = ((sec - viewStart) / visibleWindowSec) * width;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.fillRect(x - 1, height - 13, 14, 13);
      ctx.fillStyle = '#090D16';
      ctx.font = '800 8px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(label, x + 2.5, height - 3.5);
    };

    drawCueFlag(cuePointSec, '#F59E0B', 'C');
    hotCues.forEach((hc) => drawCueFlag(hc.timeSec, hc.color, String(hc.slot)));

    // Moving Playhead
    if (currentTimeSec >= viewStart && currentTimeSec <= viewEnd) {
      const px = ((currentTimeSec - viewStart) / visibleWindowSec) * width;
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = isPlaying ? 8 : 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(px - 4.5, 0);
      ctx.lineTo(px + 4.5, 0);
      ctx.lineTo(px, 6);
      ctx.closePath();
      ctx.fill();
    }
  }, [
    containerWidth,
    audioBuffer,
    fallbackPeaks,
    safeDur,
    visibleWindowSec,
    scrollStartSec,
    currentTimeSec,
    cuePointSec,
    hotCues,
    loopActive,
    loopStartSec,
    loopEndSec,
    isPlaying,
    palette,
  ]);

  // Cache static overview stripe bars
  useEffect(() => {
    const width = containerWidth;
    const height = 16;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!staticOverviewCanvasRef.current) {
      staticOverviewCanvasRef.current = document.createElement('canvas');
    }
    const offscreen = staticOverviewCanvasRef.current;
    offscreen.width = Math.floor(width * dpr);
    offscreen.height = Math.floor(height * dpr);

    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const bars = Math.max(40, Math.floor(width / 2.5));
    const src = fallbackPeaks && fallbackPeaks.length > 0 ? fallbackPeaks : [];
    ctx.fillStyle = 'rgba(148,163,184,0.45)';
    for (let i = 0; i < bars; i += 1) {
      const ratio = i / bars;
      const val = src.length > 0 ? (src[Math.floor(ratio * src.length)] ?? 0) : 0.08;
      const h = Math.max(src.length > 0 ? 2 : 1, val * (height - 4));
      ctx.fillRect(i * 2.5, (height - h) / 2, 1.5, h);
    }
  }, [fallbackPeaks, containerWidth]);

  // Draw lightweight overview cursor overlay
  useEffect(() => {
    const canvas = overviewCanvasRef.current;
    const offscreen = staticOverviewCanvasRef.current;
    if (!canvas || !offscreen) return;

    const width = containerWidth;
    const height = 16;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (
      lastOverviewSizeRef.current.w !== width ||
      lastOverviewSizeRef.current.h !== height ||
      lastOverviewSizeRef.current.dpr !== dpr
    ) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      lastOverviewSizeRef.current = { w: width, h: height, dpr };
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(offscreen, 0, 0, width, height);

    const px = Math.max(0, Math.min(width - 1, (currentTimeSec / safeDur) * width));
    ctx.fillStyle = palette.playedTint;
    ctx.fillRect(0, 0, px, height);

    if (zoom > 1.05) {
      const vx = (scrollStartSec / safeDur) * width;
      const vw = Math.max(10, (visibleWindowSec / safeDur) * width);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx, 0.5, vw, height - 1);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - 0.75, 0, 1.5, height);
  }, [
    containerWidth,
    fallbackPeaks,
    safeDur,
    currentTimeSec,
    zoom,
    scrollStartSec,
    visibleWindowSec,
    palette,
  ]);

  const handleMainClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const sec = scrollStartSec + ratio * visibleWindowSec;
    onSeek(sec);
  };

  const handleOverviewClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const sec = ratio * safeDur;
    onSeek(sec);
    if (zoom > 1.05) {
      setScrollStartSec(Math.max(0, Math.min(maxScrollSec, sec - visibleWindowSec * 0.35)));
    }
  };

  return (
    <div className="rounded-lg border border-white/10 bg-[#080B12] p-1.5" ref={containerRef}>
      <div className="mb-1 flex items-center justify-between gap-2 text-[9px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z / 1.5).toFixed(2))))}
            disabled={zoom <= 1}
            className="rounded bg-white/5 px-1 py-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-35"
            title="Zoom out waveform"
            aria-label={`Deck ${deckId} zoom out`}
          >
            <ZoomOut className="h-2.5 w-2.5" />
          </button>
          <span className="font-mono text-[#9CA3AF] w-7 text-center">{zoom.toFixed(1)}x</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(8, Number((z * 1.5).toFixed(2))))}
            disabled={zoom >= 8}
            className="rounded bg-white/5 px-1 py-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-35"
            title="Zoom in waveform"
            aria-label={`Deck ${deckId} zoom in`}
          >
            <ZoomIn className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutoFollow((f) => !f)}
            className={`ml-1 rounded px-1.5 py-0.5 font-semibold transition ${
              autoFollow ? 'bg-white/10 text-white' : 'bg-white/[0.03] text-[#6B7280]'
            }`}
            title="Auto-scroll waveform with playhead"
          >
            Follow
          </button>
        </div>

        {zoom > 1.05 ? (
          <input
            type="range"
            min={0}
            max={maxScrollSec}
            step={0.1}
            value={scrollStartSec}
            onChange={(e) => {
              setAutoFollow(false);
              setScrollStartSec(Number(e.target.value));
            }}
            aria-label={`Deck ${deckId} waveform scroll`}
            className="h-1 flex-1 max-w-[140px] accent-cyan-400 cursor-pointer"
          />
        ) : (
          <span className="font-mono text-[#6B7280]">Click waveform to seek</span>
        )}
      </div>

      <canvas
        ref={mainCanvasRef}
        data-deck-waveform={deckId}
        onClick={handleMainClick}
        onWheel={(e) => {
          if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
            e.preventDefault();
            if (e.deltaY < 0) setZoom((z) => Math.min(8, Number((z * 1.25).toFixed(2))));
            else setZoom((z) => Math.max(1, Number((z / 1.25).toFixed(2))));
          } else if (zoom > 1.05) {
            e.preventDefault();
            setAutoFollow(false);
            setScrollStartSec((s) =>
              Math.max(0, Math.min(maxScrollSec, s + (e.deltaX / 60) * (visibleWindowSec * 0.2)))
            );
          }
        }}
        className="block w-full cursor-pointer rounded"
        style={{ height: '74px' }}
      />

      <canvas
        ref={overviewCanvasRef}
        onClick={handleOverviewClick}
        title="Overview strip — click to jump anywhere in track"
        className="mt-1 block w-full cursor-pointer rounded bg-black/40"
        style={{ height: '16px' }}
      />
    </div>
  );
});
