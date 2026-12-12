import { useRef, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { DeckId } from '../../types/dj';

interface DjJogWheelProps {
  deckId: DeckId;
  angleDeg: number;
  isPlaying: boolean;
  vinylMode: boolean;
  title: string;
  artworkUrl?: string;
  bpm: number;
  progressRatio: number;
  accentColor: string;
  secondaryColor: string;
  onGrabJog?: (isVinylTouch: boolean) => void;
  onScratchDelta: (deltaDeg: number, velocityDegPerSec: number, isVinylTouch: boolean) => void;
  onReleaseJog: () => void;
  onToggleVinylMode: () => void;
}

/**
 * Interactive CDJ / Serato-style Jog Wheel supporting:
 * - Touch/drag on inner platter for vinyl scratching & frame-accurate track seeking
 * - Touch/drag on outer rim (or non-vinyl mode) for temporary pitch bend nudge
 * - Smooth 33⅓ RPM visual platter rotation synchronized with deck playback
 */
export function DjJogWheel({
  deckId,
  angleDeg,
  isPlaying,
  vinylMode,
  artworkUrl,
  bpm,
  progressRatio,
  accentColor,
  secondaryColor,
  onGrabJog,
  onScratchDelta,
  onReleaseJog,
  onToggleVinylMode,
}: DjJogWheelProps) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<'platter' | 'rim' | null>(null);
  const dragMetaRef = useRef<{ lastAngle: number; lastTime: number; isVinylTouch: boolean } | null>(
    null
  );

  const getPointerAngleDeg = (clientX: number, clientY: number, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const normalizeAngleDelta = (delta: number) => {
    let d = delta;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
    const radius = rect.width / 2;
    // Outer 18% of wheel radius = pitch bend rim; inner platter respects vinylMode
    const onRim = dist > radius * 0.8;
    const isVinylTouch = vinylMode && !onRim;

    onGrabJog?.(isVinylTouch);
    setIsDragging(isVinylTouch ? 'platter' : 'rim');
    dragMetaRef.current = {
      lastAngle: getPointerAngleDeg(e.clientX, e.clientY, rect),
      lastTime: performance.now(),
      isVinylTouch,
    };

    const onMove = (ev: PointerEvent) => {
      if (!dragMetaRef.current || !wheelRef.current) return;
      const r = wheelRef.current.getBoundingClientRect();
      const nextAngle = getPointerAngleDeg(ev.clientX, ev.clientY, r);
      const now = performance.now();
      const dt = Math.max(0.008, (now - dragMetaRef.current.lastTime) / 1000);
      const deltaDeg = normalizeAngleDelta(nextAngle - dragMetaRef.current.lastAngle);
      const velocity = deltaDeg / dt;

      dragMetaRef.current.lastAngle = nextAngle;
      dragMetaRef.current.lastTime = now;

      if (Math.abs(deltaDeg) > 0.05) {
        onScratchDelta(deltaDeg, velocity, dragMetaRef.current.isVinylTouch);
      }
    };

    const onUp = () => {
      dragMetaRef.current = null;
      setIsDragging(null);
      onReleaseJog();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const ringCirc = 2 * Math.PI * 52;
  const ringOffset = ringCirc * (1 - Math.max(0, Math.min(1, progressRatio)));

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Main Interactive Jog Platter */}
      <div
        ref={wheelRef}
        role="slider"
        tabIndex={0}
        aria-label={`Deck ${deckId} Jog Wheel`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(((angleDeg % 360) + 360) % 360)}
        data-jog-wheel={deckId}
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            onScratchDelta(25, 220, true);
            onReleaseJog();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onScratchDelta(-25, -220, true);
            onReleaseJog();
          }
        }}
        title="Drag inner platter to scratch/seek · Drag outer rim to bend pitch"
        className="relative flex h-[110px] w-[110px] min-[1400px]:h-[138px] min-[1400px]:w-[138px] cursor-grab active:cursor-grabbing items-center justify-center rounded-full touch-none"
        style={{
          background:
            'radial-gradient(circle at 32% 28%, #262A36 0%, #12151C 62%, #090B0F 100%)',
          boxShadow: isDragging
            ? `0 0 24px -2px ${accentColor}, inset 0 0 12px rgba(255,255,255,0.12)`
            : isPlaying
              ? `0 0 16px -4px ${accentColor}99, inset 0 2px 6px rgba(255,255,255,0.08)`
              : 'inset 0 2px 6px rgba(255,255,255,0.06), 0 8px 20px rgba(0,0,0,0.65)',
          border: `2px solid ${isDragging ? accentColor : 'rgba(255,255,255,0.12)'}`,
        }}
      >
        {/* Knurled Pitch Rim Ticks */}
        <div
          className="pointer-events-none absolute inset-1 rounded-full border border-dashed border-white/15"
          style={{ transform: `rotate(${angleDeg * 0.3}deg)` }}
        />

        {/* Rotating Vinyl Platter & Needle */}
        <div
          className="pointer-events-none relative flex h-[88px] w-[88px] min-[1400px]:h-[112px] min-[1400px]:w-[112px] items-center justify-center rounded-full border border-white/15"
          style={{
            transform: `rotate(${angleDeg}deg)`,
            background:
              'repeating-radial-gradient(circle, #0D1017 0px, #0D1017 3px, #161A25 4px, #0D1017 5px)',
          }}
        >
          {/* Glowing Platter Needle Marker */}
          <div
            className="absolute top-1.5 h-3 w-1.5 rounded-full"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 8px ${accentColor}`,
            }}
          />
          <div
            className="absolute bottom-2 h-1.5 w-1.5 rounded-full opacity-55"
            style={{ backgroundColor: secondaryColor }}
          />
        </div>

        {/* Center Non-Rotating CDJ LCD Display */}
        <div className="pointer-events-none absolute flex h-[46px] w-[46px] min-[1400px]:h-[56px] min-[1400px]:w-[56px] flex-col items-center justify-center rounded-full border border-white/15 bg-[#090C13]/95 shadow-inner overflow-hidden">
          {artworkUrl && (
            <img
              src={artworkUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
          )}
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 116 116">
            <circle
              cx="58"
              cy="58"
              r="52"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="4"
            />
            <circle
              cx="58"
              cy="58"
              r="52"
              fill="none"
              stroke={accentColor}
              strokeWidth="4.5"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              strokeLinecap="round"
            />
          </svg>
          <span
            className="relative font-mono text-[10px] font-bold leading-none"
            style={{ color: accentColor }}
          >
            {bpm.toFixed(1)}
          </span>
          <span className="relative mt-0.5 text-[7px] font-bold uppercase tracking-widest text-[#9CA3AF]">
            {isDragging === 'platter'
              ? 'SCRATCH'
              : isDragging === 'rim'
                ? 'BEND'
                : isPlaying
                  ? 'SPIN'
                  : `DECK ${deckId}`}
          </span>
        </div>
      </div>

      {/* Vinyl Scratch / Pitch Bend Mode Toggle */}
      <button
        type="button"
        onClick={onToggleVinylMode}
        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border transition ${
          vinylMode
            ? 'border-white/20 bg-white/10 text-white'
            : 'border-white/10 bg-[#12151E] text-[#6B7280] hover:text-white'
        }`}
        title="VINYL ON: platter scratches & seeks audio · VINYL OFF: platter bends pitch"
      >
        <Disc3 className="h-2.5 w-2.5" style={{ color: vinylMode ? accentColor : undefined }} />
        <span>Vinyl {vinylMode ? 'On' : 'Bend'}</span>
      </button>
    </div>
  );
}
