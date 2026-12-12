import { useEffect, useRef, useState } from 'react';
import { Copy, Plus, Scissors, Trash2, Volume2 } from 'lucide-react';
import { DawClip, DawTrack } from '../../types/daw';
import { formatTime } from '../../utils/formatTime';

const LANE_HEIGHT = 82;

interface DawTimelineProps {
  tracks: DawTrack[];
  clips: DawClip[];
  selectedClipId: string | null;
  selectedTrackId: string | null;
  playheadSec: number;
  zoom: number;
  snapEnabled: boolean;
  timelineDurationSec: number;
  onSelectClip: (clipId: string | null) => void;
  onSelectTrack: (trackId: string) => void;
  onSeekPlayhead: (sec: number) => void;
  onAddTrack: () => void;
  onUpdateTrack: (trackId: string, patch: Partial<DawTrack>) => void;
  onDeleteTrack: (trackId: string) => void;
  onLiveChangeClip: (
    clipId: string,
    patch: Partial<DawClip>,
    carryDeltaSec?: number
  ) => void;
  onCommitClipTransform: () => void;
  onDropMediaOnTrack: (mediaId: string, trackId: string, startSec: number) => void;
  onSplitClip: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
}

type DragMode = 'move' | 'resize-left' | 'resize-right';

interface ActiveDragState {
  mode: DragMode;
  clipId: string;
  startX: number;
  startY: number;
  origStartSec: number;
  origTrimStartSec: number;
  origDurationSec: number;
  maxMediaDurationSec: number;
  origTrackIndex: number;
  lastAppliedStartSec: number;
}

