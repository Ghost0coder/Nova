import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Circle,
  Copy,
  GripVertical,
  Headphones,
  Plus,
  Scissors,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DawClip, DawMediaItem, DawTrack } from '../../types/daw';
import { DawWaveformCanvas } from './DawWaveformCanvas';

const LANE_HEIGHT = 86;
const MAX_TIMELINE_BOUND_SEC = 300;

function formatRulerTime(sec: number): string {
  const whole = Math.floor(sec + 0.0001);
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  const frac = Math.round((sec - whole) * 10);
  const base = `${mins}:${String(rem).padStart(2, '0')}`;
  return frac > 0 ? `${base}.${frac}` : base;
}

function getTrackWavePalette(trackIdx: number, colorHex?: string): { primary: string; secondary: string } {
  const upper = (colorHex || '').toUpperCase();
  if (upper === '#22D3EE') return { primary: '#22D3EE', secondary: '#3B82F6' };
  if (upper === '#22C55E') return { primary: '#22C55E', secondary: '#6EE7B7' };
  if (upper === '#A855F7') return { primary: '#A855F7', secondary: '#FB923C' };
  if (trackIdx === 0) return { primary: '#22D3EE', secondary: '#3B82F6' };
  if (trackIdx === 1) return { primary: '#22C55E', secondary: '#6EE7B7' };
  if (trackIdx === 2) return { primary: '#A855F7', secondary: '#FB923C' };
  return { primary: colorHex || '#22D3EE', secondary: colorHex || '#3B82F6' };
}

interface DawTimelineProps {
  tracks: DawTrack[];
  clips: DawClip[];
  mediaItems: DawMediaItem[];
  audioBuffers: Record<string, AudioBuffer>;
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
  onReorderTrack?: (fromIndex: number, toIndex: number) => void;
  onDuplicateForAltDrag: (clipId: string) => DawClip | null;
  onLiveChangeClip: (
    clipId: string,
    patch: Partial<DawClip>,
    carryDeltaSec?: number
  ) => void;
  onCommitClipTransform: () => void;
  onCancelClipTransform?: () => void;
  onCommitClipMove?: (clipId: string, nextStartSec: number, nextTrackId: string) => void;
  onDropMediaOnTrack: (mediaId: string, trackId: string, startSec: number) => void;
  onSplitClip: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
}

type DragSession =
  | {
      kind: 'move';
      clipId: string;
      clipEl: HTMLElement;
      captureEl: HTMLElement | null;
      origStartSec: number;
      origDurationSec: number;
      origTrackIndex: number;
      origTrackId: string;
      pointerOffsetInClipPx: number;
      startClientX: number;
      startClientY: number;
      lastStartSec: number;
      lastTrackId: string;
      hasMoved: boolean;
      pointerId: number;
    }
  | {
      kind: 'resize-left' | 'resize-right';
      clipId: string;
      captureEl: HTMLElement | null;
      startTimelineX: number;
      origStartSec: number;
      origTrimStartSec: number;
      origDurationSec: number;
      maxMediaDurationSec: number;
      hasMoved: boolean;
      pointerId: number;
    }
  | {
      kind: 'reorder';
      trackId: string;
      captureEl: HTMLElement | null;
      origIndex: number;
      targetIndex: number;
      startY: number;
      origScrollTop: number;
      hasMoved: boolean;
      pointerId: number;
    }
  | {
      kind: 'scrub';
      captureEl: HTMLElement | null;
      pointerId: number;
    };

