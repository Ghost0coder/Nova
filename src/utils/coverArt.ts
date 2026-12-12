type CoverMotif = 'waves' | 'bolt' | 'rings' | 'prism' | 'horizon' | 'vinyl';

interface CoverArtOptions {
  seed: number;
  bgStart: string;
  bgEnd: string;
  accent: string;
  highlight: string;
  motif: CoverMotif;
}

/**
 * Creates a crisp, deterministic SVG album cover data URI so every catalog song
 * displays unique artwork immediately with zero external asset requests.
 */
export function createTrackCoverArt({
  seed,
  bgStart,
  bgEnd,
  accent,
  highlight,
  motif,
}: CoverArtOptions): string {
  const gradId = `g${seed}`;
  const glowId = `r${seed}`;
  const shiftX = (seed * 17) % 24;
  const shiftY = (seed * 13) % 20;

  let shapeSvg = '';
  if (motif === 'waves') {
    shapeSvg = `
      <path d="M8 90 Q 34 ${58 + (seed % 14)}, 64 78 T 120 68" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
      <path d="M8 104 Q 40 ${76 + (seed % 12)}, 72 94 T 120 86" fill="none" stroke="${highlight}" stroke-width="3.5" stroke-linecap="round" opacity="0.75"/>
      <circle cx="${84 - shiftX / 2}" cy="${36 + shiftY / 2}" r="18" fill="url(#${glowId})" opacity="0.9"/>`;
  } else if (motif === 'bolt') {
    shapeSvg = `
      <polygon points="72,18 42,66 64,66 54,110 90,58 67,58" fill="${accent}" opacity="0.92"/>
      <circle cx="64" cy="64" r="42" fill="none" stroke="${highlight}" stroke-width="2.5" stroke-dasharray="10 7" opacity="0.55"/>`;
  } else if (motif === 'rings') {
    shapeSvg = `
      <circle cx="64" cy="64" r="42" fill="none" stroke="${accent}" stroke-width="3" opacity="0.5"/>
      <circle cx="64" cy="64" r="29" fill="none" stroke="${highlight}" stroke-width="4" opacity="0.75"/>
      <circle cx="64" cy="64" r="14" fill="${accent}" opacity="0.88"/>`;
  } else if (motif === 'prism') {
    shapeSvg = `
      <polygon points="64,20 104,96 24,96" fill="none" stroke="${highlight}" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>
      <polygon points="64,38 90,88 38,88" fill="${accent}" opacity="0.35"/>
      <line x1="14" y1="74" x2="114" y2="48" stroke="${accent}" stroke-width="3" opacity="0.7"/>`;
  } else if (motif === 'horizon') {
    shapeSvg = `
      <circle cx="64" cy="58" r="26" fill="url(#${glowId})" opacity="0.95"/>
      <rect x="0" y="70" width="128" height="58" fill="rgba(6,10,20,0.45)"/>
      <line x1="12" y1="78" x2="116" y2="78" stroke="${accent}" stroke-width="3" opacity="0.85"/>
      <line x1="22" y1="90" x2="106" y2="90" stroke="${highlight}" stroke-width="2.5" opacity="0.65"/>
      <line x1="34" y1="102" x2="94" y2="102" stroke="${accent}" stroke-width="2" opacity="0.45"/>`;
  } else {
    shapeSvg = `
      <circle cx="64" cy="64" r="40" fill="rgba(0,0,0,0.45)" stroke="${accent}" stroke-width="3.5"/>
      <circle cx="64" cy="64" r="26" fill="none" stroke="${highlight}" stroke-width="1.5" opacity="0.55"/>
      <circle cx="64" cy="64" r="13" fill="url(#${glowId})"/>
      <circle cx="64" cy="64" r="4" fill="#0B111E"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient><radialGradient id="${glowId}" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="${highlight}"/><stop offset="100%" stop-color="${accent}"/></radialGradient></defs><rect width="128" height="128" rx="18" fill="url(#${gradId})"/><circle cx="${26 + shiftX}" cy="${24 + shiftY}" r="36" fill="${accent}" opacity="0.18"/>${shapeSvg}</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
