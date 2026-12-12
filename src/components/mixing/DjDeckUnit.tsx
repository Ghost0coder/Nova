import { memo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Disc,
  Lock,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Square,
  Unlock,
} from 'lucide-react';
import { DawMediaItem } from '../../types/daw';
import { DjDeckState } from '../../types/dj';
import { DjDeckWaveform } from './DjDeckWaveform';
import { DjJogWheel } from './DjJogWheel';

interface DjDeckUnitProps {
  deck: DjDeckState;
  audioBuffer?: AudioBuffer;
  fallbackPeaks?: number[];
  mediaItems: DawMediaItem[];
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (sec: number) => void;
  onCue: () => void;
  onSetCue: () => void;
  onSync: () => void;
  onTriggerHotCue: (slot: number) => void;
  onClearHotCue: (slot: number) => void;
  onToggleLoop: (beats?: number) => void;
  onChangeTempo: (pct: number) => void;
  onToggleKeyLock: () => void;
  keyLockSupported: boolean;
  onToggleVinylMode: () => void;
  onGrabJog: (isVinylTouch: boolean) => void;
  onScratchDelta: (deltaDeg: number, vel: number, isVinylTouch: boolean) => void;
  onReleaseJog: () => void;
  onPrevNextTrack: (dir: -1 | 1) => void;
  onDropMediaOnDeck: (mediaId: string) => void;
  onAddDeckToTimeline: () => void;
}