export function DawTimeline({
  tracks,
  clips,
  mediaItems,
  audioBuffers,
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
  onReorderTrack,
  onDuplicateForAltDrag,
  onLiveChangeClip,
  onCommitClipTransform,
  onCancelClipTransform,
  onCommitClipMove,
  onDropMediaOnTrack,
  onSplitClip,
  onDuplicateClip,
  onDeleteClip,
}: DawTimelineProps) {
  const pxPerSec = 26 * zoom;
  const timelineWidthPx = Math.max(660, Math.ceil(timelineDurationSec * pxPerSec));
  const rulerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tracksAreaRef = useRef<HTMLDivElement>(null);

  const [movingClipId, setMovingClipId] = useState<string | null>(null);
  const [hoverTrackId, setHoverTrackId] = useState<string | null>(null);
  const [reorderUI, setReorderUI] = useState<{
    trackId: string;
    origIndex: number;
    targetIndex: number;
  } | null>(null);

  // Latest-value refs so drag handlers never suffer stale closures or listener churn
  const pxPerSecRef = useRef(pxPerSec);
  pxPerSecRef.current = pxPerSec;
  const snapEnabledRef = useRef(snapEnabled);
  snapEnabledRef.current = snapEnabled;
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const onSeekPlayheadRef = useRef(onSeekPlayhead);
  onSeekPlayheadRef.current = onSeekPlayhead;
  const onLiveChangeClipRef = useRef(onLiveChangeClip);
  onLiveChangeClipRef.current = onLiveChangeClip;
  const onCommitClipTransformRef = useRef(onCommitClipTransform);
  onCommitClipTransformRef.current = onCommitClipTransform;
  const onCancelClipTransformRef = useRef(onCancelClipTransform);
  onCancelClipTransformRef.current = onCancelClipTransform;
  const onCommitClipMoveRef = useRef(onCommitClipMove);
  onCommitClipMoveRef.current = onCommitClipMove;
  const onReorderTrackRef = useRef(onReorderTrack);
  onReorderTrackRef.current = onReorderTrack;

  const sessionRef = useRef<DragSession | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const snapValue = (sec: number, snap = snapEnabledRef.current) => {
    const safe = Math.max(0, sec);
    if (!snap) return Number(safe.toFixed(2));
    return Number((Math.round(safe * 2) / 2).toFixed(2));
  };

  // Unified, idempotent IDLE <-> DRAGGING <-> COMMIT lifecycle terminator
  const endSession = useCallback((commit: boolean) => {
    const cleanup = cleanupListenersRef.current;
    cleanupListenersRef.current = null;
    if (cleanup) cleanup();

    const s = sessionRef.current;
    sessionRef.current = null;

    if (s) {
      if (s.captureEl) {
        try {
          if (s.captureEl.hasPointerCapture?.(s.pointerId)) {
            s.captureEl.releasePointerCapture(s.pointerId);
          }
        } catch {
          // ignore
        }
      }

      if (s.kind === 'move') {
        s.clipEl.style.transform = '';
        s.clipEl.style.zIndex = '';
        s.clipEl.style.willChange = '';
        if (
          commit &&
          s.hasMoved &&
          (s.lastStartSec !== s.origStartSec || s.lastTrackId !== s.origTrackId)
        ) {
          onCommitClipMoveRef.current?.(s.clipId, s.lastStartSec, s.lastTrackId);
        }
      } else if (s.kind === 'resize-left' || s.kind === 'resize-right') {
        if (s.hasMoved) {
          if (commit) onCommitClipTransformRef.current();
          else onCancelClipTransformRef.current?.();
        }
      } else if (s.kind === 'reorder') {
        if (commit && s.hasMoved && s.targetIndex !== s.origIndex) {
          onReorderTrackRef.current?.(s.origIndex, s.targetIndex);
        }
      }
    }

    setMovingClipId(null);
    setHoverTrackId(null);
    setReorderUI(null);
  }, []);

  // Synchronous listener attachment on pointerdown (0ms race window!)
  const startSession = useCallback(
    (session: DragSession) => {
      endSession(false);
      sessionRef.current = session;

      if (session.captureEl) {
        try {
          session.captureEl.setPointerCapture?.(session.pointerId);
        } catch {
          // ignore if element does not support capture for synthetic pointer
        }
      }

      if (session.kind === 'move') {
        setMovingClipId(session.clipId);
      }

      const handleMove = (e: PointerEvent) => {
        const cur = sessionRef.current;
        if (!cur || e.pointerId !== cur.pointerId) return;

        // Ironclad stuck-drag guard: if mouse left-button is no longer held, finalize cleanly
        if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
          endSession(true);
          return;
        }

        if (cur.kind === 'move') {
          if (!rulerRef.current || !tracksAreaRef.current) return;
          if (!cur.hasMoved) {
            if (Math.hypot(e.clientX - cur.startClientX, e.clientY - cur.startClientY) < 3) {
              return;
            }
            cur.hasMoved = true;
          }

          const curPxPerSec = pxPerSecRef.current;
          const rulerLeft = rulerRef.current.getBoundingClientRect().left;
          const tracksTop = tracksAreaRef.current.getBoundingClientRect().top;

          const rawLeftPx = e.clientX - rulerLeft - cur.pointerOffsetInClipPx;
          const maxStart = Math.max(cur.origStartSec, MAX_TIMELINE_BOUND_SEC - cur.origDurationSec);
          const rawStartSec = Math.max(0, Math.min(maxStart, rawLeftPx / curPxPerSec));
          const nextStartSec = snapValue(rawStartSec);

          const relY = e.clientY - tracksTop;
          const targetTrackIdx = Math.max(
            0,
            Math.min(tracksRef.current.length - 1, Math.floor(relY / LANE_HEIGHT))
          );
          const nextTrackId = tracksRef.current[targetTrackIdx]?.id ?? cur.origTrackId;

          const dxPx = (nextStartSec - cur.origStartSec) * curPxPerSec;
          const dyPx = (targetTrackIdx - cur.origTrackIndex) * LANE_HEIGHT;

          cur.lastStartSec = nextStartSec;
          cur.lastTrackId = nextTrackId;

          const activeEl =
            tracksAreaRef.current.querySelector<HTMLElement>(`[data-clip-id="${cur.clipId}"]`) ??
            cur.clipEl;
          cur.clipEl = activeEl;
          activeEl.style.willChange = 'transform';
          activeEl.style.zIndex = '25';
          activeEl.style.transform = `translate3d(${dxPx}px, ${dyPx}px, 0)`;

          setHoverTrackId((prev) => (prev === nextTrackId ? prev : nextTrackId));
        } else if (cur.kind === 'resize-left' || cur.kind === 'resize-right') {
          if (!rulerRef.current) return;
          const curPxPerSec = pxPerSecRef.current;
          const curTimelineX = e.clientX - rulerRef.current.getBoundingClientRect().left;
          const deltaX = curTimelineX - cur.startTimelineX;

          if (!cur.hasMoved && Math.abs(deltaX) < 2) return;
          cur.hasMoved = true;
          const deltaSec = deltaX / curPxPerSec;

          if (cur.kind === 'resize-right') {
            const maxLen = Math.max(1, cur.maxMediaDurationSec - cur.origTrimStartSec);
            const rawEnd = cur.origStartSec + cur.origDurationSec + deltaSec;
            const snappedEnd = snapEnabledRef.current ? Math.round(rawEnd * 2) / 2 : rawEnd;
            const nextDur = Math.max(1, Math.min(maxLen, snappedEnd - cur.origStartSec));
            onLiveChangeClipRef.current(cur.clipId, {
              durationSec: Number(nextDur.toFixed(2)),
            });
          } else {
            const origEndSec = cur.origStartSec + cur.origDurationSec;
            const minStartByTrim = cur.origStartSec - cur.origTrimStartSec;
            const maxStartByLen = origEndSec - 1;
            const rawStart = cur.origStartSec + deltaSec;
            const snappedStart = snapValue(rawStart);
            const clampedStart = Math.max(
              Math.max(0, minStartByTrim),
              Math.min(maxStartByLen, snappedStart)
            );
            const deltaFromOrig = clampedStart - cur.origStartSec;
            onLiveChangeClipRef.current(cur.clipId, {
              startSec: Number(clampedStart.toFixed(2)),
              trimStartSec: Number(Math.max(0, cur.origTrimStartSec + deltaFromOrig).toFixed(2)),
              durationSec: Number((origEndSec - clampedStart).toFixed(2)),
            });
          }
        } else if (cur.kind === 'reorder') {
          const scrollTopDelta =
            (scrollContainerRef.current?.scrollTop ?? cur.origScrollTop) - cur.origScrollTop;
          const deltaY = e.clientY - cur.startY + scrollTopDelta;

          if (!cur.hasMoved && Math.abs(deltaY) < 6) return;
          cur.hasMoved = true;
          const laneShift = Math.round(deltaY / LANE_HEIGHT);
          const nextTarget = Math.max(
            0,
            Math.min(tracksRef.current.length - 1, cur.origIndex + laneShift)
          );
          if (cur.targetIndex !== nextTarget || !reorderUI) {
            cur.targetIndex = nextTarget;
            setReorderUI({
              trackId: cur.trackId,
              origIndex: cur.origIndex,
              targetIndex: nextTarget,
            });
          }
        } else if (cur.kind === 'scrub') {
          if (!rulerRef.current) return;
          const rect = rulerRef.current.getBoundingClientRect();
          const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
          onSeekPlayheadRef.current(Number((x / pxPerSecRef.current).toFixed(2)));
        }
      };

      const handleUp = (e: PointerEvent) => {
        if (!sessionRef.current || e.pointerId !== sessionRef.current.pointerId) return;
        endSession(true);
      };

      const handleCancel = (e: PointerEvent) => {
        if (!sessionRef.current || e.pointerId !== sessionRef.current.pointerId) return;
        endSession(false);
      };

      const handleLostCapture = (e: Event) => {
        const pe = e as PointerEvent;
        if (!sessionRef.current) return;
        if (typeof pe.pointerId === 'number' && pe.pointerId !== sessionRef.current.pointerId) {
          return;
        }
        // Release occurred externally; finish cleanly without getting stuck
        endSession(true);
      };

      const handleBlurOrHide = () => {
        if (sessionRef.current) endSession(false);
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && sessionRef.current) {
          e.preventDefault();
          e.stopPropagation();
          endSession(false);
        }
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp, true);
      window.addEventListener('pointercancel', handleCancel, true);
      window.addEventListener('blur', handleBlurOrHide);
      window.addEventListener('keydown', handleKeyDown, true);
      document.addEventListener('visibilitychange', handleBlurOrHide);
      session.captureEl?.addEventListener('lostpointercapture', handleLostCapture);

      cleanupListenersRef.current = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp, true);
        window.removeEventListener('pointercancel', handleCancel, true);
        window.removeEventListener('blur', handleBlurOrHide);
        window.removeEventListener('keydown', handleKeyDown, true);
        document.removeEventListener('visibilitychange', handleBlurOrHide);
        session.captureEl?.removeEventListener('lostpointercapture', handleLostCapture);
      };
    },
    [endSession, reorderUI]
  );

  // Guaranteed unmount cleanup so no active drag or global listener can ever leak
  useEffect(() => {
    return () => endSession(false);
  }, [endSession]);

  // Half-second precision divisions: 0:00, 0:00.5, 0:01, 0:01.5, ...
  const halfStepCount = Math.floor(timelineDurationSec * 2);
  const allHalfSeconds = Array.from({ length: halfStepCount }, (_, idx) => Number((idx * 0.5).toFixed(1)));
  const showMedium1sLabels = pxPerSec >= 24;
  const showMediumEvenLabels = pxPerSec >= 13 && pxPerSec < 24;
  const showMinorHalfLabels = pxPerSec >= 56;
  const halfSecPx = Math.max(4, 0.5 * pxPerSec);

  return (
    <div
      data-timeline-dragging={movingClipId ? 'true' : 'false'}
      className="flex min-h-0 flex-1 flex-col bg-[#0D0E11] select-none"
    >
      <div
        ref={scrollContainerRef}
        data-timeline-scroll="true"
        className="relative flex-1 overflow-auto select-none"
      >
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

            {/* Horizontal Time Ruler: 5s Major | 1s Medium | 0.5s Minor */}
            <div
              ref={rulerRef}
              data-timeline-ruler="true"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                onSeekPlayhead(Number((x / pxPerSec).toFixed(2)));
                startSession({
                  kind: 'scrub',
                  captureEl: e.currentTarget,
                  pointerId: e.pointerId,
                });
              }}
              style={{ width: `${timelineWidthPx}px` }}
              className="relative h-9 cursor-pointer touch-none bg-[#111216]"
            >
              {allHalfSeconds.map((sec) => {
                const isHalf = Math.abs((sec % 1) - 0.5) < 0.05;
                const wholeSec = Math.round(sec);
                const isMajor = !isHalf && wholeSec % 5 === 0;
                const isMedium = !isHalf && !isMajor;

                const showLabel = isMajor
                  ? true
                  : isMedium
                    ? showMedium1sLabels || (showMediumEvenLabels && wholeSec % 2 === 0)
                    : showMinorHalfLabels;

                const kind = isMajor ? 'major' : isMedium ? 'medium' : 'minor';

                return (
                  <div
                    key={sec}
                    data-ruler-sec={sec}
                    data-ruler-kind={kind}
                    style={{ left: `${sec * pxPerSec}px` }}
                    className={
                      isMajor
                        ? 'pointer-events-none absolute top-0 bottom-0 border-l border-white/30 pl-1 pt-0.5 font-mono text-[10px] font-bold text-[#F3F4F6]'
                        : isMedium
                          ? 'pointer-events-none absolute bottom-0 h-5 border-l border-white/15 pl-0.5 pt-0.5 font-mono text-[8.5px] leading-none text-[#9CA3AF]'
                          : 'pointer-events-none absolute bottom-0 h-2.5 border-l border-white/10 pl-0.5 font-mono text-[7.5px] leading-none text-[#6B7280]'
                    }
                  >
                    {showLabel ? formatRulerTime(sec) : null}
                  </div>
                );
              })}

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

          {/* Track Rows Area (stable capture element for cross-track moves & trims) */}
          <div ref={tracksAreaRef} className="relative">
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
                const isBeingReordered = reorderUI?.trackId === track.id;
                const isClipDropTarget = Boolean(movingClipId && hoverTrackId === track.id);
                const isReorderDropTarget = Boolean(
                  reorderUI && reorderUI.targetIndex === trackIdx && reorderUI.origIndex !== trackIdx
                );

                return (
                  <div
                    key={track.id}
                    data-track-row={track.id}
                    style={{ height: `${LANE_HEIGHT}px` }}
                    className={`flex border-b transition-colors ${
                      isReorderDropTarget
                        ? 'border-b-2 border-[#F59E0B]'
                        : 'border-white/[0.06]'
                    } ${isBeingReordered ? 'opacity-70 bg-[#1B1F2A]' : ''}`}
                  >
                    {/* Sticky Left Track Head — vertical drag reorders tracks cleanly */}
                    <div
                      data-track-header={track.id}
                      onClick={() => onSelectTrack(track.id)}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        const target = e.target as HTMLElement;
                        if (target.closest('button, input, select, textarea, a')) {
                          return;
                        }
                        e.preventDefault();
                        onSelectTrack(track.id);
                        startSession({
                          kind: 'reorder',
                          trackId: track.id,
                          captureEl: e.currentTarget,
                          origIndex: trackIdx,
                          targetIndex: trackIdx,
                          startY: e.clientY,
                          origScrollTop: scrollContainerRef.current?.scrollTop ?? 0,
                          hasMoved: false,
                          pointerId: e.pointerId,
                        });
                      }}
                      title="Drag track header vertically to reorder tracks"
                      className={`sticky left-0 z-30 flex w-52 sm:w-56 shrink-0 border-r border-white/[0.08] touch-none cursor-ns-resize transition ${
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
                          <div className="flex items-center gap-1 min-w-0">
                            <GripVertical className="h-3 w-3 shrink-0 text-[#4B5563]" />
                            <input
                              type="text"
                              value={track.name}
                              onChange={(e) => onUpdateTrack(track.id, { name: e.target.value })}
                              aria-label={`Rename ${track.name}`}
                              className="w-24 truncate rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-[#E5E7EB] focus:bg-black/40 focus:outline-none"
                            />
                          </div>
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
                            title="Select track for recording / insert"
                            aria-label={`Arm ${track.name}`}
                            className={`flex h-6 w-7 items-center justify-center rounded border text-xs transition ${
                              isSelectedTrack
                                ? 'border-rose-500/50 bg-rose-500/15 text-rose-400'
                                : 'border-white/10 bg-[#1D1F27] text-[#6B7280] hover:text-white'
                            }`}
                          >
                            <Circle className="h-2.5 w-2.5 fill-current" />
                          </button>
                        </div>

                        {/* Track Gain Slider */}
                        <div className="flex items-center gap-2">
                          <Volume2 className="h-3 w-3 shrink-0 text-[#6B7280]" />
                          <input
                            type="range"
                            min={0}
                            max={1.25}
                            step={0.01}
                            value={track.volume}
                            onChange={(e) =>
                              onUpdateTrack(track.id, { volume: Number(e.target.value) })
                            }
                            onPointerDown={(e) => e.stopPropagation()}
                            className="tw-slider flex-1"
                            style={{
                              background: `linear-gradient(to right, #9CA3AF 0%, #9CA3AF ${(track.volume / 1.25) * 100}%, #272A33 ${(track.volume / 1.25) * 100}%, #272A33 100%)`,
                              borderRadius: '9999px',
                              height: '3px',
                            }}
                            aria-label={`${track.name} volume`}
                          />
                          <span className="w-7 text-right font-mono text-[10px] text-[#9CA3AF]">
                            {Math.round(track.volume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* dB Scale column */}
                      <div className="hidden sm:flex w-7 shrink-0 flex-col justify-between border-l border-white/[0.06] py-1 pr-1 text-right font-mono text-[9px] text-[#6B7280]">
                        <span>100</span>
                        <span>50</span>
                        <span>0</span>
                      </div>
                    </div>

                    {/* Center Track Timeline Grid Lane */}
                    <div
                      style={{
                        width: `${timelineWidthPx}px`,
                        backgroundImage: [
                          `repeating-linear-gradient(90deg, rgba(255,255,255,0.09) 0px, rgba(255,255,255,0.09) 1px, transparent 1px, transparent ${5 * pxPerSec}px)`,
                          `repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent ${pxPerSec}px)`,
                          `repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent ${halfSecPx}px)`,
                        ].join(', '),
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
                      } ${
                        isClipDropTarget
                          ? 'bg-white/[0.04] ring-1 ring-inset ring-white/15'
                          : isSelectedTrack
                            ? 'bg-white/[0.015]'
                            : ''
                      }`}
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.04]" />

                      {trackClips.map((clip) => {
                        const leftPx = clip.startSec * pxPerSec;
                        const widthPx = Math.max(28, clip.durationSec * pxPerSec);
                        const isSelected = selectedClipId === clip.id;
                        const isBeingMoved = movingClipId === clip.id;
                        const palette = getTrackWavePalette(trackIdx, track.color || clip.color);
                        const media = mediaItems.find((m) => m.id === clip.mediaId);
                        const audioBuf = audioBuffers[clip.mediaId] ?? null;
                        const fadeInPct = Math.min(48, (clip.fadeInSec / clip.durationSec) * 100);
                        const fadeOutPct = Math.min(48, (clip.fadeOutSec / clip.durationSec) * 100);
                        const playbackRatio =
                          playheadSec >= clip.startSec &&
                          playheadSec <= clip.startSec + clip.durationSec
                            ? (playheadSec - clip.startSec) / Math.max(0.1, clip.durationSec)
                            : null;

                        return (
                          <div
                            key={clip.id}
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            data-waveform-clip="true"
                            data-clip-id={clip.id}
                            style={{
                              left: `${leftPx}px`,
                              width: `${widthPx}px`,
                              borderColor: isSelected ? palette.primary : `${palette.primary}4D`,
                              backgroundColor: isSelected
                                ? 'rgba(13, 17, 25, 0.96)'
                                : 'rgba(10, 13, 20, 0.88)',
                              boxShadow: isBeingMoved
                                ? `0 8px 24px -4px rgba(0,0,0,0.85), 0 0 18px -2px ${palette.primary}`
                                : isSelected
                                  ? `0 0 14px -3px ${palette.primary}80`
                                  : 'none',
                            }}
                            onPointerDown={(e) => {
                              if (e.button !== 0 || !rulerRef.current) return;
                              e.stopPropagation();
                              e.preventDefault();
                              let targetClip = clip;
                              if (e.altKey) {
                                const copy = onDuplicateForAltDrag(clip.id);
                                if (copy) targetClip = copy;
                              }
                              onSelectClip(targetClip.id);
                              onSelectTrack(track.id);

                              const rulerLeft = rulerRef.current.getBoundingClientRect().left;
                              const curTimelineX = e.clientX - rulerLeft;
                              const clipStartPx = targetClip.startSec * pxPerSec;
                              const pointerOffsetInClipPx = curTimelineX - clipStartPx;

                              startSession({
                                kind: 'move',
                                clipId: targetClip.id,
                                clipEl: e.currentTarget,
                                captureEl: tracksAreaRef.current,
                                origStartSec: targetClip.startSec,
                                origDurationSec: targetClip.durationSec,
                                origTrackIndex: trackIdx,
                                origTrackId: track.id,
                                pointerOffsetInClipPx,
                                startClientX: e.clientX,
                                startClientY: e.clientY,
                                lastStartSec: targetClip.startSec,
                                lastTrackId: track.id,
                                hasMoved: false,
                                pointerId: e.pointerId,
                              });
                            }}
                            className={`group absolute top-1 bottom-1 overflow-hidden rounded-[4px] border touch-none select-none transition-[border-color,box-shadow] duration-150 ${
                              isSelected ? 'border-[1.5px]' : ''
                            } cursor-grab active:cursor-grabbing`}
                          >
                            <div className="pointer-events-none absolute inset-0">
                              <DawWaveformCanvas
                                audioBuffer={audioBuf}
                                fallbackPeaks={clip.peaks}
                                trimStartSec={clip.trimStartSec}
                                durationSec={clip.durationSec}
                                clipVolume={clip.volume}
                                trackVolume={track.volume}
                                normalizeGain={media?.normalizeGain ?? 1.15}
                                normalized={clip.normalize}
                                fadeInSec={clip.fadeInSec}
                                fadeOutSec={clip.fadeOutSec}
                                widthPx={widthPx}
                                heightPx={LANE_HEIGHT - 10}
                                primaryColor={palette.primary}
                                secondaryColor={palette.secondary}
                                isSelected={isSelected}
                                isMuted={track.muted}
                                playbackProgressRatio={playbackRatio}
                              />
                            </div>

                            {(fadeInPct > 0.5 || fadeOutPct > 0.5) && (
                              <svg
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                                className="pointer-events-none absolute inset-0 h-full w-full z-10"
                              >
                                {fadeInPct > 0.5 && (
                                  <polygon
                                    points={`0,0 ${fadeInPct},0 0,100`}
                                    fill="rgba(0,0,0,0.42)"
                                  />
                                )}
                                {fadeOutPct > 0.5 && (
                                  <polygon
                                    points={`${100 - fadeOutPct},0 100,0 100,100`}
                                    fill="rgba(0,0,0,0.42)"
                                  />
                                )}
                              </svg>
                            )}

                            <div className="pointer-events-none relative z-10 flex items-start justify-between gap-1 px-2 pt-1 text-[10px]">
                              <span
                                className="truncate rounded bg-[#0A0D13]/80 px-1.5 py-0.5 font-semibold text-[#E5E7EB] border border-white/10"
                                style={{
                                  borderColor: isSelected ? `${palette.primary}66` : undefined,
                                }}
                              >
                                {clip.name}
                              </span>
                              <div className="pointer-events-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSplitClip(clip.id);
                                  }}
                                  title="Split Clip at Playhead"
                                  className="rounded bg-[#0A0D13]/85 p-0.5 text-white hover:text-[#F59E0B]"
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
                                  className="rounded bg-[#0A0D13]/85 p-0.5 text-white hover:text-[#F59E0B]"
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
                                  className="rounded bg-[#0A0D13]/85 p-0.5 text-rose-300 hover:bg-rose-500/40"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            </div>

                            {/* Left Trim/Resize Handle */}
                            <div
                              data-clip-trim="left"
                              onPointerDown={(e) => {
                                if (e.button !== 0 || !rulerRef.current) return;
                                e.stopPropagation();
                                e.preventDefault();
                                onSelectClip(clip.id);
                                onSelectTrack(track.id);
                                const startTimelineX =
                                  e.clientX - rulerRef.current.getBoundingClientRect().left;
                                startSession({
                                  kind: 'resize-left',
                                  clipId: clip.id,
                                  captureEl: tracksAreaRef.current,
                                  startTimelineX,
                                  origStartSec: clip.startSec,
                                  origTrimStartSec: clip.trimStartSec,
                                  origDurationSec: clip.durationSec,
                                  maxMediaDurationSec: clip.maxMediaDurationSec,
                                  hasMoved: false,
                                  pointerId: e.pointerId,
                                });
                              }}
                              title="Drag edge to trim clip start"
                              className={`absolute left-0 top-0 bottom-0 z-20 flex touch-none cursor-ew-resize items-center justify-center hover:bg-white/20 ${
                                widthPx < 48 ? 'w-1.5' : 'w-2'
                              }`}
                            >
                              {isSelected && (
                                <span
                                  className="h-3.5 w-0.5 rounded-full"
                                  style={{ backgroundColor: palette.primary }}
                                />
                              )}
                            </div>

                            {/* Right Trim/Resize Handle */}
                            <div
                              data-clip-trim="right"
                              onPointerDown={(e) => {
                                if (e.button !== 0 || !rulerRef.current) return;
                                e.stopPropagation();
                                e.preventDefault();
                                onSelectClip(clip.id);
                                onSelectTrack(track.id);
                                const startTimelineX =
                                  e.clientX - rulerRef.current.getBoundingClientRect().left;
                                startSession({
                                  kind: 'resize-right',
                                  clipId: clip.id,
                                  captureEl: tracksAreaRef.current,
                                  startTimelineX,
                                  origStartSec: clip.startSec,
                                  origTrimStartSec: clip.trimStartSec,
                                  origDurationSec: clip.durationSec,
                                  maxMediaDurationSec: clip.maxMediaDurationSec,
                                  hasMoved: false,
                                  pointerId: e.pointerId,
                                });
                              }}
                              title="Drag edge to trim clip end"
                              className={`absolute right-0 top-0 bottom-0 z-20 flex touch-none cursor-ew-resize items-center justify-center hover:bg-white/20 ${
                                widthPx < 48 ? 'w-1.5' : 'w-2'
                              }`}
                            >
                              {isSelected && (
                                <span
                                  className="h-3.5 w-0.5 rounded-full"
                                  style={{ backgroundColor: palette.primary }}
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
          .daw-playhead-offset { left: calc(13rem + var(--daw-playhead-px, 0px)); }
        }
        @media (min-width: 640px) {
          .daw-playhead-offset { left: calc(14rem + var(--daw-playhead-px, 0px)); }
        }
      `}</style>
    </div>
  );
}
