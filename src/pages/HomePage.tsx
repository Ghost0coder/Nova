import {
  CloudRain,
  Disc3,
  Flame,
  Heart,
  History,
  Leaf,
  ListMusic,
  PartyPopper,
  Play,
  Target,
  Upload,
  Wind,
  Zap,
} from 'lucide-react';
import { TrackRow } from '../components/common/TrackRow';
import { useTuneWave } from '../context/TuneWaveContext';
import { MOOD_THEMES } from '../data/moodThemes';
import { MoodId } from '../types/music';
import { formatTime } from '../utils/formatTime';

const MOOD_ICONS: Record<MoodId, typeof Wind> = {
  chill: Wind,
  rock: Flame,
  romance: Heart,
  sad: CloudRain,
  calm: Leaf,
  energetic: Zap,
  party: PartyPopper,
  focus: Target,
};

export function HomePage() {
  const {
    tracks,
    albums,
    playlists,
    recentlyPlayedIds,
    profile,
    selectedMood,
    setSelectedMood,
    activeMoodTheme,
    playTrack,
    openLibrarySection,
    uploadAudioFiles,
  } = useTuneWave();

  const moodTracks = tracks.filter(
    (t) => t.moods?.includes(selectedMood) || (selectedMood === 'chill' && t.isUploaded)
  );
  const trendingTracks = tracks.filter((t) => t.trending || t.isUploaded).slice(0, 5);
  const recentTracks = recentlyPlayedIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .slice(0, 4);

  const featuredTrack = moodTracks[0] ?? tracks[0];

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const added = await uploadAudioFiles(e.target.files);
    if (added[0]) playTrack(added[0]);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section
        className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-[#141C2B] via-[#22364D] to-[#304B63] p-6 sm:p-8 text-[#CDE8DF] transition-all duration-300"
        style={{
          borderColor: 'color-mix(in srgb, var(--nova-accent) 38%, transparent)',
          boxShadow: '0 0 36px -10px var(--nova-accent-glow)',
        }}
      >
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl transition-colors duration-500"
          style={{ backgroundColor: 'var(--nova-accent-glow)' }}
        />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#304B63]/40 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CDE8DF]/20 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#CDE8DF]">
              <span className="h-2 w-2 rounded-full nova-accent-dot animate-pulse" />
              Nova Studio Engine · {activeMoodTheme.name} Mood
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Welcome back,{' '}
              <span
                className="bg-clip-text text-transparent transition-all duration-300"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #CDE8DF 0%, var(--nova-accent-secondary) 55%, var(--nova-accent) 100%)',
                }}
              >
                {profile.name.split(' ')[0]}
              </span>
            </h1>
            <p className="text-sm text-[#CDE8DF]/80 leading-relaxed">
              Stream curated master sessions, isolate vocals or instrumentals in AI Studio, and sculpt multi-track stems in real time — all inside one unified workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {featuredTrack && (
                <button
                  type="button"
                  onClick={() => playTrack(featuredTrack)}
                  className="nova-accent-btn inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold transition hover:scale-[1.02]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play Featured: {featuredTrack.title}
                </button>
              )}

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#CDE8DF]/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-[#CDE8DF] hover:bg-white/15 transition">
                <Upload className="h-4 w-4 nova-accent-icon" />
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

          {/* Studio Snapshot Card */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:w-80 shrink-0">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
              <p className="text-[11px] text-[#8EB2BE]">Library</p>
              <p className="mt-1 text-xl font-extrabold text-[#CDE8DF]">{tracks.length}</p>
              <p className="text-[10px] nova-accent-text">Tracks ready</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
              <p className="text-[11px] text-[#8EB2BE]">Playlists</p>
              <p className="mt-1 text-xl font-extrabold text-[#CDE8DF]">{playlists.length}</p>
              <p className="text-[10px] nova-accent-text">Curated sets</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
              <p className="text-[11px] text-[#8EB2BE]">Mood</p>
              <p className="mt-1 text-xl font-extrabold text-[#CDE8DF] truncate">
                {activeMoodTheme.name}
              </p>
              <p className="text-[10px] nova-accent-text">Active theme</p>
            </div>
          </div>
        </div>
      </section>

      {/* Music Moods Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#CDE8DF]">Music Moods</h2>
            <p className="text-xs text-[#8EB2BE]">
              Pick a vibe to adapt Nova&apos;s accent theme and filter matching tracks.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold nova-accent-tint">
            <span className="h-2 w-2 rounded-full nova-accent-dot" />
            Selected: {activeMoodTheme.name}
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:overflow-visible sm:pb-0">
          {MOOD_THEMES.map((mood) => {
            const Icon = MOOD_ICONS[mood.id];
            const isSelected = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedMood(mood.id)}
                className={`group relative flex min-w-[132px] sm:min-w-0 flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-300 hover:-translate-y-1 ${
                  isSelected ? 'bg-[#1F2D42]' : 'bg-[#1A2437] hover:bg-[#1E2A3F]'
                }`}
                style={{
                  borderColor: isSelected ? mood.primary : 'rgba(91, 145, 163, 0.2)',
                  boxShadow: isSelected ? `0 0 24px -4px ${mood.glow}` : undefined,
                }}
              >
                {/* Subtle Mood Artwork Gradient */}
                <div
                  className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(135deg, ${mood.primary}, ${mood.secondary})`,
                    opacity: isSelected ? 0.38 : 0.16,
                  }}
                />

                <div className="relative flex items-center justify-between gap-2">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: `linear-gradient(135deg, ${mood.primary}30, ${mood.secondary}18)`,
                      color: mood.secondary,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {isSelected && (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: mood.primary,
                        boxShadow: `0 0 10px ${mood.primary}`,
                      }}
                    />
                  )}
                </div>

                <div className="relative mt-4">
                  <p className="text-sm font-bold text-[#CDE8DF]">{mood.name}</p>
                  <p className="truncate text-[11px] text-[#8EB2BE]">{mood.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Mood-Filtered Songs Section */}
        <div
          className="rounded-3xl border bg-[#1A2437]/80 p-4 sm:p-5 space-y-3 transition-all duration-300"
          style={{
            borderColor: 'color-mix(in srgb, var(--nova-accent) 30%, transparent)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full nova-accent-dot" />
              <h3 className="text-base font-bold text-[#CDE8DF]">
                {activeMoodTheme.name} Mix
              </h3>
              <span className="rounded-lg bg-[#141C2B] px-2 py-0.5 font-mono text-[11px] nova-accent-text">
                {moodTracks.length} {moodTracks.length === 1 ? 'track' : 'tracks'}
              </span>
            </div>

            {moodTracks[0] && (
              <button
                type="button"
                onClick={() => playTrack(moodTracks[0])}
                className="nova-accent-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play {activeMoodTheme.name}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {moodTracks.map((track, idx) => (
              <TrackRow key={`mood-${track.id}`} track={track} index={idx} showStudioActions />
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
              <TrackRow key={track.id} track={track} index={idx} showStudioActions />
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
            {recentTracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track)}
                className="nova-interactive-card flex w-full items-center gap-3 rounded-2xl border bg-[#1A2437] p-3 text-left"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${track.coverGradient} text-white`}
                >
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#CDE8DF]">{track.title}</p>
                  <p className="truncate text-xs text-[#8EB2BE]">{track.artist}</p>
                </div>
                <span className="font-mono text-xs text-[#8EB2BE]">
                  {formatTime(track.duration)}
                </span>
              </button>
            ))}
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
            const firstTrack = tracks.find((t) => t.id === album.trackIds[0]);
            return (
              <div
                key={album.id}
                className="nova-interactive-card group rounded-2xl border bg-[#1A2437] p-4 hover:-translate-y-0.5"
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
                      onClick={() => playTrack(firstTrack)}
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
            const firstTrack = tracks.find((t) => t.id === pl.trackIds[0]);
            return (
              <div
                key={pl.id}
                className="nova-interactive-card flex items-center justify-between gap-4 rounded-2xl border bg-[#1A2437] p-4"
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
                  onClick={() => (firstTrack ? playTrack(firstTrack) : openLibrarySection('playlists'))}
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