function formatDeckTime(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const DjDeckUnit = memo(function DjDeckUnit({
  deck,
  audioBuffer,
  fallbackPeaks,
  mediaItems,
  onTogglePlay,
  onStop,
  onSeek,
  onCue,
  onSetCue,
  onSync,
  onTriggerHotCue,
  onClearHotCue,
  onToggleLoop,
  onChangeTempo,
  onToggleKeyLock,
  keyLockSupported,
  onToggleVinylMode,
  onGrabJog,
  onScratchDelta,
  onReleaseJog,
  onPrevNextTrack,
  onDropMediaOnDeck,
  onAddDeckToTimeline,
}: DjDeckUnitProps) {
  const isA = deck.id === 'A';
  const accent = isA ? '#22D3EE' : '#EC4899';
  const secondary = isA ? '#3B82F6' : '#A855F7';
  const rate = Math.max(0.5, Math.min(1.8, 1 + deck.tempoPct / 100));
  const effectiveBpm = deck.baseBpm * rate;
  const semitoneShift = deck.keyLock ? 0 : 12 * Math.log2(rate);
  const remainingSec = Math.max(0, deck.durationSec - deck.currentTimeSec);
  const progressRatio = deck.durationSec > 0 ? deck.currentTimeSec / deck.durationSec : 0;

  return (
    <section
      data-dj-deck={deck.id}
      aria-label={`DJ Deck ${deck.id}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-nova-media-id')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        const mediaId = e.dataTransfer.getData('application/x-nova-media-id');
        if (mediaId) {
          e.preventDefault();
          onDropMediaOnDeck(mediaId);
        }
      }}
      className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border bg-[#0E1118]/95 p-2.5 shadow-lg transition-shadow"
      style={{
        borderColor: deck.isPlaying ? `${accent}66` : 'rgba(255,255,255,0.09)',
        boxShadow: deck.isPlaying
          ? `0 0 24px -10px ${accent}66`
          : '0 10px 28px -12px rgba(0,0,0,0.7)',
      }}
    >
      {/* Deck Header: Identity, Loaded Track, Nav, BPM & Key */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black text-[#080B12]"
            style={{
              background: `linear-gradient(135deg, ${accent}, ${secondary})`,
              boxShadow: `0 0 12px -2px ${accent}88`,
            }}
          >
            {deck.id}
          </span>

          {deck.artworkUrl ? (
            <img
              src={deck.artworkUrl}
              alt={deck.title}
              className="h-8 w-8 shrink-0 rounded-md object-cover border border-white/10"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/5 text-[#6B7280]">
              <Disc className="h-4 w-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-bold text-white">{deck.title}</p>
              <span className="shrink-0 rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[8px] font-bold text-[#9CA3AF]">
                {deck.format}
              </span>
            </div>
            <p className="truncate text-[10px] text-[#9CA3AF]">{deck.artist}</p>
          </div>
        </div>

        {/* Navigation + Telemetry HUD */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-md border border-white/10 bg-[#151822]">
            <button
              type="button"
              onClick={() => onPrevNextTrack(-1)}
              disabled={mediaItems.length === 0}
              className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-40"
              title="Previous track from library"
              aria-label={`Deck ${deck.id} previous track`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onPrevNextTrack(1)}
              disabled={mediaItems.length === 0}
              className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-40 border-l border-white/10"
              title="Next track from library"
              aria-label={`Deck ${deck.id} next track`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddDeckToTimeline}
            disabled={!deck.mediaId}
            className="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-white/10 bg-[#151822] px-1.5 py-1 text-[9px] font-semibold text-[#D1D5DB] hover:border-white/25 hover:text-white disabled:opacity-40"
            title="Send deck track to Multitrack Timeline below"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>TL</span>
          </button>
        </div>
      </div>

      {/* Digital LCD Telemetry Strip: Time | Remaining | Key | Live BPM | Tempo % */}
      <div className="mb-2 grid grid-cols-4 gap-1.5 rounded-lg border border-white/[0.07] bg-[#080A0F] px-2.5 py-1.5 font-mono">
        <div>
          <span className="block text-[8px] font-sans uppercase tracking-wider text-[#6B7280]">
            Elapsed
          </span>
          <span className="text-[11px] font-bold text-white" data-deck-time={deck.id}>
            {formatDeckTime(deck.currentTimeSec)}
          </span>
        </div>
        <div>
          <span className="block text-[8px] font-sans uppercase tracking-wider text-[#6B7280]">
            Remain
          </span>
          <span className="text-[11px] font-semibold text-[#9CA3AF]">
            -{formatDeckTime(remainingSec)}
          </span>
        </div>
        <div>
          <span className="block text-[8px] font-sans uppercase tracking-wider text-[#6B7280]">
            Key {deck.keyLock ? '🔒' : `${semitoneShift >= 0 ? '+' : ''}${semitoneShift.toFixed(1)}st`}
          </span>
          <span className="text-[11px] font-bold" style={{ color: secondary }}>
            {deck.musicalKey}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[8px] font-sans uppercase tracking-wider text-[#6B7280]">
            BPM ({deck.tempoPct >= 0 ? '+' : ''}
            {deck.tempoPct.toFixed(1)}%)
          </span>
          <span className="text-[11px] font-extrabold" style={{ color: accent }} data-deck-bpm={deck.id}>
            {effectiveBpm.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Color-Coded Real Audio Waveform + Beat Grid + Overview */}
      <div className="mb-2.5">
        <DjDeckWaveform
          deckId={deck.id}
          audioBuffer={audioBuffer}
          fallbackPeaks={fallbackPeaks}
          durationSec={deck.durationSec}
          currentTimeSec={deck.currentTimeSec}
          baseBpm={deck.baseBpm}
          cuePointSec={deck.cuePointSec}
          hotCues={deck.hotCues}
          loopActive={deck.loopActive}
          loopStartSec={deck.loopStartSec}
          loopEndSec={deck.loopEndSec}
          isPlaying={deck.isPlaying}
          onSeek={onSeek}
        />
      </div>

      {/* Main Platter + Transport / Hot Cues / Loops + Pitch Fader */}
      <div
        className={`flex flex-wrap items-center justify-between gap-1.5 min-[1400px]:gap-2.5 ${
          isA ? '' : 'sm:flex-row-reverse'
        }`}
      >
        {/* Performance Pads, Loops & Transport */}
        <div className="flex flex-[1_1_168px] min-w-[168px] flex-col gap-2">
          {/* 4 Hot Cues */}
          <div>
            <div className="mb-1 flex items-center justify-between text-[8px] font-bold uppercase tracking-wider text-[#6B7280]">
              <span>Hot Cues</span>
              <span>Right-click clears</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((slot) => {
                const hc = deck.hotCues.find((c) => c.slot === slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onTriggerHotCue(slot)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onClearHotCue(slot);
                    }}
                    title={
                      hc
                        ? `Jump to Hot Cue ${slot} (${hc.timeSec.toFixed(1)}s) · Right-click to clear`
                        : `Set Hot Cue ${slot} at ${deck.currentTimeSec.toFixed(1)}s`
                    }
                    className="rounded-md border py-1 text-[10px] font-bold transition"
                    style={
                      hc
                        ? {
                            backgroundColor: `${hc.color}28`,
                            borderColor: hc.color,
                            color: '#FFFFFF',
                            boxShadow: `0 0 8px -2px ${hc.color}`,
                          }
                        : {
                            backgroundColor: '#151822',
                            borderColor: 'rgba(255,255,255,0.1)',
                            color: '#6B7280',
                          }
                    }
                  >
                    {hc ? `HC${slot}` : `${slot}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Beat Loop Controls */}
          <div>
            <div className="mb-1 flex items-center justify-between text-[8px] font-bold uppercase tracking-wider text-[#6B7280]">
              <span>Auto Loop</span>
              {deck.loopActive && (
                <span style={{ color: accent }} className="font-mono">
                  {deck.loopBeats}B ON
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[0.5, 1, 2, 4, 8].map((beats) => {
                const active = deck.loopActive && deck.loopBeats === beats;
                return (
                  <button
                    key={beats}
                    type="button"
                    onClick={() => onToggleLoop(beats)}
                    className="rounded border py-1 font-mono text-[9px] font-bold transition"
                    style={
                      active
                        ? {
                            backgroundColor: `${accent}26`,
                            borderColor: accent,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: '#141720',
                            borderColor: 'rgba(255,255,255,0.09)',
                            color: '#9CA3AF',
                          }
                    }
                  >
                    {beats === 0.5 ? '½' : beats}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transport Row: PLAY/PAUSE | STOP | CUE | SET | LOOP | SYNC */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!deck.mediaId}
              data-deck-play={deck.id}
              aria-label={deck.isPlaying ? `Pause Deck ${deck.id}` : `Play Deck ${deck.id}`}
              className="flex h-8 w-8 2xl:h-9 2xl:w-10 shrink-0 items-center justify-center rounded-lg border font-bold transition disabled:opacity-40"
              style={
                deck.isPlaying
                  ? {
                      backgroundColor: accent,
                      borderColor: '#FFFFFF',
                      color: '#080B12',
                      boxShadow: `0 0 16px -2px ${accent}`,
                    }
                  : {
                      backgroundColor: '#181C26',
                      borderColor: `${accent}88`,
                      color: accent,
                    }
              }
            >
              {deck.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onStop}
              disabled={!deck.mediaId}
              data-deck-stop={deck.id}
              aria-label={`Stop Deck ${deck.id}`}
              title="Stop playback and return to start"
              className="flex h-8 w-7 2xl:h-9 2xl:w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#151822] text-[#D1D5DB] hover:border-rose-400/50 hover:text-white disabled:opacity-40 transition"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCue}
              disabled={!deck.mediaId}
              data-deck-cue={deck.id}
              className="flex h-8 2xl:h-9 flex-1 min-w-0 items-center justify-center rounded-lg border border-amber-500/45 bg-amber-500/15 px-1 text-[9px] 2xl:text-[10px] font-extrabold tracking-wider text-amber-300 hover:bg-amber-500/25 disabled:opacity-40 transition"
              title={`CUE (${deck.cuePointSec.toFixed(1)}s): Pause & jump to cue, or set if moved`}
            >
              CUE
            </button>

            <button
              type="button"
              onClick={onSetCue}
              disabled={!deck.mediaId}
              className="h-8 2xl:h-9 rounded-lg border border-white/10 bg-[#151822] px-1.5 2xl:px-2 text-[9px] font-bold text-[#9CA3AF] hover:text-white disabled:opacity-40"
              title="Mark Cue point at current playback position"
            >
              SET
            </button>

            <button
              type="button"
              onClick={() => onToggleLoop()}
              disabled={!deck.mediaId}
              className={`flex h-8 2xl:h-9 items-center justify-center rounded-lg border px-1.5 2xl:px-2 text-[9px] font-bold transition ${
                deck.loopActive
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-[#151822] text-[#9CA3AF] hover:text-white'
              }`}
              title="Toggle active loop"
            >
              <Repeat className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" />
            </button>

            <button
              type="button"
              onClick={onSync}
              disabled={!deck.mediaId}
              data-deck-sync={deck.id}
              className="h-8 2xl:h-9 rounded-lg border border-white/15 bg-[#171B26] px-1.5 2xl:px-2 text-[9px] font-extrabold tracking-wider text-[#E5E7EB] hover:border-cyan-400/60 hover:text-white disabled:opacity-40 transition"
              title="Sync BPM to opposite deck"
            >
              SYNC
            </button>
          </div>
        </div>

        {/* Center Interactive Jog Wheel */}
        <div className="shrink-0">
          <DjJogWheel
            deckId={deck.id}
            angleDeg={deck.jogAngleDeg}
            isPlaying={deck.isPlaying}
            vinylMode={deck.vinylMode}
            title={deck.title}
            artworkUrl={deck.artworkUrl}
            bpm={effectiveBpm}
            progressRatio={progressRatio}
            accentColor={accent}
            secondaryColor={secondary}
            onGrabJog={onGrabJog}
            onScratchDelta={onScratchDelta}
            onReleaseJog={onReleaseJog}
            onToggleVinylMode={onToggleVinylMode}
          />
        </div>

        {/* Tempo / Pitch Fader + Reset + Master Tempo Key Lock */}
        <div className="flex w-[46px] min-[1400px]:w-[54px] shrink-0 flex-col items-center justify-between gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D14] px-1 min-[1400px]:px-2 py-2">
          <span className="text-[8px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Tempo
          </span>

          <div className="relative flex h-[96px] items-center justify-center">
            <input
              type="range"
              min={-50}
              max={50}
              step={0.1}
              value={deck.tempoPct}
              onChange={(e) => onChangeTempo(Number(e.target.value))}
              aria-label={`Deck ${deck.id} Tempo Slider`}
              className="h-[88px] w-4 cursor-pointer accent-cyan-400"
              style={{
                writingMode: 'vertical-lr',
                direction: 'rtl',
                accentColor: accent,
              }}
            />
          </div>

          <span className="font-mono text-[9px] font-bold" style={{ color: accent }}>
            {deck.tempoPct >= 0 ? '+' : ''}
            {deck.tempoPct.toFixed(1)}%
          </span>

          <div className="flex flex-col gap-1 w-full">
            <button
              type="button"
              onClick={() => onChangeTempo(0)}
              disabled={deck.tempoPct === 0}
              className="inline-flex items-center justify-center gap-0.5 rounded bg-white/5 px-1.5 py-0.5 text-[8px] font-bold text-[#D1D5DB] hover:bg-white/10 disabled:opacity-40"
              title="Reset tempo to 0.0%"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>0%</span>
            </button>

            <button
              type="button"
              onClick={onToggleKeyLock}
              className={`inline-flex items-center justify-center gap-0.5 rounded border px-1.5 py-0.5 text-[8px] font-bold transition ${
                deck.keyLock
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-white/[0.03] text-[#6B7280] hover:text-white'
              }`}
              title={
                keyLockSupported
                  ? 'Master Tempo / Key Lock: preserves musical pitch when changing tempo'
                  : 'Key Lock enabled in state (browser preservesPitch support not reported)'
              }
            >
              {deck.keyLock ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
              <span>KEY</span>
            </button>
          </div>
        </div>
      </div>
      {/* Error notice for unsupported / unreadable audio files */}
      {deck.error && (
        <div className="mt-1.5 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[10px] font-medium text-rose-300">
          {deck.error}
        </div>
      )}
    </section>
  );
});
