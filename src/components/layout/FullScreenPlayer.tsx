import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileText,
  Heart,
  ListMusic,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePlaybackTime, useTuneWave } from '../../context/TuneWaveContext';
import { formatTime, generatePeaks } from '../../utils/formatTime';

export function FullScreenPlayer() {
  const { currentTime, duration } = usePlaybackTime();
  const {
    activeQueue,
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    favouriteIds,
    isFullscreenPlayerOpen,
    setIsFullscreenPlayerOpen,
    downloadModalTrack,
    setDownloadModalTrack,
    playTrack,
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavourite,
  } = useTuneWave();

  const [activePanel, setActivePanel] = useState<'none' | 'lyrics' | 'queue'>('none');

  useEffect(() => {
    if (!isFullscreenPlayerOpen) {
      setActivePanel('none');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (downloadModalTrack) return;
        if (activePanel !== 'none') {
          setActivePanel('none');
        } else {
          setIsFullscreenPlayerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreenPlayerOpen, downloadModalTrack, activePanel, setIsFullscreenPlayerOpen]);

  const leftWave = useMemo(
    () => generatePeaks(`${currentTrack?.id || 'tw'}-left`, 12),
    [currentTrack?.id]
  );
  const rightWave = useMemo(
    () => generatePeaks(`${currentTrack?.id || 'tw'}-right`, 12),
    [currentTrack?.id]
  );

  if (!isFullscreenPlayerOpen || !currentTrack) return null;

  const isFav = favouriteIds.includes(currentTrack.id);
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const progressPct = progressRatio * 100;
  const volPct = (isMuted ? 0 : volume) * 100;

  // SVG circular progress ring geometry
  const ringSize = 260;
  const strokeWidth = 6;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const lyricsLines = currentTrack.lyrics ?? [
    { time: 0, text: `Now playing "${currentTrack.title}" in Nova Studio` },
    { time: 6, text: `${currentTrack.artist} · ${currentTrack.album}` },
    { time: 13, text: 'No time-synced lyrics embedded for this audio track.' },
    { time: 20, text: 'Enjoy lossless-grade playback and live waveform visuals.' },
  ];

  const togglePanel = (panel: 'lyrics' | 'queue') => {
    setActivePanel((prev) => (prev === panel ? 'none' : panel));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nova Fullscreen Music Player"
      className="nova-app-shell fixed inset-0 z-[60] flex h-[100svh] w-screen flex-col justify-between overflow-hidden text-[#CDE8DF]"
    >
      {/* Subtle Nova Studio Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -left-24 -top-24 h-80 w-80 rounded-full blur-[120px] transition-colors duration-500"
          style={{ backgroundColor: 'var(--nova-bg-glow-bottom)' }}
        />
        <div
          className="absolute right-0 top-1/3 h-80 w-80 rounded-full blur-[130px] transition-colors duration-500"
          style={{ backgroundColor: 'var(--nova-bg-glow-top)' }}
        />
        <div
          className="absolute bottom-12 left-1/3 h-72 w-72 rounded-full blur-[130px] opacity-55 transition-colors duration-500"
          style={{ backgroundColor: 'var(--nova-bg-glow-center)' }}
        />
      </div>

      {/* Top Section: Nova Branding + Lyrics, Download, Close */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1440px] shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl p-[1px] transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, var(--nova-bg-mid), var(--nova-accent), var(--nova-accent-secondary))',
              boxShadow: '0 0 20px -5px var(--nova-accent-glow)',
            }}
          >
            <div
              className="flex h-full w-full items-center justify-center rounded-[11px]"
              style={{ backgroundColor: 'var(--nova-bg-base)' }}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 nova-accent-text"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12h2l2.5-6 3.5 12 3-9 2.5 5 2-2h4.5" />
              </svg>
            </div>
          </div>
          <div className="min-w-0">
            <p
              className="text-sm sm:text-base font-extrabold tracking-tight bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #CDE8DF 0%, var(--nova-accent-secondary) 60%, var(--nova-accent) 100%)',
              }}
            >
              Nova
            </p>
            <p className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8EB2BE]">
              Fullscreen Studio Player
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => togglePanel('lyrics')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold transition ${
              activePanel === 'lyrics'
                ? 'nova-accent-tint'
                : 'nova-surface-elevated border-white/15 text-[#8EB2BE] hover:text-[#CDE8DF]'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Lyrics</span>
          </button>

          <button
            type="button"
            onClick={() => setDownloadModalTrack(currentTrack)}
            className="nova-surface-elevated inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#CDE8DF] hover:bg-white/10 transition"
          >
            <Download className="h-4 w-4 nova-accent-icon" />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreenPlayerOpen(false)}
            title="Close Fullscreen (Esc)"
            aria-label="Close fullscreen player"
            className="nova-surface-elevated flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/15 text-[#CDE8DF] hover:border-white/35 hover:bg-white/10 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Center Stage: Title/Artist Above -> Circular Artwork + Ring + Waveforms -> Playback Controls Below */}
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center gap-3 sm:gap-5 px-4 py-1">
        {/* Song Title & Artist Clearly Above Artwork */}
        <div className="text-center max-w-xl px-2 space-y-1 shrink-0">
          <div className="nova-surface-elevated inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest nova-accent-text">
            <span>{currentTrack.genre}</span>
            <span>·</span>
            <span>{currentTrack.bpm} BPM</span>
          </div>
          <h1 className="truncate text-xl sm:text-3xl font-extrabold tracking-tight text-[#CDE8DF]">
            {currentTrack.title}
          </h1>
          <p className="truncate text-xs sm:text-sm font-medium text-[#8EB2BE]">
            {currentTrack.artist} · {currentTrack.album}
          </p>
        </div>

        {/* Central Visualizer Row: Left Waveform + Circular Cover with Progress Ring + Right Waveform */}
        <div className="flex w-full items-center justify-center gap-3 sm:gap-7 md:gap-10 shrink-0">
          {/* Left Animated Audio Waveform */}
          <div
            aria-hidden="true"
            className="flex h-20 sm:h-28 items-center justify-end gap-1 sm:gap-1.5 w-16 sm:w-32 md:w-44"
          >
            {leftWave.map((bar, idx) => {
              const hideOnXs = idx < 6 ? 'hidden sm:block' : 'block';
              const delay = ((idx % 5) * 0.12).toFixed(2);
              return (
                <span
                  key={`lw-${idx}`}
                  className={`${hideOnXs} w-1 sm:w-1.5 rounded-full nova-wave-bar transition-all duration-300`}
                  style={{
                    height: isPlaying ? `${Math.round(28 + bar * 70)}%` : '22%',
                    opacity: isPlaying ? 0.9 : 0.45,
                    animation: isPlaying
                      ? `tw-wave ${0.7 + (idx % 4) * 0.15}s ease-in-out ${delay}s infinite`
                      : 'none',
                  }}
                />
              );
            })}
          </div>

          {/* Centered Circular Album Artwork + Circular Playback Progress Ring */}
          <div className="relative flex h-[clamp(150px,30svh,250px)] w-[clamp(150px,30svh,250px)] shrink-0 items-center justify-center">
            {/* Ambient radial halo */}
            <div
              className={`absolute inset-2 rounded-full bg-gradient-to-br ${currentTrack.coverGradient} blur-2xl transition-opacity duration-500 ${
                isPlaying ? 'opacity-50' : 'opacity-25'
              }`}
            />

            {/* Circular Progress SVG Ring */}
            <svg
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              className="absolute inset-0 h-full w-full -rotate-90"
              style={{ filter: 'drop-shadow(0 0 12px var(--nova-accent-glow))' }}
            >
              <defs>
                <linearGradient id="tw-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--nova-accent)" />
                  <stop offset="100%" stopColor="var(--nova-accent-secondary)" />
                </linearGradient>
              </defs>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="rgba(91, 145, 163, 0.22)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="url(#tw-ring-grad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-150 ease-linear"
              />
            </svg>

            {/* Inner Circular Album Cover */}
            <div
              className={`relative flex h-[84%] w-[84%] items-center justify-center overflow-hidden rounded-full border border-[#CDE8DF]/25 bg-gradient-to-br ${currentTrack.coverGradient} shadow-2xl`}
            >
              {currentTrack.artworkUrl ? (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <div
                    className={`flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-[#CDE8DF]/35 bg-[#141C2B]/45 backdrop-blur-md ${
                      isPlaying ? 'animate-pulse' : ''
                    }`}
                  >
                    <Music2 className="h-6 w-6 sm:h-8 sm:w-8 text-[#CDE8DF]" />
                  </div>
                  <span className="rounded-full bg-[#141C2B]/55 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#CDE8DF]/90">
                    {currentTrack.musicalKey}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Animated Audio Waveform */}
          <div
            aria-hidden="true"
            className="flex h-20 sm:h-28 items-center justify-start gap-1 sm:gap-1.5 w-16 sm:w-32 md:w-44"
          >
            {rightWave.map((bar, idx) => {
              const hideOnXs = idx >= 6 ? 'hidden sm:block' : 'block';
              const delay = ((idx % 5) * 0.14).toFixed(2);
              return (
                <span
                  key={`rw-${idx}`}
                  className={`${hideOnXs} w-1 sm:w-1.5 rounded-full nova-wave-bar transition-all duration-300`}
                  style={{
                    height: isPlaying ? `${Math.round(28 + bar * 70)}%` : '22%',
                    opacity: isPlaying ? 0.9 : 0.45,
                    animation: isPlaying
                      ? `tw-wave ${0.68 + (idx % 4) * 0.16}s ease-in-out ${delay}s infinite`
                      : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Playback Controls Directly Below Central Artwork */}
        <div className="flex shrink-0 items-center justify-center gap-2.5 sm:gap-5 pt-1">
          <button
            type="button"
            onClick={toggleShuffle}
            title="Shuffle"
            aria-label="Shuffle"
            className={`flex h-10 w-10 items-center justify-center rounded-xl border border-transparent transition ${
              shuffle
                ? 'nova-accent-tint'
                : 'text-[#8EB2BE] hover:bg-white/10 hover:text-[#CDE8DF]'
            }`}
          >
            <Shuffle className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            onClick={playPrevious}
            title="Previous track"
            aria-label="Previous track"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#CDE8DF] hover:bg-[#304B63]/45 transition"
          >
            <SkipBack className="h-5 w-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="nova-accent-btn flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full hover:scale-105"
          >
            {isPlaying ? (
              <Pause className="h-6 w-6 fill-current" />
            ) : (
              <Play className="h-6 w-6 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={playNext}
            title="Next track"
            aria-label="Next track"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#CDE8DF] hover:bg-[#304B63]/45 transition"
          >
            <SkipForward className="h-5 w-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            title={`Repeat: ${repeatMode}`}
            aria-label="Cycle repeat mode"
            className={`flex h-10 w-10 items-center justify-center rounded-xl border border-transparent transition ${
              repeatMode !== 'off'
                ? 'nova-accent-tint'
                : 'text-[#8EB2BE] hover:bg-white/10 hover:text-[#CDE8DF]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <Repeat className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleFavourite(currentTrack.id)}
            title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
            aria-label="Toggle favourite"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
              isFav
                ? 'bg-rose-500/15 text-rose-400'
                : 'text-[#8EB2BE] hover:bg-white/10 hover:text-[#CDE8DF]'
            }`}
          >
            <Heart className={`h-4 w-4 sm:h-5 sm:w-5 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </main>

      {/* Bottom Control Bar: Time, Seek/Progress Bar, Duration, Volume, Queue */}
      <footer className="nova-chrome-bottom relative z-20 w-full shrink-0 border-t px-4 py-3 sm:px-8 sm:py-3.5">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-6">
          {/* Seek Bar + Current Time + Total Duration */}
          <div className="flex flex-1 items-center gap-3">
            <span className="w-10 text-right font-mono text-xs text-[#8EB2BE]">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => seek(Number(e.target.value))}
              className="tw-slider flex-1"
              style={{
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${progressPct}%, rgba(91,145,163,0.25) ${progressPct}%, rgba(91,145,163,0.25) 100%)`,
                borderRadius: '9999px',
                height: '6px',
              }}
              aria-label="Fullscreen seek bar"
            />
            <span className="w-10 font-mono text-xs text-[#8EB2BE]">
              {formatTime(duration)}
            </span>
          </div>

          {/* Volume Control + Queue Button */}
          <div className="flex items-center justify-between sm:justify-end gap-4">
            <div className="flex items-center gap-2 w-36 sm:w-40">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="text-[#8EB2BE] hover:text-[#CDE8DF] transition"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="tw-slider w-full"
                style={{
                  background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${volPct}%, rgba(91,145,163,0.25) ${volPct}%, rgba(91,145,163,0.25) 100%)`,
                  borderRadius: '9999px',
                  height: '5px',
                }}
                aria-label="Fullscreen volume"
              />
            </div>

            <button
              type="button"
              onClick={() => togglePanel('queue')}
              aria-label="Toggle playback queue"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                activePanel === 'queue'
                  ? 'nova-accent-tint'
                  : 'nova-surface-elevated border-white/15 text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
            >
              <ListMusic className="h-4 w-4" />
              <span>Queue</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Lyrics Overlay Panel (inside 100svh, no page scroll) */}
      {activePanel === 'lyrics' && (
        <div className="nova-surface-elevated absolute right-4 sm:right-8 top-16 sm:top-20 bottom-24 z-30 flex w-[calc(100%-2rem)] max-w-sm flex-col rounded-3xl border border-white/15 p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#5B91A3]/20 pb-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5B91A3]">
              Synchronized Lyrics
            </span>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              className="rounded-lg p-1 text-[#8EB2BE] hover:text-[#CDE8DF]"
              aria-label="Close lyrics panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 flex-1 space-y-3.5 overflow-y-auto pr-1">
            {lyricsLines.map((line, i) => {
              const nextTime = lyricsLines[i + 1]?.time ?? 99999;
              const active = currentTime >= line.time && currentTime < nextTime;
              return (
                <button
                  key={`${line.time}-${i}`}
                  type="button"
                  onClick={() => seek(line.time)}
                  className={`block w-full text-left text-sm sm:text-base font-bold transition-all ${
                    active
                      ? 'text-[#CDE8DF] drop-shadow-[0_0_12px_rgba(91,145,163,0.6)]'
                      : 'text-[#8EB2BE]/55 hover:text-[#CDE8DF]/85'
                  }`}
                >
                  {line.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Queue Overlay Panel (inside 100svh, no page scroll) */}
      {activePanel === 'queue' && (
        <div className="nova-surface-elevated absolute right-4 sm:right-8 top-16 sm:top-20 bottom-24 z-30 flex w-[calc(100%-2rem)] max-w-sm flex-col rounded-3xl border border-white/15 p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#5B91A3]/20 pb-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5B91A3]">
              Up Next Queue ({activeQueue.length})
            </span>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              className="rounded-lg p-1 text-[#8EB2BE] hover:text-[#CDE8DF]"
              aria-label="Close queue panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {activeQueue.map((track) => {
              const isCurrent = track.id === currentTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(track, activeQueue)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition ${
                    isCurrent
                      ? 'border border-[#5B91A3]/50 bg-[#304B63]/45'
                      : 'hover:bg-[#304B63]/25'
                  }`}
                >
                  <div
                    className={`h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${track.coverGradient}`}
                  >
                    {track.artworkUrl && (
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#CDE8DF]">{track.title}</p>
                    <p className="truncate text-[11px] text-[#8EB2BE]">{track.artist}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#8EB2BE]">
                    {formatTime(track.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
