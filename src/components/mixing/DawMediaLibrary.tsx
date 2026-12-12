import { useMemo, useState } from 'react';
import { AudioWaveform, ChevronDown, Mic, Plus, Sparkles } from 'lucide-react';
import { DawClip, DawMediaItem, DawTrack, MediaFilter } from '../../types/daw';
import { formatTime } from '../../utils/formatTime';

interface DawMediaLibraryProps {
  mediaItems: DawMediaItem[];
  clips: DawClip[];
  tracks: DawTrack[];
  onUploadFiles: (files: FileList) => void;
  onInsertMediaToTrack: (media: DawMediaItem) => void;
  onCleanUpUnused: () => void;
}

function formatCompactMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function DawMediaLibrary({
  mediaItems,
  clips,
  tracks,
  onUploadFiles,
  onInsertMediaToTrack,
  onCleanUpUnused,
}: DawMediaLibraryProps) {
  const [filter, setFilter] = useState<MediaFilter>('all');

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
    return mediaItems.filter((item) => {
      const used = (mediaAssignmentMap.get(item.id)?.length ?? 0) > 0;
      if (filter === 'used') return used;
      if (filter === 'unused') return !used;
      return true;
    });
  }, [mediaItems, mediaAssignmentMap, filter]);

  const unusedItems = useMemo(
    () => mediaItems.filter((m) => (mediaAssignmentMap.get(m.id)?.length ?? 0) === 0),
    [mediaItems, mediaAssignmentMap]
  );

  const unusedBytes = useMemo(
    () => unusedItems.reduce((sum, item) => sum + item.sizeBytes, 0),
    [unusedItems]
  );

  return (
    <aside className="flex h-full min-h-0 flex-col border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#141519]">
      {/* Header: Media + count + Add */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <h2 className="text-xs font-bold text-white">Media</h2>
          <span className="font-mono text-xs text-[#6B7280]">{mediaItems.length}</span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-[#1F2128] px-2.5 py-1 text-xs font-medium text-[#E5E7EB] hover:bg-[#292C35] transition">
          <Plus className="h-3 w-3" />
          <span>Add</span>
          <ChevronDown className="h-3 w-3 text-[#9CA3AF]" />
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

      {/* Segmented Tabs: All | Used | Unused */}
      <div className="px-3 pb-2.5">
        <div className="grid grid-cols-3 rounded-lg bg-[#0D0E11] p-0.5 text-[11px]">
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
                  active
                    ? 'bg-[#252831] text-white shadow-sm'
                    : 'text-[#6B7280] hover:text-[#D1D5DB]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Audio Files / Recordings List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
        <div className="flex items-center justify-between px-1.5 py-1 text-[11px] font-medium text-[#6B7280]">
          <span>Recordings &amp; Audio</span>
          <span>{filteredMedia.length}</span>
        </div>

        {filteredMedia.length === 0 ? (
          <p className="rounded-lg bg-black/25 p-3 text-center text-[11px] text-[#6B7280]">
            No audio files in &ldquo;{filter}&rdquo;.
          </p>
        ) : (
          filteredMedia.map((media) => {
            const assignedTracks = mediaAssignmentMap.get(media.id) ?? [];
            const firstTrack = assignedTracks[0];
            const extraCount = Math.max(0, assignedTracks.length - 1);

            return (
              <div
                key={media.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-nova-media-id', media.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onDoubleClick={() => onInsertMediaToTrack(media)}
                title="Drag onto timeline or click + to add to track"
                className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[#1E2027] cursor-grab active:cursor-grabbing transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 ${
                      media.isRecording
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-[#1F2430] text-[#60A5FA]'
                    }`}
                  >
                    {media.isRecording ? (
                      <Mic className="h-3.5 w-3.5" />
                    ) : (
                      <AudioWaveform className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-[#E5E7EB]">
                      {media.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[#6B7280]">
                      {formatTime(Math.round(media.durationSec))} · {formatCompactMb(media.sizeBytes)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {firstTrack ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9CA3AF]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: firstTrack.color }}
                      />
                      <span>
                        {firstTrack.name}
                        {extraCount > 0 ? ` +${extraCount}` : ''}
                      </span>
                    </span>
                  ) : (
                    <span className="rounded bg-[#22252D] px-1.5 py-0.5 text-[10px] text-[#6B7280]">
                      unused
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onInsertMediaToTrack(media)}
                    title={`Add ${media.name} to timeline`}
                    aria-label={`Add ${media.name} to timeline`}
                    className="hidden group-hover:flex h-5 w-5 items-center justify-center rounded bg-white/10 text-white hover:bg-[#F59E0B] hover:text-[#111317] transition"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Status & Clean Up */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#121317] px-3 py-2">
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[11px] font-semibold text-[#D1D5DB]">
            {unusedItems.length} {unusedItems.length === 1 ? 'file' : 'files'} unused
          </p>
          <p className="truncate font-mono text-[10px] text-[#6B7280]">
            {formatCompactMb(unusedBytes)} in total
          </p>
        </div>

        <button
          type="button"
          disabled={unusedItems.length === 0}
          onClick={onCleanUpUnused}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 bg-[#1C1E25] px-2.5 py-1 text-[11px] font-medium text-[#D1D5DB] hover:bg-[#262932] disabled:opacity-40 transition"
        >
          <Sparkles className="h-3 w-3 text-[#9CA3AF]" />
          <span>Clean up</span>
        </button>
      </div>
    </aside>
  );
}
