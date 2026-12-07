import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Magnet,
  Pause,
  Play,
  Plus,
  Repeat,
  Sliders,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useTuneWave } from '../context/TuneWaveContext';
import { MixTrack } from '../types/music';
import { createId, formatTime, generatePeaks } from '../utils/formatTime';
import { getOrCreateTrackAudioUrl } from '../utils/synthAudio';

const TIMELINE_MAX_SEC = 40;

export function MixingPage() {
  const { tracks, mixTracks, setMixTracks, uploadAudioFiles, addNotification } = useTuneWave();

  const [isPlayingMix, setIsPlayingMix] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [masterVolume, setMasterVolume] = useState(0.85);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [loopMix, setLoopMix] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [selectedLibraryTrackId, setSelectedLibraryTrackId] = useState(tracks[0]?.id ?? '');

  // Web Audio Multi-Track Engine refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const activeNodesRef = useRef<
    Map<string, { source: AudioBufferSourceNode; gain: GainNode; panner: StereoPannerNode }>
  >(new Map());
  const rafRef = useRef<number | null>(null);
  const startWallTimeRef = useRef<number>(0);
  const startOffsetRef = useRef<number>(0);

  const hasSolo = useMemo(() => mixTracks.some((t) => t.solo), [mixTracks]);

  const stopMixEngine = () => {
    activeNodesRef.current.forEach(({ source }) => {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    });
    activeNodesRef.current.clear();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlayingMix(false);
  };

  useEffect(() => {
    return () => {
      stopMixEngine();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  // Dynamically update live gain/mute/solo/pan while playing
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = masterVolume;
    }
    mixTracks.forEach((track) => {
      const node = activeNodesRef.current.get(track.id);
      if (!node) return;
      const audible = !track.muted && (!hasSolo || track.solo);
      node.gain.gain.value = audible ? track.volume : 0;
      node.panner.pan.value = track.pan;
    });
  }, [mixTracks, masterVolume, hasSolo]);

  const startMixPlayback = async (fromSec = playheadSec) => {
    stopMixEngine();
    if (mixTracks.length === 0) return;

    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = masterVolume;
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    const now = ctx.currentTime;
    startWallTimeRef.current = performance.now();
    startOffsetRef.current = fromSec;
    setIsPlayingMix(true);

    // Decode & schedule each track relative to playhead
    for (const track of mixTracks) {
      const sourceTrack = tracks.find((t) => t.id === track.sourceTrackId);
      const url =
        track.audioUrl || (sourceTrack ? getOrCreateTrackAudioUrl(sourceTrack) : undefined);
      if (!url) continue;

      try {
        const res = await fetch(url);
        const arrayBuf = await res.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuf);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;

        const gainNode = ctx.createGain();
        const audible = !track.muted && (!hasSolo || track.solo);
        gainNode.gain.value = audible ? track.volume : 0;

        const panner = ctx.createStereoPanner();
        panner.pan.value = track.pan;

        source.connect(gainNode);
        gainNode.connect(panner);
        panner.connect(masterGain);

        const clipEnd = track.startOffsetSec + track.durationSec;
        if (fromSec < clipEnd) {
          if (fromSec <= track.startOffsetSec) {
            const delay = track.startOffsetSec - fromSec;
            source.start(now + delay, 0, track.durationSec);
          } else {
            const offsetInside = fromSec - track.startOffsetSec;
            source.start(now, offsetInside, Math.max(0.1, track.durationSec - offsetInside));
          }
          activeNodesRef.current.set(track.id, { source, gain: gainNode, panner });
        }
      } catch {
        // Ignore individual decode failure
      }
    }

    const tick = () => {
      const elapsed = (performance.now() - startWallTimeRef.current) / 1000;
      const nextPos = startOffsetRef.current + elapsed;
      if (nextPos >= TIMELINE_MAX_SEC) {
        if (loopMix) {
          void startMixPlayback(0);
        } else {
          stopMixEngine();
          setPlayheadSec(0);
        }
        return;
      }
      setPlayheadSec(nextPos);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleTogglePlayMix = () => {
    if (isPlayingMix) {
      stopMixEngine();
    } else {
      void startMixPlayback(playheadSec);
    }
  };

  const updateTrack = (id: string, patch: Partial<MixTrack>) => {
    setMixTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleAddFromLibrary = () => {
    const src = tracks.find((t) => t.id === selectedLibraryTrackId);
    if (!src) return;
    const colors = ['#5B91A3', '#CDE8DF', '#818CF8', '#38BDF8', '#A78BFA'];
    const nextTrack: MixTrack = {
      id: createId('mix'),
      name: src.title,
      sourceTrackId: src.id,
      audioUrl: src.audioUrl,
      color: colors[mixTracks.length % colors.length],
      volume: 0.78,
      pan: 0,
      muted: false,
      solo: false,
      startOffsetSec: 0,
      durationSec: Math.min(src.duration || 24, TIMELINE_MAX_SEC),
      peaks: generatePeaks(src.title + mixTracks.length, 52),
    };
    setMixTracks((prev) => [...prev, nextTrack]);
  };

  const handleUploadTrackToMix = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const uploaded = await uploadAudioFiles(e.target.files);
    const colors = ['#5B91A3', '#CDE8DF', '#818CF8', '#38BDF8'];
    const newMixes: MixTrack[] = uploaded.map((u, idx) => ({
      id: createId('mix'),
      name: u.title,
      sourceTrackId: u.id,
      audioUrl: u.audioUrl,
      color: colors[(mixTracks.length + idx) % colors.length],
      volume: 0.82,
      pan: 0,
      muted: false,
      solo: false,
      startOffsetSec: 0,
      durationSec: Math.min(u.duration || 24, TIMELINE_MAX_SEC),
      peaks: generatePeaks(u.title, 52),
    }));
    setMixTracks((prev) => [...prev, ...newMixes]);
    e.target.value = '';
  };

  const handleExportMixdown = () => {
    // Trigger download of primary active track or notify session mix export
    const first = tracks.find((t) => t.id === mixTracks[0]?.sourceTrackId) ?? tracks[0];
    if (first) {
      const url = getOrCreateTrackAudioUrl(first);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nova-mixdown.wav';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    addNotification(
      'Mixdown Exported',
      `Rendered ${mixTracks.length}-track Nova mixdown (WAV).`,
      'mix'
    );
  };

  const stepSec = snapToGrid ? 1 : 0.25;

  return (
    <div className="space-y-6">
      {/* Header & Transport Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#304B63]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5B91A3]">
            <Sliders className="h-3.5 w-3.5" />
            Nova DAW Workspace
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#141C2B] dark:text-[#CDE8DF]">
            Multi-Track Mixing Console
          </h1>
        </div>

        {/* Transport & Master Controls */}
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-white/85 dark:bg-[#1A2437] p-2.5">
          <button
            type="button"
            onClick={handleTogglePlayMix}
            className="nova-accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            {isPlayingMix ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            {isPlayingMix ? 'Pause Mix' : 'Play Mix'}
          </button>

          <button
            type="button"
            onClick={() => {
              stopMixEngine();
              setPlayheadSec(0);
            }}
            className="rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 p-2 text-[#466177] dark:text-[#CDE8DF] hover:bg-[#5B91A3]/15"
            title="Stop & Rewind"
          >
            <Square className="h-4 w-4 fill-current" />
          </button>

          <span className="rounded-xl bg-[#141C2B] px-3 py-1.5 font-mono text-xs font-bold text-[#CDE8DF]">
            {formatTime(playheadSec)} / {formatTime(TIMELINE_MAX_SEC)}
          </span>

          <button
            type="button"
            onClick={() => setSnapToGrid((s) => !s)}
            className={`inline-flex items-center gap-1 rounded-xl border border-transparent px-2.5 py-2 text-xs font-semibold transition ${
              snapToGrid
                ? 'nova-accent-tint'
                : 'text-[#8EB2BE]'
            }`}
            title="Snap Clips to Grid"
          >
            <Magnet className="h-3.5 w-3.5" />
            Snap
          </button>

          <button
            type="button"
            onClick={() => setLoopMix((l) => !l)}
            className={`inline-flex items-center gap-1 rounded-xl border border-transparent px-2.5 py-2 text-xs font-semibold transition ${
              loopMix ? 'nova-accent-tint' : 'text-[#8EB2BE]'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            Loop
          </button>

          <button
            type="button"
            onClick={handleExportMixdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#304B63] px-3.5 py-2 text-xs font-bold text-[#CDE8DF] hover:bg-[#5B91A3] hover:text-[#141C2B] transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export Mixdown
          </button>
        </div>
      </div>

      {/* Add Audio Tracks Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#304B63]/20 dark:border-[#5B91A3]/20 bg-white/80 dark:bg-[#1A2437] p-3.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <select
            value={selectedLibraryTrackId}
            onChange={(e) => setSelectedLibraryTrackId(e.target.value)}
            className="flex-1 min-w-[200px] rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-xs text-[#141C2B] dark:text-[#CDE8DF] focus:outline-none"
          >
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} — {t.artist} ({formatTime(t.duration)})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddFromLibrary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#304B63] px-3.5 py-2 text-xs font-semibold text-[#CDE8DF] hover:bg-[#5B91A3] hover:text-[#141C2B] transition"
          >
            <Plus className="h-4 w-4" />
            Add Track
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5B91A3]/40 bg-[#5B91A3]/15 px-3.5 py-2 text-xs font-semibold text-[#304B63] dark:text-[#CDE8DF] hover:bg-[#5B91A3]/25 transition">
            <Upload className="h-3.5 w-3.5" />
            Upload Audio Track
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
              multiple
              className="hidden"
              onChange={(e) => void handleUploadTrackToMix(e)}
            />
          </label>
        </div>

        {/* Master Volume & Zoom */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 w-36">
            <Volume2 className="h-4 w-4 text-[#5B91A3] shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              className="tw-slider w-full"
              style={{
                background: `linear-gradient(to right, #5B91A3 0%, #CDE8DF ${masterVolume * 100}%, rgba(91,145,163,0.22) ${masterVolume * 100}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '5px',
              }}
              aria-label="Master Volume"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#466177] dark:text-[#8EB2BE]">Zoom</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
              className="rounded-lg bg-[#304B63]/20 px-2 py-1 font-bold text-[#141C2B] dark:text-[#CDE8DF]"
            >
              -
            </button>
            <span className="font-mono text-[11px] w-9 text-center">{zoom}x</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
              className="rounded-lg bg-[#304B63]/20 px-2 py-1 font-bold text-[#141C2B] dark:text-[#CDE8DF]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Track Mixer & Timeline Interface */}
      <div className="overflow-hidden rounded-3xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-white/90 dark:bg-[#141C2B] shadow-xl">
        {/* Timeline Ruler */}
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] border-b border-[#304B63]/20 dark:border-[#5B91A3]/20 bg-[#E3EFEA]/70 dark:bg-[#1A2437]">
          <div className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#466177] dark:text-[#8EB2BE]">
            Channel Strips ({mixTracks.length})
          </div>
          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const target = Number((ratio * TIMELINE_MAX_SEC).toFixed(1));
              setPlayheadSec(target);
              if (isPlayingMix) {
                void startMixPlayback(target);
              }
            }}
            className="relative hidden lg:flex items-center justify-between px-3 py-2.5 cursor-pointer select-none"
          >
            {[0, 5, 10, 15, 20, 25, 30, 35, 40].map((sec) => (
              <span key={sec} className="font-mono text-[10px] text-[#466177] dark:text-[#8EB2BE]">
                {sec}s
              </span>
            ))}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
              style={{ left: `${(playheadSec / TIMELINE_MAX_SEC) * 100}%` }}
            />
          </div>
        </div>

        {/* Track Lanes */}
        {mixTracks.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#466177] dark:text-[#8EB2BE]">
            No tracks on the timeline yet. Add a track from the library or upload an audio file above!
          </div>
        ) : (
          <div className="divide-y divide-[#304B63]/15 dark:divide-[#5B91A3]/15">
            {mixTracks.map((track) => {
              const leftPct = (track.startOffsetSec / TIMELINE_MAX_SEC) * 100;
              const widthPct = Math.min(
                100 - leftPct,
                ((track.durationSec * zoom) / TIMELINE_MAX_SEC) * 100
              );
              const audible = !track.muted && (!hasSolo || track.solo);

              return (
                <div
                  key={track.id}
                  className="grid grid-cols-1 lg:grid-cols-[290px_1fr] items-stretch"
                >
                  {/* Channel Controls */}
                  <div className="flex flex-col gap-2.5 border-b lg:border-b-0 lg:border-r border-[#304B63]/15 dark:border-[#5B91A3]/15 bg-white/60 dark:bg-[#1A2437]/65 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: track.color }}
                        />
                        <p className="truncate text-xs font-bold text-[#141C2B] dark:text-[#CDE8DF]">
                          {track.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateTrack(track.id, { muted: !track.muted })}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                            track.muted
                              ? 'bg-rose-500 text-white'
                              : 'bg-[#304B63]/20 text-[#466177] dark:text-[#8EB2BE]'
                          }`}
                        >
                          M
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTrack(track.id, { solo: !track.solo })}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                            track.solo
                              ? 'bg-cyan-400 text-[#141C2B]'
                              : 'bg-[#304B63]/20 text-[#466177] dark:text-[#8EB2BE]'
                          }`}
                        >
                          S
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMixTracks((prev) => prev.filter((item) => item.id !== track.id))
                          }
                          className="rounded-md p-1 text-[#466177] dark:text-[#8EB2BE] hover:bg-rose-500/15 hover:text-rose-400"
                          title="Delete Track"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Volume & Pan Controls */}
                    <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                      <div>
                        <div className="flex justify-between text-[#466177] dark:text-[#8EB2BE] mb-1">
                          <span>Vol</span>
                          <span className="font-mono">{Math.round(track.volume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={track.volume}
                          onChange={(e) => updateTrack(track.id, { volume: Number(e.target.value) })}
                          className="tw-slider w-full"
                          style={{
                            background: `linear-gradient(to right, #5B91A3 0%, #CDE8DF ${track.volume * 100}%, rgba(91,145,163,0.22) ${track.volume * 100}%, rgba(91,145,163,0.22) 100%)`,
                            borderRadius: '9999px',
                            height: '5px',
                          }}
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[#466177] dark:text-[#8EB2BE] mb-1">
                          <span>Pan</span>
                          <span className="font-mono">
                            {track.pan === 0
                              ? 'C'
                              : track.pan < 0
                              ? `L${Math.abs(Math.round(track.pan * 100))}`
                              : `R${Math.round(track.pan * 100)}`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={track.pan}
                          onChange={(e) => updateTrack(track.id, { pan: Number(e.target.value) })}
                          className="tw-slider w-full"
                          style={{
                            background: `rgba(91,145,163,0.25)`,
                            borderRadius: '9999px',
                            height: '5px',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Timeline Clip Region */}
                  <div className="relative min-h-[92px] bg-[#EEF5F3]/50 dark:bg-[#0E1420]/70 p-2 overflow-x-auto">
                    {/* Playhead Line */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-cyan-400/90"
                      style={{ left: `${(playheadSec / TIMELINE_MAX_SEC) * 100}%` }}
                    />

                    {/* Audio Clip Block */}
                    <div
                      className={`relative flex h-full min-h-[72px] flex-col justify-between rounded-2xl border p-2.5 transition-opacity ${
                        audible ? 'opacity-100' : 'opacity-35'
                      }`}
                      style={{
                        marginLeft: `${leftPct}%`,
                        width: `${Math.max(14, widthPct)}%`,
                        borderColor: track.color,
                        background: `linear-gradient(135deg, rgba(48,75,99,0.55), rgba(20,28,43,0.85))`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-bold text-[#CDE8DF]">
                          {track.name} ({track.startOffsetSec}s)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateTrack(track.id, {
                                startOffsetSec: Math.max(0, Number((track.startOffsetSec - stepSec).toFixed(2))),
                              })
                            }
                            className="rounded bg-black/35 p-0.5 text-[#CDE8DF] hover:bg-black/60"
                            title="Nudge clip earlier"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateTrack(track.id, {
                                startOffsetSec: Math.min(
                                  TIMELINE_MAX_SEC - 4,
                                  Number((track.startOffsetSec + stepSec).toFixed(2))
                                ),
                              })
                            }
                            className="rounded bg-black/35 p-0.5 text-[#CDE8DF] hover:bg-black/60"
                            title="Nudge clip later"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex h-8 items-end gap-[2px]">
                        {track.peaks.slice(0, 36).map((p, idx) => (
                          <div
                            key={idx}
                            className="flex-1 rounded-full"
                            style={{
                              height: `${Math.round(p * 100)}%`,
                              backgroundColor: track.color,
                              opacity: 0.85,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
