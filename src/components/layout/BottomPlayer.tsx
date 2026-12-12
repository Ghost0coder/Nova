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
import { usePlaybackTime, useTuneWave } from '../../context/TuneWaveContext';
import { formatTime } from '../../utils/formatTime';

export function BottomPlayer() {
  const { currentTime, duration } = usePlaybackTime();
  const {
    currentTrack,
    isPlaying,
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
    <footer className="nova-chrome-bottom nova-bottom-player fixed bottom-0 left-0 right-0 z-50 border-t">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-3 py-1.5 sm:px-5 md:flex-row md:items-center md:gap-3 lg:gap-4 md:py-1.5">
        {/* Left: Album Artwork, Song Title, Artist Name & Like */}
        <div className="flex items-center justify-between gap-2 min-w-0 md:w-[195px] lg:w-[245px] md:shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Open Fullscreen Player"
              className={`relative flex h-8 w-8 md:h-9 md:w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br ${currentTrack.coverGradient} shadow-md ring-1 ring-white/15 transition hover:scale-105`}
            >
              {currentTrack.artworkUrl ? (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : isPlaying ? (
                <div className="flex items-end gap-[2px] h-3">
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-1" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-2" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-3" />
                  <span className="w-[3px] h-full rounded-full nova-wave-bar animate-tw-wave-4" />
                </div>
              ) : (
                <div className="h-2.5 w-2.5 rounded-full bg-[#CDE8DF]/80" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs sm:text-[13px] font-bold leading-tight text-[#CDE8DF]">
                  {currentTrack.title}
                </p>
                {currentTrack.isUploaded && (
                  <span className="rounded bg-[#5B91A3]/20 px-1 py-0.5 text-[9px] font-semibold text-[#5B91A3]">
                    LOCAL
                  </span>
                )}
              </div>
              <p className="truncate text-[10px] sm:text-[11px] leading-tight text-[#8EB2BE]">
                {currentTrack.artist}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavourite(currentTrack.id)}
              title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                isFav
                  ? 'text-rose-400 bg-rose-500/10'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Toggle favourite"
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={playPrevious}
              className="flex md:hidden h-6 w-6 items-center justify-center rounded text-[#CDE8DF]"
              aria-label="Previous"
            >
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="nova-accent-btn flex md:hidden h-7 w-7 items-center justify-center rounded-full"
              style={{
                boxShadow: '0 0 14px var(--nova-accent-glow), 0 0 5px var(--nova-accent)',
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              className="flex md:hidden h-6 w-6 items-center justify-center rounded text-[#CDE8DF]"
              aria-label="Next"
            >
              <SkipForward className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              className="flex md:hidden h-7 w-7 items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition"
              aria-label="Download options"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              className="flex md:hidden h-7 w-7 items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition"
              aria-label="Open fullscreen player"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Shuffle, Previous, Play/Pause, Next, Repeat & Progress Bar */}
        <div className="flex w-full min-w-0 flex-row items-center gap-1.5 md:flex-1 md:gap-2 lg:gap-3">
          <button
            type="button"
            onClick={toggleShuffle}
            className={`flex md:hidden p-0.5 rounded shrink-0 ${
              shuffle ? 'nova-accent-text' : 'text-[#8EB2BE]'
            }`}
            aria-label="Shuffle"
          >
            <Shuffle className="h-3 w-3" />
          </button>

          <div className="hidden md:flex items-center gap-1 lg:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleShuffle}
              title="Shuffle"
              className={`rounded-lg border border-transparent p-1 transition ${
                shuffle
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Shuffle"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={playPrevious}
              title="Previous track"
              className="rounded-lg p-1 text-[#CDE8DF] hover:bg-[#304B63]/40 transition"
              aria-label="Previous track"
            >
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="nova-accent-btn flex h-8 w-8 items-center justify-center rounded-full hover:scale-105 transition"
              style={{
                boxShadow: '0 0 18px var(--nova-accent-glow), 0 0 7px var(--nova-accent)',
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              title="Next track"
              className="rounded-lg p-1 text-[#CDE8DF] hover:bg-[#304B63]/40 transition"
              aria-label="Next track"
            >
              <SkipForward className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={`Repeat: ${repeatMode}`}
              className={`relative rounded-lg border border-transparent p-1 transition ${
                repeatMode !== 'off'
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Cycle repeat mode"
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-3.5 w-3.5" />
              ) : (
                <Repeat className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Seek Bar + Timestamps */}
          <div className="flex flex-1 min-w-0 items-center gap-1.5 md:gap-2">
            <span className="w-7 md:w-8 text-right font-mono text-[10px] text-[#8EB2BE] shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => seek(Number(e.target.value))}
              className="tw-slider flex-1 min-w-0"
              style={{
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${progressPct}%, rgba(91,145,163,0.22) ${progressPct}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '4px',
              }}
              aria-label="Seek track position"
            />
            <span className="w-7 md:w-8 font-mono text-[10px] text-[#8EB2BE] shrink-0">
              {formatTime(duration)}
            </span>
          </div>

          {/* Mobile inline Repeat + Volume */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={cycleRepeatMode}
              className={`p-0.5 rounded ${
                repeatMode !== 'off' ? 'nova-accent-text' : 'text-[#8EB2BE]'
              }`}
              aria-label="Repeat"
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-3 w-3" />
              ) : (
                <Repeat className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="p-0.5 text-[#8EB2BE]"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="tw-slider w-11"
              style={{
                background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${volPct}%, rgba(91,145,163,0.22) ${volPct}%, rgba(91,145,163,0.22) 100%)`,
                borderRadius: '9999px',
                height: '4px',
              }}
              aria-label="Mobile volume"
            />
          </div>
        </div>

        {/* Right: Volume Control, Download & Fullscreen Buttons */}
        <div className="hidden md:flex items-center justify-end gap-2 shrink-0">
          <div className="flex items-center gap-1.5 md:w-20 lg:w-28">
            <button
              type="button"
              onClick={toggleMute}
              className="text-[#8EB2BE] hover:text-[#5B91A3] transition shrink-0"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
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
                height: '4px',
              }}
              aria-label="Volume"
            />
          </div>

          <div className="flex items-center gap-1 pl-1.5 border-l border-[#5B91A3]/20">
            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              aria-label="Open download options modal"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              aria-label="Open fullscreen music player"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
