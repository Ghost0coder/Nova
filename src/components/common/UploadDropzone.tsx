import { useRef, useState } from 'react';
import { FileAudio, UploadCloud } from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';
import { Track } from '../../types/music';

interface UploadDropzoneProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
  onUploaded?: (tracks: Track[]) => void;
}

export function UploadDropzone({
  title = 'Upload Local Audio Files',
  subtitle = 'Drag & drop MP3, WAV, FLAC, OGG, or M4A files — plays immediately via browser Audio API',
  compact = false,
  onUploaded,
}: UploadDropzoneProps) {
  const { uploadAudioFiles, playTrack } = useTuneWave();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added = await uploadAudioFiles(files);
      if (added.length > 0) {
        if (onUploaded) {
          onUploaded(added);
        } else {
          playTrack(added[0]);
        }
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all ${
        compact ? 'p-4' : 'p-6 sm:p-8'
      } ${
        dragging
          ? 'border-[#CDE8DF] bg-[#5B91A3]/20 shadow-glow'
          : 'border-[#5B91A3]/35 bg-[#E3EFEA]/50 dark:bg-[#1B2538]/70 hover:border-[#5B91A3] hover:bg-[#5B91A3]/10'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className={`flex ${compact ? 'items-center gap-4' : 'flex-col items-center text-center gap-3'}`}>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#304B63] via-[#5B91A3] to-[#7C3AED] text-[#CDE8DF] shadow-glow">
          {uploading ? <FileAudio className="h-6 w-6 animate-pulse" /> : <UploadCloud className="h-6 w-6" />}
        </div>
        <div className={compact ? 'flex-1 min-w-0' : ''}>
          <p className="text-sm font-bold text-[#141C2B] dark:text-[#CDE8DF]">
            {uploading ? 'Processing audio metadata...' : title}
          </p>
          <p className="mt-0.5 text-xs text-[#466177] dark:text-[#8EB2BE]">{subtitle}</p>
        </div>
        <span className="rounded-xl bg-[#304B63] px-3.5 py-2 text-xs font-semibold text-[#CDE8DF] shadow-sm">
          Choose Audio
        </span>
      </div>
    </div>
  );
}
