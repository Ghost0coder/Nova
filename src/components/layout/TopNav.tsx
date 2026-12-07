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

  const quickResults = searchQuery.trim()
    ? tracks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.genre.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 5)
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
    <header className="sticky top-0 z-40 border-b border-[#304B63]/20 dark:border-[#5B91A3]/20 bg-white/90 dark:bg-[#141C2B]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <div
              className="relative flex h-9 w-9 items-center justify-center rounded-xl p-[1px] transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #304B63, var(--nova-accent), var(--nova-accent-secondary))',
                boxShadow: '0 0 20px -5px var(--nova-accent-glow)',
              }}
            >
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#141C2B]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 nova-accent-text transition-transform duration-300 group-hover:scale-110"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12h2l2.5-6 3.5 12 3-9 2.5 5 2-2h4.5" />
                </svg>
              </div>
            </div>
            <div className="flex flex-col text-left">
              <span
                className="text-base font-extrabold tracking-tight bg-clip-text text-transparent transition-all duration-300"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #CDE8DF 0%, var(--nova-accent-secondary) 60%, var(--nova-accent) 100%)',
                }}
              >
                Nova
              </span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-[0.18em] text-[#466177] dark:text-[#8EB2BE]">
                Studio &amp; Player
              </span>
            </div>
          </button>
        </div>

        {/* Center: Primary Navigation (Desktop & Laptop) */}
        <nav className="hidden xl:flex items-center gap-1 rounded-2xl bg-[#1B2538]/90 p-1 border border-[#5B91A3]/15">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'nova-accent-pill font-bold'
                    : 'text-[#8EB2BE] hover:text-[#CDE8DF] hover:bg-[#304B63]/35'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Navigation for Tablet / Medium Screens */}
        <nav className="hidden lg:flex xl:hidden items-center gap-0.5 rounded-xl bg-[#1B2538]/90 p-1 border border-[#5B91A3]/15">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                title={label}
                className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'nova-accent-pill font-bold'
                    : 'text-[#8EB2BE] hover:text-[#CDE8DF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Compact Search + Theme + Notifications + Avatar */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Compact Search Bar */}
          <div ref={searchRef} className="relative hidden md:block w-48 lg:w-56">
            <div className="flex items-center rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3]/90 dark:bg-[#1B2538] px-3 py-1.5 focus-within:border-[#5B91A3] focus-within:ring-2 focus-within:ring-[#5B91A3]/25 transition">
              <Search className="h-3.5 w-3.5 text-[#5B91A3] shrink-0" />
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
                placeholder="Search tracks, genres..."
                className="ml-2 w-full bg-transparent text-xs text-[#141C2B] dark:text-[#CDE8DF] placeholder-[#466177]/70 dark:placeholder-[#8EB2BE]/60 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#466177] dark:text-[#8EB2BE] hover:text-[#CDE8DF]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick Search Dropdown */}
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-white dark:bg-[#1A2437] p-2 shadow-xl">
                <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-[#466177] dark:text-[#8EB2BE]">
                  <span>Quick Results</span>
                  <button
                    type="button"
                    onClick={() => {
                      openLibrarySection('all');
                      setSearchFocused(false);
                    }}
                    className="text-[#5B91A3] hover:underline"
                  >
                    View all in Library
                  </button>
                </div>
                {quickResults.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-[#466177] dark:text-[#8EB2BE]">
                    No matching tracks found.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {quickResults.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          playTrack(track);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-[#E3EFEA] dark:hover:bg-[#304B63]/40 transition"
                      >
                        <div className={`h-8 w-8 rounded-lg bg-gradient-to-br ${track.coverGradient} shrink-0`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#141C2B] dark:text-[#CDE8DF]">
                            {track.title}
                          </p>
                          <p className="truncate text-[11px] text-[#466177] dark:text-[#8EB2BE]">
                            {track.artist} · {track.genre}
                          </p>
                        </div>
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
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#1B2538] text-[#304B63] dark:text-[#CDE8DF] hover:border-[#5B91A3] transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full nova-accent-dot ring-2 ring-[#1B2538]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-white dark:bg-[#1A2437] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#304B63] dark:text-[#CDE8DF]">
                    Studio Notifications
                  </span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="flex items-center gap-1 text-[11px] font-medium text-[#5B91A3] hover:underline"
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
                          ? 'bg-[#EEF5F3]/60 dark:bg-[#141C2B]/60'
                          : 'bg-[#5B91A3]/15 border border-[#5B91A3]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#141C2B] dark:text-[#CDE8DF]">
                          {n.title}
                        </span>
                        <span className="text-[10px] text-[#466177] dark:text-[#8EB2BE]">
                          {n.timeAgo}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#466177] dark:text-[#8EB2BE]">
                        {n.message}
                      </p>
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
            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#304B63] via-[#5B91A3] to-[#7C3AED] text-xs font-bold text-[#CDE8DF] shadow-sm transition hover:scale-105 ${
              activePage === 'profile' ? 'ring-2 ring-[#CDE8DF]' : ''
            }`}
          >
            {initials}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#1B2538] text-[#304B63] dark:text-[#CDE8DF]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#304B63]/15 dark:border-[#5B91A3]/20 bg-white dark:bg-[#141C2B] px-4 py-3 space-y-3">
          <div className="flex items-center rounded-xl border border-[#304B63]/20 dark:border-[#5B91A3]/25 bg-[#EEF5F3] dark:bg-[#1B2538] px-3 py-2">
            <Search className="h-4 w-4 text-[#5B91A3]" />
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
              placeholder="Search songs, artists, genres..."
              className="ml-2 w-full bg-transparent text-xs text-[#141C2B] dark:text-[#CDE8DF] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'nova-accent-pill font-bold'
                      : 'bg-[#1B2538] text-[#8EB2BE]'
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
