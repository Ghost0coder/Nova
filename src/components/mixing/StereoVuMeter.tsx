import { DjMeterReading } from '../../types/dj';

interface StereoVuMeterProps {
  reading: DjMeterReading;
  label?: string;
  segments?: number;
  orientation?: 'vertical' | 'horizontal';
  compact?: boolean;
}

/**
 * Multi-zone Stereo L/R LED VU meter with green, yellow/amber, and red zones plus peak/clip indicators.
 */
export function StereoVuMeter({
  reading,
  label,
  segments = 14,
  orientation = 'vertical',
  compact = false,
}: StereoVuMeterProps) {
  const { left, right, peakLeft, peakRight, clip } = reading;

  const getSegmentColor = (ratio: number, lit: boolean, isPeak: boolean) => {
    const isRed = ratio >= 0.85;
    const isYellow = ratio >= 0.62 && ratio < 0.85;
    if (!lit && !isPeak) {
      if (isRed) return 'rgba(239, 68, 68, 0.14)';
      if (isYellow) return 'rgba(234, 179, 8, 0.14)';
      return 'rgba(34, 197, 94, 0.14)';
    }
    if (isRed) return '#EF4444';
    if (isYellow) return '#FACC15';
    return '#22C55E';
  };

  if (orientation === 'horizontal') {
    const channels = [
      { ch: 'L', level: left, peak: peakLeft },
      { ch: 'R', level: right, peak: peakRight },
    ];
    return (
      <div className="flex flex-col gap-1" data-vu-meter={label ?? 'stereo'}>
        <div className="flex items-center justify-between gap-2">
          {label && (
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#9CA3AF]">
              {label}
            </span>
          )}
          <span
            className={`rounded px-1 text-[8px] font-bold tracking-wider ${
              clip
                ? 'bg-red-500 text-white shadow-[0_0_8px_#EF4444]'
                : 'bg-white/5 text-[#6B7280]'
            }`}
          >
            {clip ? 'CLIP' : 'PK'}
          </span>
        </div>
        {channels.map(({ ch, level, peak }) => (
          <div key={ch} className="flex items-center gap-1.5">
            <span className="w-2.5 font-mono text-[8px] font-bold text-[#6B7280]">{ch}</span>
            <div className="flex flex-1 items-center gap-[2px]">
              {Array.from({ length: segments }).map((_, idx) => {
                const segRatio = (idx + 1) / segments;
                const lit = level >= segRatio - 0.04;
                const peakIndex = Math.min(segments - 1, Math.floor(peak * segments));
                const isPeak = peak > 0.04 && idx === peakIndex;
                return (
                  <div
                    key={idx}
                    className="h-2 flex-1 rounded-[1px] transition-colors duration-75"
                    style={{
                      backgroundColor: getSegmentColor(segRatio, lit, isPeak),
                    }}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const barW = compact ? 'w-[7px]' : 'w-[9px]';
  const segH = compact ? 'h-[4px]' : 'h-[5px]';

  return (
    <div className="flex flex-col items-center gap-1" data-vu-meter={label ?? 'stereo'}>
      {label && (
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#9CA3AF]">
          {label}
        </span>
      )}
      <div className="flex items-end gap-[3px] rounded-md border border-white/10 bg-[#0A0C10] px-1.5 py-1.5">
        {[
          { ch: 'L', level: left, peak: peakLeft },
          { ch: 'R', level: right, peak: peakRight },
        ].map(({ ch, level, peak }) => (
          <div key={ch} className="flex flex-col items-center gap-[2px]">
            {/* Top clip LED */}
            <div
              className={`${barW} h-1.5 rounded-[1px] transition-all duration-100`}
              style={{
                backgroundColor: peak >= 0.94 || clip ? '#EF4444' : 'rgba(239, 68, 68, 0.18)',
                boxShadow: peak >= 0.94 || clip ? '0 0 6px #EF4444' : undefined,
              }}
              title="Clip / Peak Indicator"
            />
            {/* Segments top-down */}
            <div className="flex flex-col-reverse gap-[2px]">
              {Array.from({ length: segments }).map((_, idx) => {
                const segRatio = (idx + 1) / segments;
                const lit = level >= segRatio - 0.04;
                const peakIndex = Math.min(segments - 1, Math.floor(peak * segments));
                const isPeak = peak > 0.04 && idx === peakIndex;
                return (
                  <div
                    key={idx}
                    className={`${barW} ${segH} rounded-[1px] transition-colors duration-75`}
                    style={{
                      backgroundColor: getSegmentColor(segRatio, lit, isPeak),
                      boxShadow:
                        lit && segRatio >= 0.85 ? '0 0 4px rgba(239,68,68,0.6)' : undefined,
                    }}
                  />
                );
              })}
            </div>
            <span className="font-mono text-[8px] font-bold text-[#6B7280]">{ch}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
