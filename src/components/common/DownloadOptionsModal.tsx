import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Layers,
  Mic,
  Music,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';
import {
  getAudioSeparationCapabilities,
  requestAudioSeparation,
  SPECIFIC_INSTRUMENT_STEMS,
  SpecificInstrumentStem,
} from '../../services/audioSeparation';
import { downloadTrackCoverArtwork, hasTrackArtwork } from '../../utils/downloadHelper';
import { formatBytes } from '../../utils/formatTime';

type DownloadOptionKey =
  | 'full_song'
  | 'bgm_instrumental'
  | 'cover_artwork'
  | 'vocals_acapella'
  | 'specific_instrument'
  | 'karaoke_version';

interface OptionMeta {
  key: DownloadOptionKey;
  title: string;
  subtitle: string;
  icon: typeof Music;
  requiresAiSeparation: boolean;
}

const DOWNLOAD_OPTIONS: OptionMeta[] = [
  {
    key: 'full_song',
    title: 'Download Full Song',
    subtitle: 'Original full audio track (MP3 / WAV / FLAC) ready for download',
    icon: Music,
    requiresAiSeparation: false,
  },
  {
    key: 'bgm_instrumental',
    title: 'Download Background Music (BGM)',
    subtitle: 'Background instrumental stem with lead vocals removed',
    icon: Layers,
    requiresAiSeparation: true,
  },
  {
    key: 'cover_artwork',
    title: 'Download Cover',
    subtitle: 'High-resolution album cover artwork when available',
    icon: ImageIcon,
    requiresAiSeparation: false,
  },
  {
    key: 'vocals_acapella',
    title: 'Download Vocals (Acapella)',
    subtitle: 'Isolated lead and backing vocal track',
    icon: Mic,
    requiresAiSeparation: true,
  },
  {
    key: 'specific_instrument',
    title: 'Download Specific Instrument',
    subtitle: 'Choose individual instrument stems (Drums, Bass, Guitar, Piano, Other)',
    icon: Sparkles,
    requiresAiSeparation: true,
  },
  {
    key: 'karaoke_version',
    title: 'Download Karaoke Version',
    subtitle: 'Performance mix optimized for singing along',
    icon: Radio,
    requiresAiSeparation: true,
  },
];

