import {
  ArrowRight,
  Disc3,
  Download,
  Flame,
  Heart,
  History,
  ListMusic,
  Music,
  Pause,
  Play,
  Upload,
} from 'lucide-react';
import heroHeadphonesImg from '../assets/hero-headphones.jpg';
import { TrackRow } from '../components/common/TrackRow';
import { useTuneWave } from '../context/TuneWaveContext';
import { MOOD_THEMES } from '../data/moodThemes';
import { formatTime } from '../utils/formatTime';

export function HomePage() {
  const {
    tracks,
    moodTracks,
    albums,
    playlists,
    favouriteIds,
    recentlyPlayedIds,
    profile,
    selectedMood,
    setSelectedMood,
    activeMoodTheme,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    openLibrarySection,
    uploadAudioFiles,
  } = useTuneWave();

  const trendingTracks = tracks.filter((t) => t.trending || t.isUploaded).slice(0, 5);
  const recentTracks = recentlyPlayedIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .slice(0, 4);

  const featuredTrack = tracks[0];

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const added = await uploadAudioFiles(e.target.files);
    if (added[0]) playTrack(added[0]);
    e.target.value = '';
  };

  return (
    <div className="space-y-7">
      {/* Futuristic Studio Hero Banner matching reference screenshot */}
      <section
        className="nova-surface relative overflow-hidden rounded-[28px] border p-6 sm:p-8 lg:px-10 lg:py-9 text-[#CDE8DF] transition-all duration-300"
        style={{
          borderColor: 'color-mix(in srgb, var(--nova-accent) 45%, rgba(255,255,255,0.14))',
          boxShadow: '0 0 42px -12px var(--nova-accent-glow)',
        }}
      >
        {/* Full-bleed futuristic headphone banner artwork on right/center-right */}
        <img
          src={heroHeadphonesImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center lg:object-[58%_center] opacity-75 mix-blend-lighten"
        />
        {/* Layered mood-tinted dark readability gradient so text & stats pop cleanly */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, color-mix(in srgb, var(--nova-bg-base) 94%, transparent) 0%, color-mix(in srgb, var(--nova-bg-base) 84%, transparent) 38%, color-mix(in srgb, var(--nova-bg-base) 26%, transparent) 66%, color-mix(in srgb, var(--nova-bg-base) 58%, transparent) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full blur-[90px] transition-colors duration-500"
          style={{ backgroundColor: 'var(--nova-accent-glow)' }}
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Hero Copy + Action Buttons */}
          <div className="max-w-lg space-y-4">
            <div className="nova-surface-elevated inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#CDE8DF]">
              <span className="h-2 w-2 rounded-full nova-accent-dot animate-pulse" />
              NOVA STUDIO ENGINE ACTIVE
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.12] text-white">
              Welcome back,{' '}
              <span
                className="bg-clip-text text-transparent transition-all duration-300"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, var(--nova-accent-secondary) 0%, var(--nova-accent) 45%, #D0A6FF 100%)',
                }}
              >
                {profile.name.split(' ')[0]}
              </span>
            </h1>

            <p className="text-sm text-[#C3D8E6] leading-relaxed">
              Stream curated master sessions, isolate vocals or instruments in AI Studio, and sculpt multi-track stems in real time — all inside one unified workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {featuredTrack && (
                <button
                  type="button"
                  onClick={() => playTrack(featuredTrack)}
                  className="inline-flex items-center gap-2.5 rounded-full border-2 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:scale-[1.03]"
                  style={{
                    background:
                      'linear-gradient(135deg, color-mix(in srgb, var(--nova-accent) 34%, var(--nova-bg-base)), color-mix(in srgb, var(--nova-accent-secondary) 24%, var(--nova-bg-mid)))',
                    borderColor: 'var(--nova-accent)',
                    boxShadow: '0 0 24px -2px var(--nova-accent-glow)',
                  }}
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#0A111E]"
                    style={{ backgroundColor: 'var(--nova-accent)' }}
                  >
                    <Play className="h-3 w-3 fill-current ml-0.5" />
                  </span>
                  <span>Play Featured: {featuredTrack.title}</span>
                </button>
              )}

              <label className="nova-surface inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-semibold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition">
                <Upload className="h-3.5 w-3.5 nova-accent-icon" />
                Upload Local Audio
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleQuickUpload(e)}
                />
              </label>
            </div>
          </div>

          {/* Right: Three Vertical Glassmorphic Statistic Cards */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[340px] shrink-0">
            <button
              type="button"
              onClick={() => openLibrarySection('all')}
              className="nova-surface nova-interactive-card flex flex-col items-start justify-between rounded-2xl border p-2.5 sm:p-3.5 text-left min-h-[100px] sm:min-h-[112px] min-w-0"
            >
              <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#9BB2C4] truncate max-w-full">
                <Music className="h-3.5 w-3.5 shrink-0 nova-accent-icon" />
                <span className="truncate">Library</span>
              </div>
              <div className="mt-2">
                <p className="text-lg sm:text-xl font-extrabold text-white">{tracks.length}</p>
                <p className="text-[10px] sm:text-[11px] text-[#8EB2BE]">Tracks ready</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openLibrarySection('liked')}
              className="nova-surface nova-interactive-card flex flex-col items-start justify-between rounded-2xl border p-2.5 sm:p-3.5 text-left min-h-[100px] sm:min-h-[112px] min-w-0"
            >
              <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#9BB2C4] truncate max-w-full">
                <Heart className="h-3.5 w-3.5 shrink-0 nova-accent-icon" />
                <span className="truncate">Liked Songs</span>
              </div>
              <div className="mt-2">
                <p className="text-lg sm:text-xl font-extrabold text-white">{favouriteIds.length}</p>
                <p className="text-[10px] sm:text-[11px] text-[#8EB2BE]">Your favourites</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openLibrarySection('downloads')}
              className="nova-surface nova-interactive-card flex flex-col items-start justify-between rounded-2xl border p-2.5 sm:p-3.5 text-left min-h-[100px] sm:min-h-[112px] min-w-0"
            >
              <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#9BB2C4] truncate max-w-full">
                <Download className="h-3.5 w-3.5 shrink-0 nova-accent-icon" />
                <span className="truncate">Downloads</span>
              </div>
              <div className="mt-2">
                <p className="text-lg sm:text-xl font-extrabold text-white">24-bit</p>
                <p className="text-[10px] sm:text-[11px] text-[#8EB2BE]">WAV / FLAC</p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Music Moods Section – Full-Bleed Image Cards + Neon Borders + Bottom Glow Indicator */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 nova-accent-icon" />
            <h2 className="text-lg sm:text-xl font-bold text-white">Music Moods</h2>
          </div>

          <button
            type="button"
            onClick={() => openLibrarySection('all')}
            className="inline-flex items-center gap-1 text-xs font-semibold nova-accent-text hover:underline"
          >
            <span>See All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 8 Mood Cards in One Horizontal Row on Desktop, Horizontal Scroll on Mobile */}
        <div className="flex gap-3.5 overflow-x-auto pt-1 pb-4 lg:grid lg:grid-cols-8 lg:overflow-visible">
          {MOOD_THEMES.map((mood) => {
            const isSelected = selectedMood === mood.id;
            return (
              <div key={mood.id} className="relative min-w-[140px] sm:min-w-[152px] lg:min-w-0">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedMood(mood.id)}
                  className={`group relative block h-32 sm:h-36 w-full overflow-hidden rounded-2xl transition-all duration-300 focus:outline-none ${
                    isSelected ? '-translate-y-1 scale-[1.02]' : 'hover:-translate-y-1'
                  }`}
                  style={{
                    border: isSelected
                      ? `2px solid ${mood.secondary}`
                      : `1.5px solid ${mood.primary}cc`,
                    boxShadow: isSelected
                      ? `0 0 28px 3px ${mood.glow}, 0 0 14px ${mood.primary}`
                      : `0 0 12px -5px ${mood.glow}`,
                  }}
                >
                  <img
                    src={mood.imageUrl}
                    alt={`${mood.name} mood`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {/* Bottom scrim for crisp white label */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <span className="absolute inset-x-0 bottom-2.5 text-center text-sm font-bold tracking-wide text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                    {mood.name}
                  </span>
                </button>

                {/* Glowing Dot Indicator Directly Below Selected Card */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white transition-all duration-300"
                    style={{
                      border: `2px solid ${mood.primary}`,
                      boxShadow: `0 0 14px 3px ${mood.primary}`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Dedicated Mood-Filtered Songs Section */}
        <div
          className="nova-surface rounded-3xl border p-4 sm:p-5 space-y-3.5 transition-all duration-300"
          style={{
            borderColor: 'color-mix(in srgb, var(--nova-accent) 32%, transparent)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full nova-accent-dot" />
                <h3 className="text-base sm:text-lg font-bold text-[#CDE8DF]">
                  {activeMoodTheme.name} Mix
                </h3>
                <span className="rounded-lg bg-black/30 px-2 py-0.5 font-mono text-[11px] nova-accent-text">
                  {moodTracks.length} {moodTracks.length === 1 ? 'track' : 'tracks'}
                </span>
              </div>
              <p className="text-xs text-[#8EB2BE] pl-5">
                Curated {activeMoodTheme.subtitle.toLowerCase()} selections synchronized with your active mood.
              </p>
            </div>

            {moodTracks[0] && (
              <button
                type="button"
                onClick={() => playTrack(moodTracks[0], moodTracks)}
                className="nova-accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play {activeMoodTheme.name}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {moodTracks.map((track, idx) => (
              <TrackRow
                key={`mood-${selectedMood}-${track.id}`}
                track={track}
                index={idx}
                queue={moodTracks}
                showStudioActions
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trending Songs + Recently Played */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 nova-accent-icon" />
              <h2 className="text-lg font-bold text-[#CDE8DF]">Trending Songs</h2>
            </div>
            <button
              type="button"
              onClick={() => openLibrarySection('all')}
              className="text-xs font-semibold nova-accent-text hover:underline"
            >
              Browse all
            </button>
          </div>
          <div className="space-y-2.5">
            {trendingTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                queue={trendingTracks}
                showStudioActions
              />
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 nova-accent-icon" />
              <h2 className="text-lg font-bold text-[#CDE8DF]">Recently Played</h2>
            </div>
            <button
              type="button"
              onClick={() => openLibrarySection('all')}
              className="text-xs font-semibold nova-accent-text hover:underline"
            >
              Full history
            </button>
          </div>
          <div className="space-y-2.5">
            {recentTracks.map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() =>
                    isCurrent ? togglePlayPause() : playTrack(track, recentTracks)
                  }
                  className={`nova-surface flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    isCurrent ? 'nova-active-card nova-surface-elevated' : 'nova-interactive-card'
                  }`}
                >
                  <div
                    className={`group relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${track.coverGradient} text-white`}
                  >
                    {track.artworkUrl && (
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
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
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isCurrent ? 'nova-accent-text' : 'text-[#CDE8DF]'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-[#8EB2BE]">{track.artist}</p>
                  </div>
                  <span className="font-mono text-xs text-[#8EB2BE]">
                    {formatTime(track.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recommended Albums */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Disc3 className="h-5 w-5 nova-accent-icon" />
            <h2 className="text-lg font-bold text-[#CDE8DF]">Recommended Albums</h2>
          </div>
          <button
            type="button"
            onClick={() => openLibrarySection('all')}
            className="text-xs font-semibold nova-accent-text hover:underline"
          >
            Explore catalog
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {albums.map((album) => {
            const albumTracks = album.trackIds
              .map((id) => tracks.find((t) => t.id === id))
              .filter((t): t is NonNullable<typeof t> => Boolean(t));
            const firstTrack = albumTracks[0];
            return (
              <div
                key={album.id}
                className="nova-surface nova-interactive-card group rounded-2xl border p-4 hover:-translate-y-0.5"
              >
                <div
                  className={`relative mb-3 flex h-36 items-end justify-between rounded-2xl bg-gradient-to-br ${album.coverGradient} p-3.5 shadow-md`}
                >
                  <span className="rounded-lg bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-[#CDE8DF] backdrop-blur-sm">
                    {album.year}
                  </span>
                  {firstTrack && (
                    <button
                      type="button"
                      onClick={() => playTrack(firstTrack, albumTracks)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141C2B]/85 text-[#CDE8DF] shadow-lg transition group-hover:scale-110"
                      aria-label={`Play ${album.title}`}
                    >
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </button>
                  )}
                </div>
                <h3 className="truncate text-sm font-bold text-[#CDE8DF]">{album.title}</h3>
                <p className="truncate text-xs text-[#8EB2BE]">
                  {album.artist} · {album.genre}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* User Playlists */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListMusic className="h-5 w-5 nova-accent-icon" />
            <h2 className="text-lg font-bold text-[#CDE8DF]">Your Playlists</h2>
          </div>
          <button
            type="button"
            onClick={() => openLibrarySection('playlists')}
            className="text-xs font-semibold nova-accent-text hover:underline"
          >
            Manage playlists
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => {
            const plTracks = pl.trackIds
              .map((id) => tracks.find((t) => t.id === id))
              .filter((t): t is NonNullable<typeof t> => Boolean(t));
            const firstTrack = plTracks[0];
            return (
              <div
                key={pl.id}
                className="nova-surface nova-interactive-card flex items-center justify-between gap-4 rounded-2xl border p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`h-14 w-14 shrink-0 rounded-2xl bg-gradient-to-br ${pl.coverGradient} shadow-md`} />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#CDE8DF]">{pl.name}</h3>
                    <p className="truncate text-xs text-[#8EB2BE]">
                      {pl.trackIds.length} songs · Updated {pl.createdAt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (firstTrack ? playTrack(firstTrack, plTracks) : openLibrarySection('playlists'))}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nova-accent-tint border transition hover:scale-105"
                  aria-label={`Open ${pl.name}`}
                >
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
