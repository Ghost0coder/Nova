import { AudioWaveform, ChevronRight, Copy, Trash2 } from 'lucide-react';
import { DawClip, DawMediaItem, DawTrack } from '../../types/daw';

interface DawPropertiesInspectorProps {
  selectedClip: DawClip | null;
  selectedTrack: DawTrack | null;
  selectedMedia: DawMediaItem | null;
  onUpdateClip: (clipId: string, patch: Partial<DawClip>) => void;
  onToggleNormalize: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onCollapseInspector?: () => void;
}

function formatSecMillis(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function DawPropertiesInspector({
  selectedClip,
  selectedTrack,
  selectedMedia,
  onUpdateClip,
  onToggleNormalize,
  onDuplicateClip,
  onDeleteClip,
  onCollapseInspector,
}: DawPropertiesInspectorProps) {
  const sizeMb = selectedMedia
    ? `${(selectedMedia.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
    : '';

  return (
    <aside className="flex h-full min-h-0 flex-col border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#141519]">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2.5">
        <h2 className="text-xs font-bold text-white">Audio</h2>
        {onCollapseInspector && (
          <button
            type="button"
            onClick={onCollapseInspector}
            aria-label="Hide properties inspector"
            className="rounded p-0.5 text-[#6B7280] hover:bg-white/10 hover:text-white transition"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!selectedClip ? (
        <div className="flex flex-1 flex-col items-center justify-center p-5 text-center space-y-2">
          <AudioWaveform className="h-7 w-7 text-[#4B5563]" />
          <p className="text-xs font-semibold text-[#D1D5DB]">No Clip Selected</p>
          <p className="text-[11px] leading-relaxed text-[#6B7280]">
            Click any clip on the timeline to edit volume, normalization, fades, start, length, and pan.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5 text-xs">
          {/* Clip Identity Header matching Reference */}
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10"
              style={{
                backgroundColor: `${selectedClip.color}22`,
                color: selectedClip.color,
              }}
            >
              <AudioWaveform className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <label htmlFor="daw-clip-name-input" className="sr-only">
                Clip Name
              </label>
              <input
                id="daw-clip-name-input"
                type="text"
                value={selectedClip.name}
                onChange={(e) => onUpdateClip(selectedClip.id, { name: e.target.value })}
                className="w-full truncate rounded bg-transparent px-1 py-0.5 text-xs font-bold text-white hover:bg-white/5 focus:bg-[#22252E] focus:outline-none"
              />
              <p className="truncate px-1 text-[10px] text-[#6B7280]">
                Clip on {selectedTrack?.name || 'Track'}
                {sizeMb ? ` · ${sizeMb}` : ''}
              </p>
            </div>
          </div>

          {/* Clip Volume */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#D1D5DB]">Clip volume</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.02}
                value={selectedClip.volume}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { volume: Number(e.target.value) })
                }
                className="tw-slider flex-1"
                style={{
                  background: `linear-gradient(to right, #F59E0B 0%, #F59E0B ${(selectedClip.volume / 1.5) * 100}%, #272A33 ${(selectedClip.volume / 1.5) * 100}%, #272A33 100%)`,
                  borderRadius: '9999px',
                  height: '4px',
                }}
                aria-label="Clip volume"
              />
              <span className="w-14 rounded-md border border-white/10 bg-[#1B1D24] px-2 py-1 text-right font-mono text-[11px] text-[#E5E7EB]">
                {Math.round(selectedClip.volume * 100)} %
              </span>
            </div>
            <p className="text-[10px] leading-relaxed text-[#6B7280]">
              Applies to the whole clip. For changes over time, toggle track volume or fades.
            </p>
          </div>

          {/* Normalize Checkbox */}
          <label className="flex cursor-pointer items-center gap-2 pt-0.5">
            <input
              type="checkbox"
              checked={selectedClip.normalize}
              onChange={() => onToggleNormalize(selectedClip.id)}
              className="h-3.5 w-3.5 rounded border-white/20 bg-[#1B1D24] accent-[#F59E0B]"
            />
            <span className="text-[11px] font-semibold text-[#E5E7EB]">Normalize</span>
            <span className="text-[10px] text-[#6B7280]">boosts quiet recordings</span>
          </label>

          {/* Fades: Side-by-side inputs */}
          <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
            <span className="block text-[11px] font-semibold text-[#D1D5DB]">Fades</span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-[10px] text-[#6B7280] mb-1">Fade in</span>
                <div className="flex items-center rounded-md border border-white/10 bg-[#1B1D24] px-2 py-1">
                  <input
                    type="number"
                    min={0}
                    max={Number((selectedClip.durationSec * 0.45).toFixed(1))}
                    step={0.1}
                    value={Number(selectedClip.fadeInSec.toFixed(1))}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        fadeInSec: Math.max(
                          0,
                          Math.min(selectedClip.durationSec * 0.45, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full bg-transparent font-mono text-xs text-[#E5E7EB] focus:outline-none"
                    aria-label="Fade in duration"
                  />
                  <span className="font-mono text-[10px] text-[#6B7280]">s</span>
                </div>
              </div>

              <div>
                <span className="block text-[10px] text-[#6B7280] mb-1">Fade out</span>
                <div className="flex items-center rounded-md border border-white/10 bg-[#1B1D24] px-2 py-1">
                  <input
                    type="number"
                    min={0}
                    max={Number((selectedClip.durationSec * 0.45).toFixed(1))}
                    step={0.1}
                    value={Number(selectedClip.fadeOutSec.toFixed(1))}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        fadeOutSec: Math.max(
                          0,
                          Math.min(selectedClip.durationSec * 0.45, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full bg-transparent font-mono text-xs text-[#E5E7EB] focus:outline-none"
                    aria-label="Fade out duration"
                  />
                  <span className="font-mono text-[10px] text-[#6B7280]">s</span>
                </div>
              </div>
            </div>
          </div>

          {/* Timing: Start & Length */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="daw-clip-start-input"
                className="block text-[10px] text-[#6B7280] mb-1"
              >
                Start ({formatSecMillis(selectedClip.startSec)})
              </label>
              <input
                id="daw-clip-start-input"
                type="number"
                min={0}
                step={0.5}
                value={Number(selectedClip.startSec.toFixed(2))}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, {
                    startSec: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-md border border-white/10 bg-[#1B1D24] px-2 py-1 font-mono text-xs text-[#E5E7EB] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="daw-clip-length-input"
                className="block text-[10px] text-[#6B7280] mb-1"
              >
                Length ({formatSecMillis(selectedClip.durationSec)})
              </label>
              <input
                id="daw-clip-length-input"
                type="number"
                min={1}
                max={Number(
                  Math.max(1, selectedClip.maxMediaDurationSec - selectedClip.trimStartSec).toFixed(2)
                )}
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
                className="w-full rounded-md border border-white/10 bg-[#1B1D24] px-2 py-1 font-mono text-xs text-[#E5E7EB] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          {/* Pan Control */}
          <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
            <span className="block text-[11px] font-semibold text-[#D1D5DB]">Pan</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-[#6B7280]">L</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={selectedClip.pan}
                onChange={(e) => onUpdateClip(selectedClip.id, { pan: Number(e.target.value) })}
                className="tw-slider flex-1"
                style={{
                  background: `linear-gradient(to right, #4B5563 0%, #9CA3AF ${((selectedClip.pan + 1) / 2) * 100}%, #272A33 ${((selectedClip.pan + 1) / 2) * 100}%, #272A33 100%)`,
                  borderRadius: '9999px',
                  height: '4px',
                }}
                aria-label="Stereo pan"
              />
              <span className="font-mono text-[10px] text-[#6B7280]">R</span>
              <span className="w-12 text-right font-mono text-[10px] text-[#9CA3AF]">
                {selectedClip.pan === 0
                  ? 'Center'
                  : selectedClip.pan < 0
                    ? `L${Math.round(Math.abs(selectedClip.pan) * 100)}`
                    : `R${Math.round(selectedClip.pan * 100)}`}
              </span>
            </div>
          </div>

          {/* Actions: Duplicate & Delete */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => onDuplicateClip(selectedClip.id)}
              className="flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#1B1D24] py-1.5 text-xs font-medium text-[#E5E7EB] hover:bg-[#252832] transition"
            >
              <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteClip(selectedClip.id)}
              className="flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#1B1D24] py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/15 transition"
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
