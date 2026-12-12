import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';

export function PlaylistModal() {
  const {
    playlistPickerTrack,
    setPlaylistPickerTrack,
    playlists,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    createPlaylist,
  } = useTuneWave();

  const [newName, setNewName] = useState('');

  if (!playlistPickerTrack) return null;

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = createPlaylist(newName, 'Created from Nova Track Picker');
    addTrackToPlaylist(created.id, playlistPickerTrack.id);
    setNewName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Save to Playlist"
        className="nova-surface-elevated w-full max-w-md rounded-3xl border border-white/15 p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#CDE8DF]">
              Save to Playlist
            </h3>
            <p className="truncate text-xs text-[#8EB2BE]">
              {playlistPickerTrack.title} — {playlistPickerTrack.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPlaylistPickerTrack(null)}
            aria-label="Close playlist modal"
            className="rounded-xl p-1.5 text-[#8EB2BE] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
          {playlists.map((pl) => {
            const added = pl.trackIds.includes(playlistPickerTrack.id);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() =>
                  added
                    ? removeTrackFromPlaylist(pl.id, playlistPickerTrack.id)
                    : addTrackToPlaylist(pl.id, playlistPickerTrack.id)
                }
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  added
                    ? 'nova-active-card nova-accent-tint'
                    : 'nova-interactive-card bg-black/25'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${pl.coverGradient} shrink-0`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#CDE8DF]">
                      {pl.name}
                    </p>
                    <p className="text-[11px] text-[#8EB2BE]">
                      {pl.trackIds.length} tracks
                    </p>
                  </div>
                </div>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    added
                      ? 'nova-accent-btn'
                      : 'bg-black/35 text-[#8EB2BE]'
                  }`}
                >
                  {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreateAndAdd} className="mt-4 flex gap-2 border-t border-white/10 pt-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#CDE8DF] focus:border-[var(--nova-accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="nova-accent-btn rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            Create &amp; Add
          </button>
        </form>
      </div>
    </div>
  );
}
