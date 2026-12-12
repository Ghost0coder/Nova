import { memo, useRef } from 'react';
import { DjDeckState, DjEqState, DjMeterReading } from '../../types/dj';
import { RotaryKnob } from './RotaryKnob';
import { StereoVuMeter } from './StereoVuMeter';

interface DjCenterMixerProps {
  deckA: DjDeckState;
  deckB: DjDeckState;
  crossfader: number; // -1 to 1
  meterA: DjMeterReading;
  meterB: DjMeterReading;
  onChangeCrossfader: (val: number) => void;
  onChangeVolume: (deckId: 'A' | 'B', vol: number) => void;
  onChangeGainDb: (deckId: 'A' | 'B', db: number) => void;
  onChangeEq: (deckId: 'A' | 'B', band: keyof DjEqState, db: number) => void;
  onChangeFilter: (deckId: 'A' | 'B', val: number) => void;
}

function formatDb(db: number): string {
  if (db <= -23.5) return 'KILL';
  return `${db > 0 ? '+' : ''}${db.toFixed(0)}dB`;
}

function formatFilter(val: number): string {
  if (Math.abs(val) < 0.03) return 'FLAT';
  if (val < 0) return `LPF ${Math.round(Math.abs(val) * 100)}%`;
  return `HPF ${Math.round(val * 100)}%`;
}

interface ChannelFaderProps {
  label: string;
  value: number;
  accentColor: string;
  onChange: (val: number) => void;
}

function ChannelFader({ label, value, accentColor, onChange }: ChannelFaderProps) {
  const railRef = useRef<HTMLDivElement>(null);

  const updateFromClientY = (clientY: number) => {
    const el = railRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    onChange(Number(ratio.toFixed(2)));
  };

  const pct = Math.max(0, Math.min(100, value * 100));

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        ref={railRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        onDoubleClick={() => onChange(1)}
        onPointerDown={(e) => {
          updateFromClientY(e.clientY);
          const onMove = (ev: PointerEvent) => updateFromClientY(ev.clientY);
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(1, Number((value + 0.05).toFixed(2))));
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(0, Number((value - 0.05).toFixed(2))));
          }
        }}
        title={`${label} (${Math.round(pct)}%) · Double-click for 100%`}
        className="relative flex h-[92px] w-7 cursor-ns-resize items-center justify-center touch-none"
      >
        <div className="h-full w-1.5 rounded-full bg-[#1C212E] overflow-hidden flex flex-col justify-end">
          <div
            className="w-full rounded-full"
            style={{ height: `${pct}%`, backgroundColor: accentColor }}
          />
        </div>
        {/* Physical DJ Channel Fader Cap */}
        <div
          className="pointer-events-none absolute left-1/2 flex h-5 w-6 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded border border-white/40 bg-gradient-to-b from-[#374151] to-[#111827] shadow-md"
          style={{ bottom: `${pct}%` }}
        >
          <span className="h-0.5 w-3.5 rounded-full bg-white/80" />
        </div>
      </div>
      <span className="font-mono text-[9px] font-bold text-[#D1D5DB]">{Math.round(pct)}%</span>
    </div>
  );
}

/**
 * Center 2-Channel DJ Mixer with Gain/Trim, 3-Band EQ knobs, Bi-polar LPF/HPF Filters,
 * Stereo L/R Peak-Hold VU Meters, Channel Volume Faders, and Horizontal Crossfader.
 */
