import { useMemo, useState } from 'react';
import { AudioWaveform, FolderOpen, Mic, Plus, Trash2, Upload } from 'lucide-react';
import { DawClip, DawMediaItem, DawTrack, MediaFilter } from '../../types/daw';
import { formatBytes, formatTime } from '../../utils/formatTime';

interface DawMediaLibraryProps {
  mediaItems: DawMediaItem[];
  clips: DawClip[];
  tracks: DawTrack[];
  onUploadFiles: (files: FileList) => void;
  onInsertMediaToTrack: (media: DawMediaItem) => void;
  onCleanUpUnused: () => void;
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
    const map = new Map<string, string[]>();
    clips.forEach((clip) => {
      const tr = tracks.find((t) => t.id === clip.trackId);
      if (!tr) return;
      const list = map.get(clip.mediaId) ?? [];
      if (!list.includes(tr.name)) list.push(tr.name);
      map.set(clip.mediaId, list);
    });
    return map;
  }, [clips, tracks]);

  const recordings = useMemo(
    () => mediaItems.filter((m) => m.isRecording),
    [mediaItems]
  );

  const filteredMedia = useMemo(() => {
    return mediaItems.filter((item) => {
      const used = (mediaAssignmentMap.get(item.id)?.length ?? 0) > 0;
      if (filter === 'used') return used;
      if (filter === 'unused') return !used;
      return true;
    });
  }, [mediaItems, mediaAssignmentMap, filter]);

  const unusedCount = useMemo(
    () => mediaItems.filter((m) => (mediaAssignmentMap.get(m.id)?.length ?? 0) === 0).length,
    [mediaItems, mediaAssignmentMap]
  );

  return (
    <aside className="flex h-full flex-col border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0D1119]/95">
      {/* Header: Media + count + Add button */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 nova-accent-icon" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">Media</h2>
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold nova-accent-text">
            {mediaItems.length}
          </span>
        </div>

        <label className="nova-accent-tint border inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition hover:brightness-110">
          <Plus className="h-3 w-3" />
          <span>Add</span>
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

      {/* Filters: All, Used, Unused + Clean Up */}
      <div className="flex items-center justify-between gap-1 border-b border-white/10 px-2.5 py-2">
        <div className="flex items-center gap-1">
          {(['all', 'used', 'unused'] as const).map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold capitalize transition ${
                  active
                    ? 'nova-accent-pill font-bold'
                    : 'text-[#8EB2BE] hover:bg-white/5 hover:text-white'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={unusedCount === 0}
          onClick={onCleanUpUnused}
          title="Remove unused media items"
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-rose-400 hover:bg-rose-500/15 disabled:opacity-35 transition"
        >
          <Trash2 className="h-3 w-3" />
          <span>Clean Up</span>
        </button>
      </div>

      {/* Media File List + Recordings Section */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {/* Upload quick drop zone */}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-black/25 px-2.5 py-2 text-[11px] font-medium text-[#8EB2BE] hover:border-[var(--nova-accent)] hover:text-[#CDE8DF] transition">
          <Upload className="h-3.5 w-3.5 nova-accent-icon" />
          <span>Import MP3 / WAV / FLAC</span>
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

        {/* Recordings subsection */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400">
              <Mic className="h-3 w-3" />
              Recordings ({recordings.length})
            </span>
          </div>
          {recordings.length === 0 && (
            <p className="rounded-lg bg-black/20 px-2.5 py-1.5 text-[10px] text-[#8EB2BE]/75">
              Use Record above to capture mic takes directly here.
            </p>
          )}
        </div>

        {/* Audio File Cards (draggable onto timeline) */}
        <div className="space-y-1.5">
          <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#8EB2BE]">
            Audio Clips ({filteredMedia.length})
          </p>

          {filteredMedia.length === 0 ? (
            <p className="rounded-lg bg-black/25 p-3 text-center text-[11px] text-[#8EB2BE]">
              No media matches &ldquo;{filter}&rdquo;.
            </p>
          ) : (
            filteredMedia.map((media) => {
              const assigned = mediaAssignmentMap.get(media.id) ?? [];
              return (
                <div
                  key={media.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-nova-media-id', media.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  title="Drag onto any timeline track or click + to insert"
                  className="group flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#141925] p-2 hover:border-[var(--nova-accent)] cursor-grab active:cursor-grabbing transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/10 bg-black/40"
                      style={{ color: media.color }}
                    >
                      <AudioWaveform className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[#CDE8DF]">
                        {media.name}
                      </p>
                      <p className="truncate text-[10px] text-[#8EB2BE]">
                        {formatTime(Math.round(media.durationSec))} · {formatBytes(media.sizeBytes)}
                      </p>
                      <p className="truncate text-[9px] font-semibold nova-accent-text">
                        {assigned.length > 0 ? assigned.join(', ') : 'Unused'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInsertMediaToTrack(media)}
                    title="Add clip to timeline"
                    aria-label={`Add ${media.name} to timeline`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-white/15 bg-black/40 text-[#CDE8DF] hover:border-[var(--nova-accent)] hover:text-white transition"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
