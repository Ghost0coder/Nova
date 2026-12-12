import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Layers,
  Mic,
  MicOff,
  Music2,
  Pause,
  Play,
  Radio,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { UploadDropzone } from '../components/common/UploadDropzone';
import { useTuneWave } from '../context/TuneWaveContext';
import { triggerTrackFileDownload } from '../utils/downloadHelper';
import { formatTime, generatePeaks } from '../utils/formatTime';
import { getOrCreateTrackAudioUrl } from '../utils/synthAudio';

type StudioTab = 'vocal' | 'instrumental' | 'bgm' | 'karaoke';

interface StemLevels {
  vocals: number;
  instrumental: number;
  bass: number;
  drums: number;
}

const BGM_BEDS = [
  { id: 'ambient', name: 'Deep Navy Pad', mood: 'Calm / Podcast', bpm: 78 },
  { id: 'lofi', name: 'Warm Tape Vinyl', mood: 'Chill / Focus', bpm: 86 },
  { id: 'pulse', name: 'Cyan Horizon Pulse', mood: 'Tech / Intro', bpm: 112 },
  { id: 'cinematic', name: 'Orbital Strings', mood: 'Trailer / Story', bpm: 94 },
];

export function StudioPage() {
  const {
    tracks,
    studioSelectedTrackId,
    setStudioSelectedTrackId,
    addNotification,
    currentTrack,
    isPlaying: globalIsPlaying,
    playTrack,
    togglePlayPause,
    pausePlayback,
  } = useTuneWave();

  const [activeTab, setActiveTab] = useState<StudioTab>('vocal');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(100);
  const [stemsReady, setStemsReady] = useState(true);
  const [stems, setStems] = useState<StemLevels>({
    vocals: 85,
    instrumental: 75,
    bass: 70,
    drums: 80,
  });
  const [soloStem, setSoloStem] = useState<keyof StemLevels | null>(null);

  // BGM workspace state
  const [selectedBgm, setSelectedBgm] = useState(BGM_BEDS[0].id);
  const [bgmDucking, setBgmDucking] = useState(45);
  const [bgmFadeSec, setBgmFadeSec] = useState(3);
  const [bgmLoop, setBgmLoop] = useState(true);

  // Karaoke workspace state
  const [vocalSuppress, setVocalSuppress] = useState(true);
  const [pitchShift, setPitchShift] = useState(0);
  const [micMonitor, setMicMonitor] = useState(false);

  // Dedicated Studio Audio Preview with Web Audio EQ filter
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const studioAudioRef = useRef<HTMLAudioElement | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const separationTimerRef = useRef<number | null>(null);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === studioSelectedTrackId) ?? tracks[0],
    [tracks, studioSelectedTrackId]
  );

  const peaks = useMemo(
    () => generatePeaks(selectedTrack?.title || 'Nova', 60),
    [selectedTrack?.title]
  );

  // Cleanup studio preview audio on unmount or track change
  useEffect(() => {
    const audio = studioAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPreviewPlaying(false);
    setPreviewTime(0);
  }, [selectedTrack?.id]);

  // Stop Studio stem preview when global player starts so dual audio never clashes
  useEffect(() => {
    if (globalIsPlaying && studioAudioRef.current && !studioAudioRef.current.paused) {
      studioAudioRef.current.pause();
      setPreviewPlaying(false);
    }
  }, [globalIsPlaying]);

  useEffect(() => {
    return () => {
      if (separationTimerRef.current !== null) {
        window.clearInterval(separationTimerRef.current);
        separationTimerRef.current = null;
      }
      if (studioAudioRef.current) {
        studioAudioRef.current.pause();
        studioAudioRef.current.removeAttribute('src');
        studioAudioRef.current.load();
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  // Update live filter curve based on tab & stem controls
  useEffect(() => {
    const filter = filterNodeRef.current;
    if (!filter) return;

    if (activeTab === 'karaoke' && vocalSuppress) {
      filter.type = 'notch';
      filter.frequency.value = 1200;
      filter.Q.value = 1.4;
    } else if (activeTab === 'vocal' && (soloStem === 'vocals' || stems.instrumental < 20)) {
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.9;
    } else if (activeTab === 'instrumental' || stems.vocals < 20) {
      filter.type = 'lowshelf';
      filter.frequency.value = 420;
      filter.gain.value = 4;
    } else {
      filter.type = 'allpass';
    }
  }, [activeTab, vocalSuppress, soloStem, stems]);

  const toggleStudioPreview = async () => {
    if (!selectedTrack) return;
    if (!studioAudioRef.current) {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.addEventListener('timeupdate', () => setPreviewTime(audio.currentTime));
      audio.addEventListener('ended', () => {
        setPreviewPlaying(false);
        setPreviewTime(0);
      });
      studioAudioRef.current = audio;
    }

    const audio = studioAudioRef.current;
    const url = getOrCreateTrackAudioUrl(selectedTrack);
    if (audio.src !== url) {
      audio.src = url;
    }

    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(audio);
      const filter = ctx.createBiquadFilter();
      filter.type = 'allpass';
      source.connect(filter);
      filter.connect(ctx.destination);
      audioCtxRef.current = ctx;
      filterNodeRef.current = filter;
    }

    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    if (previewPlaying) {
      audio.pause();
      setPreviewPlaying(false);
    } else {
      pausePlayback();
      await audio.play();
      setPreviewPlaying(true);
    }
  };

  const runAiSeparation = () => {
    if (separationTimerRef.current !== null) {
      window.clearInterval(separationTimerRef.current);
      separationTimerRef.current = null;
    }
    setAnalyzing(true);
    setStemsReady(false);
    setAnalysisProgress(8);

    separationTimerRef.current = window.setInterval(() => {
      setAnalysisProgress((prev) => {
        if (prev >= 100) {
          if (separationTimerRef.current !== null) {
            window.clearInterval(separationTimerRef.current);
            separationTimerRef.current = null;
          }
          setAnalyzing(false);
          setStemsReady(true);
          addNotification(
            'AI Separation Complete',
            `Extracted 4 stems (Vocals, Instrumental, Bass, Drums) for ${selectedTrack.title}.`,
            'studio'
          );
          return 100;
        }
        return Math.min(100, prev + 18);
      });
    }, 220);
  };

  const lyricsLines = selectedTrack?.lyrics ?? [
    { time: 0, text: `Instrumental studio stem loaded — ${selectedTrack?.title}` },
    { time: 7, text: 'Sync vocal reduction active in Nova Karaoke Engine' },
    { time: 15, text: 'Upload any vocal track to inspect custom sections' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Track Picker */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="nova-accent-tint border inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Nova AI Studio
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#CDE8DF]">
            Stem Separation &amp; Vocal Workspaces
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedTrack?.id || ''}
            onChange={(e) => setStudioSelectedTrackId(e.target.value)}
            className="nova-surface rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#CDE8DF] focus:outline-none"
          >
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} — {t.artist} {t.isUploaded ? '(Uploaded)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void toggleStudioPreview()}
            className="nova-accent-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
          >
            {previewPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            {previewPlaying ? 'Pause Stem Preview' : 'Preview in Studio'}
          </button>
        </div>
      </div>

      {/* Audio Upload Interface */}
      <UploadDropzone
        compact
        title="Upload Track for AI Vocal / Instrumental Separation"
        subtitle="Drop any MP3, WAV, FLAC, or M4A file here to load it straight into Studio."
        onUploaded={(added) => {
          if (added[0]) {
            setStudioSelectedTrackId(added[0].id);
            runAiSeparation();
          }
        }}
      />

      {/* Workspace Mode Switcher */}
      <div className="nova-surface grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border border-white/15 p-1.5">
        {(
          [
            { id: 'vocal', label: 'AI Vocal Separator', icon: Wand2 },
            { id: 'instrumental', label: 'Instrumental Separator', icon: Layers },
            { id: 'bgm', label: 'BGM Workspace', icon: Radio },
            { id: 'karaoke', label: 'Karaoke Workspace', icon: Mic },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                active
                  ? 'nova-accent-pill'
                  : 'text-[#8EB2BE] hover:bg-[#304B63]/25'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Track Waveform Banner */}
      {selectedTrack && (
        <div
          className="nova-surface rounded-3xl border p-5 text-[#CDE8DF]"
          style={{
            borderColor: 'color-mix(in srgb, var(--nova-accent) 32%, transparent)',
            background:
              'linear-gradient(125deg, var(--nova-bg-mid), color-mix(in srgb, var(--nova-accent) 16%, var(--nova-bg-base)))',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <button
              type="button"
              onClick={() =>
                currentTrack?.id === selectedTrack.id
                  ? togglePlayPause()
                  : playTrack(selectedTrack)
              }
              title="Play this track in the global player"
              className="group flex items-center gap-3 text-left focus:outline-none"
            >
              <div
                className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${selectedTrack.coverGradient}`}
              >
                {selectedTrack.artworkUrl && (
                  <img
                    src={selectedTrack.artworkUrl}
                    alt={selectedTrack.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition text-white">
                  {currentTrack?.id === selectedTrack.id && globalIsPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </span>
              </div>
              <div>
                <p className="text-sm font-bold group-hover:text-white transition">
                  {selectedTrack.title}
                </p>
                <p className="text-xs text-[#8EB2BE]">
                  {selectedTrack.artist} · {selectedTrack.bpm} BPM · Key {selectedTrack.musicalKey} ·{' '}
                  {formatTime(previewTime)} / {formatTime(selectedTrack.duration)}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={runAiSeparation}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-xl border border-[#CDE8DF]/30 bg-white/10 px-3.5 py-2 text-xs font-semibold hover:bg-white/20 disabled:opacity-50 transition"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {analyzing ? `Separating (${analysisProgress}%)` : 'Re-Run AI Stem Separation'}
            </button>
          </div>

          <div className="flex h-16 items-end gap-[3px]">
            {peaks.map((peak, i) => {
              const pct = selectedTrack.duration > 0 ? previewTime / selectedTrack.duration : 0;
              const played = i / peaks.length <= pct;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all ${
                    played
                      ? 'nova-wave-bar'
                      : 'bg-[#5B91A3]/30'
                  }`}
                  style={{ height: `${Math.round(peak * 100)}%` }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1: AI Vocal Separator */}
      {activeTab === 'vocal' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="nova-surface rounded-3xl border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#CDE8DF]">
                4-Stem AI Isolation Mixer
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
                {stemsReady ? 'Stems Isolated' : 'Analyzing...'}
              </span>
            </div>

            {(
              [
                { key: 'vocals', label: 'Lead & Backing Vocals', color: 'from-cyan-400 to-blue-500' },
                { key: 'instrumental', label: 'Harmonic Instrumental', color: 'from-[#5B91A3] to-[#CDE8DF]' },
                { key: 'bass', label: 'Sub & Synth Bass', color: 'from-indigo-400 to-purple-500' },
                { key: 'drums', label: 'Percussion & Transients', color: 'from-sky-400 to-teal-400' },
              ] as const
            ).map(({ key, label, color }) => {
              const isSolo = soloStem === key;
              return (
                <div
                  key={key}
                  className="rounded-2xl border border-white/10 bg-black/25 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#CDE8DF]">
                      {label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSoloStem(isSolo ? null : key)}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          isSolo
                            ? 'bg-cyan-400 text-[#141C2B]'
                            : 'bg-[#304B63]/20 text-[#466177] dark:text-[#8EB2BE]'
                        }`}
                      >
                        SOLO
                      </button>
                      <span className="font-mono text-xs text-[#5B91A3]">{stems[key]}%</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={stems[key]}
                    onChange={(e) =>
                      setStems((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="tw-slider w-full"
                    style={{
                      background: `linear-gradient(to right, #5B91A3 0%, #CDE8DF ${stems[key]}%, rgba(91,145,163,0.22) ${stems[key]}%, rgba(91,145,163,0.22) 100%)`,
                      borderRadius: '9999px',
                      height: '5px',
                    }}
                  />
                  <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${color} opacity-60`} />
                </div>
              );
            })}
          </div>

          <div className="nova-surface rounded-3xl border border-white/15 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#CDE8DF]">
                Export Isolated Stems
              </h2>
              <p className="text-xs text-[#8EB2BE]">
                Download clean vocal acapellas or custom stem balances directly from your browser session.
              </p>

              <div className="space-y-2.5 pt-2">
                {[
                  { label: 'Vocals Only (Acapella)', suffix: 'vocals-stem' },
                  { label: 'Instrumental (No Vocals)', suffix: 'instrumental-stem' },
                  { label: 'Drums & Bass Groove', suffix: 'rhythm-stem' },
                ].map((item) => (
                  <div
                    key={item.suffix}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/25 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Music2 className="h-4 w-4 nova-accent-icon" />
                      <span className="text-xs font-semibold text-[#CDE8DF]">
                        {item.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectedTrack && triggerTrackFileDownload(selectedTrack, item.suffix)}
                      className="nova-accent-tint border inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export WAV
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="nova-accent-tint rounded-2xl border p-3.5 text-xs">
              Tip: Toggle <strong>SOLO</strong> on Vocals or Instrumental while playing Studio Preview to hear the live Web Audio spectral filter.
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Instrumental Separator */}
      {activeTab === 'instrumental' && (
        <div className="nova-surface rounded-3xl border border-white/15 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#CDE8DF]">
                Instrumental Separator &amp; Backing Builder
              </h2>
              <p className="text-xs text-[#8EB2BE]">
                Suppress lead vocal frequencies and boost stereo instrument beds for clean backing tracks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectedTrack && triggerTrackFileDownload(selectedTrack, 'instrumental-master')}
              className="nova-accent-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Download className="h-4 w-4" />
              Download Instrumental
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Melodic Synths & Keys', value: stems.instrumental, key: 'instrumental' as const },
              { label: 'Low-End Bassline', value: stems.bass, key: 'bass' as const },
              { label: 'Drum Kit & Percussion', value: stems.drums, key: 'drums' as const },
            ].map((band) => (
              <div
                key={band.key}
                className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#CDE8DF]">
                    {band.label}
                  </span>
                  <span className="font-mono text-xs nova-accent-text">{band.value}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={band.value}
                  onChange={(e) =>
                    setStems((prev) => ({ ...prev, [band.key]: Number(e.target.value) }))
                  }
                  className="tw-slider w-full"
                  style={{
                    background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${band.value}%, rgba(91,145,163,0.22) ${band.value}%, rgba(91,145,163,0.22) 100%)`,
                    borderRadius: '9999px',
                    height: '5px',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BGM Workspace */}
      {activeTab === 'bgm' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="nova-surface rounded-3xl border border-white/15 p-5 space-y-3">
            <h2 className="text-base font-bold text-[#CDE8DF]">
              Select Background Music Bed
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {BGM_BEDS.map((bed) => {
                const active = selectedBgm === bed.id;
                return (
                  <button
                    key={bed.id}
                    type="button"
                    onClick={() => setSelectedBgm(bed.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'nova-active-card nova-accent-tint'
                        : 'nova-interactive-card bg-black/25'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#CDE8DF]">{bed.name}</p>
                    <p className="mt-1 text-xs text-[#8EB2BE]">
                      {bed.mood} · {bed.bpm} BPM
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="nova-surface rounded-3xl border border-white/15 p-5 space-y-4">
            <h2 className="text-base font-bold text-[#CDE8DF]">
              BGM Ducking &amp; Transition Controls
            </h2>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-[#CDE8DF]">
                    Auto-Duck Under Voice
                  </span>
                  <span className="font-mono nova-accent-text">-{bgmDucking}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={bgmDucking}
                  onChange={(e) => setBgmDucking(Number(e.target.value))}
                  className="tw-slider w-full"
                  style={{
                    background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${bgmDucking}%, rgba(91,145,163,0.22) ${bgmDucking}%, rgba(91,145,163,0.22) 100%)`,
                    borderRadius: '9999px',
                    height: '5px',
                  }}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-[#CDE8DF]">
                    Fade In / Fade Out
                  </span>
                  <span className="font-mono nova-accent-text">{bgmFadeSec}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={bgmFadeSec}
                  onChange={(e) => setBgmFadeSec(Number(e.target.value))}
                  className="tw-slider w-full"
                  style={{
                    background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${bgmFadeSec * 10}%, rgba(91,145,163,0.22) ${bgmFadeSec * 10}%, rgba(91,145,163,0.22) 100%)`,
                    borderRadius: '9999px',
                    height: '5px',
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#CDE8DF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bgmLoop}
                    onChange={(e) => setBgmLoop(e.target.checked)}
                    className="rounded border-[#5B91A3]"
                  />
                  Seamless BGM Loop
                </label>
                <button
                  type="button"
                  onClick={() => selectedTrack && triggerTrackFileDownload(selectedTrack, 'bgm-mix')}
                  className="nova-accent-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export BGM Bed
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Karaoke Workspace */}
      {activeTab === 'karaoke' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div
            className="nova-surface rounded-3xl border p-6 text-[#CDE8DF] space-y-4"
            style={{
              borderColor: 'color-mix(in srgb, var(--nova-accent) 32%, transparent)',
              background:
                'linear-gradient(135deg, var(--nova-bg-mid), color-mix(in srgb, var(--nova-accent) 16%, var(--nova-bg-base)))',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest nova-accent-text">
                Karaoke Lyric Teleprompter
              </span>
              <span className="font-mono text-xs text-[#8EB2BE]">{formatTime(previewTime)}</span>
            </div>

            <div className="space-y-3 py-4">
              {lyricsLines.map((line, i) => {
                const nextTime = lyricsLines[i + 1]?.time ?? 9999;
                const active = previewTime >= line.time && previewTime < nextTime;
                return (
                  <p
                    key={line.time}
                    className={`text-lg sm:text-xl font-bold transition-all ${
                      active
                        ? 'text-[#CDE8DF] scale-[1.01] drop-shadow-[0_0_12px_var(--nova-accent-glow)]'
                        : 'text-[#8EB2BE]/45'
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })}
            </div>
          </div>

          <div className="nova-surface rounded-3xl border border-white/15 p-5 space-y-4">
            <h2 className="text-base font-bold text-[#CDE8DF]">
              Karaoke Controls
            </h2>

            <button
              type="button"
              onClick={() => setVocalSuppress((p) => !p)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold transition ${
                vocalSuppress
                  ? 'border-[#5B91A3] bg-[#5B91A3]/20 text-[#141C2B] dark:text-[#CDE8DF]'
                  : 'border-[#304B63]/20 text-[#466177] dark:text-[#8EB2BE]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#5B91A3]" />
                Vocal Suppression Filter
              </span>
              <span>{vocalSuppress ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMicMonitor((p) => !p)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold transition ${
                micMonitor
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                  : 'border-[#304B63]/20 text-[#466177] dark:text-[#8EB2BE]'
              }`}
            >
              <span className="flex items-center gap-2">
                {micMonitor ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                Studio Mic Monitor
              </span>
              <span>{micMonitor ? 'ACTIVE' : 'MUTED'}</span>
            </button>

            <div className="rounded-2xl border border-[#304B63]/15 dark:border-[#5B91A3]/15 p-3.5 space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#141C2B] dark:text-[#CDE8DF]">Key Transpose</span>
                <span className="font-mono text-[#5B91A3]">
                  {pitchShift > 0 ? `+${pitchShift}` : pitchShift} st
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPitchShift((p) => Math.max(-6, p - 1))}
                  className="flex-1 rounded-xl bg-[#304B63]/20 py-1.5 text-xs font-bold text-[#141C2B] dark:text-[#CDE8DF]"
                >
                  -1 Semi
                </button>
                <button
                  type="button"
                  onClick={() => setPitchShift(0)}
                  className="rounded-xl bg-[#5B91A3]/20 px-3 py-1.5 text-xs font-bold text-[#5B91A3]"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setPitchShift((p) => Math.min(6, p + 1))}
                  className="flex-1 rounded-xl bg-[#304B63]/20 py-1.5 text-xs font-bold text-[#141C2B] dark:text-[#CDE8DF]"
                >
                  +1 Semi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
