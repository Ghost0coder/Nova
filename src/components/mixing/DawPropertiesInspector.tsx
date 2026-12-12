import { Copy, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import { DawClip, DawTrack } from '../../types/daw';

interface DawPropertiesInspectorProps {
  selectedClip: DawClip | null;
  selectedTrack: DawTrack | null;
  onUpdateClip: (clipId: string, patch: Partial<DawClip>) => void;
  onToggleNormalize: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
}

export function DawPropertiesInspector({
  selectedClip,
  selectedTrack,
  onUpdateClip,
  onToggleNormalize,
  onDuplicateClip,
  onDeleteClip,
}: DawPropertiesInspectorProps) {
  return (
    <aside className="flex h-full flex-col border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0D1119]/95">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 nova-accent-icon" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">Properties</h2>
        </div>
        {selectedTrack && (
          <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#CDE8DF]">
            {selectedTrack.name}
          </span>
        )}
      </div>

      {!selectedClip ? (
        <div className="flex flex-1 flex-col items-center justify-center p-5 text-center space-y-2">
          <SlidersHorizontal className="h-7 w-7 text-[#5B91A3]/50" />
          <p className="text-xs font-semibold text-[#CDE8DF]">No Clip Selected</p>
          <p className="text-[11px] leading-relaxed text-[#8EB2BE]">
            Click any waveform clip on the timeline to inspect volume, normalize, fades, start position, length, and stereo pan.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3.5 text-xs">
          {/* Clip Name */}
          <div className="space-y-1">
            <label
              htmlFor="daw-clip-name-input"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#8EB2BE]"
            >
              Clip Name
            </label>
            <input
              id="daw-clip-name-input"
              type="text"
              value={selectedClip.name}
              onChange={(e) => onUpdateClip(selectedClip.id, { name: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#141925] px-2.5 py-1.5 text-xs font-semibold text-[#CDE8DF] focus:border-[var(--nova-accent)] focus:outline-none"
            />
          </div>

          {/* Volume + Normalize */}
          <div className="rounded-xl border border-white/10 bg-[#121722] p-2.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#CDE8DF]">Clip Volume</span>
              <span className="font-mono text-[11px] nova-accent-text">
                {Math.round(selectedClip.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.02}
              value={selectedClip.volume}
              onChange={(e) => onUpdateClip(selectedClip.id, { volume: Number(e.target.value) })}
              className="tw-slider w-full"
              style={{
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${(selectedClip.volume / 1.5) * 100}%, rgba(91,145,163,0.22) ${(selectedClip.volume / 1.5) * 100}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '4px',
              }}
              aria-label="Clip volume"
            />

            <button
              type="button"
              onClick={() => onToggleNormalize(selectedClip.id)}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                selectedClip.normalize
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-black/30 text-[#8EB2BE] hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Normalize Peaks
              </span>
              <span>{selectedClip.normalize ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Fades */}
          <div className="rounded-xl border border-white/10 bg-[#121722] p-2.5 space-y-2.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-[#CDE8DF]">Fade In</span>
                <span className="font-mono text-[11px] text-[#8EB2BE]">
                  {selectedClip.fadeInSec.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Number((selectedClip.durationSec * 0.45).toFixed(1))}
                step={0.1}
                value={selectedClip.fadeInSec}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { fadeInSec: Number(e.target.value) })
                }
                className="tw-slider w-full"
                style={{
                  background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${(selectedClip.fadeInSec / Math.max(0.5, selectedClip.durationSec * 0.45)) * 100}%, rgba(91,145,163,0.22) ${(selectedClip.fadeInSec / Math.max(0.5, selectedClip.durationSec * 0.45)) * 100}%, rgba(91,145,163,0.22) 100%)`,
                  borderRadius: '9999px',
                  height: '4px',
                }}
                aria-label="Fade in duration"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-[#CDE8DF]">Fade Out</span>
                <span className="font-mono text-[11px] text-[#8EB2BE]">
                  {selectedClip.fadeOutSec.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Number((selectedClip.durationSec * 0.45).toFixed(1))}
                step={0.1}
                value={selectedClip.fadeOutSec}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { fadeOutSec: Number(e.target.value) })
                }
                className="tw-slider w-full"
                style={{
                  background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${(selectedClip.fadeOutSec / Math.max(0.5, selectedClip.durationSec * 0.45)) * 100}%, rgba(91,145,163,0.22) ${(selectedClip.fadeOutSec / Math.max(0.5, selectedClip.durationSec * 0.45)) * 100}%, rgba(91,145,163,0.22) 100%)`,
                  borderRadius: '9999px',
                  height: '4px',
                }}
                aria-label="Fade out duration"
              />
            </div>
          </div>

          {/* Timing: Start Position & Clip Length */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-[#121722] p-2">
              <label className="block text-[10px] font-bold uppercase text-[#8EB2BE] mb-1">
                Start (s)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={Number(selectedClip.startSec.toFixed(2))}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, {
                    startSec: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded bg-black/45 px-2 py-1 font-mono text-xs text-[#CDE8DF] focus:outline-none"
                aria-label="Clip start position"
              />
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121722] p-2">
              <label className="block text-[10px] font-bold uppercase text-[#8EB2BE] mb-1">
                Length (s)
              </label>
              <input
                type="number"
                min={1}
                max={Number((selectedClip.maxMediaDurationSec - selectedClip.trimStartSec).toFixed(2))}
                step={0.5}
                value={Number(selectedClip.durationSec.toFixed(2))}
                onChange={(e) => {
                  const maxAllowed = Math.max(
                    1,
                    selectedClip.maxMediaDurationSec - selectedClip.trimStartSec
                  );
                  const val = Math.max(1, Math.min(maxAllowed, Number(e.target.value) || 1));
                  onUpdateClip(selectedClip.id, { durationSec: val });
                }}
                className="w-full rounded bg-black/45 px-2 py-1 font-mono text-xs text-[#CDE8DF] focus:outline-none"
                aria-label="Clip length"
              />
            </div>
          </div>

          {/* Stereo Pan */}
          <div className="rounded-xl border border-white/10 bg-[#121722] p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#CDE8DF]">Stereo Pan</span>
              <span className="font-mono text-[11px] nova-accent-text">
                {selectedClip.pan === 0
                  ? 'Center'
                  : selectedClip.pan < 0
                    ? `L ${Math.round(Math.abs(selectedClip.pan) * 100)}`
                    : `R ${Math.round(selectedClip.pan * 100)}`}
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={selectedClip.pan}
              onChange={(e) => onUpdateClip(selectedClip.id, { pan: Number(e.target.value) })}
              className="tw-slider w-full"
              style={{
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${((selectedClip.pan + 1) / 2) * 100}%, rgba(91,145,163,0.22) ${((selectedClip.pan + 1) / 2) * 100}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '4px',
              }}
              aria-label="Stereo pan"
            />
          </div>

          {/* Actions: Duplicate & Delete */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onDuplicateClip(selectedClip.id)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#151B27] py-2 text-xs font-bold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
            >
              <Copy className="h-3.5 w-3.5 nova-accent-icon" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteClip(selectedClip.id)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
