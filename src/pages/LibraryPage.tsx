import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  HardDrive,
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { TrackRow } from '../components/common/TrackRow';
import { UploadDropzone } from '../components/common/UploadDropzone';
import { useTuneWave } from '../context/TuneWaveContext';
import { LibrarySection } from '../types/music';
import { formatBytes } from '../utils/formatTime';
import { findMatchingMood, matchesTrackQuery } from '../utils/trackSearch';

export function LibraryPage() {
  const {
    librarySection,
    setLibrarySection,
    tracks,
    favouriteIds,
    playlists,
    downloads,
    searchQuery,
    setSearchQuery,
    selectedMood,
    setSelectedMood,
    setActivePage,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    createPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    deletePlaylist,
    startDownload,
    setDownloadModalTrack,
    togglePauseDownload,
    removeDownload,
    clearDownloadHistory,
  } = useTuneWave();

  // All Songs filters
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  // Playlists state
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(playlists[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [trackToAddId, setTrackToAddId] = useState<string>(tracks[0]?.id ?? '');

  const genres = useMemo(() => {
    const unique = Array.from(new Set(tracks.map((t) => t.genre)));
    return ['All', ...unique];
  }, [tracks]);

  const matchedMood = useMemo(() => findMatchingMood(searchQuery), [searchQuery]);

  const filteredSongs = useMemo(() => {
    return tracks.filter((t) => {
      const matchesGenre = selectedGenre === 'All' || t.genre === selectedGenre;
      const matchesQuery = matchesTrackQuery(t, searchQuery);
      return matchesGenre && matchesQuery;
    });
  }, [tracks, selectedGenre, searchQuery]);

  const likedTracks = useMemo(
    () =>
      favouriteIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [favouriteIds, tracks]
  );

  const activePlaylist = playlists.find((p) => p.id === selectedPlaylistId) ?? playlists[0] ?? null;
  const playlistTracks = activePlaylist
    ? activePlaylist.trackIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
    : [];

  const activeDownloads = downloads.filter((d) => d.status !== 'completed');
  const completedDownloads = downloads.filter((d) => d.status === 'completed');
  const uploadedTracks = tracks.filter((t) => t.isUploaded);
  const totalDownloadBytes = completedDownloads.reduce((sum, d) => sum + d.sizeBytes, 0);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = createPlaylist(newName, newDesc);
    setSelectedPlaylistId(created.id);
    setNewName('');
    setNewDesc('');
  };

  const sectionTabs: Array<{
    id: LibrarySection;
    label: string;
    count: number;
    icon: typeof Music;
  }> = [
    { id: 'all', label: 'All Songs', count: tracks.length, icon: Music },
    { id: 'liked', label: 'Liked Songs', count: likedTracks.length, icon: Heart },
    { id: 'playlists', label: 'Playlists', count: playlists.length, icon: ListMusic },
    { id: 'downloads', label: 'Downloads', count: completedDownloads.length, icon: Download },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Section Navigation */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#CDE8DF]">
            Nova Library
          </h1>
          <p className="mt-1 text-sm text-[#8EB2BE]">
            Browse all songs, manage liked tracks, organize playlists, and access your downloads.
          </p>
        </div>

        <div className="nova-surface flex flex-wrap gap-1.5 rounded-2xl border border-white/15 p-1">
          {sectionTabs.map(({ id, label, count, icon: Icon }) => {
            const active = librarySection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLibrarySection(id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'nova-accent-pill font-bold'
                    : 'text-[#8EB2BE] hover:text-[#CDE8DF] hover:bg-white/5'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-black/35 text-[#CDE8DF]' : 'bg-black/30 nova-accent-text'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION A: ALL SONGS */}
      {librarySection === 'all' && (
        <section className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {genres.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'nova-accent-pill font-bold'
                        : 'nova-surface border border-white/15 text-[#8EB2BE] hover:border-[var(--nova-accent)]'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>

            <div className="nova-surface flex items-center rounded-2xl border border-white/15 px-3.5 py-2 sm:w-72">
              <Search className="h-4 w-4 text-[#5B91A3]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs, moods, artists, genres..."
                className="ml-2.5 w-full bg-transparent text-xs text-[#CDE8DF] placeholder-[#8EB2BE]/60 focus:outline-none"
              />
            </div>
          </div>

          {matchedMood && (
            <div className="nova-accent-tint flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border p-4">
              <div className="flex items-center gap-3">
                <img
                  src={matchedMood.imageUrl}
                  alt={matchedMood.name}
                  className="h-11 w-11 shrink-0 rounded-xl object-cover border border-white/20"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider nova-accent-text">
                    Mood Search Match
                  </p>
                  <p className="text-sm font-bold text-[#CDE8DF]">
                    {matchedMood.name} — {matchedMood.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selectedMood !== matchedMood.id && (
                  <button
                    type="button"
                    onClick={() => setSelectedMood(matchedMood.id)}
                    className="nova-accent-btn rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    Apply {matchedMood.name} Theme
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMood(matchedMood.id);
                    setActivePage('home');
                  }}
                  className="nova-surface rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
                >
                  Open {matchedMood.name} Mix
                </button>
              </div>
            </div>
          )}

          <UploadDropzone compact />

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#CDE8DF]">
                All Songs ({filteredSongs.length})
              </h2>
            </div>

            {filteredSongs.length === 0 ? (
              <div className="nova-surface rounded-2xl border border-white/15 p-8 text-center">
                <p className="text-sm font-semibold text-[#CDE8DF]">
                  No songs match your search or genre filter.
                </p>
                <p className="mt-1 text-xs text-[#8EB2BE]">
                  Clear the search input or choose &ldquo;All&rdquo; to view every song.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredSongs.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    queue={filteredSongs}
                    showStudioActions
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION B: LIKED SONGS */}
      {librarySection === 'liked' && (
        <section className="space-y-4">
          <div
            className="nova-surface flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border p-6"
            style={{
              borderColor: 'color-mix(in srgb, var(--nova-accent) 32%, transparent)',
              background:
                'linear-gradient(135deg, var(--nova-bg-mid), color-mix(in srgb, var(--nova-accent) 16%, var(--nova-bg-base)))',
            }}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-400/30">
                <Heart className="h-7 w-7 fill-current" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#5B91A3]">
                  Synchronized Favourites
                </p>
                <h2 className="text-xl font-extrabold text-[#CDE8DF]">
                  Liked Songs ({likedTracks.length})
                </h2>
                <p className="text-xs text-[#8EB2BE]">
                  Hearted tracks stay synced across Home, Library, and the player.
                </p>
              </div>
            </div>

            {likedTracks[0] && (
              <button
                type="button"
                onClick={() => playTrack(likedTracks[0], likedTracks)}
                className="nova-accent-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold"
              >
                <Play className="h-4 w-4 fill-current" />
                Play Liked Songs
              </button>
            )}
          </div>

          {likedTracks.length === 0 ? (
            <div className="nova-surface rounded-2xl border border-white/15 p-8 text-center text-sm text-[#8EB2BE]">
              No liked songs yet. Tap the heart icon on any song or inside the music player!
            </div>
          ) : (
            <div className="space-y-2">
              {likedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  queue={likedTracks}
                  showStudioActions
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION C: PLAYLISTS */}
      {librarySection === 'playlists' && (
        <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Create & Select Playlists */}
          <div className="space-y-4">
            <form
              onSubmit={handleCreatePlaylist}
              className="nova-surface rounded-2xl border border-white/15 p-4 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#CDE8DF]">Create New Playlist</h2>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Playlist name (e.g. Late Night Mix)"
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#CDE8DF] focus:border-[var(--nova-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Short mood or session description"
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#CDE8DF] focus:border-[var(--nova-accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="nova-accent-btn flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold"
              >
                <Plus className="h-4 w-4" />
                Create Playlist
              </button>
            </form>

            <div className="space-y-2">
              {playlists.map((pl) => {
                const selected = activePlaylist?.id === pl.id;
                return (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                      selected
                        ? 'nova-active-card nova-surface-elevated'
                        : 'nova-interactive-card nova-surface'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${pl.coverGradient} shrink-0`} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#CDE8DF]">{pl.name}</p>
                        <p className="text-[11px] text-[#8EB2BE]">{pl.trackIds.length} songs</p>
                      </div>
                    </div>
                    {playlists.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePlaylist(pl.id);
                        }}
                        className="rounded-lg p-1.5 text-[#8EB2BE] hover:bg-rose-500/15 hover:text-rose-400"
                        title="Delete playlist"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Open Selected Playlist */}
          {activePlaylist && (
            <div className="space-y-4">
              <div
                className="nova-surface flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border p-6 text-[#CDE8DF]"
                style={{
                  borderColor: 'color-mix(in srgb, var(--nova-accent) 32%, transparent)',
                  background:
                    'linear-gradient(135deg, var(--nova-bg-mid), color-mix(in srgb, var(--nova-accent) 16%, var(--nova-bg-base)))',
                }}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`h-16 w-16 shrink-0 rounded-2xl bg-gradient-to-br ${activePlaylist.coverGradient} shadow-lg`}
                  />
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-cyan-300">Playlist</p>
                    <h2 className="text-xl font-extrabold">{activePlaylist.name}</h2>
                    <p className="text-xs text-[#CDE8DF]/75">{activePlaylist.description}</p>
                  </div>
                </div>
                {playlistTracks[0] && (
                  <button
                    type="button"
                    onClick={() => playTrack(playlistTracks[0], playlistTracks)}
                    className="nova-accent-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Play All
                  </button>
                )}
              </div>

              {/* Add Song to Playlist */}
              <div className="nova-surface flex flex-col sm:flex-row gap-2 rounded-2xl border border-white/15 p-3">
                <select
                  value={trackToAddId}
                  onChange={(e) => setTrackToAddId(e.target.value)}
                  className="flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-[#CDE8DF] focus:outline-none"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.artist} ({t.genre})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => trackToAddId && addTrackToPlaylist(activePlaylist.id, trackToAddId)}
                  className="nova-accent-tint border inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition"
                >
                  <Plus className="h-4 w-4" />
                  Add Song
                </button>
              </div>

              {playlistTracks.length === 0 ? (
                <div className="nova-surface rounded-2xl border border-white/15 p-8 text-center text-xs text-[#8EB2BE]">
                  This playlist has no songs yet. Add any track above!
                </div>
              ) : (
                <div className="space-y-2">
                  {playlistTracks.map((track, idx) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={idx}
                      queue={playlistTracks}
                      extraAction={
                        <button
                          type="button"
                          onClick={() => removeTrackFromPlaylist(activePlaylist.id, track.id)}
                          title="Remove from playlist"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* SECTION D: DOWNLOADS */}
      {librarySection === 'downloads' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="nova-surface flex items-center gap-2 rounded-2xl border border-white/15 px-4 py-2 text-xs">
              <HardDrive className="h-4 w-4 nova-accent-icon" />
              <span className="font-semibold text-[#CDE8DF]">{formatBytes(totalDownloadBytes)}</span>
              <span className="text-[#8EB2BE]">saved locally</span>
            </div>

            {completedDownloads.length > 0 && (
              <button
                type="button"
                onClick={clearDownloadHistory}
                className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition"
              >
                Clear History
              </button>
            )}
          </div>

          <UploadDropzone
            compact
            title="Upload Local Audio to Play & Export"
            subtitle="Uploaded files appear in All Songs and are ready for download from Download Options."
            onUploaded={(added) => {
              if (added[0]) startDownload(added[0], false);
            }}
          />

          {/* Active Download Queue */}
          {activeDownloads.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-base font-bold text-[#CDE8DF]">
                Active Queue ({activeDownloads.length})
              </h2>
              {activeDownloads.map((item) => (
                <div
                  key={item.id}
                  className="nova-surface nova-active-card rounded-2xl border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#CDE8DF]">{item.title}</p>
                      <p className="text-xs text-[#8EB2BE]">
                        {item.artist} · {item.format} · {formatBytes(item.sizeBytes)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#5B91A3]">
                        {item.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePauseDownload(item.id)}
                        className="rounded-xl bg-[#5B91A3]/15 p-2 text-[#5B91A3] hover:bg-[#5B91A3]/25"
                      >
                        {item.status === 'downloading' ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDownload(item.id)}
                        className="rounded-xl bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#304B63]/20">
                    <div
                      className="nova-accent-bar h-full rounded-full transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Downloaded Songs */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <h2 className="text-lg font-bold text-[#CDE8DF]">
                  Downloaded Songs ({completedDownloads.length})
                </h2>
              </div>

              {completedDownloads.length === 0 ? (
                <div className="nova-surface rounded-2xl border border-white/15 p-6 text-center text-xs text-[#8EB2BE]">
                  No completed downloads yet. Use any Download button to choose formats.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {completedDownloads.map((item) => {
                    const track = tracks.find((t) => t.id === item.trackId);
                    const downloadedQueue = completedDownloads
                      .map((d) => tracks.find((t) => t.id === d.trackId))
                      .filter((t): t is NonNullable<typeof t> => Boolean(t));
                    const isCurrent = Boolean(track && currentTrack?.id === track.id);
                    return (
                      <div
                        key={item.id}
                        className={`nova-surface flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                          isCurrent ? 'nova-active-card nova-surface-elevated' : 'nova-interactive-card'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            disabled={!track}
                            onClick={() =>
                              track &&
                              (isCurrent ? togglePlayPause() : playTrack(track, downloadedQueue))
                            }
                            aria-label={track ? `Play ${track.title}` : item.title}
                            className="nova-accent-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
                          >
                            {isCurrent && isPlaying ? (
                              <Pause className="h-4 w-4 fill-current" />
                            ) : (
                              <Play className="h-4 w-4 fill-current ml-0.5" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-semibold ${
                                isCurrent ? 'nova-accent-text' : 'text-[#CDE8DF]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-[#8EB2BE]">
                              {item.artist} · {item.format} · {formatBytes(item.sizeBytes)} ·{' '}
                              {item.downloadedAt}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {track && (
                            <button
                              type="button"
                              onClick={() => setDownloadModalTrack(track)}
                              className="nova-accent-tint border inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeDownload(item.id)}
                            className="rounded-xl p-2 text-[#8EB2BE] hover:bg-rose-500/15 hover:text-rose-400 transition"
                            aria-label="Remove download"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Audio Files & History */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#5B91A3]" />
                <h2 className="text-lg font-bold text-[#CDE8DF]">
                  Available Audio Files &amp; History
                </h2>
              </div>

              <div className="nova-surface rounded-2xl border border-white/15 p-4 space-y-3">
                {uploadedTracks.length > 0 && (
                  <div className="space-y-2 border-b border-white/10 pb-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider nova-accent-text">
                      Uploaded Local Audio Files
                    </p>
                    {uploadedTracks.map((track) => (
                      <div key={track.id} className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => playTrack(track, uploadedTracks)}
                          className="truncate text-left font-semibold text-[#CDE8DF] hover:underline"
                        >
                          {track.title} ({track.fileFormat || 'AUDIO'})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDownloadModalTrack(track)}
                          className="nova-accent-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                        >
                          <Download className="h-3 w-3" />
                          Download
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8EB2BE]">
                  Nova Catalog Audio
                </p>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {tracks.map((track) => (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-black/25 px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track)}
                        className="min-w-0 flex-1 text-left focus:outline-none group"
                      >
                        <p className="truncate text-xs font-semibold text-[#CDE8DF] group-hover:underline">
                          {track.title}
                        </p>
                        <p className="text-[11px] text-[#8EB2BE]">
                          {track.artist} · {track.fileFormat || 'WAV'} ·{' '}
                          {formatBytes(track.fileSizeBytes)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDownloadModalTrack(track)}
                        className="nova-accent-tint border inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
