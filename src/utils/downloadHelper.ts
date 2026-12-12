import { Track } from '../types/music';
import { getOrCreateTrackAudioUrl } from './synthAudio';

function slugifyTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'nova-track';
}

export function triggerTrackFileDownload(track: Track, suffix?: string): void {
  const url = getOrCreateTrackAudioUrl(track);
  const link = document.createElement('a');
  const safeBase = slugifyTitle(track.title);
  const ext = track.isUploaded && track.fileName ? track.fileName.split('.').pop() || 'mp3' : 'wav';
  link.href = url;
  link.download = `${safeBase}${suffix ? `-${suffix}` : ''}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Uploaded tracks only have cover artwork when embedded metadata artwork was extracted.
 * Built-in TuneWave catalog tracks always have studio cover artwork.
 */
export function hasTrackArtwork(track: Track): boolean {
  if (track.artworkUrl) return true;
  return !track.isUploaded;
}

export async function downloadTrackCoverArtwork(track: Track): Promise<boolean> {
  if (!hasTrackArtwork(track)) return false;

  const safeBase = slugifyTitle(track.title);

  if (track.artworkUrl && !track.artworkUrl.startsWith('data:image/svg+xml')) {
    const link = document.createElement('a');
    link.href = track.artworkUrl;
    link.download = `${safeBase}-cover.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  // Render high-res PNG cover card for catalog tracks
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, '#141C2B');
  grad.addColorStop(0.5, '#304B63');
  grad.addColorStop(1, track.accentColor || '#5B91A3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle geometric studio rings
  ctx.strokeStyle = 'rgba(205, 232, 223, 0.16)';
  ctx.lineWidth = 4;
  for (let r = 180; r <= 420; r += 80) {
    ctx.beginPath();
    ctx.arc(512, 460, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#CDE8DF';
  ctx.font = 'bold 56px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(track.title.slice(0, 28), 512, 760);

  ctx.fillStyle = 'rgba(205, 232, 223, 0.78)';
  ctx.font = '500 34px Inter, system-ui, sans-serif';
  ctx.fillText(`${track.artist} · ${track.album}`, 512, 825);

  ctx.fillStyle = 'rgba(91, 145, 163, 0.9)';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText('NOVA STUDIO', 512, 920);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase}-cover.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
