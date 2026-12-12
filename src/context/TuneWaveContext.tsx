import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_MOOD,
  isValidMoodId,
  MOOD_THEME_MAP,
  MoodThemeConfig,
} from '../data/moodThemes';
import {
  INITIAL_DOWNLOADS,
  INITIAL_MIX_TRACKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLAYLISTS,
  INITIAL_PROFILE,
  SAMPLE_ALBUMS,
  SAMPLE_ARTISTS,
  SAMPLE_TRACKS,
} from '../data/sampleData';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  Album,
  Artist,
  DownloadItem,
  LibrarySection,
  MixTrack,
  MoodId,
  NotificationItem,
  PageId,
  Playlist,
  RepeatMode,
  Track,
  UserProfile,
} from '../types/music';
import { triggerTrackFileDownload } from '../utils/downloadHelper';
import { createId, generatePeaks } from '../utils/formatTime';
import { readAudioFileMetadata } from '../utils/synthAudio';

interface TuneWaveContextValue {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  librarySection: LibrarySection;
  setLibrarySection: (section: LibrarySection) => void;
  openLibrarySection: (section: LibrarySection) => void;
  selectedMood: MoodId;
  setSelectedMood: (mood: MoodId) => void;
  activeMoodTheme: MoodThemeConfig;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isFullscreenPlayerOpen: boolean;
  setIsFullscreenPlayerOpen: (open: boolean) => void;
  downloadModalTrack: Track | null;
  setDownloadModalTrack: (track: Track | null) => void;

  // Library & catalog
  tracks: Track[];
  moodTracks: Track[];
  getTracksForMood: (moodId: MoodId) => Track[];
  albums: Album[];
  artists: Artist[];
  favouriteIds: string[];
  recentlyPlayedIds: string[];
  toggleFavourite: (trackId: string) => void;
  uploadAudioFiles: (files: FileList | File[]) => Promise<Track[]>;

  // Playlists
  playlists: Playlist[];
  createPlaylist: (name: string, description: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  deletePlaylist: (playlistId: string) => void;
  playlistPickerTrack: Track | null;
  setPlaylistPickerTrack: (track: Track | null) => void;

  // Downloads
  downloads: DownloadItem[];
  startDownload: (track: Track, exportBrowserFile?: boolean) => void;
  togglePauseDownload: (downloadId: string) => void;
  removeDownload: (downloadId: string) => void;
  clearDownloadHistory: () => void;

  // Notifications
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  addNotification: (title: string, message: string, category?: NotificationItem['category']) => void;

  // Studio & Mixing shared state
  mixTracks: MixTrack[];
  setMixTracks: React.Dispatch<React.SetStateAction<MixTrack[]>>;
  sendTrackToMixing: (track: Track) => void;
  studioSelectedTrackId: string;
  setStudioSelectedTrackId: (id: string) => void;
  sendTrackToStudio: (track: Track) => void;

  // Profile
  profile: UserProfile;
  updateProfile: (updates: Partial<UserProfile>) => void;

  // Audio player
  currentTrack: Track | null;
  activeQueue: Track[];
  isPlaying: boolean;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playTrack: (track: Track, customQueue?: Track[]) => void;
  pausePlayback: () => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seek: (seconds: number) => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
}

interface PlaybackTimeContextValue {
  currentTime: number;
  duration: number;
}

const TuneWaveContext = createContext<TuneWaveContextValue | null>(null);
const PlaybackTimeContext = createContext<PlaybackTimeContextValue>({ currentTime: 0, duration: 0 });

const UPLOAD_GRADIENTS = [
  'from-[#304B63] via-[#5B91A3] to-[#CDE8DF]',
  'from-[#141C2B] via-[#3B82F6] to-[#5B91A3]',
  'from-[#304B63] via-[#7C3AED] to-[#38BDF8]',
  'from-[#1B2B44] via-[#5B91A3] to-[#818CF8]',
];

export function TuneWaveProvider({ children }: { children: React.ReactNode }) {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [librarySection, setLibrarySection] = useState<LibrarySection>('all');
  const [selectedMood, setSelectedMoodState] = useState<MoodId>(() => {
    const saved = localStorage.getItem('nova_selected_mood');
    return isValidMoodId(saved) ? saved : DEFAULT_MOOD;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreenPlayerOpen, setIsFullscreenPlayerOpen] = useState(false);
  const [downloadModalTrack, setDownloadModalTrack] = useState<Track | null>(null);

  const activeMoodTheme = MOOD_THEME_MAP[selectedMood];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--nova-accent', activeMoodTheme.primary);
    root.style.setProperty('--nova-accent-secondary', activeMoodTheme.secondary);
    root.style.setProperty('--nova-accent-glow', activeMoodTheme.glow);
    root.style.setProperty('--nova-bg-base', activeMoodTheme.bgBase);
    root.style.setProperty('--nova-bg-mid', activeMoodTheme.bgMid);
    root.style.setProperty('--nova-bg-surface', activeMoodTheme.bgSurface);
    root.style.setProperty('--nova-bg-surface-elevated', activeMoodTheme.bgSurfaceElevated);
    root.style.setProperty('--nova-bg-chrome', activeMoodTheme.bgChrome);
    root.style.setProperty('--nova-bg-glow-top', activeMoodTheme.bgGlowTop);
    root.style.setProperty('--nova-bg-glow-bottom', activeMoodTheme.bgGlowBottom);
    root.style.setProperty('--nova-bg-glow-center', activeMoodTheme.bgGlowCenter);
    localStorage.setItem('nova_selected_mood', selectedMood);
  }, [selectedMood, activeMoodTheme]);

