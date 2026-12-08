import { MoodId } from '../../types/music';

interface MoodArtworkProps {
  moodId: MoodId;
  primary: string;
  secondary: string;
  isSelected: boolean;
}

export function MoodArtwork({ moodId, primary, secondary, isSelected }: MoodArtworkProps) {
  const gradId = `mood-grad-${moodId}`;
  const opacityClass = isSelected ? 'opacity-100' : 'opacity-85 group-hover:opacity-100';

  return (
    <div
      className={`relative h-20 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0B111E] transition-all duration-300 ${opacityClass}`}
    >
      {/* Soft radial neon backdrop */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle at 72% 38%, ${primary}40 0%, ${secondary}18 40%, rgba(11,17,30,0.95) 85%)`,
        }}
      />

      <svg
        viewBox="0 0 180 88"
        className="relative h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="180" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>

        {moodId === 'chill' && (
          <>
            <path
              d="M8 58C30 42 52 72 78 52C104 32 126 62 172 38"
              stroke={`url(#${gradId})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M12 68C38 54 62 76 92 60C118 46 142 66 172 50"
              stroke={secondary}
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="132" cy="30" r="14" stroke={`url(#${gradId})`} strokeWidth="2" />
            <circle cx="132" cy="30" r="6" fill={secondary} fillOpacity="0.55" />
          </>
        )}

        {moodId === 'rock' && (
          <>
            <path
              d="M14 66L44 36L60 50L94 18L114 38L164 14"
              stroke={`url(#${gradId})`}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M116 20L106 44H122L110 70L136 40H120L130 20H116Z"
              fill={`url(#${gradId})`}
              fillOpacity="0.85"
            />
            <circle cx="52" cy="64" r="10" stroke={secondary} strokeOpacity="0.45" strokeWidth="1.5" />
          </>
        )}

        {moodId === 'romance' && (
          <>
            <path
              d="M126 62C126 62 102 47 102 31C102 22.5 108.8 16 117 16C121.8 16 125.6 18.4 128 22C130.4 18.4 134.2 16 139 16C147.2 16 154 22.5 154 31C154 47 130 62 130 62H126Z"
              fill={`url(#${gradId})`}
              fillOpacity="0.32"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <circle cx="48" cy="46" r="22" stroke={primary} strokeOpacity="0.4" strokeWidth="1.5" />
            <circle cx="48" cy="46" r="12" stroke={secondary} strokeWidth="2" />
            <circle cx="48" cy="46" r="3.5" fill={secondary} />
          </>
        )}

        {moodId === 'sad' && (
          <>
            <path
              d="M108 26C108 18.5 114.2 13 121.8 13C128 13 133.2 16.8 135 22.2C136.4 21.6 138 21.3 139.6 21.3C146.4 21.3 152 26.8 152 33.6C152 40.4 146.4 45.8 139.6 45.8H113.5C106.5 45.8 101 40.3 101 33.4C101 29.8 102.7 26.5 105.4 24.4"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line x1="112" y1="54" x2="106" y2="68" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
            <line x1="126" y1="54" x2="120" y2="72" stroke={primary} strokeWidth="2" strokeLinecap="round" />
            <line x1="140" y1="54" x2="134" y2="68" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
            <path d="M18 64Q44 50 70 64" stroke={primary} strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {moodId === 'calm' && (
          <>
            <circle cx="128" cy="44" r="26" stroke={primary} strokeOpacity="0.35" strokeWidth="1.6" />
            <circle cx="128" cy="44" r="18" stroke={secondary} strokeOpacity="0.55" strokeWidth="1.8" />
            <circle cx="128" cy="44" r="9" fill={`url(#${gradId})`} fillOpacity="0.4" stroke={secondary} strokeWidth="2" />
            <path
              d="M16 64C34 56 54 56 76 44C64 62 44 70 16 64Z"
              fill={`url(#${gradId})`}
              fillOpacity="0.35"
              stroke={secondary}
              strokeWidth="1.8"
            />
          </>
        )}

        {moodId === 'energetic' && (
          <>
            {[22, 34, 46, 58, 70, 82, 94, 106, 118, 130, 142, 154].map((x, idx) => {
              const h = [20, 34, 48, 28, 56, 38, 62, 44, 54, 30, 42, 24][idx];
              return (
                <rect
                  key={x}
                  x={x}
                  y={72 - h}
                  width="6"
                  height={h}
                  rx="3"
                  fill={`url(#${gradId})`}
                  fillOpacity={idx % 2 === 0 ? 0.9 : 0.55}
                />
              );
            })}
          </>
        )}

        {moodId === 'party' && (
          <>
            <polygon points="128,12 162,74 94,74" fill={primary} fillOpacity="0.18" stroke={`url(#${gradId})`} strokeWidth="1.8" />
            <circle cx="128" cy="42" r="16" fill={`url(#${gradId})`} fillOpacity="0.35" stroke={secondary} strokeWidth="2" />
            <circle cx="44" cy="28" r="6" fill={primary} fillOpacity="0.7" />
            <circle cx="64" cy="56" r="9" stroke={secondary} strokeWidth="1.8" />
            <circle cx="28" cy="60" r="4" fill={secondary} />
          </>
        )}

        {moodId === 'focus' && (
          <>
            <circle cx="128" cy="44" r="26" stroke={primary} strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="6 4" />
            <circle cx="128" cy="44" r="17" stroke={secondary} strokeWidth="2" />
            <circle cx="128" cy="44" r="6" fill={`url(#${gradId})`} />
            <line x1="16" y1="44" x2="88" y2="44" stroke={`url(#${gradId})`} strokeWidth="2" strokeLinecap="round" />
            <circle cx="38" cy="44" r="4" fill={secondary} />
          </>
        )}
      </svg>
    </div>
  );
}
