import { memo, useMemo, useState } from 'react';
import { AudioWaveform, ChevronDown, Disc3, Mic, Plus, Search, Sparkles } from 'lucide-react';
import { DawClip, DawMediaItem, DawTrack, MediaFilter } from '../../types/daw';
import { DeckId } from '../../types/dj';
import { Track } from '../../types/music';
import { formatTime } from '../../utils/formatTime';

interface DawMediaLibraryProps {
  mediaItems: DawMediaItem[];
  catalogTracks: Track[];
  clips: DawClip[];
  tracks: DawTrack[];
  loadedDeckAMediaId: string | null;
  loadedDeckBMediaId: string | null;
  onUploadFiles: (files: FileList) => void;
  onInsertMediaToTrack: (media: DawMediaItem) => void;
  onLoadMediaToDeck: (deckId: DeckId, media: DawMediaItem) => void;
  onCleanUpUnused: () => void;
}

function formatCompactMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export const DawMediaLibrary = memo(function DawMediaLibrary({
  mediaItems,
  catalogTracks,
  clips,
  tracks,
  loadedDeckAMediaId,
  loadedDeckBMediaId,
  onUploadFiles,
  onInsertMediaToTrack,
  onLoadMediaToDeck,
  onCleanUpUnused,
}: DawMediaLibraryProps) {
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(
    mediaItems[0]?.id ?? null
  );

  const trackMetaMap = useMemo(() => {
    const map = new Map<string, Track>();
    catalogTracks.forEach((t) => map.set(t.id, t));
    return map;
  }, [catalogTracks]);

  const mediaAssignmentMap = useMemo(() => {
    const map = new Map<string, DawTrack[]>();
    clips.forEach((clip) => {
      const tr = tracks.find((t) => t.id === clip.trackId);
      if (!tr) return;
      const list = map.get(clip.mediaId) ?? [];
      if (!list.some((item) => item.id === tr.id)) list.push(tr);
      map.set(clip.mediaId, list);
    });
    return map;
  }, [clips, tracks]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mediaItems.filter((item) => {
      const used = (mediaAssignmentMap.get(item.id)?.length ?? 0) > 0;
      if (filter === 'used' && !used) return false;
      if (filter === 'unused' && used) return false;
      if (!q) return true;

      const meta = item.sourceTrackId ? trackMetaMap.get(item.sourceTrackId) : undefined;
      return (
        item.name.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        (meta?.artist.toLowerCase().includes(q) ?? false) ||
        (meta?.genre.toLowerCase().includes(q) ?? false) ||
        (meta?.musicalKey.toLowerCase().includes(q) ?? false) ||
        (meta ? String(meta.bpm).includes(q) : false)
      );
    });
  }, [mediaItems, mediaAssignmentMap, filter, searchQuery, trackMetaMap]);

  const unusedItems = useMemo(
    () => mediaItems.filter((m) => (mediaAssignmentMap.get(m.id)?.length ?? 0) === 0),
    [mediaItems, mediaAssignmentMap]
  );

  const unusedBytes = useMemo(
    () => unusedItems.reduce((sum, item) => sum + item.sizeBytes, 0),
    [unusedItems]
  );

  const selectedMedia =
    mediaItems.find((m) => m.id === selectedMediaId) ?? filteredMedia[0] ?? mediaItems[0] ?? null;
  const selectedMeta = selectedMedia?.sourceTrackId
    ? trackMetaMap.get(selectedMedia.sourceTrackId)
    : undefined;

  return (
    <aside
      aria-label="DJ & DAW Media Library"
      className="flex h-full min-h-0 flex-col border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#101218]"
    >
      {/* Header: Media + count + Upload Audio */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Disc3 className="h-3.5 w-3.5 text-cyan-400" />
          <h2 className="text-xs font-bold text-white">Media Library</h2>
          <span className="font-mono text-[11px] text-[#6B7280]">{mediaItems.length}</span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20 transition">
          <Plus className="h-3 w-3" />
          <span>Upload</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
          <input
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </label>
      </div>

      {/* Track Search Input */}
      <div className="px-3 pb-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6B7280]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tracks, BPM, key..."
            aria-label="Search media library"
            className="w-full rounded-lg border border-white/10 bg-[#0A0C11] py-1.5 pl-8 pr-2.5 text-[11px] text-white placeholder:text-[#6B7280] focus:border-cyan-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Segmented Tabs: All | Used | Unused */}
      <div className="px-3 pb-2">
        <div className="grid grid-cols-3 rounded-lg bg-[#090B10] p-0.5 text-[10px]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'used', label: 'Used' },
              { id: 'unused', label: `Unused ${unusedItems.length}` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md py-1 font-medium transition ${
                  active ? 'bg-[#222634] text-white shadow-sm' : 'text-[#6B7280] hover:text-[#D1D5DB]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Audio Files & Crates */}
      <div className="flex-1 min-h-[160px] max-h-[340px] lg:max-h-[420px] overflow-y-auto px-2 pb-2 space-y-1">
        {filteredMedia.length === 0 ? (
          <p className="rounded-lg bg-black/25 p-3 text-center text-[11px] text-[#6B7280]">
            No audio files matching &ldquo;{searchQuery || filter}&rdquo;.
          </p>
        ) : (
          filteredMedia.map((media) => {
            const meta = media.sourceTrackId ? trackMetaMap.get(media.sourceTrackId) : undefined;
            const onDeckA = loadedDeckAMediaId === media.id;
            const onDeckB = loadedDeckBMediaId === media.id;
            const isSelected = selectedMedia?.id === media.id;

            return (
              <div
                key={media.id}
                draggable
                onClick={() => setSelectedMediaId(media.id)}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-nova-media-id', media.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                title="Drag to Deck A, Deck B, or Timeline · Click to inspect details"
                className={`group rounded-lg border px-2 py-1.5 cursor-grab active:cursor-grabbing transition ${
                  isSelected
                    ? 'border-cyan-400/40 bg-[#181D29]'
                    : 'border-transparent hover:border-white/10 hover:bg-[#161923]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 ${
                        media.isRecording
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-[#1D2333] text-cyan-300'
                      }`}
                    >
                      {media.isRecording ? (
                        <Mic className="h-3.5 w-3.5" />
                      ) : (
                        <AudioWaveform className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[#E5E7EB]">
                        {meta?.title ?? media.name.replace(/\.[^/.]+$/, '')}
                      </p>
                      <p className="truncate font-mono text-[9px] text-[#9CA3AF]">
                        {meta ? `${meta.bpm} BPM · ${meta.musicalKey} · ` : ''}
                        {formatTime(Math.round(media.durationSec))} · {media.format}
                      </p>
                    </div>
                  </div>

                  {/* Active Deck Badges */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    {onDeckA && (
                      <span className="rounded bg-cyan-500 px-1 py-0.5 text-[8px] font-black text-[#080B12]">
                        A
                      </span>
                    )}
                    {onDeckB && (
                      <span className="rounded bg-pink-500 px-1 py-0.5 text-[8px] font-black text-[#080B12]">
                        B
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Load A / Load B / Timeline row on hover or selection */}
                <div
                  className={`mt-1.5 flex items-center gap-1 ${
                    isSelected ? 'flex' : 'hidden group-hover:flex'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLoadMediaToDeck('A', media);
                    }}
                    className="flex-1 rounded border border-cyan-400/40 bg-cyan-500/15 py-0.5 text-[9px] font-bold text-cyan-200 hover:bg-cyan-500/30 transition"
                  >
                    Load A
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLoadMediaToDeck('B', media);
                    }}
                    className="flex-1 rounded border border-pink-400/40 bg-pink-500/15 py-0.5 text-[9px] font-bold text-pink-200 hover:bg-pink-500/30 transition"
                  >
                    Load B
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInsertMediaToTrack(media);
                    }}
                    className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold text-[#D1D5DB] hover:bg-white/15"
                    title="Add clip to multitrack timeline"
                  >
                    +TL
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Selected Track Details Card */}
      {selectedMedia && (
        <div className="border-t border-white/[0.08] bg-[#0B0D13] px-3 py-2 text-[10px]">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider text-[#9CA3AF]">Track Details</span>
            <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
              {selectedMedia.format} · {formatCompactMb(selectedMedia.sizeBytes)}
            </span>
          </div>
          <p className="truncate font-semibold text-white">
            {selectedMeta?.title ?? selectedMedia.name}
          </p>
          <p className="truncate text-[#9CA3AF]">
            {selectedMeta ? `${selectedMeta.artist} · ${selectedMeta.genre}` : selectedMedia.name}
          </p>
          <div className="mt-1.5 grid grid-cols-3 gap-1 font-mono text-[9px]">
            <div className="rounded bg-white/[0.04] px-1.5 py-1 text-center">
              <span className="block text-[7px] text-[#6B7280]">BPM</span>
              <span className="font-bold text-cyan-300">{selectedMeta?.bpm ?? 120}</span>
            </div>
            <div className="rounded bg-white/[0.04] px-1.5 py-1 text-center">
              <span className="block text-[7px] text-[#6B7280]">KEY</span>
              <span className="font-bold text-pink-300">{selectedMeta?.musicalKey ?? 'Cm'}</span>
            </div>
            <div className="rounded bg-white/[0.04] px-1.5 py-1 text-center">
              <span className="block text-[7px] text-[#6B7280]">LEN</span>
              <span className="font-bold text-white">
                {formatTime(Math.round(selectedMedia.durationSec))}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Footer Status & Clean Up */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0E1016] px-3 py-1.5">
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[10px] font-semibold text-[#D1D5DB]">
            {unusedItems.length} unused
          </p>
          <p className="truncate font-mono text-[9px] text-[#6B7280]">
            {formatCompactMb(unusedBytes)}
          </p>
        </div>

        <button
          type="button"
          disabled={unusedItems.length === 0}
          onClick={onCleanUpUnused}
          className="inline-flex shrink-0 items-center gap-1 rounded border border-white/10 bg-[#1B1E28] px-2 py-1 text-[10px] font-medium text-[#D1D5DB] hover:bg-[#252A38] disabled:opacity-40 transition"
        >
          <Sparkles className="h-3 w-3 text-[#9CA3AF]" />
          <span>Clean up</span>
        </button>
      </div>
    </aside>
  );
});
