import {
  Download,
  Heart,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';
import { formatTime } from '../../utils/formatTime';

export function BottomPlayer() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    favouriteIds,
    setIsFullscreenPlayerOpen,
    setDownloadModalTrack,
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

  if (!currentTrack) return null;

  const isFav = favouriteIds.includes(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#080E1A]/95 backdrop-blur-2xl shadow-[0_-8px_32px_rgba(6,10,20,0.65)]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-2.5 sm:px-6 md:grid md:grid-cols-[1fr_1.4fr_1fr] md:items-center md:gap-4">
        {/* Left: Current Track + Animated Waveform + Favourite */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Open Fullscreen Player"
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${currentTrack.coverGradient} shadow-md transition hover:scale-105`}
            >
              {currentTrack.artworkUrl ? (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : isPlaying ? (
                <div className="flex items-end gap-[2px] h-4">
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-1" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-2" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-3" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-4" />
                </div>
              ) : (
                <div className="h-3 w-3 rounded-full bg-[#CDE8DF]/80" />
              )}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold text-[#CDE8DF]">
                  {currentTrack.title}
                </p>
                {currentTrack.isUploaded && (
                  <span className="rounded-md bg-[#5B91A3]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#5B91A3]">
                    LOCAL
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[#8EB2BE]">
                {currentTrack.artist} · {formatTime(duration || currentTrack.duration)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleFavourite(currentTrack.id)}
              title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                isFav
                  ? 'text-rose-400 bg-rose-500/10'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Toggle favourite"
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition"
              aria-label="Download options"
            >
              <Download className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition"
              aria-label="Open fullscreen player"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            {/* Mobile compact play button */}
            <button
              type="button"
              onClick={togglePlayPause}
              className="nova-accent-btn flex md:hidden h-9 w-9 items-center justify-center rounded-full"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
            </button>
          </div>
        </div>

        {/* Center: Transport Controls + Seek Bar */}
        <div className="flex flex-col items-center gap-1.5 w-full">
          <div className="hidden md:flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              title="Shuffle"
              className={`rounded-lg p-1.5 border border-transparent transition ${
                shuffle
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Shuffle"
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={playPrevious}
              title="Previous track"
              className="rounded-lg p-1.5 text-[#CDE8DF] hover:bg-[#304B63]/40 transition"
              aria-label="Previous track"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="nova-accent-btn flex h-10 w-10 items-center justify-center rounded-full hover:scale-105"
              style={{
                boxShadow: '0 0 24px var(--nova-accent-glow), 0 0 10px var(--nova-accent)',
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              title="Next track"
              className="rounded-lg p-1.5 text-[#CDE8DF] hover:bg-[#304B63]/40 transition"
              aria-label="Next track"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={`Repeat: ${repeatMode}`}
              className={`relative rounded-lg p-1.5 border border-transparent transition ${
                repeatMode !== 'off'
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Cycle repeat mode"
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Seek Bar + Timestamps */}
          <div className="flex w-full items-center gap-2.5">
            <span className="w-9 text-right font-mono text-[11px] text-[#8EB2BE]">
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
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${progressPct}%, rgba(91,145,163,0.22) ${progressPct}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '5px',
              }}
              aria-label="Seek track position"
            />
            <span className="w-9 font-mono text-[11px] text-[#8EB2BE]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Mobile extra controls, Volume, Download & Fullscreen */}
        <div className="flex items-center justify-between md:justify-end gap-2.5">
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`p-1 rounded ${shuffle ? 'text-[#5B91A3]' : 'text-[#8EB2BE]'}`}
              aria-label="Shuffle"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={playPrevious}
              className="p-1 text-[#CDE8DF]"
              aria-label="Previous"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={playNext}
              className="p-1 text-[#CDE8DF]"
              aria-label="Next"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={cycleRepeatMode}
              className={`p-1 rounded ${repeatMode !== 'off' ? 'text-[#5B91A3]' : 'text-[#8EB2BE]'}`}
              aria-label="Repeat"
            >
              {repeatMode === 'one' ? <Repeat1 className="h-3.5 w-3.5" /> : <Repeat className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2 w-32 sm:w-36">
            <button
              type="button"
              onClick={toggleMute}
              className="text-[#8EB2BE] hover:text-[#5B91A3] transition"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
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
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${volPct}%, rgba(91,145,163,0.22) ${volPct}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '5px',
              }}
              aria-label="Volume"
            />
          </div>

          <div className="hidden md:flex items-center gap-1.5 pl-1 border-l border-[#5B91A3]/20">
            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              aria-label="Open download options modal"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition"
            >
              <Download className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              aria-label="Open fullscreen music player"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