  const setSelectedMood = useCallback((mood: MoodId) => {
    setSelectedMoodState(mood);
  }, []);

  const openLibrarySection = useCallback((section: LibrarySection) => {
    setLibrarySection(section);
    setActivePage('library');
  }, []);

  const [tracks, setTracks] = useState<Track[]>(SAMPLE_TRACKS);
  const [favouriteIds, setFavouriteIds] = useState<string[]>(['tw-1', 'tw-4']);
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useState<string[]>(['tw-2', 'tw-1', 'tw-3', 'tw-6']);
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);
  const [playlistPickerTrack, setPlaylistPickerTrack] = useState<Track | null>(null);

  const [downloads, setDownloads] = useState<DownloadItem[]>(INITIAL_DOWNLOADS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [mixTracks, setMixTracks] = useState<MixTrack[]>(INITIAL_MIX_TRACKS);
  const [studioSelectedTrackId, setStudioSelectedTrackId] = useState<string>(SAMPLE_TRACKS[0].id);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);

  const addNotification = useCallback(
    (title: string, message: string, category: NotificationItem['category'] = 'system') => {
      setNotifications((prev) => [
        {
          id: createId('notif'),
          title,
          message,
          timeAgo: 'Just now',
          read: false,
          category,
        },
        ...prev,
      ]);
    },
    []
  );

  const recordTrackPlay = useCallback((track: Track) => {
    setRecentlyPlayedIds((prev) => [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 12));
  }, []);

  const handlePlaybackError = useCallback(
    (track: Track, reason: string) => {
      addNotification('Audio Playback Issue', `${track.title}: ${reason}`, 'system');
    },
    [addNotification]
  );

  const player = useAudioPlayer({
    queue: tracks,
    onTrackPlayed: recordTrackPlay,
    onPlaybackError: handlePlaybackError,
  });

  // Simulate active download progress ticks cleanly
  useEffect(() => {
    const hasDownloading = downloads.some((d) => d.status === 'downloading');
    if (!hasDownloading) return;

    const timer = window.setInterval(() => {
      setDownloads((prev) =>
        prev.map((item) => {
          if (item.status !== 'downloading') return item;
          const nextProg = Math.min(100, item.progress + 20);
          return {
            ...item,
            progress: nextProg,
            status: nextProg >= 100 ? 'completed' : 'downloading',
            downloadedAt: nextProg >= 100 ? 'Just now' : item.downloadedAt,
          };
        })
      );
    }, 450);

    return () => window.clearInterval(timer);
  }, [downloads]);

  const toggleFavourite = useCallback((trackId: string) => {
    setFavouriteIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [trackId, ...prev]
    );
  }, []);

  const uploadAudioFiles = useCallback(
    async (files: FileList | File[]): Promise<Track[]> => {
      const fileArray = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name));
      if (fileArray.length === 0) return [];

      const created: Track[] = [];
      for (let i = 0; i < fileArray.length; i += 1) {
        const file = fileArray[i];
        const meta = await readAudioFileMetadata(file);
        const newTrack: Track = {
          id: createId('upload'),
          title: meta.title,
          artist: profile.name || 'Local Studio Upload',
          album: 'Uploaded Sessions',
          genre: 'Uploaded',
          moods: [selectedMood],
          duration: meta.duration,
          bpm: 120,
          musicalKey: 'C',
          coverGradient: UPLOAD_GRADIENTS[i % UPLOAD_GRADIENTS.length],
          artworkUrl: meta.artworkUrl,
          accentColor: '#CDE8DF',
          audioUrl: meta.audioUrl,
          isUploaded: true,
          fileSizeBytes: file.size,
          fileFormat: meta.format,
          fileName: file.name,
          plays: 1,
        };
        created.push(newTrack);
      }

      setTracks((prev) => [...created, ...prev]);
      addNotification(
        'Audio Uploaded',
        `${created.length} local ${created.length === 1 ? 'track' : 'tracks'} ready in your library, Studio & Mixing.`,
        'studio'
      );
      return created;
    },
    [addNotification, profile.name, selectedMood]
  );

  const createPlaylist = useCallback(
    (name: string, description: string): Playlist => {
      const newPlaylist: Playlist = {
        id: createId('pl'),
        name: name.trim() || 'Untitled Playlist',
        description: description.trim() || 'Custom Nova collection',
        coverGradient: UPLOAD_GRADIENTS[playlists.length % UPLOAD_GRADIENTS.length],
        trackIds: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      return newPlaylist;
    },
    [playlists.length]
  );

  const addTrackToPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId && !pl.trackIds.includes(trackId)
          ? { ...pl, trackIds: [...pl.trackIds, trackId] }
          : pl
      )
    );
  }, []);

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : pl
      )
    );
  }, []);

  const deletePlaylist = useCallback((playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
  }, []);

  const startDownload = useCallback(
    (track: Track, exportBrowserFile = true) => {
      if (exportBrowserFile) {
        triggerTrackFileDownload(track);
      }

      setDownloads((prev) => {
        const existing = prev.find((d) => d.trackId === track.id);
        if (existing) {
          return prev.map((d) =>
            d.id === existing.id
              ? { ...d, status: 'completed', progress: 100, downloadedAt: 'Just now' }
              : d
          );
        }
        const newItem: DownloadItem = {
          id: createId('dl'),
          trackId: track.id,
          title: track.title,
          artist: track.artist,
          format: track.fileFormat || (track.isUploaded ? 'AUDIO' : 'WAV'),
          sizeBytes: track.fileSizeBytes || 4_200_000,
          progress: track.isUploaded ? 100 : 20,
          status: track.isUploaded ? 'completed' : 'downloading',
          downloadedAt: track.isUploaded ? 'Just now' : 'In progress...',
          isUploadedSource: track.isUploaded,
        };
        return [newItem, ...prev];
      });

      addNotification(
        'Download Started',
        `${track.title} (${track.fileFormat || 'WAV'}) queued in Downloads.`,
        'download'
      );
    },
    [addNotification]
  );

  const togglePauseDownload = useCallback((downloadId: string) => {
    setDownloads((prev) =>
      prev.map((d) => {
        if (d.id !== downloadId || d.status === 'completed') return d;
        return {
          ...d,
          status: d.status === 'downloading' ? 'paused' : 'downloading',
        };
      })
    );
  }, []);

  const removeDownload = useCallback((downloadId: string) => {
    setDownloads((prev) => prev.filter((d) => d.id !== downloadId));
  }, []);

  const clearDownloadHistory = useCallback(() => {
    setDownloads((prev) => prev.filter((d) => d.status === 'downloading'));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const sendTrackToMixing = useCallback(
    (track: Track) => {
      const colors = ['#5B91A3', '#CDE8DF', '#818CF8', '#38BDF8', '#A78BFA'];
      setMixTracks((prev) => [
        ...prev,
        {
          id: createId('mix'),
          name: track.title,
          sourceTrackId: track.id,
          audioUrl: track.audioUrl,
          color: colors[prev.length % colors.length],
          volume: 0.8,
          pan: 0,
          muted: false,
          solo: false,
          startOffsetSec: 0,
          durationSec: Math.min(track.duration || 24, 45),
          peaks: generatePeaks(track.title + prev.length, 52),
        },
      ]);
      setActivePage('mixing');
    },
    []
  );

  const sendTrackToStudio = useCallback((track: Track) => {
    setStudioSelectedTrackId(track.id);
    setActivePage('studio');
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  }, []);

  const getTracksForMood = useCallback(
    (moodId: MoodId) => tracks.filter((t) => t.moods?.includes(moodId)),
    [tracks]
  );

  const moodTracks = useMemo(() => getTracksForMood(selectedMood), [getTracksForMood, selectedMood]);

  const value = useMemo<TuneWaveContextValue>(
    () => ({
      activePage,
      setActivePage,
      librarySection,
      setLibrarySection,
      openLibrarySection,
      selectedMood,
      setSelectedMood,
      activeMoodTheme,
      searchQuery,
      setSearchQuery,
      isFullscreenPlayerOpen,
      setIsFullscreenPlayerOpen,
      downloadModalTrack,
      setDownloadModalTrack,
      tracks,
      moodTracks,
      getTracksForMood,
      albums: SAMPLE_ALBUMS,
      artists: SAMPLE_ARTISTS,
      favouriteIds,
      recentlyPlayedIds,
      toggleFavourite,
      uploadAudioFiles,
      playlists,
      createPlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      deletePlaylist,
      playlistPickerTrack,
      setPlaylistPickerTrack,
      downloads,
      startDownload,
      togglePauseDownload,
      removeDownload,
      clearDownloadHistory,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      addNotification,
      mixTracks,
      setMixTracks,
      sendTrackToMixing,
      studioSelectedTrackId,
      setStudioSelectedTrackId,
      sendTrackToStudio,
      profile,
      updateProfile,
      currentTrack: player.currentTrack,
      activeQueue: player.activeQueue,
      isPlaying: player.isPlaying,
      duration: player.duration,
      volume: player.volume,
      isMuted: player.isMuted,
      shuffle: player.shuffle,
      repeatMode: player.repeatMode,
      playTrack: player.playTrack,
      pausePlayback: player.pausePlayback,
      togglePlayPause: player.togglePlayPause,
      playNext: player.playNext,
      playPrevious: player.playPrevious,
      seek: player.seek,
      setVolume: player.setVolume,
      toggleMute: player.toggleMute,
      toggleShuffle: player.toggleShuffle,
      cycleRepeatMode: player.cycleRepeatMode,
    }),
    [
      activePage,
      librarySection,
      openLibrarySection,
      selectedMood,
      setSelectedMood,
      activeMoodTheme,
      searchQuery,
      isFullscreenPlayerOpen,
      downloadModalTrack,
      tracks,
      moodTracks,
      getTracksForMood,
      favouriteIds,
      recentlyPlayedIds,
      toggleFavourite,
      uploadAudioFiles,
      playlists,
      createPlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      deletePlaylist,
      playlistPickerTrack,
      downloads,
      startDownload,
      togglePauseDownload,
      removeDownload,
      clearDownloadHistory,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      addNotification,
      mixTracks,
      sendTrackToMixing,
      studioSelectedTrackId,
      sendTrackToStudio,
      profile,
      updateProfile,
      player.currentTrack,
      player.activeQueue,
      player.isPlaying,
      player.duration,
      player.volume,
      player.isMuted,
      player.shuffle,
      player.repeatMode,
      player.playTrack,
      player.pausePlayback,
      player.togglePlayPause,
      player.playNext,
      player.playPrevious,
      player.seek,
      player.setVolume,
      player.toggleMute,
      player.toggleShuffle,
      player.cycleRepeatMode,
    ]
  );

  const timeValue = useMemo<PlaybackTimeContextValue>(
    () => ({ currentTime: player.currentTime, duration: player.duration }),
    [player.currentTime, player.duration]
  );

  return (
    <TuneWaveContext.Provider value={value}>
      <PlaybackTimeContext.Provider value={timeValue}>{children}</PlaybackTimeContext.Provider>
    </TuneWaveContext.Provider>
  );
}

export function usePlaybackTime() {
  return useContext(PlaybackTimeContext);
}

export function useTuneWave() {
  const ctx = useContext(TuneWaveContext);
  if (!ctx) {
    throw new Error('useTuneWave must be used within TuneWaveProvider');
  }
  return ctx;
}
