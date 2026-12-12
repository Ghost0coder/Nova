import { useEffect, useRef, useState } from 'react';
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
    played: string;
    core: string;
    loopFill: string;
    loopBorder: string;
    glow: string;
  }
> = {
  A: {
    accent: '#22D3EE',
    secondary: '#3B82F6',
    played: '#67E8F9',
    core: '#E0F2FE',
    loopFill: 'rgba(34, 211, 238, 0.14)',
    loopBorder: 'rgba(34, 211, 238, 0.7)',
    glow: 'rgba(34, 211, 238, 0.45)',
  },
  B: {
    accent: '#C084FC',
    secondary: '#EC4899',
    played: '#F472B6',
    core: '#FCE7F3',
    loopFill: 'rgba(236, 72, 153, 0.14)',
    loopBorder: 'rgba(236, 72, 153, 0.7)',
    glow: 'rgba(236, 72, 153, 0.45)',
  },
};

/**
 * Zoomable, horizontally scrollable HiDPI DJ deck waveform with beat grid,
 * hot-cue markers, active loop region, overview scrub strip, and click-to-seek.
 */
export function DjDeckWaveform({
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
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const overviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const safeDur = Math.max(1, durationSec || 24);
  const visibleWindowSec = Math.max(2, safeDur / zoom);
  const maxScrollSec = Math.max(0, safeDur - visibleWindowSec);
  const palette = DECK_WAVE_PALETTES[deckId];

  // Auto-follow playhead smoothly when zoomed in
  useEffect(() => {
    if (!autoFollow || zoom <= 1.05) {
      if (zoom <= 1.05 && scrollStartSec !== 0) setScrollStartSec(0);
      return;
    }
    const targetStart = currentTimeSec - visibleWindowSec * 0.35;
    setScrollStartSec(Math.max(0, Math.min(maxScrollSec, targetStart)));
  }, [currentTimeSec, visibleWindowSec, maxScrollSec, autoFollow, zoom, scrollStartSec]);

  // Clamp manual scroll if zoom shrinks
  useEffect(() => {
    setScrollStartSec((s) => Math.max(0, Math.min(maxScrollSec, s)));
  }, [maxScrollSec]);

  // Draw zoomed main waveform + beat grid + markers
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(180, Math.floor(container.clientWidth));
    const height = 74;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const viewStart = scrollStartSec;
    const viewEnd = Math.min(safeDur, viewStart + visibleWindowSec);
    const midY = height / 2;

    // 1. Beat grid lines + bar markers from BPM
    const beatSec = 60 / Math.max(40, baseBpm);
    const firstBeatIdx = Math.max(0, Math.floor(viewStart / beatSec));
    const maxBeatsToDraw = 160;
    let drawn = 0;
    for (let b = firstBeatIdx; b * beatSec <= viewEnd && drawn < maxBeatsToDraw; b += 1, drawn += 1) {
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

    // 2. Active Loop Shading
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

    // Center 0 dB hairline
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    // 3. Real PCM Waveform Bars
    const barStride = 2.4;
    const barW = 1.6;
    const barCount = Math.max(36, Math.floor(width / barStride));
    const maxHalfH = height * 0.44;

    const peaks: number[] = new Array(barCount);
    const rmsVals: number[] = new Array(barCount);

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
    } else if (fallbackPeaks && fallbackPeaks.length > 0) {
      for (let i = 0; i < barCount; i += 1) {
        const t = viewStart + (i / barCount) * visibleWindowSec;
        const ratio = Math.max(0, Math.min(0.999, t / safeDur));
        const val = fallbackPeaks[Math.floor(ratio * fallbackPeaks.length)] ?? 0;
        peaks[i] = val;
        rmsVals[i] = val * 0.65;
      }
    } else {
      for (let i = 0; i < barCount; i += 1) {
        peaks[i] = 0;
        rmsVals[i] = 0;
      }
    }

    const hasWaveData =
      (audioBuffer && audioBuffer.numberOfChannels > 0) ||
      Boolean(fallbackPeaks && fallbackPeaks.length > 0);

    if (hasWaveData) {
      for (let i = 0; i < barCount; i += 1) {
        const x = i * barStride;
        const barTime = viewStart + (i / barCount) * visibleWindowSec;
        const isPlayed = barTime <= currentTimeSec;
        const peakH = Math.max(2, peaks[i] * maxHalfH);
        const rmsH = Math.max(1.2, rmsVals[i] * maxHalfH);

        ctx.fillStyle = isPlayed ? palette.played : palette.accent;
        ctx.globalAlpha = isPlayed ? 0.92 : 0.76;
        ctx.fillRect(x, midY - peakH, barW, peakH * 2);

        // Dual-tone inner core
        ctx.fillStyle = isPlayed ? palette.core : palette.secondary;
        ctx.globalAlpha = isPlayed ? 0.75 : 0.6;
        ctx.fillRect(x, midY - rmsH, barW, rmsH * 2);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Decoding real audio waveform...', width / 2, midY - 6);
      ctx.textAlign = 'left';
    }

    // 4. Cue & Hot Cue Triangles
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

    // 5. Moving Playhead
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

    ctx.restore();
  }, [
    audioBuffer,
    fallbackPeaks,
    safeDur,
    visibleWindowSec,
    scrollStartSec,
    currentTimeSec,
    baseBpm,
    cuePointSec,
    hotCues,
    loopActive,
    loopStartSec,
    loopEndSec,
    isPlaying,
    palette,
  ]);

  // Draw full-track overview mini-stripe underneath
  useEffect(() => {
    const canvas = overviewCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(180, Math.floor(container.clientWidth));
    const height = 16;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const bars = Math.max(40, Math.floor(width / 2.5));
    const src = fallbackPeaks && fallbackPeaks.length > 0 ? fallbackPeaks : [];
    for (let i = 0; i < bars; i += 1) {
      const ratio = i / bars;
      const val = src.length > 0 ? (src[Math.floor(ratio * src.length)] ?? 0) : 0.08;
      const h = Math.max(src.length > 0 ? 2 : 1, val * (height - 4));
      const barTime = ratio * safeDur;
      ctx.fillStyle = barTime <= currentTimeSec ? palette.accent : 'rgba(148,163,184,0.35)';
      ctx.fillRect(i * 2.5, (height - h) / 2, 1.5, h);
    }

    // Viewport window highlight when zoomed
    if (zoom > 1.05) {
      const vx = (scrollStartSec / safeDur) * width;
      const vw = Math.max(10, (visibleWindowSec / safeDur) * width);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx, 0.5, vw, height - 1);
    }

    // Playhead tick
    const px = Math.max(0, Math.min(width - 1, (currentTimeSec / safeDur) * width));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - 0.75, 0, 1.5, height);

    ctx.restore();
  }, [fallbackPeaks, safeDur, currentTimeSec, zoom, scrollStartSec, visibleWindowSec, palette]);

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
      {/* Top micro toolbar: Zoom + Horizontal Scroll + Follow */}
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

        {/* Horizontal scroll bar when zoomed */}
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

      {/* Main zoomed beat-grid + waveform canvas */}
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

      {/* Full-track overview bar underneath */}
      <canvas
        ref={overviewCanvasRef}
        onClick={handleOverviewClick}
        title="Overview strip — click to jump anywhere in track"
        className="mt-1 block w-full cursor-pointer rounded bg-black/40"
        style={{ height: '16px' }}
      />
    </div>
  );
}