export const DjCenterMixer = memo(function DjCenterMixer({
  deckA,
  deckB,
  crossfader,
  meterA,
  meterB,
  onChangeCrossfader,
  onChangeVolume,
  onChangeGainDb,
  onChangeEq,
  onChangeFilter,
}: DjCenterMixerProps) {
  const xfPct = ((crossfader + 1) / 2) * 100;

  return (
    <section
      aria-label="Center DJ Mixer"
      className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0B0E15]/95 p-2.5 shadow-xl"
    >
      {/* Mixer Header */}
      <div className="mb-1.5 flex items-center justify-between border-b border-white/[0.07] pb-1">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-white">
          Mixer EQ
        </span>
        <span className="font-mono text-[9px] text-[#6B7280]">CH A · CH B</span>
      </div>

      {/* Main 2-Channel Strips + Center Stereo VU Meters */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-1.5">
        {/* Channel A Column */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-300">
            CH A
          </span>
          <RotaryKnob
            label="Gain"
            value={deckA.gainDb}
            min={-12}
            max={12}
            defaultValue={0}
            step={0.5}
            accentColor="#22D3EE"
            size="sm"
            formatValue={formatDb}
            onChange={(v) => onChangeGainDb('A', v)}
          />
          <RotaryKnob
            label="High"
            value={deckA.eq.high}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#38BDF8"
            size="sm"
            badgeText="K"
            badgeActive={deckA.eq.high <= -23.5}
            onBadgeClick={() => onChangeEq('A', 'high', deckA.eq.high <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('A', 'high', v)}
          />
          <RotaryKnob
            label="Mid"
            value={deckA.eq.mid}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#38BDF8"
            size="sm"
            badgeText="K"
            badgeActive={deckA.eq.mid <= -23.5}
            onBadgeClick={() => onChangeEq('A', 'mid', deckA.eq.mid <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('A', 'mid', v)}
          />
          <RotaryKnob
            label="Low"
            value={deckA.eq.low}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#38BDF8"
            size="sm"
            badgeText="K"
            badgeActive={deckA.eq.low <= -23.5}
            onBadgeClick={() => onChangeEq('A', 'low', deckA.eq.low <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('A', 'low', v)}
          />
          <RotaryKnob
            label="Filter"
            value={deckA.filterValue}
            min={-1}
            max={1}
            defaultValue={0}
            step={0.04}
            accentColor={deckA.filterValue < 0 ? '#60A5FA' : '#22D3EE'}
            size="md"
            formatValue={formatFilter}
            onChange={(v) => onChangeFilter('A', v)}
          />
        </div>

        {/* Center Stereo VU Meters & Channel Volume Faders */}
        <div className="flex flex-col items-center justify-between gap-2 px-1">
          <div className="flex items-start gap-1.5">
            <StereoVuMeter reading={meterA} label="A" segments={13} compact />
            <StereoVuMeter reading={meterB} label="B" segments={13} compact />
          </div>

          <div className="flex items-end gap-2">
            <ChannelFader
              label="Channel A Volume"
              value={deckA.volume}
              accentColor="#22D3EE"
              onChange={(vol) => onChangeVolume('A', vol)}
            />
            <ChannelFader
              label="Channel B Volume"
              value={deckB.volume}
              accentColor="#EC4899"
              onChange={(vol) => onChangeVolume('B', vol)}
            />
          </div>
        </div>

        {/* Channel B Column */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="rounded bg-pink-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-pink-300">
            CH B
          </span>
          <RotaryKnob
            label="Gain"
            value={deckB.gainDb}
            min={-12}
            max={12}
            defaultValue={0}
            step={0.5}
            accentColor="#EC4899"
            size="sm"
            formatValue={formatDb}
            onChange={(v) => onChangeGainDb('B', v)}
          />
          <RotaryKnob
            label="High"
            value={deckB.eq.high}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#C084FC"
            size="sm"
            badgeText="K"
            badgeActive={deckB.eq.high <= -23.5}
            onBadgeClick={() => onChangeEq('B', 'high', deckB.eq.high <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('B', 'high', v)}
          />
          <RotaryKnob
            label="Mid"
            value={deckB.eq.mid}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#C084FC"
            size="sm"
            badgeText="K"
            badgeActive={deckB.eq.mid <= -23.5}
            onBadgeClick={() => onChangeEq('B', 'mid', deckB.eq.mid <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('B', 'mid', v)}
          />
          <RotaryKnob
            label="Low"
            value={deckB.eq.low}
            min={-24}
            max={12}
            defaultValue={0}
            step={1}
            accentColor="#C084FC"
            size="sm"
            badgeText="K"
            badgeActive={deckB.eq.low <= -23.5}
            onBadgeClick={() => onChangeEq('B', 'low', deckB.eq.low <= -23.5 ? 0 : -24)}
            formatValue={formatDb}
            onChange={(v) => onChangeEq('B', 'low', v)}
          />
          <RotaryKnob
            label="Filter"
            value={deckB.filterValue}
            min={-1}
            max={1}
            defaultValue={0}
            step={0.04}
            accentColor={deckB.filterValue < 0 ? '#A855F7' : '#EC4899'}
            size="md"
            formatValue={formatFilter}
            onChange={(v) => onChangeFilter('B', v)}
          />
        </div>
      </div>

      {/* Horizontal Crossfader Bridge */}
      <div className="mt-2.5 rounded-lg border border-white/10 bg-[#080A0F] px-2.5 py-2">
        <div className="mb-1 flex items-center justify-between text-[9px] font-bold">
          <button
            type="button"
            onClick={() => onChangeCrossfader(-1)}
            className={`rounded px-1.5 py-0.5 transition ${
              crossfader <= -0.85 ? 'bg-cyan-500/25 text-cyan-300' : 'text-cyan-400/70 hover:text-cyan-300'
            }`}
            title="Snap crossfader to Deck A"
          >
            A
          </button>
          <button
            type="button"
            onClick={() => onChangeCrossfader(0)}
            className="font-mono text-[#9CA3AF] hover:text-white"
            title="Center crossfader (50/50)"
          >
            XFADE {crossfader === 0 ? 'CENTER' : crossfader < 0 ? `A ${Math.round(Math.abs(crossfader) * 100)}%` : `B ${Math.round(crossfader * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => onChangeCrossfader(1)}
            className={`rounded px-1.5 py-0.5 transition ${
              crossfader >= 0.85 ? 'bg-pink-500/25 text-pink-300' : 'text-pink-400/70 hover:text-pink-300'
            }`}
            title="Snap crossfader to Deck B"
          >
            B
          </button>
        </div>

        <div className="relative flex items-center py-1">
          <div className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-gradient-to-r from-cyan-500/40 via-white/20 to-pink-500/40" />
          <input
            type="range"
            min={-1}
            max={1}
            step={0.02}
            value={crossfader}
            onDoubleClick={() => onChangeCrossfader(0)}
            onChange={(e) => onChangeCrossfader(Number(e.target.value))}
            aria-label="DJ Crossfader"
            data-dj-crossfader="true"
            className="relative z-10 w-full cursor-ew-resize accent-white"
            style={{
              background: `linear-gradient(to right, #22D3EE 0%, #FFFFFF ${xfPct}%, #EC4899 100%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
        </div>
      </div>
    </section>
  );
});
