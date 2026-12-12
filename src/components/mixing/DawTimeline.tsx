import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Circle,
  Copy,
  Headphones,
  Plus,
  Scissors,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DawClip, DawTrack } from '../../types/daw';
import { formatTime } from '../../utils/formatTime';

const LANE_HEIGHT = 92;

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
  onDuplicateForAltDrag: (clipId: string) => DawClip | null;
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
  onDuplicateForAltDrag,
  onLiveChangeClip,
  onCommitClipTransform,
  onDropMediaOnTrack,
  onSplitClip,
  onDuplicateClip,
  onDeleteClip,
}: DawTimelineProps) {
  const pxPerSec = 26 * zoom;
  const timelineWidthPx = Math.max(660, Math.ceil(timelineDurationSec * pxPerSec));
  const rulerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [scrubbingRuler, setScrubbingRuler] = useState(false);

  const snapValue = (sec: number) => {
    if (!snapEnabled) return Number(Math.max(0, sec).toFixed(2));
    return Number(Math.max(0, Math.round(sec * 2) / 2).toFixed(2));
  };

  // Drag & trim pointer handlers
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
        const snappedEnd = snapEnabled ? Math.round(rawEnd * 2) / 2 : rawEnd;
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

  // Ruler playhead scrub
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
    <div className="flex min-h-0 flex-1 flex-col bg-[#0D0E11]">
      <div className="relative flex-1 overflow-auto select-none">
        <div className="flex min-w-max flex-col">
          {/* Sticky Ruler Header Row */}
          <div className="sticky top-0 z-20 flex border-b border-white/[0.08] bg-[#141519]">
            {/* Sticky Top-Left Tracks Header */}
            <div className="sticky left-0 z-30 flex w-52 sm:w-56 shrink-0 items-center justify-between border-r border-white/[0.08] bg-[#141519] px-3 py-1.5">
              <span className="text-xs font-semibold text-[#9CA3AF]">
                Tracks ({tracks.length})
              </span>
              <button
                type="button"
                onClick={onAddTrack}
                className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#1E2027] px-2 py-0.5 text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282B34] transition"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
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
              className="relative h-7 cursor-pointer bg-[#111216]"
            >
              {majorTicks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: `${sec * pxPerSec}px` }}
                  className="absolute top-0 bottom-0 border-l border-white/15 pl-1 pt-0.5 font-mono text-[10px] text-[#9CA3AF]"
                >
                  {formatTime(sec)}
                </div>
              ))}

              {Array.from({ length: Math.ceil(timelineDurationSec) }, (_, sec) =>
                sec % 5 !== 0 ? (
                  <div
                    key={`t-${sec}`}
                    style={{ left: `${sec * pxPerSec}px` }}
                    className="pointer-events-none absolute bottom-0 h-1.5 border-l border-white/10"
                  />
                ) : null
              )}

              {/* Amber Triangle Playhead Cap */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-30"
                style={{ left: `${playheadSec * pxPerSec}px` }}
              >
                <div
                  className="-translate-x-1/2 h-2.5 w-3 bg-[#F59E0B]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                />
              </div>
            </div>
          </div>

          {/* Track Rows Area */}
          <div className="relative">
            {tracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 text-center text-xs text-[#6B7280] space-y-2">
                <p>No tracks on the timeline yet.</p>
                <button
                  type="button"
                  onClick={onAddTrack}
                  className="rounded-md bg-[#E58A17] px-3 py-1.5 text-xs font-bold text-[#111317]"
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
                    className="flex border-b border-white/[0.06]"
                  >
                    {/* Sticky Left Track Head matching Image 2 */}
                    <div
                      onClick={() => onSelectTrack(track.id)}
                      className={`sticky left-0 z-10 flex w-52 sm:w-56 shrink-0 border-r border-white/[0.08] transition ${
                        isSelectedTrack ? 'bg-[#191B21]' : 'bg-[#141519]'
                      }`}
                    >
                      {/* Colored vertical left accent stripe */}
                      <div
                        className="w-1 shrink-0"
                        style={{ backgroundColor: track.color }}
                      />

                      <div className="flex flex-1 flex-col justify-between px-2.5 py-1.5 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <input
                            type="text"
                            value={track.name}
                            onChange={(e) => onUpdateTrack(track.id, { name: e.target.value })}
                            aria-label={`Rename ${track.name}`}
                            className="w-28 truncate rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-[#E5E7EB] focus:bg-black/40 focus:outline-none"
                          />
                          {tracks.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTrack(track.id);
                              }}
                              title={`Delete ${track.name}`}
                              aria-label={`Delete ${track.name}`}
                              className="rounded p-1 text-[#6B7280] hover:bg-rose-500/20 hover:text-rose-400 transition"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>

                        {/* Mute | Solo | Envelope | Arm Recording */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateTrack(track.id, { muted: !track.muted });
                            }}
                            title="Mute track"
                            aria-label={`Mute ${track.name}`}
                            className={`flex h-6 w-7 items-center justify-center rounded border text-xs transition ${
                              track.muted
                                ? 'border-rose-400/50 bg-rose-500/25 text-rose-300'
                                : 'border-white/10 bg-[#1D1F27] text-[#9CA3AF] hover:text-white'
                            }`}
                          >
                            <VolumeX className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateTrack(track.id, { solo: !track.solo });
                            }}
                            title="Solo track"
                            aria-label={`Solo ${track.name}`}
                            className={`flex h-6 w-7 items-center justify-center rounded border text-xs transition ${
                              track.solo
                                ? 'border-[#F59E0B]/60 bg-[#332412] text-[#F59E0B]'
                                : 'border-white/10 bg-[#1D1F27] text-[#9CA3AF] hover:text-white'
                            }`}
                          >
                            <Headphones className="h-3 w-3" />
                          </button>

                          <span
                            title="Waveform automation view"
                            className="flex h-6 w-7 items-center justify-center rounded border border-white/10 bg-[#1D1F27] text-[#6B7280]"
                          >
                            <Activity className="h-3 w-3" />
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTrack(track.id);
                            }}
                            title="Target track for recordings"
                            aria-label={`Target ${track.name} for recording`}
                            className={`flex h-6 w-7 items-center justify-center rounded border transition ${
                              isSelectedTrack
                                ? 'border-rose-500/50 bg-rose-500/15 text-rose-400'
                                : 'border-white/10 bg-[#1D1F27] text-rose-400/60 hover:text-rose-400'
                            }`}
                          >
                            <Circle className={`h-2.5 w-2.5 ${isSelectedTrack ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        {/* Horizontal Volume Slider + % */}
                        <div className="flex items-center gap-1.5">
                          <Volume2 className="h-3 w-3 text-[#6B7280] shrink-0" />
                          <input
                            type="range"
                            min={0}
                            max={1.25}
                            step={0.02}
                            value={track.volume}
                            onChange={(e) =>
                              onUpdateTrack(track.id, { volume: Number(e.target.value) })
                            }
                            className="tw-slider flex-1"
                            style={{
                              background: `linear-gradient(to right, #D1D5DB 0%, #D1D5DB ${(track.volume / 1.25) * 100}%, #272A33 ${(track.volume / 1.25) * 100}%, #272A33 100%)`,
                              borderRadius: '9999px',
                              height: '3.5px',
                            }}
                            aria-label={`${track.name} volume`}
                          />
                          <span className="w-8 text-right font-mono text-[10px] text-[#9CA3AF]">
                            {Math.round(track.volume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Vertical dB/Scale ticks matching Image 2 */}
                      <div className="flex w-7 shrink-0 flex-col justify-between border-l border-white/[0.06] py-1 pr-1 text-right font-mono text-[9px] text-[#6B7280]">
                        <span>100</span>
                        <span>50</span>
                        <span>0</span>
                      </div>
                    </div>

                    {/* Center Track Timeline Grid Lane */}
                    <div
                      style={{
                        width: `${timelineWidthPx}px`,
                        backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent ${5 * pxPerSec}px)`,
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
                      className={`relative h-full ${
                        track.muted ? 'opacity-45' : ''
                      } ${isSelectedTrack ? 'bg-white/[0.015]' : ''}`}
                    >
                      {/* Center zero-crossing reference hairline */}
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.04]" />

                      {trackClips.map((clip) => {
                        const leftPx = clip.startSec * pxPerSec;
                        const widthPx = Math.max(40, clip.durationSec * pxPerSec);
                        const isSelected = selectedClipId === clip.id;
                        const isDraggingThis = dragState?.clipId === clip.id;
                        const cubeColor = track.color || clip.color;
                        const glowEdgeColor = isSelected
                          ? `color-mix(in srgb, ${cubeColor} 68%, #ffffff 32%)`
                          : cubeColor;
                        const fadeInPct = Math.min(48, (clip.fadeInSec / clip.durationSec) * 100);
                        const fadeOutPct = Math.min(48, (clip.fadeOutSec / clip.durationSec) * 100);

                        return (
                          <div
                            key={clip.id}
                            data-cuboid-clip="true"
                            style={{
                              left: `${leftPx}px`,
                              width: `${widthPx}px`,
                              filter: isSelected
                                ? `drop-shadow(0 10px 14px rgba(0,0,0,0.85)) drop-shadow(0 0 18px ${cubeColor})`
                                : `drop-shadow(0 7px 10px rgba(0,0,0,0.72)) drop-shadow(0 0 7px ${cubeColor}44)`,
                            }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              let targetClip = clip;
                              if (e.altKey) {
                                const copy = onDuplicateForAltDrag(clip.id);
                                if (copy) targetClip = copy;
                              }
                              onSelectClip(targetClip.id);
                              onSelectTrack(track.id);
                              setDragState({
                                mode: 'move',
                                clipId: targetClip.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origStartSec: targetClip.startSec,
                                origTrimStartSec: targetClip.trimStartSec,
                                origDurationSec: targetClip.durationSec,
                                maxMediaDurationSec: targetClip.maxMediaDurationSec,
                                origTrackIndex: trackIdx,
                                lastAppliedStartSec: targetClip.startSec,
                              });
                            }}
                            className={`group absolute top-1 bottom-1 cursor-grab active:cursor-grabbing select-none ${
                              isDraggingThis
                                ? ''
                                : 'transition-[transform,filter] duration-200 ease-out hover:-translate-y-[3px]'
                            }`}
                          >
                            {/* 3D Cuboid Top Face (11px overhead-lit extruded surface) */}
                            <div
                              aria-hidden="true"
                              data-cuboid-face="top"
                              className="pointer-events-none absolute top-0 left-0 right-0 h-[11px]"
                              style={{
                                clipPath:
                                  'polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)',
                                backgroundColor: glowEdgeColor,
                                opacity: isSelected ? 0.98 : 0.82,
                              }}
                            >
                              <div
                                className="h-full w-full"
                                style={{
                                  clipPath:
                                    'polygon(12.5px 1.25px, calc(100% - 2.5px) 1.25px, calc(100% - 12.5px) 9.75px, 2.5px 9.75px)',
                                  background: `linear-gradient(175deg, color-mix(in srgb, ${cubeColor} 68%, #ffffff 30%) 0%, color-mix(in srgb, ${cubeColor} 42%, #182030) 100%)`,
                                }}
                              />
                            </div>

                            {/* 3D Cuboid Right Side Face (12px dimensional shaded side) */}
                            <div
                              aria-hidden="true"
                              data-cuboid-face="side"
                              className="pointer-events-none absolute top-0 right-0 bottom-0 w-[12px]"
                              style={{
                                clipPath:
                                  'polygon(0% 11px, 100% 0%, 100% calc(100% - 11px), 0% 100%)',
                                backgroundColor: glowEdgeColor,
                                opacity: isSelected ? 0.94 : 0.7,
                              }}
                            >
                              <div
                                className="h-full w-full"
                                style={{
                                  clipPath:
                                    'polygon(1.25px 11.5px, 10.75px 2.5px, 10.75px calc(100% - 11.5px), 1.25px calc(100% - 2.5px))',
                                  background: `linear-gradient(160deg, color-mix(in srgb, ${cubeColor} 32%, #0E131E) 0%, color-mix(in srgb, ${cubeColor} 12%, #05070B) 100%)`,
                                }}
                              />
                            </div>

                            {/* 3D Cuboid Front Face (beveled edges, title & waveform) */}
                            <div
                              data-cuboid-face="front"
                              className="absolute top-[11px] left-0 right-[12px] bottom-0 flex flex-col overflow-hidden rounded-bl-[3px]"
                              style={{
                                border: isSelected
                                  ? `2px solid ${glowEdgeColor}`
                                  : `1.5px solid ${cubeColor}`,
                                background: `linear-gradient(172deg, color-mix(in srgb, ${cubeColor} 26%, #171E2B) 0%, color-mix(in srgb, ${cubeColor} 11%, #0B0E15) 100%)`,
                                boxShadow: isSelected
                                  ? `inset 0 1px 0 color-mix(in srgb, ${cubeColor} 50%, #ffffff 50%), inset 1px 0 0 rgba(255,255,255,0.22), inset 0 -4px 10px rgba(0,0,0,0.65), 0 0 18px -2px ${cubeColor}`
                                  : `inset 0 1px 0 rgba(255,255,255,0.32), inset 1px 0 0 rgba(255,255,255,0.14), inset 0 -4px 10px rgba(0,0,0,0.6)`,
                              }}
                            >
                              {/* Visual Fade-In & Fade-Out Triangles */}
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

                              {/* Header Strip inside Front Face */}
                              <div
                                style={{
                                  background: `linear-gradient(90deg, color-mix(in srgb, ${cubeColor} 42%, rgba(12,16,24,0.88)), color-mix(in srgb, ${cubeColor} 22%, rgba(12,16,24,0.72)))`,
                                  borderBottom: `1px solid ${cubeColor}4D`,
                                }}
                                className="relative z-10 flex items-center justify-between gap-1 px-2 py-0.5 text-[10px]"
                              >
                                <span className="truncate font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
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
                                    className="rounded bg-black/55 p-0.5 text-white hover:text-[#F59E0B]"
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
                                    className="rounded bg-black/55 p-0.5 text-white hover:text-[#F59E0B]"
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
                                    className="rounded bg-black/55 p-0.5 text-rose-300 hover:bg-rose-500/40"
                                  >
                                    <Trash2 className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Real Decoded PCM Centered Waveform Inside Front Face */}
                              <div className="relative z-10 flex flex-1 items-center gap-[1.5px] px-1.5 py-1">
                                {clip.peaks.map((amp, i) => (
                                  <div
                                    key={i}
                                    className="flex-1 rounded-[1px]"
                                    style={{
                                      height: `${Math.max(14, Math.round(amp * Math.min(1.25, clip.volume) * 96))}%`,
                                      backgroundColor: isSelected ? glowEdgeColor : cubeColor,
                                      boxShadow: isSelected ? `0 0 8px ${cubeColor}` : 'none',
                                      opacity: 0.95,
                                    }}
                                  />
                                ))}
                              </div>
                            </div>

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
                              title="Drag edge to trim clip start"
                              className="absolute left-0 top-[11px] bottom-0 z-20 flex w-2 cursor-ew-resize items-center justify-center hover:bg-white/25"
                            >
                              {isSelected && (
                                <span
                                  className="h-3.5 w-1 rounded-sm shadow"
                                  style={{ backgroundColor: glowEdgeColor }}
                                />
                              )}
                            </div>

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
                              title="Drag edge to trim clip end"
                              className="absolute right-[10px] top-[11px] bottom-0 z-20 flex w-2.5 cursor-ew-resize items-center justify-center hover:bg-white/25"
                            >
                              {isSelected && (
                                <span
                                  className="h-3.5 w-1 rounded-sm shadow"
                                  style={{ backgroundColor: glowEdgeColor }}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}

            {/* Continuous Vertical Amber-Orange Playhead Line */}
            <div
              className="daw-playhead-offset pointer-events-none absolute top-0 bottom-0 z-20 w-[2px] bg-[#F59E0B]"
              style={{
                ['--daw-playhead-px' as string]: `${playheadSec * pxPerSec}px`,
                boxShadow: '0 0 8px rgba(245,158,11,0.55)',
              }}
            />
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 639px) {
          .daw-playhead-offset { left: calc(13rem + var(--daw-playhead-px)); }
        }
        @media (min-width: 640px) {
          .daw-playhead-offset { left: calc(14rem + var(--daw-playhead-px)); }
        }
      `}</style>
    </div>
  );
}
