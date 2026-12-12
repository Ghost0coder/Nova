import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Home,
  Library,
  Menu,
  Search,
  Sliders,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useTuneWave } from '../../context/TuneWaveContext';
import { PageId } from '../../types/music';
import { formatTime } from '../../utils/formatTime';
import { findMatchingMood, matchesTrackQuery } from '../../utils/trackSearch';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'studio', label: 'Studio', icon: Sparkles },
  { id: 'mixing', label: 'Mixing', icon: Sliders },
  { id: 'profile', label: 'Profile', icon: User },
];

export function TopNav() {
  const {
    activePage,
    setActivePage,
    openLibrarySection,
    searchQuery,
    setSearchQuery,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    profile,
    tracks,
    getTracksForMood,
    setSelectedMood,
    playTrack,
  } = useTuneWave();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matchedMood = findMatchingMood(searchQuery);
  const matchedMoodTracks = matchedMood ? getTracksForMood(matchedMood.id) : [];

  const quickResults = searchQuery.trim()
    ? tracks.filter((t) => matchesTrackQuery(t, searchQuery)).slice(0, 6)
    : [];

  const initials = profile.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleNavClick = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b nova-chrome-top">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Nova Logo with Neon Cyan Waveform Icon */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="group flex items-center gap-2.5 shrink-0 focus:outline-none"
        >
          <svg
            viewBox="0 0 36 28"
            className="h-7 w-9 transition-transform duration-300 group-hover:scale-105"
            style={{ filter: 'drop-shadow(0 0 8px var(--nova-accent-glow))' }}
            fill="none"
          >
            <defs>
              <linearGradient id="nova-logo-bars" x1="0" y1="0" x2="36" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--nova-accent)" />
                <stop offset="100%" stopColor="var(--nova-accent-secondary)" />
              </linearGradient>
            </defs>
            <rect x="2" y="11" width="3" height="6" rx="1.5" fill="url(#nova-logo-bars)" opacity="0.8" />
            <rect x="8" y="7" width="3" height="14" rx="1.5" fill="url(#nova-logo-bars)" />
            <rect x="14" y="2" width="3.5" height="24" rx="1.75" fill="url(#nova-logo-bars)" />
            <rect x="20.5" y="6" width="3" height="16" rx="1.5" fill="url(#nova-logo-bars)" />
            <rect x="26.5" y="9" width="3" height="10" rx="1.5" fill="url(#nova-logo-bars)" opacity="0.85" />
            <rect x="32" y="12" width="2.5" height="4" rx="1.25" fill="url(#nova-logo-bars)" opacity="0.7" />
          </svg>
          <span className="text-lg font-extrabold tracking-tight text-white">Nova</span>
        </button>

        {/* Center: Clean Horizontal Navigation Links */}
        <nav className="hidden lg:flex items-center gap-2 xl:gap-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'nova-accent-pill font-bold text-white'
                    : 'text-[#9BB2C4] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Search + Notifications + Profile Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Compact Search Bar */}
          <div ref={searchRef} className="relative hidden md:block w-52 lg:w-64">
            <div className="nova-surface flex items-center rounded-full border border-white/15 px-3.5 py-2 focus-within:border-[var(--nova-accent)] transition">
              <Search className="h-3.5 w-3.5 text-[#8EB2BE] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    openLibrarySection('all');
                    setSearchFocused(false);
                  }
                }}
                placeholder="Search tracks, moods, genres..."
                className="ml-2 w-full bg-transparent text-xs text-[#CDE8DF] placeholder-[#8EB2BE]/65 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-[#8EB2BE] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div
                className="backdrop-blur-2xl absolute right-0 mt-2 w-80 rounded-2xl border border-white/15 p-2.5 shadow-2xl space-y-2"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--nova-bg-mid) 92%, #04070D)',
                }}
              >
                <div className="flex items-center justify-between px-1.5 py-0.5 text-[11px] font-semibold text-[#8EB2BE]">
                  <span>Quick Results</span>
                  <button
                    type="button"
                    onClick={() => {
                      openLibrarySection('all');
                      setSearchFocused(false);
                    }}
                    className="nova-accent-text hover:underline"
                  >
                    View all in Library
                  </button>
                </div>

                {matchedMood && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMood(matchedMood.id);
                      setActivePage('home');
                      setSearchFocused(false);
                    }}
                    className="nova-accent-tint flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition hover:brightness-110"
                  >
                    <img
                      src={matchedMood.imageUrl}
                      alt={matchedMood.name}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/20"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {matchedMood.name} Mood Mix
                      </p>
                      <p className="truncate text-[10px] text-[#CDE8DF]/80">
                        {matchedMood.subtitle} · {matchedMoodTracks.length} songs · Apply theme
                      </p>
                    </div>
                  </button>
                )}

                {quickResults.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-[#8EB2BE]">No matching tracks found.</p>
                ) : (
                  <div className="max-h-72 space-y-1 overflow-y-auto">
                    {quickResults.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          playTrack(
                            track,
                            matchedMood ? matchedMoodTracks : undefined
                          );
                          if (matchedMood) {
                            setSelectedMood(matchedMood.id);
                          }
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-white/10 transition"
                      >
                        <div className={`relative h-8 w-8 overflow-hidden rounded-lg bg-gradient-to-br ${track.coverGradient} shrink-0`}>
                          {track.artworkUrl && (
                            <img
                              src={track.artworkUrl}
                              alt={track.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#CDE8DF]">{track.title}</p>
                          <p className="truncate text-[11px] text-[#8EB2BE]">
                            {track.artist} · {track.genre}
                          </p>
                        </div>
                        <span className="font-mono text-[10px] text-[#8EB2BE] shrink-0">
                          {formatTime(track.duration)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="nova-surface relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 flex h-2 w-2 rounded-full nova-accent-dot" />
              )}
            </button>

            {notifOpen && (
              <div
                className="backdrop-blur-2xl absolute right-0 mt-2 w-80 rounded-2xl border border-white/15 p-3 shadow-2xl"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--nova-bg-mid) 92%, #04070D)',
                }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#CDE8DF]">
                    Studio Notifications
                  </span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="flex items-center gap-1 text-[11px] font-medium nova-accent-text hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-2.5 text-xs transition ${
                        n.read
                          ? 'bg-[#0D1320]/70'
                          : 'nova-accent-tint border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#CDE8DF]">{n.title}</span>
                        <span className="text-[10px] text-[#8EB2BE]">{n.timeAgo}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#8EB2BE]">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Avatar */}
          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            title={`${profile.name} — Profile`}
            className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#39C6D3] via-[#668FEA] to-[#A66BFA] text-xs font-bold text-white shadow-md transition hover:scale-105 ${
              activePage === 'profile' ? 'ring-2 ring-[var(--nova-accent)]' : ''
            }`}
          >
            {initials}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="nova-surface flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#CDE8DF]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="nova-chrome-top lg:hidden border-t px-4 py-3 space-y-3">
          <div className="nova-surface flex items-center rounded-full border border-white/15 px-3.5 py-2">
            <Search className="h-4 w-4 text-[#8EB2BE]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  openLibrarySection('all');
                  setMobileMenuOpen(false);
                }
              }}
              placeholder="Search tracks, moods, genres..."
              className="ml-2 w-full bg-transparent text-xs text-[#CDE8DF] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    active ? 'nova-accent-pill font-bold text-white' : 'nova-surface text-[#8EB2BE]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
