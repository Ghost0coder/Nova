import { useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { DawTrack } from '../../types/daw';

interface DawMixerConsoleProps {
  tracks: DawTrack[];
  masterVolume: number;
  masterMuted: boolean;
  trackLevels: Record<string, number>;
  masterLevel: number;
  onUpdateTrack: (trackId: string, patch: Partial<DawTrack>) => void;
  onChangeMasterVolume: (vol: number) => void;
  onToggleMasterMute: () => void;
}

interface VerticalFaderProps {
  value: number; // 0 to 1.25
  max?: number;
  meterLevel: number; // 0 to 1
  onChange: (val: number) => void;
  label: string;
}

function VerticalFader({
  value,
  max = 1.25,
  meterLevel,
  onChange,
  label,
}: VerticalFaderProps) {
  const railRef = useRef<HTMLDivElement>(null);

  const updateFromClientY = (clientY: number) => {
    const el = railRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    onChange(Number((ratio * max).toFixed(2)));
  };

  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const meterPctL = Math.max(0, Math.min(100, meterLevel * 100));
  const meterPctR = Math.max(0, Math.min(100, meterLevel * 92));

  return (
    <div className="flex items-center justify-center gap-2.5 h-[74px]">
      {/* Interactive Vertical Fader Track */}
      <div
        ref={railRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={Math.round(value * 100)}
        onDoubleClick={() => onChange(1)}
        onPointerDown={(e) => {
          updateFromClientY(e.clientY);
          const onMove = (ev: PointerEvent) => updateFromClientY(ev.clientY);
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        }}
        title="Drag vertically · Double-click to reset to 100%"
        className="relative flex h-full w-5 cursor-ns-resize items-center justify-center"
      >
        <div className="h-full w-1 rounded-full bg-[#2A2D36] overflow-hidden flex flex-col justify-end">
          <div className="w-full rounded-full bg-[#9CA3AF]" style={{ height: `${pct}%` }} />
        </div>
        <div
          className="pointer-events-none absolute left-1/2 h-3.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border border-white/40 bg-[#D1D5DB] shadow"
          style={{ bottom: `${pct}%` }}
        />
      </div>

      {/* Dual Stereo Green/Amber Level Meters matching Image 2 */}
      <div className="flex h-full items-end gap-[2px]">
        {[meterPctL, meterPctR].map((mPct, idx) => (
          <div
            key={idx}
            className="flex h-full w-1.5 flex-col justify-end overflow-hidden rounded-sm bg-[#0D0E12] border border-white/5"
          >
            <div
              className="w-full transition-[height] duration-75"
              style={{
                height: `${mPct}%`,
                background:
                  mPct > 84
                    ? 'linear-gradient(to top, #22C55E, #F59E0B, #EF4444)'
                    : 'linear-gradient(to top, #16A34A, #4ADE80)',
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DawMixerConsole({
  tracks,
  masterVolume,
  masterMuted,
  trackLevels,
  masterLevel,
  onUpdateTrack,
  onChangeMasterVolume,
  onToggleMasterMute,
}: DawMixerConsoleProps) {
  return (
    <section
      aria-label="Bottom Mixer Console"
      className="shrink-0 border-t border-white/[0.08] bg-[#111216] px-3 py-2"
    >
      <div className="mb-2 flex items-center gap-3">
        <h3 className="text-xs font-bold text-white">Mixer</h3>
        <span className="text-[11px] text-[#6B7280]">
          Double-click a fader to set it to 100 %
        </span>
      </div>

      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-0.5">
        {/* Track Strips */}
        {tracks.map((track) => {
          const level = trackLevels[track.id] ?? 0;
          return (
            <div
              key={track.id}
              className="flex w-[112px] shrink-0 flex-col justify-between rounded-lg border border-white/[0.08] bg-[#181A20] px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="h-2 w-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: track.color }}
                  />
                  <span className="truncate text-[11px] font-semibold text-[#E5E7EB]">
                    {track.name}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                    className={`rounded px-1 text-[9px] font-bold ${
                      track.muted
                        ? 'bg-rose-500/30 text-rose-300'
                        : 'text-[#6B7280] hover:text-white'
                    }`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                    className={`rounded px-1 text-[9px] font-bold ${
                      track.solo
                        ? 'bg-[#332412] text-[#F59E0B]'
                        : 'text-[#6B7280] hover:text-white'
                    }`}
                  >
                    S
                  </button>
                </div>
              </div>

              <div className="my-1.5">
                <VerticalFader
                  value={track.volume}
                  meterLevel={level}
                  onChange={(vol) => onUpdateTrack(track.id, { volume: vol })}
                  label={`${track.name} mixer fader`}
                />
              </div>

              <div className="text-center font-mono text-[11px] font-semibold text-[#D1D5DB]">
                {Math.round(track.volume * 100)} %
              </div>

              {/* Track Pan Slider matching Image 2 */}
              <div className="mt-1.5">
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={track.pan}
                  onChange={(e) => onUpdateTrack(track.id, { pan: Number(e.target.value) })}
                  className="tw-slider w-full"
                  style={{
                    background: `linear-gradient(to right, #374151 0%, #9CA3AF ${((track.pan + 1) / 2) * 100}%, #272A33 ${((track.pan + 1) / 2) * 100}%, #272A33 100%)`,
                    borderRadius: '9999px',
                    height: '3px',
                  }}
                  aria-label={`${track.name} mixer pan`}
                />
              </div>
            </div>
          );
        })}

        {/* Master Channel Strip matching Image 2 */}
        <div className="flex w-[112px] shrink-0 flex-col justify-between rounded-lg border border-white/[0.12] bg-[#1D2027] px-2.5 py-2">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-[2px] bg-white" />
              <span className="text-[11px] font-bold text-white">Master</span>
            </div>
            <button
              type="button"
              onClick={onToggleMasterMute}
              aria-label={masterMuted ? 'Unmute master output' : 'Mute master output'}
              className={`rounded p-0.5 ${
                masterMuted ? 'text-rose-400' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            </button>
          </div>

          <div className="my-1.5">
            <VerticalFader
              value={masterVolume}
              meterLevel={masterLevel}
              onChange={onChangeMasterVolume}
              label="Master volume fader"
            />
          </div>

          <div className="text-center font-mono text-[11px] font-bold text-white">
            {Math.round(masterVolume * 100)} %
          </div>

          <div className="mt-1.5 text-center font-mono text-[9px] text-[#6B7280]">
            {masterMuted ? 'MUTED' : 'STEREO OUT'}
          </div>
        </div>
      </div>
    </section>
  );
}
