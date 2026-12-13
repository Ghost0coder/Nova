import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DawMediaLibrary } from '../components/mixing/DawMediaLibrary';
import { DawMixerConsole } from '../components/mixing/DawMixerConsole';
import { DawPropertiesInspector } from '../components/mixing/DawPropertiesInspector';
import { DawTimeline } from '../components/mixing/DawTimeline';
import { DawTopMenus } from '../components/mixing/DawTopMenus';
import { useTuneWave } from '../context/TuneWaveContext';
import { DawClip, DawMediaItem, DawSnapshot, DawTrack } from '../types/daw';
import { Track } from '../types/music';
import {
  decodedAudioBufferCache,
  decodedNormalizeCache,
  decodedPeaksCache,
  failedAudioDecodeIds,
  getSharedAudioContext,
  getSharedDecodeContext,
} from '../utils/audioContext';
import {
  computeNormalizeGain,
  decodeMediaBuffer,
  extractRealWaveformPeaks,
  renderDawMixToWavBlob,
  slicePeaksForClip,
} from '../utils/dawAudio';
import { createId, formatTime, generatePeaks } from '../utils/formatTime';

const TRACK_COLORS = ['#22D3EE', '#22C55E', '#A855F7', '#F97316', '#38BDF8', '#EC4899'];
const MAX_TRACKS = 24;
const DAW_STORAGE_KEY = 'nova_daw_saved_project_v1';

interface ActiveTrackNodes {
  gain: GainNode;
  panner: StereoPannerNode;
  analyser: AnalyserNode;
  sources: AudioBufferSourceNode[];
}