export function DawTimeline({
  tracks,
  clips,
  selectedClipId,
  selectedTrackId,
  playheadSec,
  zoom,
  snapEnabled,
  timelineDurationSec,
  onSelectClip,
  onSelectTrack,
  onSeekPlayhead,
  onAddTrack,
  onUpdateTrack,
  onDeleteTrack,
  onLiveChangeClip,
  onCommitClipTransform,
  onDropMediaOnTrack,
  onSplitClip,
  onDuplicateClip,
  onDeleteClip,
}: DawTimelineProps) {
  const pxPerSec = 26 * zoom;
  const timelineWidthPx = Math.max(640, Math.ceil(timelineDurationSec * pxPerSec));
  const rulerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [scrubbingRuler, setScrubbingRuler] = useState(false);

  const snapValue = (sec: number) => {
    if (!snapEnabled) return Number(Math.max(0, sec).toFixed(2));
    return Number(Math.max(0, Math.round(sec * 2) / 2).toFixed(2));
  };

  // Pointer drag handling for moving clips horizontally/vertically & trimming left/right edges
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const deltaX = e.clientX - dragState.startX;
      const deltaSec = deltaX / pxPerSec;

      if (dragState.mode === 'move') {
        const nextStart = snapValue(dragState.origStartSec + deltaSec);
        const deltaY = e.clientY - dragState.startY;
        const laneShift = Math.round(deltaY / LANE_HEIGHT);
        const targetTrackIdx = Math.max(
          0,
          Math.min(tracks.length - 1, dragState.origTrackIndex + laneShift)
        );
        const nextTrackId = tracks[targetTrackIdx]?.id;
        const carryDelta = nextStart - dragState.lastAppliedStartSec;
        dragState.lastAppliedStartSec = nextStart;

        onLiveChangeClip(
          dragState.clipId,
          {
            startSec: nextStart,
            ...(nextTrackId ? { trackId: nextTrackId } : {}),
          },
          carryDelta
        );
      } else if (dragState.mode === 'resize-right') {
        const maxLen = Math.max(
          1,
          dragState.maxMediaDurationSec - dragState.origTrimStartSec
        );
        const rawEnd = dragState.origStartSec + dragState.origDurationSec + deltaSec;
        const snappedEnd = snapEnabled
          ? Math.round(rawEnd * 2) / 2
          : rawEnd;
        const nextDur = Math.max(1, Math.min(maxLen, snappedEnd - dragState.origStartSec));
        onLiveChangeClip(dragState.clipId, {
          durationSec: Number(nextDur.toFixed(2)),
        });
      } else if (dragState.mode === 'resize-left') {
        const origEndSec = dragState.origStartSec + dragState.origDurationSec;
        const minStartByTrim = dragState.origStartSec - dragState.origTrimStartSec;
        const maxStartByLen = origEndSec - 1;
        const rawStart = dragState.origStartSec + deltaSec;
        const snappedStart = snapValue(rawStart);
        const clampedStart = Math.max(
          Math.max(0, minStartByTrim),
          Math.min(maxStartByLen, snappedStart)
        );
        const deltaFromOrig = clampedStart - dragState.origStartSec;
        onLiveChangeClip(dragState.clipId, {
          startSec: Number(clampedStart.toFixed(2)),
          trimStartSec: Number(Math.max(0, dragState.origTrimStartSec + deltaFromOrig).toFixed(2)),
          durationSec: Number((origEndSec - clampedStart).toFixed(2)),
        });
      }
    };

    const handleUp = () => {
      setDragState(null);
      onCommitClipTransform();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, pxPerSec, snapEnabled, tracks, onLiveChangeClip, onCommitClipTransform]);

  // Scrubbable time ruler
  useEffect(() => {
    if (!scrubbingRuler) return;

    const computeSec = (clientX: number) => {
      const el = rulerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      onSeekPlayhead(Number((x / pxPerSec).toFixed(2)));
    };

    const handleMove = (e: PointerEvent) => computeSec(e.clientX);
    const handleUp = () => setScrubbingRuler(false);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [scrubbingRuler, pxPerSec, onSeekPlayhead]);

  const majorTicks: number[] = [];
  for (let s = 0; s <= Math.ceil(timelineDurationSec); s += 5) {
    majorTicks.push(s);
  }

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-[#0A0D14]">
      {/* Scrollable Horizontal & Vertical DAW Grid */}
      <div className="relative flex-1 overflow-auto select-none">
        <div className="flex min-w-max flex-col">
          {/* Sticky Ruler Header Row */}
          <div className="sticky top-0 z-20 flex border-b border-white/10 bg-[#10141E]">
            {/* Sticky Top-Left Channel Strip Header */}
            <div className="sticky left-0 z-30 flex w-52 sm:w-60 shrink-0 items-center justify-between border-r border-white/10 bg-[#10141E] px-3 py-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8EB2BE]">
                Tracks ({tracks.length})
              </span>
              <button
                type="button"
                onClick={onAddTrack}
                className="nova-accent-tint border inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition hover:brightness-110"
              >
                <Plus className="h-3 w-3" />
                Track
              </button>
            </div>

            {/* Horizontal Time Ruler */}
            <div
              ref={rulerRef}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                onSeekPlayhead(Number((x / pxPerSec).toFixed(2)));
                setScrubbingRuler(true);
              }}
              style={{ width: `${timelineWidthPx}px` }}
              className="relative h-8 cursor-pointer bg-[#0E131C]"
            >
              {majorTicks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: `${sec * pxPerSec}px` }}
                  className="absolute top-0 bottom-0 border-l border-white/15 pl-1 pt-1 font-mono text-[10px] text-[#8EB2BE]"
                >
                  {sec}s
                </div>
              ))}

              {/* Subtle 1s ticks */}
              {Array.from({ length: Math.ceil(timelineDurationSec) }, (_, sec) =>
                sec % 5 !== 0 ? (
                  <div
                    key={`t-${sec}`}
                    style={{ left: `${sec * pxPerSec}px` }}
                    className="pointer-events-none absolute bottom-0 h-2 border-l border-white/10"
                  />
                ) : null
              )}

              {/* Playhead Time Pill */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-30"
                style={{ left: `${playheadSec * pxPerSec}px` }}
              >
                <div
                  className="-translate-x-1/2 rounded-b px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#080B10] shadow-md"
                  style={{ backgroundColor: 'var(--nova-accent)' }}
                >
                  {formatTime(Math.floor(playheadSec))}
                </div>
              </div>
            </div>
          </div>

          {/* Track Rows Area */}
          <div className="relative">
            {tracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 text-center text-xs text-[#8EB2BE] space-y-2">
                <p>No audio tracks on the timeline.</p>
                <button
                  type="button"
                  onClick={onAddTrack}
                  className="nova-accent-btn rounded-lg px-3 py-1.5 text-xs font-bold"
                >
                  + Add Audio Track
                </button>
              </div>
            ) : (
              tracks.map((track, trackIdx) => {
                const trackClips = clips.filter((c) => c.trackId === track.id);
                const isSelectedTrack = selectedTrackId === track.id;

                return (
                  <div
                    key={track.id}
                    style={{ height: `${LANE_HEIGHT}px` }}
                    className="flex border-b border-white/10"
                  >
                    {/* Sticky Left Track Controls */}
                    <div
                      onClick={() => onSelectTrack(track.id)}
                      className={`sticky left-0 z-10 flex w-52 sm:w-60 shrink-0 flex-col justify-between border-r border-white/10 px-2.5 py-1.5 transition ${
                        isSelectedTrack ? 'bg-[#151C29]' : 'bg-[#0F131D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: track.color }}
                          />
                          <input
                            type="text"
                            value={track.name}
                            onChange={(e) => onUpdateTrack(track.id, { name: e.target.value })}
                            aria-label={`Rename ${track.name}`}
                            className="w-24 truncate rounded bg-transparent px-1 py-0.5 text-[11px] font-bold text-[#CDE8DF] focus:bg-black/40 focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateTrack(track.id, { muted: !track.muted });
                            }}
                            title="Mute Track"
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
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateTrack(track.id, { solo: !track.solo });
                            }}
                            title="Solo Track"
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                              track.solo
                                ? 'nova-accent-btn'
                                : 'bg-white/10 text-[#8EB2BE] hover:text-white'
                            }`}
                          >
                            S
                          </button>
                          {tracks.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTrack(track.id);
                              }}
                              title="Delete Track"
                              aria-label={`Delete ${track.name}`}
                              className="rounded p-1 text-[#8EB2BE] hover:bg-rose-500/20 hover:text-rose-400 transition"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Track Volume & Pan */}
                      <div className="flex items-center gap-2 text-[10px]">
                        <div className="flex flex-1 items-center gap-1">
                          <Volume2 className="h-3 w-3 text-[#8EB2BE] shrink-0" />
                          <input
                            type="range"
                            min={0}
                            max={1.25}
                            step={0.02}
                            value={track.volume}
                            onChange={(e) =>
                              onUpdateTrack(track.id, { volume: Number(e.target.value) })
                            }
                            className="tw-slider w-full"
                            style={{
                              background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${(track.volume / 1.25) * 100}%, rgba(91,145,163,0.22) ${(track.volume / 1.25) * 100}%, rgba(91,145,163,0.22) 100%)`,
                              borderRadius: '9999px',
                              height: '3.5px',
                            }}
                            aria-label={`${track.name} volume`}
                          />
                        </div>
                        <div className="flex w-20 items-center gap-1">
                          <span className="font-mono text-[9px] text-[#8EB2BE]">
                            {track.pan === 0
                              ? 'C'
                              : track.pan < 0
                                ? `L${Math.round(Math.abs(track.pan) * 100)}`
                                : `R${Math.round(track.pan * 100)}`}
                          </span>
                          <input
                            type="range"
                            min={-1}
                            max={1}
                            step={0.05}
                            value={track.pan}
                            onChange={(e) =>
                              onUpdateTrack(track.id, { pan: Number(e.target.value) })
                            }
                            className="tw-slider w-full"
                            style={{
                              background: `linear-gradient(to right, #668FEA 0%, var(--nova-accent-secondary) ${((track.pan + 1) / 2) * 100}%, rgba(91,145,163,0.22) ${((track.pan + 1) / 2) * 100}%, rgba(91,145,163,0.22) 100%)`,
                              borderRadius: '9999px',
                              height: '3.5px',
                            }}
                            aria-label={`${track.name} pan`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Track Lane Area */}
                    <div
                      style={{
                        width: `${timelineWidthPx}px`,
                        backgroundImage:
                          'repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent ' +
                          `${5 * pxPerSec}px)`,
                      }}
                      onDragOver={(e) => {
                        if (e.dataTransfer.types.includes('application/x-nova-media-id')) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'copy';
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const mediaId = e.dataTransfer.getData('application/x-nova-media-id');
                        if (!mediaId) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const dropSec = snapValue((e.clientX - rect.left) / pxPerSec);
                        onDropMediaOnTrack(mediaId, track.id, dropSec);
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          onSelectClip(null);
                          onSelectTrack(track.id);
                        }
                      }}
                      className={`relative h-full transition-colors ${
                        track.muted ? 'opacity-45' : ''
                      } ${isSelectedTrack ? 'bg-white/[0.02]' : ''}`}
                    >
                      {trackClips.map((clip) => {
                        const leftPx = clip.startSec * pxPerSec;
                        const widthPx = Math.max(26, clip.durationSec * pxPerSec);
                        const isSelected = selectedClipId === clip.id;
                        const fadeInPct = Math.min(48, (clip.fadeInSec / clip.durationSec) * 100);
                        const fadeOutPct = Math.min(48, (clip.fadeOutSec / clip.durationSec) * 100);

                        return (
                          <div
                            key={clip.id}
                            style={{
                              left: `${leftPx}px`,
                              width: `${widthPx}px`,
                              borderColor: isSelected
                                ? 'var(--nova-accent)'
                                : `${clip.color}88`,
                              backgroundColor: isSelected
                                ? 'color-mix(in srgb, var(--nova-accent) 22%, #111824)'
                                : 'rgba(17, 24, 36, 0.92)',
                              boxShadow: isSelected
                                ? '0 0 18px -4px var(--nova-accent-glow)'
                                : 'none',
                            }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              onSelectClip(clip.id);
                              onSelectTrack(track.id);
                              setDragState({
                                mode: 'move',
                                clipId: clip.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origStartSec: clip.startSec,
                                origTrimStartSec: clip.trimStartSec,
                                origDurationSec: clip.durationSec,
                                maxMediaDurationSec: clip.maxMediaDurationSec,
                                origTrackIndex: trackIdx,
                                lastAppliedStartSec: clip.startSec,
                              });
                            }}
                            className="group absolute top-1.5 bottom-1.5 flex flex-col justify-between overflow-hidden rounded-lg border-2 px-2 py-1 cursor-grab active:cursor-grabbing"
                          >
                            {/* Left Trim/Resize Handle */}
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                onSelectClip(clip.id);
                                setDragState({
                                  mode: 'resize-left',
                                  clipId: clip.id,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origStartSec: clip.startSec,
                                  origTrimStartSec: clip.trimStartSec,
                                  origDurationSec: clip.durationSec,
                                  maxMediaDurationSec: clip.maxMediaDurationSec,
                                  origTrackIndex: trackIdx,
                                  lastAppliedStartSec: clip.startSec,
                                });
                              }}
                              title="Drag to trim clip start"
                              className="absolute left-0 top-0 bottom-0 z-20 w-2 cursor-ew-resize hover:bg-white/30"
                            />

                            {/* Right Trim/Resize Handle */}
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                onSelectClip(clip.id);
                                setDragState({
                                  mode: 'resize-right',
                                  clipId: clip.id,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origStartSec: clip.startSec,
                                  origTrimStartSec: clip.trimStartSec,
                                  origDurationSec: clip.durationSec,
                                  maxMediaDurationSec: clip.maxMediaDurationSec,
                                  origTrackIndex: trackIdx,
                                  lastAppliedStartSec: clip.startSec,
                                });
                              }}
                              title="Drag to trim clip end"
                              className="absolute right-0 top-0 bottom-0 z-20 w-2 cursor-ew-resize hover:bg-white/30"
                            />

                            {/* Visual Fade Envelopes */}
                            {(fadeInPct > 0.5 || fadeOutPct > 0.5) && (
                              <svg
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                                className="pointer-events-none absolute inset-0 h-full w-full z-10"
                              >
                                {fadeInPct > 0.5 && (
                                  <polygon
                                    points={`0,0 ${fadeInPct},0 0,100`}
                                    fill="rgba(0,0,0,0.45)"
                                  />
                                )}
                                {fadeOutPct > 0.5 && (
                                  <polygon
                                    points={`${100 - fadeOutPct},0 100,0 100,100`}
                                    fill="rgba(0,0,0,0.45)"
                                  />
                                )}
                              </svg>
                            )}

                            {/* Clip Header + Inline Actions */}
                            <div className="relative z-10 flex items-center justify-between gap-1 text-[10px]">
                              <span className="truncate font-bold text-white">
                                {clip.name}
                              </span>
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSplitClip(clip.id);
                                  }}
                                  title="Split Clip at Playhead"
                                  className="rounded bg-black/55 p-0.5 text-[#CDE8DF] hover:text-white"
                                >
                                  <Scissors className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDuplicateClip(clip.id);
                                  }}
                                  title="Duplicate Clip"
                                  className="rounded bg-black/55 p-0.5 text-[#CDE8DF] hover:text-white"
                                >
                                  <Copy className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteClip(clip.id);
                                  }}
                                  title="Delete Clip"
                                  className="rounded bg-black/55 p-0.5 text-rose-400 hover:bg-rose-500/30"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            </div>

                            {/* Real Decoded PCM Waveform Visualization */}
                            <div className="relative z-10 flex h-9 items-center gap-[1.5px]">
                              {clip.peaks.map((amp, i) => (
                                <div
                                  key={i}
                                  className="flex-1 rounded-full"
                                  style={{
                                    height: `${Math.max(12, Math.round(amp * Math.min(1.2, clip.volume) * 100))}%`,
                                    backgroundColor: isSelected
                                      ? 'var(--nova-accent-secondary)'
                                      : clip.color,
                                    opacity: 0.9,
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}

            {/* Vertical Playhead Line spanning all tracks */}
            <div
              className="daw-playhead-offset pointer-events-none absolute top-0 bottom-0 z-20 w-[2px]"
              style={{
                ['--daw-playhead-px' as string]: `${playheadSec * pxPerSec}px`,
                backgroundColor: 'var(--nova-accent)',
                boxShadow: '0 0 10px var(--nova-accent-glow)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Note: Continuous Playhead Overlay anchored cleanly relative to track lanes */}
      <style>{`
        @media (max-width: 639px) {
          .daw-playhead-offset { left: calc(13rem + var(--daw-playhead-px)); }
        }
        @media (min-width: 640px) {
          .daw-playhead-offset { left: calc(15rem + var(--daw-playhead-px)); }
        }
      `}</style>
    </div>
  );
}