export function DownloadOptionsModal() {
  const {
    downloadModalTrack,
    setDownloadModalTrack,
    startDownload,
    addNotification,
  } = useTuneWave();

  const [selected, setSelected] = useState<DownloadOptionKey[]>(['full_song']);
  const [selectedInstruments, setSelectedInstruments] = useState<SpecificInstrumentStem[]>([
    'drums',
    'bass',
  ]);
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{
    completed: string[];
    unavailable: string[];
  } | null>(null);

  useEffect(() => {
    setSelected(['full_song']);
    setSelectedInstruments(['drums', 'bass']);
    setFeedback(null);
  }, [downloadModalTrack?.id]);

  useEffect(() => {
    if (!downloadModalTrack) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDownloadModalTrack(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [downloadModalTrack, setDownloadModalTrack]);

  if (!downloadModalTrack) return null;

  const artworkAvailable = hasTrackArtwork(downloadModalTrack);
  const aiCapabilities = getAudioSeparationCapabilities();

  const toggleOption = (key: DownloadOptionKey) => {
    setFeedback(null);
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const toggleInstrument = (stem: SpecificInstrumentStem) => {
    setFeedback(null);
    setSelectedInstruments((prev) =>
      prev.includes(stem) ? prev.filter((s) => s !== stem) : [...prev, stem]
    );
  };

  const handleDownloadSelected = async () => {
    if (selected.length === 0) return;
    setProcessing(true);
    const completed: string[] = [];
    const unavailable: string[] = [];

    try {
      if (selected.includes('full_song')) {
        startDownload(downloadModalTrack, true);
        completed.push(
          `Full Song (${downloadModalTrack.fileFormat || 'MP3/Audio'}) download started.`
        );
      }

      if (selected.includes('cover_artwork')) {
        if (artworkAvailable) {
          const ok = await downloadTrackCoverArtwork(downloadModalTrack);
          if (ok) {
            completed.push('Cover Artwork downloaded.');
            addNotification(
              'Cover Artwork Saved',
              `Exported cover artwork for ${downloadModalTrack.title}.`,
              'download'
            );
          } else {
            unavailable.push('Cover Artwork could not be exported from this file.');
          }
        } else {
          unavailable.push(
            'Cover Artwork is not embedded in this uploaded audio file.'
          );
        }
      }

      const separationTargets: Array<{
        key: DownloadOptionKey;
        target:
          | 'bgm_instrumental'
          | 'vocals_acapella'
          | 'specific_instrument'
          | 'karaoke_version';
      }> = [
        { key: 'bgm_instrumental', target: 'bgm_instrumental' },
        { key: 'vocals_acapella', target: 'vocals_acapella' },
        { key: 'specific_instrument', target: 'specific_instrument' },
        { key: 'karaoke_version', target: 'karaoke_version' },
      ];

      for (const item of separationTargets) {
        if (!selected.includes(item.key)) continue;
        if (item.target === 'specific_instrument' && selectedInstruments.length === 0) {
          unavailable.push('Specific Instrument: Please select at least one instrument stem.');
          continue;
        }
        const res = await requestAudioSeparation({
          track: downloadModalTrack,
          target: item.target,
          instruments: item.target === 'specific_instrument' ? selectedInstruments : undefined,
          outputFormat: 'mp3',
        });
        if (!res.available) {
          unavailable.push(res.reason);
        }
      }

      setFeedback({ completed, unavailable });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={() => setDownloadModalTrack(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Download options for ${downloadModalTrack.title}`}
        onClick={(e) => e.stopPropagation()}
        className="nova-surface-elevated w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-white/15 text-[#CDE8DF] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
      >
        {/* Modal Header with Artwork + Track Info */}
        <div
          className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-6 py-4"
          style={{
            background:
              'linear-gradient(120deg, var(--nova-bg-mid), color-mix(in srgb, var(--nova-accent) 18%, var(--nova-bg-base)))',
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${downloadModalTrack.coverGradient} shadow-glow`}
            >
              {downloadModalTrack.artworkUrl ? (
                <img
                  src={downloadModalTrack.artworkUrl}
                  alt={downloadModalTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Music className="h-6 w-6 text-[#CDE8DF]/85" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#5B91A3]">
                Download Options
              </p>
              <h2 className="truncate text-base font-extrabold text-[#CDE8DF]">
                {downloadModalTrack.title}
              </h2>
              <p className="truncate text-xs text-[#8EB2BE]">
                {downloadModalTrack.artist} · {downloadModalTrack.fileFormat || 'WAV'} ·{' '}
                {formatBytes(downloadModalTrack.fileSizeBytes || 4_200_000)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDownloadModalTrack(null)}
            className="rounded-xl p-2 text-[#8EB2BE] hover:bg-[#304B63]/40 hover:text-[#CDE8DF] transition"
            aria-label="Close download modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Options List */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 space-y-3">
          <p className="text-xs text-[#8EB2BE]">
            Select one or more download formats. AI stem separation options are prepared for Stage 2 backend integration.
          </p>

          <div className="space-y-2.5">
            {DOWNLOAD_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isChecked = selected.includes(opt.key);
              const coverMissing = opt.key === 'cover_artwork' && !artworkAvailable;

              return (
                <div
                  key={opt.key}
                  className={`rounded-2xl border transition ${
                    isChecked
                      ? 'nova-active-card nova-accent-tint'
                      : 'nova-interactive-card nova-surface'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleOption(opt.key)}
                    className="flex w-full items-center gap-3.5 p-3.5 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        isChecked
                          ? 'border-[#CDE8DF] text-[#141C2B]'
                          : 'border-white/25 bg-black/30'
                      }`}
                      style={isChecked ? { backgroundColor: 'var(--nova-accent)' } : undefined}
                    >
                      {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/30 nova-accent-icon">
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#CDE8DF]">{opt.title}</span>
                        {opt.requiresAiSeparation ? (
                          <span className="rounded-md bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-300">
                            AI Engine Pending
                          </span>
                        ) : coverMissing ? (
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            No Embedded Art
                          </span>
                        ) : (
                          <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            Ready
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#8EB2BE]">
                        {coverMissing
                          ? 'No embedded cover artwork found in this uploaded audio file.'
                          : opt.subtitle}
                      </p>
                    </div>
                  </button>

                  {/* Specific Instrument Choices */}
                  {opt.key === 'specific_instrument' && isChecked && (
                    <div className="border-t border-white/10 px-4 py-3 bg-black/25 rounded-b-2xl space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider nova-accent-text">
                        Select Instrument Stems
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {SPECIFIC_INSTRUMENT_STEMS.map((stem) => {
                          const active = selectedInstruments.includes(stem.id);
                          return (
                            <button
                              key={stem.id}
                              type="button"
                              onClick={() => toggleInstrument(stem.id)}
                              title={stem.description}
                              className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                                active
                                  ? 'nova-accent-tint'
                                  : 'nova-surface-elevated border-white/15 text-[#8EB2BE] hover:border-white/30'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  active
                                    ? 'border-white/60 text-[#0B111C]'
                                    : 'border-white/30'
                                }`}
                                style={active ? { backgroundColor: 'var(--nova-accent)' } : undefined}
                              >
                                {active && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <span className="truncate">{stem.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Feedback / AI Separation Status Banner */}
          {feedback && (
            <div className="space-y-2 pt-1">
              {feedback.completed.length > 0 && (
                <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Completed Downloads</span>
                  </div>
                  {feedback.completed.map((msg) => (
                    <p key={msg} className="pl-6">
                      {msg}
                    </p>
                  ))}
                </div>
              )}

              {feedback.unavailable.length > 0 && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-100 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-amber-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>AI Audio Separation Status</span>
                  </div>
                  {feedback.unavailable.map((msg) => (
                    <p key={msg} className="pl-6 leading-relaxed">
                      {msg}
                    </p>
                  ))}
                  <p className="pl-6 pt-1 text-[11px] text-amber-200/80">
                    {aiCapabilities.engineName}: No fake separated audio files were generated.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="nova-surface flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
          <span className="text-xs text-[#8EB2BE]">
            {selected.length} {selected.length === 1 ? 'option' : 'options'} selected
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDownloadModalTrack(null)}
              className="rounded-xl border border-[#5B91A3]/30 px-4 py-2 text-xs font-semibold text-[#CDE8DF] hover:bg-[#304B63]/40 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selected.length === 0 || processing}
              onClick={() => void handleDownloadSelected()}
              className="nova-accent-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {processing ? 'Processing...' : 'Download Selected'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
