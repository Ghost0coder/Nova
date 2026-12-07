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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#5B91A3]/30 bg-white dark:bg-[#1A2437] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#304B63]/15 dark:border-[#5B91A3]/15 pb-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#141C2B] dark:text-[#CDE8DF]">
              Save to Playlist
            </h3>
            <p className="truncate text-xs text-[#466177] dark:text-[#8EB2BE]">
              {playlistPickerTrack.title} — {playlistPickerTrack.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPlaylistPickerTrack(null)}
            className="rounded-xl p-1.5 text-[#466177] dark:text-[#8EB2BE] hover:bg-[#5B91A3]/15"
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
                    ? 'border-[#5B91A3] bg-[#5B91A3]/15'
                    : 'border-[#304B63]/15 dark:border-[#5B91A3]/15 hover:border-[#5B91A3]/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${pl.coverGradient} shrink-0`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#141C2B] dark:text-[#CDE8DF]">
                      {pl.name}
                    </p>
                    <p className="text-[11px] text-[#466177] dark:text-[#8EB2BE]">
                      {pl.trackIds.length} tracks
                    </p>
                  </div>
                </div>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    added
                      ? 'bg-[#5B91A3] text-[#141C2B]'
                      : 'bg-[#E3EFEA] dark:bg-[#141C2B] text-[#466177] dark:text-[#8EB2BE]'
                  }`}
                >
                  {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreateAndAdd} className="mt-4 flex gap-2 border-t border-[#304B63]/15 dark:border-[#5B91A3]/15 pt-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-xs text-[#141C2B] dark:text-[#CDE8DF] focus:border-[#5B91A3] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#304B63] to-[#5B91A3] px-3.5 py-2 text-xs font-semibold text-[#CDE8DF] hover:opacity-95 transition"
          >
            Create &amp; Add
          </button>
        </form>
      </div>
    </div>
  );
}
