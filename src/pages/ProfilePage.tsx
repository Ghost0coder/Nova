import { useState } from 'react';
import {
  Check,
  Headphones,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  User,
} from 'lucide-react';
import { useTuneWave } from '../context/TuneWaveContext';

export function ProfilePage() {
  const {
    profile,
    updateProfile,
    tracks,
    playlists,
    favouriteIds,
    mixTracks,
    addNotification,
  } = useTuneWave();

  const [savedBanner, setSavedBanner] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(true);
    addNotification('Profile Updated', 'Account settings and studio preferences saved.', 'system');
    window.setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* User Profile Header Card */}
      <section className="rounded-3xl border border-[#5B91A3]/30 bg-gradient-to-br from-[#141C2B] via-[#22364D] to-[#304B63] p-6 sm:p-8 text-[#CDE8DF] shadow-glow">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#5B91A3] via-[#38BDF8] to-[#7C3AED] text-2xl font-extrabold text-white shadow-lg">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{profile.name}</h1>
                <span className="rounded-full bg-[#CDE8DF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#CDE8DF]">
                  {profile.role}
                </span>
              </div>
              <p className="text-xs text-[#8EB2BE]">{profile.handle} · {profile.plan}</p>
              <p className="mt-2 max-w-xl text-xs text-[#CDE8DF]/80 leading-relaxed">
                {profile.bio}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            {[
              { label: 'Tracks', value: tracks.length },
              { label: 'Playlists', value: playlists.length },
              { label: 'Favourites', value: favouriteIds.length },
              { label: 'Mix Stems', value: mixTracks.length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 backdrop-blur-md"
              >
                <p className="text-lg font-extrabold text-[#CDE8DF]">{stat.value}</p>
                <p className="text-[11px] text-[#8EB2BE]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-2">
        {/* Account Settings */}
        <section className="rounded-3xl border border-[#304B63]/20 dark:border-[#5B91A3]/20 bg-white/85 dark:bg-[#1A2437] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#304B63]/15 dark:border-[#5B91A3]/15 pb-3">
            <User className="h-5 w-5 text-[#5B91A3]" />
            <h2 className="text-base font-bold text-[#141C2B] dark:text-[#CDE8DF]">
              Account Settings
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-[#304B63] dark:text-[#CDE8DF]">Display Name</span>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-sm text-[#141C2B] dark:text-[#CDE8DF] focus:border-[#5B91A3] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-[#304B63] dark:text-[#CDE8DF]">Studio Handle</span>
              <input
                type="text"
                value={profile.handle}
                onChange={(e) => updateProfile({ handle: e.target.value })}
                className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-sm text-[#141C2B] dark:text-[#CDE8DF] focus:border-[#5B91A3] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[#304B63] dark:text-[#CDE8DF]">Email Address</span>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => updateProfile({ email: e.target.value })}
              className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-sm text-[#141C2B] dark:text-[#CDE8DF] focus:border-[#5B91A3] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[#304B63] dark:text-[#CDE8DF]">Producer Bio</span>
            <textarea
              rows={3}
              value={profile.bio}
              onChange={(e) => updateProfile({ bio: e.target.value })}
              className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-sm text-[#141C2B] dark:text-[#CDE8DF] focus:border-[#5B91A3] focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#304B63] dark:text-[#CDE8DF]">
                <Headphones className="h-3.5 w-3.5 text-[#5B91A3]" />
                Playback Quality
              </span>
              <select
                value={profile.audioQuality}
                onChange={(e) =>
                  updateProfile({
                    audioQuality: e.target.value as 'lossless' | 'high' | 'standard',
                  })
                }
                className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-xs text-[#141C2B] dark:text-[#CDE8DF]"
              >
                <option value="lossless">Lossless 24-bit / 48kHz</option>
                <option value="high">High (320 kbps)</option>
                <option value="standard">Standard (160 kbps)</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#304B63] dark:text-[#CDE8DF]">
                <Shield className="h-3.5 w-3.5 text-[#5B91A3]" />
                Default Export Format
              </span>
              <select
                value={profile.exportFormat}
                onChange={(e) =>
                  updateProfile({ exportFormat: e.target.value as 'wav' | 'flac' | 'mp3' })
                }
                className="w-full rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#141C2B] px-3 py-2 text-xs text-[#141C2B] dark:text-[#CDE8DF]"
              >
                <option value="wav">Uncompressed WAV</option>
                <option value="flac">Lossless FLAC</option>
                <option value="mp3">MP3 320kbps</option>
              </select>
            </label>
          </div>
        </section>

        {/* Preferences */}
        <section className="rounded-3xl border border-[#304B63]/20 dark:border-[#5B91A3]/20 bg-white/85 dark:bg-[#1A2437] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#304B63]/15 dark:border-[#5B91A3]/15 pb-3">
              <Settings className="h-5 w-5 text-[#5B91A3]" />
              <h2 className="text-base font-bold text-[#141C2B] dark:text-[#CDE8DF]">
                Studio Preferences
              </h2>
            </div>

            {/* Crossfade Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[#304B63] dark:text-[#CDE8DF]">
                  Player Crossfade
                </span>
                <span className="font-mono text-[#5B91A3]">{profile.crossfadeSeconds}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                value={profile.crossfadeSeconds}
                onChange={(e) => updateProfile({ crossfadeSeconds: Number(e.target.value) })}
                className="tw-slider w-full"
                style={{
                  background: `linear-gradient(to right, var(--nova-accent) 0%, var(--nova-accent-secondary) ${(profile.crossfadeSeconds / 12) * 100}%, rgba(91,145,163,0.22) ${(profile.crossfadeSeconds / 12) * 100}%, rgba(91,145,163,0.22) 100%)`,
                  borderRadius: '9999px',
                  height: '5px',
                }}
              />
            </div>

            {/* Preference Toggles */}
            <div className="space-y-2.5 pt-1">
              {[
                {
                  key: 'lowLatencyAudio' as const,
                  label: 'Low-Latency Web Audio Engine',
                  desc: 'Prioritize tight synchronization in Multi-Track Mixing',
                  icon: Sliders,
                },
                {
                  key: 'autoNormalize' as const,
                  label: 'Auto-Normalize Loudness (-14 LUFS)',
                  desc: 'Keep playback volume balanced between uploads and catalog tracks',
                  icon: Sparkles,
                },
                {
                  key: 'studioAlerts' as const,
                  label: 'Studio & Export Notifications',
                  desc: 'Show toast alerts in the top bar when stems or mixes finish',
                  icon: Settings,
                },
              ].map((item) => {
                const Icon = item.icon;
                const enabled = profile[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#304B63]/15 dark:border-[#5B91A3]/15 bg-[#EEF5F3]/60 dark:bg-[#141C2B]/65 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <Icon className="mt-0.5 h-4 w-4 text-[#5B91A3] shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-[#141C2B] dark:text-[#CDE8DF]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#466177] dark:text-[#8EB2BE]">{item.desc}</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => updateProfile({ [item.key]: e.target.checked })}
                      className="h-4 w-4 accent-[#5B91A3]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Check className="h-4 w-4" />
                Settings saved
              </span>
            ) : (
              <span className="text-[11px] text-[#466177] dark:text-[#8EB2BE]">
                Stage 1: Local frontend state only
              </span>
            )}
            <button
              type="submit"
              className="nova-accent-btn rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              Save Changes
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
