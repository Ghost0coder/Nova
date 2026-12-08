export function HeroHeadphonesArt() {
  return (
    <div className="relative flex items-center justify-center w-full max-w-[340px] sm:max-w-[380px] lg:w-[360px] xl:w-[400px] shrink-0 select-none">
      {/* Multi-color futuristic cyan, purple & magenta studio lighting */}
      <div className="pointer-events-none absolute -left-6 top-6 h-44 w-44 rounded-full bg-[#39C6D3]/30 blur-[70px]" />
      <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-[#A66BFA]/30 blur-[75px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-[#F36AB5]/25 blur-[65px]" />

      <div className="relative w-full aspect-[4/3] flex items-center justify-center">
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full drop-shadow-[0_20px_45px_rgba(0,0,0,0.65)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="nova-hp-band" x1="80" y1="30" x2="320" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#39C6D3" />
              <stop offset="50%" stopColor="#668FEA" />
              <stop offset="100%" stopColor="#F36AB5" />
            </linearGradient>
            <linearGradient id="nova-hp-shell" x1="120" y1="60" x2="290" y2="250" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#263852" />
              <stop offset="55%" stopColor="#172236" />
              <stop offset="100%" stopColor="#0E1523" />
            </linearGradient>
            <linearGradient id="nova-hp-ring-l" x1="75" y1="140" x2="145" y2="235" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#39C6D3" />
              <stop offset="100%" stopColor="#A66BFA" />
            </linearGradient>
            <linearGradient id="nova-hp-ring-r" x1="255" y1="140" x2="325" y2="235" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A66BFA" />
              <stop offset="100%" stopColor="#F36AB5" />
            </linearGradient>
            <linearGradient id="nova-hp-wave" x1="20" y1="220" x2="380" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#39C6D3" stopOpacity="0" />
              <stop offset="28%" stopColor="#39C6D3" stopOpacity="0.85" />
              <stop offset="52%" stopColor="#A66BFA" stopOpacity="0.95" />
              <stop offset="76%" stopColor="#F36AB5" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#F36AB5" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Holographic orbital sound rings behind headphones */}
          <ellipse
            cx="200"
            cy="168"
            rx="156"
            ry="66"
            stroke="url(#nova-hp-wave)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity="0.7"
          />
          <ellipse
            cx="200"
            cy="176"
            rx="128"
            ry="46"
            stroke="url(#nova-hp-band)"
            strokeWidth="1.2"
            opacity="0.45"
          />

          {/* Floating studio wave curve */}
          <path
            d="M24 218C68 184 96 246 142 204C186 164 214 242 258 198C302 154 334 228 376 196"
            stroke="url(#nova-hp-wave)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Headphone Arch / Outer Band */}
          <path
            d="M96 164V136C96 76 142 34 200 34C258 34 304 76 304 136V164"
            stroke="url(#nova-hp-shell)"
            strokeWidth="26"
            strokeLinecap="round"
          />
          {/* Inner Neon Rim Along Headband */}
          <path
            d="M96 160V136C96 78 142 38 200 38C258 38 304 78 304 136V160"
            stroke="url(#nova-hp-band)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Top Cushion */}
          <path
            d="M148 45C164 39 182 36 200 36C218 36 236 39 252 45"
            stroke="#CDE8DF"
            strokeOpacity="0.4"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Left Earcup Assembly */}
          <rect x="74" y="142" width="44" height="84" rx="22" fill="url(#nova-hp-shell)" stroke="url(#nova-hp-ring-l)" strokeWidth="2.5" />
          <rect x="114" y="149" width="16" height="70" rx="8" fill="#0B111E" stroke="#39C6D3" strokeOpacity="0.45" strokeWidth="1.5" />
          {/* Left Glowing Acoustic Ring */}
          <circle cx="96" cy="184" r="15" stroke="url(#nova-hp-ring-l)" strokeWidth="2.5" />
          <circle cx="96" cy="184" r="6" fill="#39C6D3" />

          {/* Right Earcup Assembly */}
          <rect x="282" y="142" width="44" height="84" rx="22" fill="url(#nova-hp-shell)" stroke="url(#nova-hp-ring-r)" strokeWidth="2.5" />
          <rect x="270" y="149" width="16" height="70" rx="8" fill="#0B111E" stroke="#F36AB5" strokeOpacity="0.45" strokeWidth="1.5" />
          {/* Right Glowing Acoustic Ring */}
          <circle cx="304" cy="184" r="15" stroke="url(#nova-hp-ring-r)" strokeWidth="2.5" />
          <circle cx="304" cy="184" r="6" fill="#F36AB5" />

          {/* Center Holographic Equalizer Core */}
          {[164, 176, 188, 200, 212, 224, 236].map((x, idx) => {
            const heights = [20, 36, 52, 66, 48, 32, 18];
            const colors = ['#39C6D3', '#5B91A3', '#668FEA', '#A66BFA', '#D0A6FF', '#F36AB5', '#FF9ACB'];
            const h = heights[idx];
            return (
              <rect
                key={x}
                x={x - 3}
                y={178 - h / 2}
                width="6"
                height={h}
                rx="3"
                fill={colors[idx]}
                opacity="0.9"
              />
            );
          })}

          {/* Subtle Neon Spark Nodes */}
          <circle cx="64" cy="112" r="3" fill="#39C6D3" />
          <circle cx="338" cy="108" r="3.5" fill="#F36AB5" />
          <circle cx="200" cy="24" r="2.5" fill="#A66BFA" />
        </svg>
      </div>
    </div>
  );
}
