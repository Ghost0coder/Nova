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
    activePage,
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

  const isCompact = activePage === 'studio' || activePage === 'mixing';
  const isFav = favouriteIds.includes(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <footer
      className={`nova-chrome-bottom fixed bottom-0 left-0 right-0 z-50 border-t ${
        isCompact ? 'compact-player' : ''
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1440px] flex-col transition-[padding,gap] duration-200 ${
          isCompact
            ? 'gap-1 px-3 py-1 sm:px-5 md:flex-row md:items-center md:gap-2.5 lg:gap-3.5 md:py-1'
            : 'gap-2 px-4 py-2.5 sm:px-6 md:grid md:grid-cols-[1fr_1.4fr_1fr] md:items-center md:gap-4'
        }`}
      >
        {/* Left: Current Track + Animated Waveform + Favourite */}
        <div
          className={`flex items-center justify-between min-w-0 ${
            isCompact ? 'gap-1.5 md:w-[205px] lg:w-[235px] md:shrink-0' : 'gap-3'
          }`}
        >
          <div className={`flex items-center min-w-0 ${isCompact ? 'gap-2' : 'gap-3'}`}>
            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Open Fullscreen Player"
              className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br ${currentTrack.coverGradient} shadow-md transition-[width,height,border-radius] duration-200 hover:scale-105 ${
                isCompact ? 'h-7 w-7 rounded-lg ring-1 ring-white/15' : 'h-11 w-11 rounded-xl'
              }`}
            >
              {currentTrack.artworkUrl ? (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : isPlaying ? (
                <div className={`flex items-end gap-[2px] ${isCompact ? 'h-3' : 'h-4'}`}>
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
              <div className="flex items-center gap-1.5">
                <p
                  className={`truncate font-bold text-[#CDE8DF] ${
                    isCompact ? 'text-[11px] leading-tight' : 'text-sm'
                  }`}
                >
                  {currentTrack.title}
                </p>
                {currentTrack.isUploaded && (
                  <span className="rounded-md bg-[#5B91A3]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#5B91A3]">
                    LOCAL
                  </span>
                )}
              </div>
              <p
                className={`truncate text-[#8EB2BE] ${
                  isCompact ? 'text-[10px] leading-tight' : 'text-xs'
                }`}
              >
                {currentTrack.artist} · {formatTime(duration || currentTrack.duration)}
              </p>
            </div>
          </div>

          <div className={`flex items-center shrink-0 ${isCompact ? 'gap-0.5' : 'gap-1'}`}>
            <button
              type="button"
              onClick={() => toggleFavourite(currentTrack.id)}
              title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
              className={`flex items-center justify-center rounded-lg transition ${
                isCompact ? 'h-6 w-6' : 'h-8 w-8'
              } ${
                isFav
                  ? 'text-rose-400 bg-rose-500/10'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Toggle favourite"
            >
              <Heart className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${isFav ? 'fill-current' : ''}`} />
            </button>

            {isCompact && (
              <button
                type="button"
                onClick={playPrevious}
                className="flex md:hidden h-6 w-6 items-center justify-center rounded text-[#CDE8DF]"
                aria-label="Previous"
              >
                <SkipBack className="h-3 w-3 fill-current" />
              </button>
            )}

            {/* Mobile compact/normal play button */}
            <button
              type="button"
              onClick={togglePlayPause}
              className={`nova-accent-btn flex md:hidden items-center justify-center rounded-full ${
                isCompact ? 'h-7 w-7' : 'h-9 w-9 order-last'
              }`}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className={`${isCompact ? 'h-3 w-3' : 'h-4 w-4'} fill-current`} />
              ) : (
                <Play className={`${isCompact ? 'h-3 w-3' : 'h-4 w-4'} fill-current ml-0.5`} />
              )}
            </button>

            {isCompact && (
              <button
                type="button"
                onClick={playNext}
                className="flex md:hidden h-6 w-6 items-center justify-center rounded text-[#CDE8DF]"
                aria-label="Next"
              >
                <SkipForward className="h-3 w-3 fill-current" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              className={`flex md:hidden items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition ${
                isCompact ? 'h-6 w-6' : 'h-8 w-8'
              }`}
              aria-label="Download options"
            >
              <Download className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              className={`flex md:hidden items-center justify-center rounded-lg text-[#8EB2BE] hover:text-[#CDE8DF] transition ${
                isCompact ? 'h-6 w-6' : 'h-8 w-8'
              }`}
              aria-label="Open fullscreen player"
            >
              <Maximize2 className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </button>
          </div>
        </div>

        {/* Center: Transport Controls + Seek Bar */}
        <div
          className={`flex w-full min-w-0 ${
            isCompact
              ? 'flex-row items-center gap-1.5 md:flex-1 md:gap-2.5 lg:gap-3.5'
              : 'flex-col items-center gap-1.5'
          }`}
        >
          {isCompact && (
            <button
              type="button"
              onClick={toggleShuffle}
              className={`flex md:hidden p-0.5 rounded shrink-0 ${shuffle ? 'nova-accent-text' : 'text-[#8EB2BE]'}`}
              aria-label="Shuffle"
            >
              <Shuffle className="h-3 w-3" />
            </button>
          )}

          <div
            className={`hidden md:flex items-center shrink-0 ${
              isCompact ? 'gap-1 lg:gap-1.5' : 'gap-4'
            }`}
          >
            <button
              type="button"
              onClick={toggleShuffle}
              title="Shuffle"
              className={`rounded-lg border border-transparent transition ${
                isCompact ? 'p-1' : 'p-1.5'
              } ${
                shuffle
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Shuffle"
            >
              <Shuffle className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </button>

            <button
              type="button"
              onClick={playPrevious}
              title="Previous track"
              className={`rounded-lg text-[#CDE8DF] hover:bg-[#304B63]/40 transition ${
                isCompact ? 'p-1' : 'p-1.5'
              }`}
              aria-label="Previous track"
            >
              <SkipBack className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill-current`} />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className={`nova-accent-btn flex items-center justify-center rounded-full hover:scale-105 transition-[width,height] duration-200 ${
                isCompact ? 'h-7 w-7' : 'h-10 w-10'
              }`}
              style={{
                boxShadow: isCompact
                  ? '0 0 12px var(--nova-accent-glow), 0 0 4px var(--nova-accent)'
                  : '0 0 24px var(--nova-accent-glow), 0 0 10px var(--nova-accent)',
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className={`${isCompact ? 'h-3 w-3' : 'h-4 w-4'} fill-current`} />
              ) : (
                <Play className={`${isCompact ? 'h-3 w-3' : 'h-4 w-4'} fill-current ml-0.5`} />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              title="Next track"
              className={`rounded-lg text-[#CDE8DF] hover:bg-[#304B63]/40 transition ${
                isCompact ? 'p-1' : 'p-1.5'
              }`}
              aria-label="Next track"
            >
              <SkipForward className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill-current`} />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={`Repeat: ${repeatMode}`}
              className={`relative rounded-lg border border-transparent transition ${
                isCompact ? 'p-1' : 'p-1.5'
              } ${
                repeatMode !== 'off'
                  ? 'nova-accent-tint'
                  : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
              }`}
              aria-label="Cycle repeat mode"
            >
              {repeatMode === 'one' ? (
                <Repeat1 className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              ) : (
                <Repeat className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              )}
            </button>
          </div>

          {/* Seek Bar + Timestamps */}
          <div
            className={`flex w-full min-w-0 items-center ${
              isCompact ? 'flex-1 gap-1.5 md:gap-2' : 'gap-2.5'
            }`}
          >
            <span
              className={`text-right font-mono text-[#8EB2BE] shrink-0 ${
                isCompact ? 'w-7 md:w-8 text-[10px]' : 'w-9 text-[11px]'
              }`}
            >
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
                height: isCompact ? '3.5px' : '5px',
              }}
              aria-label="Seek track position"
            />
            <span
              className={`font-mono text-[#8EB2BE] shrink-0 ${
                isCompact ? 'w-7 md:w-8 text-[10px]' : 'w-9 text-[11px]'
              }`}
            >
              {formatTime(duration)}
            </span>
          </div>

          {isCompact && (
            <div className="flex md:hidden items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={cycleRepeatMode}
                className={`p-0.5 rounded ${repeatMode !== 'off' ? 'nova-accent-text' : 'text-[#8EB2BE]'}`}
                aria-label="Repeat"
              >
                {repeatMode === 'one' ? <Repeat1 className="h-3 w-3" /> : <Repeat className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="p-0.5 text-[#8EB2BE]"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-3 w-3 text-rose-400" />
                ) : (
                  <Volume2 className="h-3 w-3" />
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
                  height: '3.5px',
                }}
                aria-label="Compact mobile volume"
              />
            </div>
          )}
        </div>

        {/* Right: Mobile extra controls (normal mode), Volume, Download & Fullscreen */}
        <div
          className={`${
            isCompact ? 'hidden md:flex' : 'flex'
          } items-center justify-between md:justify-end shrink-0 ${
            isCompact ? 'gap-2' : 'gap-2.5'
          }`}
        >
          {!isCompact && (
            <div className="flex md:hidden items-center gap-2">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`p-1 rounded ${shuffle ? 'nova-accent-text' : 'text-[#8EB2BE]'}`}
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
                className={`p-1 rounded ${repeatMode !== 'off' ? 'nova-accent-text' : 'text-[#8EB2BE]'}`}
                aria-label="Repeat"
              >
                {repeatMode === 'one' ? <Repeat1 className="h-3.5 w-3.5" /> : <Repeat className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}

          <div
            className={`flex items-center gap-1.5 ${
              isCompact ? 'md:w-20 lg:w-24' : 'w-32 sm:w-36'
            }`}
          >
            <button
              type="button"
              onClick={toggleMute}
              className="text-[#8EB2BE] hover:text-[#5B91A3] transition shrink-0"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-rose-400`} />
              ) : (
                <Volume2 className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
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
                height: isCompact ? '3.5px' : '5px',
              }}
              aria-label="Volume"
            />
          </div>

          <div className="hidden md:flex items-center gap-1 pl-1.5 border-l border-[#5B91A3]/20">
            <button
              type="button"
              onClick={() => setDownloadModalTrack(currentTrack)}
              title="Download Options"
              aria-label="Open download options modal"
              className={`flex items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition ${
                isCompact ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            >
              <Download className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(true)}
              title="Fullscreen Player"
              aria-label="Open fullscreen music player"
              className={`flex items-center justify-center rounded-lg text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition ${
                isCompact ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            >
              <Maximize2 className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