export function MixingPage() {
  const {
    tracks: catalogTracks,
    mixTracks,
    uploadAudioFiles,
    addNotification,
    pausePlayback,
    isPlaying: globalIsPlaying,
    setActivePage,
  } = useTuneWave();

  // Build initial 3 DAW tracks, media items, and clips once
  const initialData = useMemo(() => {
    const seededTracks: DawTrack[] = [
      { id: 'daw-t1', name: 'Track 1', volume: 0.85, pan: -0.1, muted: false, solo: false, color: TRACK_COLORS[0] },
      { id: 'daw-t2', name: 'Track 2', volume: 0.78, pan: 0, muted: false, solo: false, color: TRACK_COLORS[1] },
      { id: 'daw-t3', name: 'Track 3', volume: 0.72, pan: 0.15, muted: false, solo: false, color: TRACK_COLORS[2] },
    ];

    const usedCatalog = [
      catalogTracks[0],
      catalogTracks[1],
      catalogTracks[4] ?? catalogTracks[2],
      catalogTracks[6] ?? catalogTracks[3],
    ].filter((t): t is Track => Boolean(t));

    const seededMedia: DawMediaItem[] = usedCatalog.map((t, idx) => {
      const mediaId = `media-${t.id}`;
      return {
        id: mediaId,
        name: `${t.title}.${(t.fileFormat || 'WAV').toLowerCase()}`,
        durationSec: t.duration || 24,
        sizeBytes: t.fileSizeBytes || 4_400_000,
        format: t.fileFormat || 'WAV',
        sourceTrackId: t.id,
        audioUrl: t.audioUrl,
        peaks: decodedPeaksCache.get(mediaId) ?? generatePeaks(t.title, 96),
        normalizeGain: decodedNormalizeCache.get(mediaId) ?? 1.15,
        color: TRACK_COLORS[idx % TRACK_COLORS.length],
      };
    });

    const seededClips: DawClip[] = seededMedia.slice(0, 3).map((m, idx) => ({
      id: `clip-init-${idx + 1}`,
      trackId: seededTracks[idx].id,
      mediaId: m.id,
      name: m.name.replace(/\.[^/.]+$/, ''),
      startSec: idx === 0 ? 0 : idx === 1 ? 4 : 2,
      trimStartSec: 0,
      durationSec: Math.min(24, m.durationSec),
      maxMediaDurationSec: m.durationSec,
      volume: 0.9,
      pan: 0,
      fadeInSec: idx === 2 ? 1.5 : 0,
      fadeOutSec: 0.8,
      normalize: false,
      peaks: m.peaks,
      color: TRACK_COLORS[idx % TRACK_COLORS.length],
    }));

    return { seededTracks, seededMedia, seededClips };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [projectName, setProjectName] = useState('New Project');
  const [dawTracks, setDawTracks] = useState<DawTrack[]>(initialData.seededTracks);
  const [mediaItems, setMediaItems] = useState<DawMediaItem[]>(initialData.seededMedia);
  const [clips, setClips] = useState<DawClip[]>(initialData.seededClips);

  const [selectedClipId, setSelectedClipId] = useState<string | null>(
    initialData.seededClips[0]?.id ?? null
  );
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(
    initialData.seededTracks[0]?.id ?? null
  );

  // Undo / Redo history
  const [undoStack, setUndoStack] = useState<DawSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<DawSnapshot[]>([]);

  // Transport & UI state
  const [isPlayingMix, setIsPlayingMix] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [carryPoints, setCarryPoints] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showMixer, setShowMixer] = useState(true);
  const [showMediaPanel, setShowMediaPanel] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showInspectorPanel, setShowInspectorPanel] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1200 : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);

  // Master mixer controls & live meters
  const [masterVolume, setMasterVolume] = useState(0.88);
  const [masterMuted, setMasterMuted] = useState(false);
  const [trackLevels, setTrackLevels] = useState<Record<string, number>>({});
  const [masterLevel, setMasterLevel] = useState(0);

  // Audio refs backed by shared AudioContext & persistent decoded buffer cache
  const masterGainRef = useRef<GainNode | null>(null);
  const masterAnalyserRef = useRef<AnalyserNode | null>(null);
  const trackNodesRef = useRef<Map<string, ActiveTrackNodes>>(new Map());
  const inFlightDecodeRef = useRef<Set<string>>(new Set());
  const dawScratchRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(256));
  const [audioBuffers, setAudioBuffers] = useState<Record<string, AudioBuffer>>(() =>
    Object.fromEntries(decodedAudioBufferCache.entries())
  );
  const rafRef = useRef<number | null>(null);
  const startWallTimeRef = useRef(0);
  const startOffsetRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const syncedMixIdsRef = useRef<Set<string>>(new Set(mixTracks.map((m) => m.id)));

  // Snapshot refs for drag commits & undo/redo
  const preDragSnapshotRef = useRef<DawSnapshot | null>(null);
  const undoStackRef = useRef<DawSnapshot[]>(undoStack);
  undoStackRef.current = undoStack;
  const redoStackRef = useRef<DawSnapshot[]>(redoStack);
  redoStackRef.current = redoStack;
  const latestStateRef = useRef<DawSnapshot>({
    projectName,
    tracks: dawTracks,
    clips,
  });
  latestStateRef.current = { projectName, tracks: dawTracks, clips };

  // Auto-collapse side panels on narrow screens (<1024px) during resize
  useEffect(() => {
    let prevWidth = window.innerWidth;
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      if (prevWidth >= 1024 && nextWidth < 1024) {
        setShowMediaPanel(false);
        setShowInspectorPanel(false);
      } else if (prevWidth < 1024 && nextWidth >= 1024) {
        setShowMediaPanel(true);
        if (nextWidth >= 1200) setShowInspectorPanel(true);
      }
      prevWidth = nextWidth;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const pushSnapshot = useCallback((snapshot?: DawSnapshot) => {
    const snap = snapshot ?? {
      projectName: latestStateRef.current.projectName,
      tracks: latestStateRef.current.tracks.map((t) => ({ ...t })),
      clips: latestStateRef.current.clips.map((c) => ({ ...c, peaks: [...c.peaks] })),
    };
    setUndoStack((prev) => [...prev.slice(-29), snap]);
    setRedoStack([]);
  }, []);

  // Decode real PCM AudioBuffer waveforms for initial/newly added media using shared cache
  useEffect(() => {
    let cancelled = false;
    const decodeAll = async () => {
      const ctx = getSharedDecodeContext();
      for (const media of mediaItems) {
        if (
          decodedAudioBufferCache.has(media.id) ||
          failedAudioDecodeIds.has(media.id) ||
          inFlightDecodeRef.current.has(media.id)
        ) {
          continue;
        }
        inFlightDecodeRef.current.add(media.id);
        try {
          const buf = await decodeMediaBuffer(ctx, media, catalogTracks);
          inFlightDecodeRef.current.delete(media.id);
          if (!buf || cancelled) continue;

          decodedAudioBufferCache.set(media.id, buf);
          const realPeaks = extractRealWaveformPeaks(buf, 240);
          const normGain = computeNormalizeGain(buf);
          decodedPeaksCache.set(media.id, realPeaks);
          decodedNormalizeCache.set(media.id, normGain);
          if (cancelled) return;

          setAudioBuffers((prev) => ({ ...prev, [media.id]: buf }));

          setMediaItems((prev) =>
            prev.map((m) =>
              m.id === media.id
                ? {
                    ...m,
                    durationSec: Number(buf.duration.toFixed(2)),
                    peaks: realPeaks,
                    normalizeGain: normGain,
                  }
                : m
            )
          );
          setClips((prev) =>
            prev.map((c) =>
              c.mediaId === media.id
                ? {
                    ...c,
                    maxMediaDurationSec: Number(buf.duration.toFixed(2)),
                    durationSec: Math.min(c.durationSec, Number(buf.duration.toFixed(2))),
                    peaks: slicePeaksForClip(
                      realPeaks,
                      c.trimStartSec,
                      Math.min(c.durationSec, buf.duration),
                      buf.duration
                    ),
                  }
                : c
            )
          );
        } catch {
          inFlightDecodeRef.current.delete(media.id);
          failedAudioDecodeIds.add(media.id);
        }
      }
    };
    void decodeAll();
    return () => {
      cancelled = true;
    };
  }, [mediaItems, catalogTracks]);

  // Sync tracks pushed via "Mix" button in Home/Library
  useEffect(() => {
    const newlySent = mixTracks.filter((m) => !syncedMixIdsRef.current.has(m.id));
    if (newlySent.length === 0) return;

    newlySent.forEach((m) => syncedMixIdsRef.current.add(m.id));
    setMediaItems((prevMedia) => {
      const addedMedia: DawMediaItem[] = [];
      newlySent.forEach((m) => {
        const src = catalogTracks.find((t) => t.id === m.sourceTrackId);
        const mediaId = `media-${src?.id ?? m.id}`;
        if (!prevMedia.some((pm) => pm.id === mediaId)) {
          addedMedia.push({
            id: mediaId,
            name: `${m.name}.${(src?.fileFormat || 'WAV').toLowerCase()}`,
            durationSec: m.durationSec,
            sizeBytes: src?.fileSizeBytes || 4_200_000,
            format: src?.fileFormat || 'WAV',
            sourceTrackId: m.sourceTrackId,
            audioUrl: m.audioUrl,
            peaks: m.peaks,
            normalizeGain: 1.15,
            color: m.color,
          });
        }
      });
      return addedMedia.length > 0 ? [...addedMedia, ...prevMedia] : prevMedia;
    });

    setDawTracks((prevTracks) => {
      const targetTrack = prevTracks[0] ?? {
        id: createId('daw-t'),
        name: 'Track 1',
        volume: 0.85,
        pan: 0,
        muted: false,
        solo: false,
        color: TRACK_COLORS[0],
      };
      const newClips: DawClip[] = newlySent.map((m) => {
        const src = catalogTracks.find((t) => t.id === m.sourceTrackId);
        const mediaId = `media-${src?.id ?? m.id}`;
        return {
          id: createId('clip'),
          trackId: targetTrack.id,
          mediaId,
          name: m.name,
          startSec: 0,
          trimStartSec: 0,
          durationSec: m.durationSec,
          maxMediaDurationSec: m.durationSec,
          volume: m.volume,
          pan: m.pan,
          fadeInSec: 0,
          fadeOutSec: 0,
          normalize: false,
          peaks: m.peaks,
          color: m.color,
        };
      });
      setClips((prevClips) => [...prevClips, ...newClips]);
      if (newClips[0]) setSelectedClipId(newClips[0].id);
      return prevTracks;
    });
  }, [mixTracks, catalogTracks]);

  const projectDurationSec = useMemo(() => {
    const maxEnd = clips.reduce((max, c) => Math.max(max, c.startSec + c.durationSec), 0);
    return Math.max(40, Math.ceil(maxEnd + 6));
  }, [clips]);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) ?? null,
    [clips, selectedClipId]
  );

  const selectedClipTrack = useMemo(
    () =>
      selectedClip
        ? dawTracks.find((t) => t.id === selectedClip.trackId) ?? null
        : null,
    [dawTracks, selectedClip]
  );

  const hasSolo = useMemo(() => dawTracks.some((t) => t.solo), [dawTracks]);

  const stopMixEngine = useCallback(() => {
    trackNodesRef.current.forEach((nodes) => {
      nodes.sources.forEach((src) => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // already ended
        }
      });
      try {
        nodes.gain.disconnect();
        nodes.panner.disconnect();
        nodes.analyser.disconnect();
      } catch {
        // ignore
      }
    });
    trackNodesRef.current.clear();

    try {
      masterGainRef.current?.disconnect();
      masterAnalyserRef.current?.disconnect();
    } catch {
      // ignore
    }
    masterGainRef.current = null;
    masterAnalyserRef.current = null;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlayingMix(false);
    setTrackLevels({});
    setMasterLevel(0);
  }, []);

  // Stop DAW engine when global BottomPlayer starts playing
  useEffect(() => {
    if (globalIsPlaying && isPlayingMix) {
      stopMixEngine();
    }
  }, [globalIsPlaying, isPlayingMix, stopMixEngine]);

  // Cleanup Web Audio & recorder on unmount (preserve shared AudioContext)
  useEffect(() => {
    return () => {
      stopMixEngine();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [stopMixEngine]);

  // Live gain/pan sync while playing
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = masterMuted ? 0 : masterVolume;
    }
    dawTracks.forEach((tr) => {
      const node = trackNodesRef.current.get(tr.id);
      if (!node) return;
      const audible = !tr.muted && (!hasSolo || tr.solo);
      node.gain.gain.value = audible ? tr.volume : 0;
      node.panner.pan.value = tr.pan;
    });
  }, [dawTracks, masterVolume, masterMuted, hasSolo]);

  const computeAnalyserRms = (analyser: AnalyserNode): number => {
    const data = dawScratchRef.current;
    analyser.getByteTimeDomainData(data);
    let sumSq = 0;
    for (let i = 0; i < data.length; i += 1) {
      const norm = (data[i] - 128) / 128;
      sumSq += norm * norm;
    }
    return Math.min(1, Math.sqrt(sumSq / data.length) * 3.2);
  };

  const startMixPlayback = useCallback(
    async (fromSec = playheadSec) => {
      pausePlayback();
      stopMixEngine();
      if (clips.length === 0) return;

      const ctx = getSharedAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = masterMuted ? 0 : masterVolume;
      const masterAnalyser = ctx.createAnalyser();
      masterAnalyser.fftSize = 256;

      masterGain.connect(masterAnalyser);
      masterAnalyser.connect(ctx.destination);
      masterGainRef.current = masterGain;
      masterAnalyserRef.current = masterAnalyser;

      const now = ctx.currentTime;
      startWallTimeRef.current = performance.now();
      startOffsetRef.current = fromSec;
      setIsPlayingMix(true);

      // Prepare per-track audio bus + analyser
      dawTracks.forEach((tr) => {
        const gain = ctx.createGain();
        const audible = !tr.muted && (!hasSolo || tr.solo);
        gain.gain.value = audible ? tr.volume : 0;
        const panner = ctx.createStereoPanner();
        panner.pan.value = tr.pan;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;

        gain.connect(panner);
        panner.connect(analyser);
        analyser.connect(masterGain);

        trackNodesRef.current.set(tr.id, { gain, panner, analyser, sources: [] });
      });

      // Schedule every clip relative to playhead
      for (const clip of clips) {
        const bus = trackNodesRef.current.get(clip.trackId);
        const media = mediaItems.find((m) => m.id === clip.mediaId);
        if (!bus || !media) continue;

        let buf = decodedAudioBufferCache.get(media.id) ?? null;
        if (!buf) {
          try {
            buf = await decodeMediaBuffer(ctx, media, catalogTracks);
            if (buf) {
              decodedAudioBufferCache.set(media.id, buf);
              setAudioBuffers((prev) => ({ ...prev, [media.id]: buf! }));
            }
          } catch {
            buf = null;
          }
        }
        if (!buf) continue;

        const clipEnd = clip.startSec + clip.durationSec;
        if (fromSec >= clipEnd) continue;

        const src = ctx.createBufferSource();
        src.buffer = buf;

        const normMul = clip.normalize ? media.normalizeGain || 1.15 : 1;
        const baseGain = Math.max(0, clip.volume * normMul);

        const clipGain = ctx.createGain();
        const clipPanner = ctx.createStereoPanner();
        clipPanner.pan.value = clip.pan;

        src.connect(clipGain);
        clipGain.connect(clipPanner);
        clipPanner.connect(bus.gain);

        const fadeIn = Math.min(clip.fadeInSec, clip.durationSec * 0.48);
        const fadeOut = Math.min(clip.fadeOutSec, clip.durationSec * 0.48);

        if (fromSec <= clip.startSec) {
          const delay = clip.startSec - fromSec;
          const startAt = now + delay;
          const playableDur = Math.max(0.05, Math.min(clip.durationSec, buf.duration - clip.trimStartSec));
          const endAt = startAt + playableDur;

          if (fadeIn > 0.02) {
            clipGain.gain.setValueAtTime(0.0001, startAt);
            clipGain.gain.linearRampToValueAtTime(baseGain, startAt + fadeIn);
          } else {
            clipGain.gain.setValueAtTime(baseGain, startAt);
          }

          if (fadeOut > 0.02) {
            clipGain.gain.setValueAtTime(baseGain, Math.max(startAt + fadeIn, endAt - fadeOut));
            clipGain.gain.linearRampToValueAtTime(0.0001, endAt);
          }

          src.start(startAt, clip.trimStartSec, playableDur);
        } else {
          const elapsedIntoClip = fromSec - clip.startSec;
          const remaining = Math.max(
            0.05,
            Math.min(clip.durationSec - elapsedIntoClip, buf.duration - (clip.trimStartSec + elapsedIntoClip))
          );
          clipGain.gain.setValueAtTime(baseGain, now);
          if (fadeOut > 0.02 && remaining <= fadeOut) {
            clipGain.gain.linearRampToValueAtTime(0.0001, now + remaining);
          } else if (fadeOut > 0.02) {
            clipGain.gain.setValueAtTime(baseGain, now + remaining - fadeOut);
            clipGain.gain.linearRampToValueAtTime(0.0001, now + remaining);
          }
          src.start(now, clip.trimStartSec + elapsedIntoClip, remaining);
        }

        bus.sources.push(src);
      }

      let lastEmit = 0;
      const tick = (nowMs: number) => {
        if (nowMs - lastEmit >= 42) {
          lastEmit = nowMs;
          const elapsed = (nowMs - startWallTimeRef.current) / 1000;
          const nextPos = startOffsetRef.current + elapsed;

          const nextLevels: Record<string, number> = {};
          trackNodesRef.current.forEach((node, trId) => {
            nextLevels[trId] = computeAnalyserRms(node.analyser);
          });
          setTrackLevels(nextLevels);
          if (masterAnalyserRef.current) {
            setMasterLevel(computeAnalyserRms(masterAnalyserRef.current));
          }

          if (nextPos >= projectDurationSec) {
            stopMixEngine();
            setPlayheadSec(0);
            return;
          }
          setPlayheadSec(nextPos);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [
      playheadSec,
      pausePlayback,
      stopMixEngine,
      clips,
      masterMuted,
      masterVolume,
      dawTracks,
      hasSolo,
      mediaItems,
      catalogTracks,
      projectDurationSec,
    ]
  );

  // Undo / Redo handlers (pure top-level updates with refs so StrictMode never drops redo stack)
  const handleUndo = useCallback(() => {
    const currentUndo = undoStackRef.current;
    if (currentUndo.length === 0) return;

    const target = currentUndo[currentUndo.length - 1];
    const currentSnap: DawSnapshot = {
      projectName: latestStateRef.current.projectName,
      tracks: latestStateRef.current.tracks.map((t) => ({ ...t })),
      clips: latestStateRef.current.clips.map((c) => ({ ...c, peaks: [...c.peaks] })),
    };

    setUndoStack(currentUndo.slice(0, -1));
    setRedoStack((prev) => [...prev, currentSnap]);
    setProjectName(target.projectName);
    setDawTracks(target.tracks);
    setClips(target.clips);
  }, []);

  const handleRedo = useCallback(() => {
    const currentRedo = redoStackRef.current;
    if (currentRedo.length === 0) return;

    const target = currentRedo[currentRedo.length - 1];
    const currentSnap: DawSnapshot = {
      projectName: latestStateRef.current.projectName,
      tracks: latestStateRef.current.tracks.map((t) => ({ ...t })),
      clips: latestStateRef.current.clips.map((c) => ({ ...c, peaks: [...c.peaks] })),
    };

    setRedoStack(currentRedo.slice(0, -1));
    setUndoStack((prev) => [...prev, currentSnap]);
    setProjectName(target.projectName);
    setDawTracks(target.tracks);
    setClips(target.clips);
  }, []);

  // Track actions
  const handleAddTrack = () => {
    if (dawTracks.length >= MAX_TRACKS) {
      addNotification('Track Limit Reached', `Maximum of ${MAX_TRACKS} tracks reached.`, 'mix');
      return;
    }
    pushSnapshot();
    const num = dawTracks.length + 1;
    const newTrack: DawTrack = {
      id: createId('daw-t'),
      name: `Track ${num}`,
      volume: 0.85,
      pan: 0,
      muted: false,
      solo: false,
      color: TRACK_COLORS[(num - 1) % TRACK_COLORS.length],
    };
    setDawTracks((prev) => [...prev, newTrack]);
    setSelectedTrackId(newTrack.id);
  };

  const handleUpdateTrack = (trackId: string, patch: Partial<DawTrack>) => {
    setDawTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
  };

  const handleDeleteTrack = (trackId: string) => {
    if (dawTracks.length <= 1) return;
    pushSnapshot();
    setDawTracks((prev) => prev.filter((t) => t.id !== trackId));
    setClips((prev) => prev.filter((c) => c.trackId !== trackId));
    if (selectedTrackId === trackId) {
      setSelectedTrackId(dawTracks.find((t) => t.id !== trackId)?.id ?? null);
    }
  };

  const handleReorderTrack = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= latestStateRef.current.tracks.length ||
        toIndex >= latestStateRef.current.tracks.length
      ) {
        return;
      }
      pushSnapshot();
      setDawTracks((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        if (!moved) return prev;
        next.splice(toIndex, 0, moved);
        return next;
      });
    },
    [pushSnapshot]
  );

  // Clip editing actions
  const handleLiveChangeClip = useCallback(
    (clipId: string, patch: Partial<DawClip>, carryDeltaSec = 0) => {
      if (!preDragSnapshotRef.current) {
        preDragSnapshotRef.current = {
          projectName: latestStateRef.current.projectName,
          tracks: latestStateRef.current.tracks.map((t) => ({ ...t })),
          clips: latestStateRef.current.clips.map((c) => ({ ...c, peaks: [...c.peaks] })),
        };
      }

      setClips((prev) => {
        const target = prev.find((c) => c.id === clipId);
        if (!target) return prev;

        return prev.map((c) => {
          if (c.id === clipId) {
            const nextTrim = patch.trimStartSec ?? c.trimStartSec;
            const nextDur = patch.durationSec ?? c.durationSec;
            const media = mediaItems.find((m) => m.id === c.mediaId);
            const movedTrack = patch.trackId
              ? latestStateRef.current.tracks.find((t) => t.id === patch.trackId)
              : null;
            const nextPeaks =
              media && (patch.trimStartSec !== undefined || patch.durationSec !== undefined)
                ? slicePeaksForClip(media.peaks, nextTrim, nextDur, c.maxMediaDurationSec)
                : c.peaks;
            return {
              ...c,
              ...patch,
              ...(movedTrack ? { color: movedTrack.color } : {}),
              peaks: nextPeaks,
            };
          }
          // Carry Points: shift downstream clips on the same original track
          if (
            carryPoints &&
            carryDeltaSec !== 0 &&
            c.trackId === target.trackId &&
            c.startSec > target.startSec
          ) {
            return {
              ...c,
              startSec: Math.max(0, Number((c.startSec + carryDeltaSec).toFixed(2))),
            };
          }
          return c;
        });
      });
    },
    [carryPoints, mediaItems]
  );

  const handleCommitClipTransform = useCallback(() => {
    if (preDragSnapshotRef.current) {
      pushSnapshot(preDragSnapshotRef.current);
      preDragSnapshotRef.current = null;
    }
  }, [pushSnapshot]);

  const handleCancelClipTransform = useCallback(() => {
    if (preDragSnapshotRef.current) {
      setClips(preDragSnapshotRef.current.clips);
      setDawTracks(preDragSnapshotRef.current.tracks);
      preDragSnapshotRef.current = null;
    }
  }, []);

  const handleCommitClipMove = useCallback(
    (clipId: string, nextStartSec: number, nextTrackId: string) => {
      const targetBefore = latestStateRef.current.clips.find((c) => c.id === clipId);
      if (!targetBefore) return;
      if (targetBefore.startSec === nextStartSec && targetBefore.trackId === nextTrackId) return;

      pushSnapshot();
      const origTrackId = targetBefore.trackId;
      const origStartSec = targetBefore.startSec;
      const carryDeltaSec = nextStartSec - origStartSec;
      const movedTrack = latestStateRef.current.tracks.find((t) => t.id === nextTrackId);

      setClips((prev) =>
        prev.map((c) => {
          if (c.id === clipId) {
            return {
              ...c,
              startSec: nextStartSec,
              trackId: nextTrackId,
              ...(movedTrack ? { color: movedTrack.color } : {}),
            };
          }
          if (
            carryPoints &&
            carryDeltaSec !== 0 &&
            c.trackId === origTrackId &&
            c.startSec > origStartSec
          ) {
            return {
              ...c,
              startSec: Math.max(0, Number((c.startSec + carryDeltaSec).toFixed(2))),
            };
          }
          return c;
        })
      );
      setSelectedTrackId(nextTrackId);
    },
    [carryPoints, pushSnapshot]
  );

  const handleUpdateClipFromInspector = (clipId: string, patch: Partial<DawClip>) => {
    pushSnapshot();
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== clipId) return c;
        const nextTrim = patch.trimStartSec ?? c.trimStartSec;
        const nextDur = patch.durationSec ?? c.durationSec;
        const media = mediaItems.find((m) => m.id === c.mediaId);
        const nextPeaks =
          media && (patch.trimStartSec !== undefined || patch.durationSec !== undefined)
            ? slicePeaksForClip(media.peaks, nextTrim, nextDur, c.maxMediaDurationSec)
            : c.peaks;
        return { ...c, ...patch, peaks: nextPeaks };
      })
    );
  };

  const handleToggleNormalize = (clipId: string) => {
    pushSnapshot();
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, normalize: !c.normalize } : c))
    );
  };

  const handleSplitClip = useCallback(
    (clipId?: string | null) => {
      const targetClip =
        (clipId ? clips.find((c) => c.id === clipId) : null) ??
        clips.find((c) => c.id === selectedClipId) ??
        clips.find(
          (c) => playheadSec > c.startSec + 0.5 && playheadSec < c.startSec + c.durationSec - 0.5
        );

      if (!targetClip) {
        addNotification(
          'Split Unavailable',
          'Move the playhead inside a clip (at least 0.5s from its edges) to split.',
          'mix'
        );
        return;
      }

      const cutSec =
        playheadSec > targetClip.startSec + 0.5 &&
        playheadSec < targetClip.startSec + targetClip.durationSec - 0.5
          ? playheadSec
          : Number((targetClip.startSec + targetClip.durationSec / 2).toFixed(2));

      const leftDur = Number((cutSec - targetClip.startSec).toFixed(2));
      const rightDur = Number((targetClip.durationSec - leftDur).toFixed(2));
      if (leftDur < 0.5 || rightDur < 0.5) return;

      pushSnapshot();
      const media = mediaItems.find((m) => m.id === targetClip.mediaId);
      const totalMediaDur = targetClip.maxMediaDurationSec;

      const leftClip: DawClip = {
        ...targetClip,
        durationSec: leftDur,
        fadeOutSec: Math.min(targetClip.fadeOutSec, leftDur * 0.4),
        peaks: media
          ? slicePeaksForClip(media.peaks, targetClip.trimStartSec, leftDur, totalMediaDur)
          : targetClip.peaks,
      };

      const rightTrimStart = Number((targetClip.trimStartSec + leftDur).toFixed(2));
      const rightClip: DawClip = {
        ...targetClip,
        id: createId('clip'),
        name: `${targetClip.name} (2)`,
        startSec: Number(cutSec.toFixed(2)),
        trimStartSec: rightTrimStart,
        durationSec: rightDur,
        fadeInSec: Math.min(targetClip.fadeInSec, rightDur * 0.4),
        peaks: media
          ? slicePeaksForClip(media.peaks, rightTrimStart, rightDur, totalMediaDur)
          : targetClip.peaks,
      };

      setClips((prev) =>
        prev.flatMap((c) => (c.id === targetClip.id ? [leftClip, rightClip] : [c]))
      );
      setSelectedClipId(rightClip.id);
    },
    [clips, selectedClipId, playheadSec, mediaItems, pushSnapshot, addNotification]
  );

  const handleDuplicateClip = useCallback(
    (clipId: string) => {
      const source = clips.find((c) => c.id === clipId);
      if (!source) return;
      pushSnapshot();
      const dup: DawClip = {
        ...source,
        id: createId('clip'),
        name: `${source.name} Copy`,
        startSec: Number((source.startSec + source.durationSec + 0.5).toFixed(2)),
        peaks: [...source.peaks],
      };
      setClips((prev) => [...prev, dup]);
      setSelectedClipId(dup.id);
    },
    [clips, pushSnapshot]
  );

  const handleDuplicateForAltDrag = useCallback(
    (clipId: string): DawClip | null => {
      const source = clips.find((c) => c.id === clipId);
      if (!source) return null;
      pushSnapshot();
      const dup: DawClip = {
        ...source,
        id: createId('clip'),
        name: `${source.name} Copy`,
        peaks: [...source.peaks],
      };
      setClips((prev) => [...prev, dup]);
      return dup;
    },
    [clips, pushSnapshot]
  );

  const handleDeleteClip = useCallback(
    (clipId: string) => {
      pushSnapshot();
      setClips((prev) => prev.filter((c) => c.id !== clipId));
      if (selectedClipId === clipId) setSelectedClipId(null);
    },
    [pushSnapshot, selectedClipId]
  );

  // Media upload, drag-drop, insert & clean up
  const handleUploadMediaFiles = async (files: FileList) => {
    const uploaded = await uploadAudioFiles(files);
    if (uploaded.length === 0) return;

    const newItems: DawMediaItem[] = uploaded.map((u, idx) => ({
      id: `media-${u.id}`,
      name: u.fileName || `${u.title}.${(u.fileFormat || 'MP3').toLowerCase()}`,
      durationSec: u.duration || 24,
      sizeBytes: u.fileSizeBytes || 3_500_000,
      format: u.fileFormat || 'AUDIO',
      sourceTrackId: u.id,
      audioUrl: u.audioUrl,
      peaks: generatePeaks(u.title, 96),
      normalizeGain: 1.15,
      color: TRACK_COLORS[(mediaItems.length + idx) % TRACK_COLORS.length],
    }));

    setMediaItems((prev) => [...newItems, ...prev]);
    addNotification(
      'Media Imported',
      `${newItems.length} audio ${newItems.length === 1 ? 'file' : 'files'} added to Studio Mixer.`,
      'mix'
    );
  };

  const handleInsertMediaToTrack = (
    media: DawMediaItem,
    targetTrackId?: string,
    startSec?: number
  ) => {
    const track =
      (targetTrackId ? dawTracks.find((t) => t.id === targetTrackId) : null) ??
      dawTracks.find((t) => t.id === selectedTrackId) ??
      dawTracks[0];
    if (!track) return;

    pushSnapshot();
    const clipStart =
      typeof startSec === 'number'
        ? Math.max(0, startSec)
        : clips
            .filter((c) => c.trackId === track.id)
            .reduce((end, c) => Math.max(end, c.startSec + c.durationSec + 0.5), 0);

    const newClip: DawClip = {
      id: createId('clip'),
      trackId: track.id,
      mediaId: media.id,
      name: media.name.replace(/\.[^/.]+$/, ''),
      startSec: Number(clipStart.toFixed(2)),
      trimStartSec: 0,
      durationSec: Number(Math.min(media.durationSec, 32).toFixed(2)),
      maxMediaDurationSec: media.durationSec,
      volume: 0.9,
      pan: 0,
      fadeInSec: 0,
      fadeOutSec: 0,
      normalize: false,
      peaks: media.peaks,
      color: media.color,
    };

    setClips((prev) => [...prev, newClip]);
    setSelectedClipId(newClip.id);
    setSelectedTrackId(track.id);
  };

  const handleCleanUpUnused = () => {
    const usedIds = new Set(clips.map((c) => c.mediaId));
    const toRemove = mediaItems.filter((m) => !usedIds.has(m.id));
    if (toRemove.length === 0) return;
    toRemove.forEach((m) => {
      if (m.isRecording && m.audioUrl) {
        URL.revokeObjectURL(m.audioUrl);
      }
    });
    setMediaItems((prev) => prev.filter((m) => usedIds.has(m.id)));
    addNotification(
      'Media Cleaned Up',
      `Removed ${toRemove.length} unused ${toRemove.length === 1 ? 'file' : 'files'} from Media Library.`,
      'mix'
    );
  };

  // Microphone recording
  const handleToggleRecord = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      addNotification(
        'Recording Unavailable',
        'Your browser environment does not support live MediaRecorder microphone input.',
        'mix'
      );
      return;
    }

    try {
      pausePlayback();
      stopMixEngine();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordingChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const recNum = mediaItems.filter((m) => m.isRecording).length + 1;
        let durationSec = 4;
        let peaks = generatePeaks(`Rec-${recNum}`, 96);
        let normalizeGain = 1.2;

        try {
          const ctx = getSharedAudioContext();
          const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
          durationSec = Number(Math.max(1, buf.duration).toFixed(2));
          peaks = extractRealWaveformPeaks(buf, 240);
          normalizeGain = computeNormalizeGain(buf);
          const recMediaId = createId('rec');
          decodedAudioBufferCache.set(recMediaId, buf);
          decodedPeaksCache.set(recMediaId, peaks);
          decodedNormalizeCache.set(recMediaId, normalizeGain);
          setAudioBuffers((prev) => ({ ...prev, [recMediaId]: buf }));

          const recItem: DawMediaItem = {
            id: recMediaId,
            name: `Vocal Take ${recNum}.webm`,
            durationSec,
            sizeBytes: blob.size,
            format: 'REC',
            audioUrl: url,
            isRecording: true,
            peaks,
            normalizeGain,
            color: '#F36AB5',
          };
          setMediaItems((prev) => [recItem, ...prev]);
          handleInsertMediaToTrack(recItem, selectedTrackId ?? dawTracks[0]?.id, playheadSec);
          addNotification('Recording Saved', `Added ${recItem.name} to Recordings & timeline.`, 'mix');
        } catch {
          const recItem: DawMediaItem = {
            id: createId('rec'),
            name: `Vocal Take ${recNum}.webm`,
            durationSec,
            sizeBytes: blob.size,
            format: 'REC',
            audioUrl: url,
            isRecording: true,
            peaks,
            normalizeGain,
            color: '#F36AB5',
          };
          setMediaItems((prev) => [recItem, ...prev]);
          handleInsertMediaToTrack(recItem, selectedTrackId ?? dawTracks[0]?.id, playheadSec);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      addNotification(
        'Microphone Permission Required',
        'Allow microphone access in browser settings to record audio tracks.',
        'mix'
      );
      setIsRecording(false);
    }
  };

  // Save project locally
  const handleSaveProject = useCallback(() => {
    try {
      const payload: DawSnapshot = {
        projectName,
        tracks: dawTracks,
        clips,
      };
      localStorage.setItem(DAW_STORAGE_KEY, JSON.stringify(payload));
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSavedLabel(timeStr);
      addNotification('Project Saved', `"${projectName}" saved locally at ${timeStr}.`, 'mix');
    } catch {
      addNotification('Save Warning', 'Could not persist project state to localStorage.', 'mix');
    }
  }, [projectName, dawTracks, clips, addNotification]);

  const handleNewProject = () => {
    pushSnapshot();
    stopMixEngine();
    setPlayheadSec(0);
    setProjectName('New Project');
    const freshTracks: DawTrack[] = [
      { id: createId('daw-t'), name: 'Track 1', volume: 0.85, pan: 0, muted: false, solo: false, color: TRACK_COLORS[0] },
      { id: createId('daw-t'), name: 'Track 2', volume: 0.8, pan: 0, muted: false, solo: false, color: TRACK_COLORS[1] },
    ];
    setDawTracks(freshTracks);
    setClips([]);
    setSelectedClipId(null);
    setSelectedTrackId(freshTracks[0].id);
  };

  // Real OfflineAudioContext WAV export
  const handleExportWav = async () => {
    if (clips.length === 0) {
      addNotification('Nothing to Export', 'Place at least one clip on the timeline before exporting.', 'mix');
      return;
    }

    setIsExporting(true);
    try {
      const wavBlob = await renderDawMixToWavBlob({
        tracks: dawTracks,
        clips,
        mediaItems,
        catalogTracks,
        bufferCache: decodedAudioBufferCache,
        masterVolume,
        masterMuted,
      });

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      const slug =
        projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ||
        'nova-mixdown';
      a.href = url;
      a.download = `${slug}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      addNotification(
        'WAV Mixdown Exported',
        `Rendered stereo PCM WAV (${(wavBlob.size / (1024 * 1024)).toFixed(2)} MB) for "${projectName}".`,
        'mix'
      );
    } catch {
      addNotification('Export Error', 'Audio rendering encountered an error in this browser.', 'mix');
    } finally {
      setIsExporting(false);
    }
  };

  // Keyboard shortcuts (Ctrl+S, Ctrl+Z, Ctrl+Y, Ctrl+D, Delete, S, Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject();
        return;
      }

      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedClipId) {
        e.preventDefault();
        handleDuplicateClip(selectedClipId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedClipId) {
        e.preventDefault();
        handleDeleteClip(selectedClipId);
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSplitClip(selectedClipId);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (isPlayingMix) stopMixEngine();
        else void startMixPlayback(playheadSec);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSaveProject,
    handleUndo,
    handleRedo,
    selectedClipId,
    handleDuplicateClip,
    handleDeleteClip,
    handleSplitClip,
    isPlayingMix,
    stopMixEngine,
    startMixPlayback,
    playheadSec,
  ]);

  const selectedClipMedia = selectedClip
    ? mediaItems.find((m) => m.id === selectedClip.mediaId) ?? null
    : null;

  return (
    <div
      className={`daw-workstation flex flex-col overflow-hidden ${
        isFullscreen ? 'fixed inset-x-0 top-0 bottom-[67px] md:bottom-[49px] z-40' : 'h-full w-full'
      }`}
    >
      {/* Hidden File Input triggered by File -> Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleUploadMediaFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Top Menu & Editing Toolbar matching Reference Image 2 */}
      <DawTopMenus
        projectName={projectName}
        onChangeProjectName={setProjectName}
        hasSelectedClip={Boolean(selectedClip)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSplitAtPlayhead={() => handleSplitClip(selectedClipId)}
        onDuplicateSelectedClip={() => selectedClipId && handleDuplicateClip(selectedClipId)}
        onDeleteSelectedClip={() => selectedClipId && handleDeleteClip(selectedClipId)}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled((s) => !s)}
        carryPoints={carryPoints}
        onToggleCarryPoints={() => setCarryPoints((c) => !c)}
        isPlaying={isPlayingMix}
        isRecording={isRecording}
        onRewind={() => {
          setPlayheadSec(0);
          if (isPlayingMix) void startMixPlayback(0);
        }}
        onTogglePlayPause={() => {
          if (isPlayingMix) stopMixEngine();
          else void startMixPlayback(playheadSec);
        }}
        onStop={() => {
          stopMixEngine();
          setPlayheadSec(0);
        }}
        onToggleRecord={() => void handleToggleRecord()}
        playheadSec={playheadSec}
        projectDurationSec={projectDurationSec}
        zoom={zoom}
        onChangeZoom={setZoom}
        onShowAll={() => setZoom(0.75)}
        showMixer={showMixer}
        onToggleMixer={() => setShowMixer((m) => !m)}
        showMediaPanel={showMediaPanel}
        onToggleMediaPanel={() => setShowMediaPanel((p) => !p)}
        showInspectorPanel={showInspectorPanel}
        onToggleInspectorPanel={() => setShowInspectorPanel((p) => !p)}
        onSaveProject={handleSaveProject}
        lastSavedLabel={lastSavedLabel}
        onImportAudioClick={() => fileInputRef.current?.click()}
        onNewProject={handleNewProject}
        onExportWav={() => void handleExportWav()}
        isExporting={isExporting}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((f) => !f)}
        onCloseMixer={() => {
          setIsFullscreen(false);
          setActivePage('home');
        }}
      />

      {/* Three-Column Layout: Full-height Media (Left) | Timeline + Mixer (Center) | Full-height Properties (Right) */}
      <div
        className={`grid min-h-0 flex-1 overflow-y-auto lg:overflow-hidden ${
          showMediaPanel && showInspectorPanel
            ? 'grid-cols-1 lg:grid-cols-[232px_1fr_262px]'
            : showMediaPanel
              ? 'grid-cols-1 lg:grid-cols-[232px_1fr]'
              : showInspectorPanel
                ? 'grid-cols-1 lg:grid-cols-[1fr_262px]'
                : 'grid-cols-1'
        }`}
      >
        {showMediaPanel && (
          <DawMediaLibrary
            mediaItems={mediaItems}
            clips={clips}
            tracks={dawTracks}
            onUploadFiles={(files) => void handleUploadMediaFiles(files)}
            onInsertMediaToTrack={(media) => handleInsertMediaToTrack(media)}
            onCleanUpUnused={handleCleanUpUnused}
          />
        )}

        {/* Center Column: Multi-Track Timeline (top) + Mixer Console (bottom) */}
        <div className="flex min-w-0 min-h-0 flex-col overflow-hidden">
          <DawTimeline
            tracks={dawTracks}
            clips={clips}
            mediaItems={mediaItems}
            audioBuffers={audioBuffers}
            selectedClipId={selectedClipId}
            selectedTrackId={selectedTrackId}
            playheadSec={playheadSec}
            zoom={zoom}
            snapEnabled={snapEnabled}
            timelineDurationSec={projectDurationSec}
            onSelectClip={setSelectedClipId}
            onSelectTrack={setSelectedTrackId}
            onSeekPlayhead={(sec) => {
              setPlayheadSec(sec);
              if (isPlayingMix) void startMixPlayback(sec);
            }}
            onAddTrack={handleAddTrack}
            onUpdateTrack={handleUpdateTrack}
            onDeleteTrack={handleDeleteTrack}
            onReorderTrack={handleReorderTrack}
            onDuplicateForAltDrag={handleDuplicateForAltDrag}
            onLiveChangeClip={handleLiveChangeClip}
            onCommitClipTransform={handleCommitClipTransform}
            onCancelClipTransform={handleCancelClipTransform}
            onCommitClipMove={handleCommitClipMove}
            onDropMediaOnTrack={(mediaId, trackId, startSec) => {
              const media = mediaItems.find((m) => m.id === mediaId);
              if (media) handleInsertMediaToTrack(media, trackId, startSec);
            }}
            onSplitClip={(clipId) => handleSplitClip(clipId)}
            onDuplicateClip={handleDuplicateClip}
            onDeleteClip={handleDeleteClip}
          />

          {showMixer && (
            <DawMixerConsole
              tracks={dawTracks}
              masterVolume={masterVolume}
              masterMuted={masterMuted}
              trackLevels={trackLevels}
              masterLevel={masterLevel}
              onUpdateTrack={handleUpdateTrack}
              onChangeMasterVolume={setMasterVolume}
              onToggleMasterMute={() => setMasterMuted((m) => !m)}
            />
          )}
        </div>

        {showInspectorPanel && (
          <DawPropertiesInspector
            selectedClip={selectedClip}
            selectedTrack={selectedClipTrack}
            selectedMedia={selectedClipMedia}
            onUpdateClip={handleUpdateClipFromInspector}
            onToggleNormalize={handleToggleNormalize}
            onDuplicateClip={handleDuplicateClip}
            onDeleteClip={handleDeleteClip}
            onCollapseInspector={() => setShowInspectorPanel(false)}
          />
        )}
      </div>

      {/* Bottom DAW Status Bar matching Reference Image 2 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#121317] px-3 py-1 text-[11px] text-[#6B7280]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded bg-[#1F2128] px-1.5 py-0.5 text-[10px] font-semibold text-[#D1D5DB]">
            Clip
          </span>
          <span className="truncate">
            Drag moves · Drag an edge to trim · Alt + drag copies · S splits at the playhead
          </span>
        </div>
        <div className="font-mono text-[10px] text-[#9CA3AF] shrink-0">
          44.1 kHz · {dawTracks.length} tracks · Length {formatTime(Math.ceil(projectDurationSec))}
        </div>
      </div>
    </div>
  );
}
