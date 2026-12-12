import { memo } from 'react';
import { Download, Heart, ListPlus, Pause, Play, Sliders, Sparkles } from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';
import { Track } from '../../types/music';
import { formatTime } from '../../utils/formatTime';

interface TrackRowProps {
  track: Track;
  index?: number;
  queue?: Track[];
  showStudioActions?: boolean;
  extraAction?: React.ReactNode;
}

export const TrackRow = memo(function TrackRow({ track, index, queue, showStudioActions = false, extraAction }: TrackRowProps) {
  const {
    currentTrack,
    isPlaying,
    favouriteIds,
    playTrack,
    togglePlayPause,
    toggleFavourite,
    setPlaylistPickerTrack,
    setDownloadModalTrack,
    sendTrackToStudio,
    sendTrackToMixing,
  } = useTuneWave();

  const isCurrent = currentTrack?.id === track.id;
  const isFav = favouriteIds.includes(track.id);

  const handlePlay = () => {
    if (isCurrent) {
      togglePlayPause();
    } else {
      playTrack(track, queue);
    }
  };

  return (
    <div
      className={`group flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 transition-all ${
        isCurrent
          ? 'nova-active-card nova-surface-elevated'
          : 'nova-interactive-card nova-surface hover:brightness-110'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {typeof index === 'number' && (
          <span className="hidden sm:inline-block w-5 text-center font-mono text-xs text-[#466177] dark:text-[#8EB2BE]">
            {index + 1}
          </span>
        )}

        <button
          type="button"
          onClick={handlePlay}
          className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${track.coverGradient} text-white shadow-sm transition hover:scale-105`}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          {track.artworkUrl && (
            <img
              src={track.artworkUrl}
              alt={`${track.title} cover`}
              className="h-full w-full object-cover"
            />
          )}
          <span
            className={`absolute inset-0 flex items-center justify-center transition ${
              track.artworkUrl
                ? isCurrent
                  ? 'bg-black/45 opacity-100'
                  : 'bg-black/45 opacity-0 group-hover:opacity-100'
                : 'opacity-100'
            }`}
          >
            {isCurrent && isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={handlePlay}
          className="min-w-0 flex-1 text-left focus:outline-none cursor-pointer"
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          <div className="flex items-center gap-2">
            <p
              className={`truncate text-sm font-semibold transition ${
                isCurrent ? 'nova-accent-text' : 'text-[#CDE8DF] group-hover:text-white'
              }`}
            >
              {track.title}
            </p>
            {track.isUploaded && (
              <span className="rounded-md bg-[#5B91A3]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#5B91A3]">
                UPLOADED
              </span>
            )}
          </div>
          <p className="truncate text-xs text-[#466177] dark:text-[#8EB2BE]">
            {track.artist} · {track.album}
          </p>
        </button>
      </div>

      <button
        type="button"
        onClick={handlePlay}
        className="hidden md:flex items-center gap-2 cursor-pointer focus:outline-none"
        aria-label={`Play ${track.title}`}
      >
        <span className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#8EB2BE]">
          {track.genre}
        </span>
        <span className="font-mono text-[11px] text-[#466177] dark:text-[#8EB2BE]">
          {track.bpm} BPM
        </span>
      </button>

      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {showStudioActions && (
          <>
            <button
              type="button"
              onClick={() => sendTrackToStudio(track)}
              title="Open in AI Studio"
              className="hidden sm:flex items-center gap-1 rounded-lg bg-[#5B91A3]/15 px-2 py-1.5 text-[11px] font-semibold text-[#304B63] dark:text-[#CDE8DF] hover:bg-[#5B91A3]/30 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Studio</span>
            </button>
            <button
              type="button"
              onClick={() => sendTrackToMixing(track)}
              title="Add to Multi-Track Mixer"
              className="hidden sm:flex items-center gap-1 rounded-lg bg-[#304B63]/20 px-2 py-1.5 text-[11px] font-semibold text-[#304B63] dark:text-[#CDE8DF] hover:bg-[#304B63]/35 transition"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Mix</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => toggleFavourite(track.id)}
          title={isFav ? 'Remove Favourite' : 'Add Favourite'}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            isFav
              ? 'text-rose-400 bg-rose-500/10'
              : 'text-[#466177] dark:text-[#8EB2BE] hover:bg-[#5B91A3]/15'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setPlaylistPickerTrack(track)}
          title="Add to Playlist"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#466177] dark:text-[#8EB2BE] hover:bg-[#5B91A3]/15 hover:text-[#141C2B] dark:hover:text-[#CDE8DF] transition"
        >
          <ListPlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setDownloadModalTrack(track)}
          title="Download Options"
          aria-label={`Download options for ${track.title}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#466177] dark:text-[#8EB2BE] hover:bg-[#5B91A3]/15 hover:text-[#141C2B] dark:hover:text-[#CDE8DF] transition"
        >
          <Download className="h-4 w-4" />
        </button>

        {extraAction}

        <span className="w-10 text-right font-mono text-xs text-[#466177] dark:text-[#8EB2BE]">
          {formatTime(track.duration)}
        </span>
      </div>
    </div>
  );
});
