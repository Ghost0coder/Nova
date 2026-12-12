import { useRef } from 'react';
import { Sliders, Volume2, VolumeX } from 'lucide-react';
import { DawTrack } from '../../types/daw';

interface DawMixerConsoleProps {
  tracks: DawTrack[];
  masterVolume: number;
  masterMuted: boolean;
  trackLevels: Record<string, number>; // 0 to 1
  masterLevel: number; // 0 to 1
  onUpdateTrack: (trackId: string, patch: Partial<DawTrack>) => void;
  onChangeMasterVolume: (vol: number) => void;
  onToggleMasterMute: () => void;
}

interface VerticalFaderProps {
  value: number; // 0 to 1.25
  max?: number;
  meterLevel: number; // 0 to 1
  accentColor: string;
  onChange: (val: number) => void;
  label: string;
}

function VerticalFader({
  value,
  max = 1.25,
  meterLevel,
  accentColor,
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
  const meterPct = Math.max(0, Math.min(100, meterLevel * 100));

  return (
    <div className="flex items-center justify-center gap-2 h-16">
      {/* Live Vertical LED Meter */}
      <div className="relative flex h-full w-2.5 flex-col justify-end overflow-hidden rounded-full bg-black/60 border border-white/10 p-[1px]">
        <div
          className="w-full rounded-full transition-[height] duration-75"
          style={{
            height: `${meterPct}%`,
            background:
              meterPct > 84
                ? 'linear-gradient(to top, #22C55E, #F5B942, #F43F5E)'
                : 'linear-gradient(to top, var(--nova-accent), var(--nova-accent-secondary))',
          }}
        />
      </div>

      {/* Interactive Vertical Fader Rail */}
      <div
        ref={railRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={Math.round(value * 100)}
        onPointerDown={(e) => {
          updateFromClientY(e.clientY);
          const onMove = (ev: PointerEvent) => updateFromClientY(ev.clientY);
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        }}
        className="relative flex h-full w-5 cursor-ns-resize items-center justify-center"
      >
        <div className="h-full w-1.5 rounded-full bg-white/10 overflow-hidden flex flex-col justify-end">
          <div
            className="w-full rounded-full"
            style={{
              height: `${pct}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
        <div
          className="pointer-events-none absolute left-1/2 h-3 w-5 -translate-x-1/2 translate-y-1/2 rounded border border-white/60 bg-[#E2E8F0] shadow-md"
          style={{ bottom: `${pct}%` }}
        />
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
      className="shrink-0 rounded-b-2xl border border-t-0 border-white/10 bg-[#0B0E14]/95 px-3 py-2"
    >
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="h-3.5 w-3.5 nova-accent-icon" />
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-white">
            Mixer Console
          </h3>
        </div>
        <span className="text-[10px] text-[#8EB2BE]">
          Drag vertical faders to control live Web Audio output
        </span>
      </div>

      <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
        {/* Individual Track Channel Strips */}
        {tracks.map((track) => {
          const level = trackLevels[track.id] ?? 0;
          return (
            <div
              key={track.id}
              className="flex w-24 sm:w-26 shrink-0 flex-col justify-between rounded-xl border border-white/10 bg-[#121722] p-2 text-center"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: track.color }}
                  />
                  <span className="truncate text-[11px] font-bold text-[#CDE8DF]">
                    {track.name}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                      track.muted
                        ? 'bg-rose-500/30 text-rose-300 border border-rose-400/40'
                        : 'bg-white/10 text-[#8EB2BE] hover:text-white'
                    }`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                      track.solo
                        ? 'nova-accent-btn'
                        : 'bg-white/10 text-[#8EB2BE] hover:text-white'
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
                  accentColor={track.color}
                  onChange={(vol) => onUpdateTrack(track.id, { volume: vol })}
                  label={`${track.name} mixer fader`}
                />
              </div>

              <div className="font-mono text-[10px] font-bold nova-accent-text">
                {Math.round(track.volume * 100)}%
              </div>
            </div>
          );
        })}

        {/* Master Output Strip */}
        <div
          className="ml-auto flex w-26 shrink-0 flex-col justify-between rounded-xl border p-2 text-center"
          style={{
            borderColor: 'color-mix(in srgb, var(--nova-accent) 45%, rgba(255,255,255,0.12))',
            background:
              'linear-gradient(180deg, color-mix(in srgb, var(--nova-accent) 14%, #131823), #0E121B)',
          }}
        >
          <div className="space-y-1">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-white">
              Master
            </span>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onToggleMasterMute}
                aria-label={masterMuted ? 'Unmute master output' : 'Mute master output'}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition ${
                  masterMuted
                    ? 'bg-rose-500/30 text-rose-300 border border-rose-400/40'
                    : 'bg-white/10 text-[#CDE8DF] hover:bg-white/20'
                }`}
              >
                {masterMuted ? (
                  <VolumeX className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>{masterMuted ? 'MUTED' : 'OUT'}</span>
              </button>
            </div>
          </div>

          <div className="my-1.5">
            <VerticalFader
              value={masterVolume}
              meterLevel={masterLevel}
              accentColor="var(--nova-accent)"
              onChange={onChangeMasterVolume}
              label="Master volume fader"
            />
          </div>

          <div className="font-mono text-[10px] font-extrabold text-white">
            {Math.round(masterVolume * 100)}%
          </div>
        </div>
      </div>
    </section>
  );
}
