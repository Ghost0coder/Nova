import { useRef } from 'react';

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  defaultValue?: number;
  step?: number;
  bipolar?: boolean;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
  formatValue: (v: number) => string;
  onChange: (value: number) => void;
  title?: string;
  badgeText?: string;
  badgeActive?: boolean;
  onBadgeClick?: () => void;
}

const SIZE_MAP = {
  sm: 38,
  md: 44,
  lg: 52,
};

/**
 * Tactile precision rotary DJ/DAW knob with drag, wheel, and double-click reset.
 */
export function RotaryKnob({
  label,
  value,
  min,
  max,
  defaultValue = 0,
  step = 0.5,
  bipolar = true,
  accentColor,
  size = 'md',
  formatValue,
  onChange,
  title,
  badgeText,
  badgeActive,
  onBadgeClick,
}: RotaryKnobProps) {
  const dragStartRef = useRef<{ y: number; startVal: number } | null>(null);
  const px = SIZE_MAP[size];
  const r = px / 2 - 5;
  const cx = px / 2;
  const cy = px / 2;

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const startDeg = -135;
  const endDeg = 135;
  const currentDeg = startDeg + norm * (endDeg - startDeg);

  const clampAndQuantize = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = Math.round(clamped / step) * step;
    return Number(snapped.toFixed(3));
  };

  const degToPoint = (deg: number, radius: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (a1: number, a2: number, radius: number) => {
    const minA = Math.min(a1, a2);
    const maxA = Math.max(a1, a2);
    if (Math.abs(maxA - minA) < 1) return '';
    const start = degToPoint(minA, radius);
    const end = degToPoint(maxA, radius);
    const largeArc = maxA - minA > 180 ? 1 : 0;
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const zeroNorm = bipolar ? Math.max(0, Math.min(1, (0 - min) / (max - min))) : 0;
  const zeroDeg = startDeg + zeroNorm * (endDeg - startDeg);
  const bgArc = describeArc(startDeg, endDeg, r);
  const activeArc = describeArc(zeroDeg, currentDeg, r);
  const needleOuter = degToPoint(currentDeg, r - 4);
  const needleInner = degToPoint(currentDeg, r - 11);

  const isDefault = Math.abs(value - defaultValue) < step * 0.6;

  return (
    <div className="flex flex-col items-center select-none">
      <div className="mb-0.5 flex items-center gap-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#9CA3AF]">
          {label}
        </span>
        {badgeText && onBadgeClick && (
          <button
            type="button"
            onClick={onBadgeClick}
            className={`rounded px-1 text-[8px] font-bold transition ${
              badgeActive
                ? 'bg-rose-500/30 text-rose-300 border border-rose-400/50'
                : 'bg-white/5 text-[#6B7280] hover:text-white'
            }`}
            title={`Kill ${label}`}
          >
            {badgeText}
          </button>
        )}
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        title={title ?? `${label}: ${formatValue(value)} · Drag up/down · Double-click resets`}
        onDoubleClick={() => onChange(defaultValue)}
        onWheel={(e) => {
          e.preventDefault();
          const dir = e.deltaY < 0 ? 1 : -1;
          const stepMul = e.shiftKey ? 0.5 : 1;
          onChange(clampAndQuantize(value + dir * step * stepMul));
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          dragStartRef.current = { y: e.clientY, startVal: value };
          const span = max - min;
          const onMove = (ev: PointerEvent) => {
            if (!dragStartRef.current) return;
            const dy = dragStartRef.current.y - ev.clientY;
            const delta = (dy / 110) * span;
            onChange(clampAndQuantize(dragStartRef.current.startVal + delta));
          };
          const onUp = () => {
            dragStartRef.current = null;
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(clampAndQuantize(value + step));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(clampAndQuantize(value - step));
          } else if (e.key === '0' || e.key === 'Home') {
            e.preventDefault();
            onChange(defaultValue);
          }
        }}
        className="relative cursor-ns-resize rounded-full focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
        style={{ width: px, height: px }}
      >
        <svg width={px} height={px} className="overflow-visible">
          {/* Background track arc */}
          {bgArc && (
            <path
              d={bgArc}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}
          {/* Active neon arc */}
          {activeArc && (
            <path
              d={activeArc}
              fill="none"
              stroke={accentColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              style={{
                filter: isDefault ? undefined : `drop-shadow(0 0 4px ${accentColor}99)`,
              }}
            />
          )}
          {/* Physical brushed metal knob cap */}
          <circle
            cx={cx}
            cy={cy}
            r={r - 3.5}
            fill="url(#knobGrad)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth={1}
          />
          <defs>
            <radialGradient id="knobGrad" cx="35%" cy="30%">
              <stop offset="0%" stopColor="#323746" />
              <stop offset="100%" stopColor="#12141B" />
            </radialGradient>
          </defs>
          {/* Indicator notch */}
          <line
            x1={needleInner.x}
            y1={needleInner.y}
            x2={needleOuter.x}
            y2={needleOuter.y}
            stroke={isDefault ? '#E5E7EB' : accentColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </svg>
      </div>

      <span
        className="mt-0.5 font-mono text-[9px] font-semibold"
        style={{ color: isDefault ? '#9CA3AF' : accentColor }}
      >
        {formatValue(value)}
      </span>
    </div>
  );
}
