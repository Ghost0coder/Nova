import { useCallback, useEffect, useRef, useState } from 'react';
import { RepeatMode, Track } from '../types/music';
import { getOrCreateTrackAudioUrl } from '../utils/synthAudio';

interface UseAudioPlayerOptions {
  queue: Track[];
  onTrackPlayed?: (track: Track) => void;
}

export function useAudioPlayer({ queue, onTrackPlayed }: UseAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(queue[0] ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(queue[0]?.duration ?? 0);
  const [volume, setVolumeState] = useState(0.78);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  const queueRef = useRef(queue);
  queueRef.current = queue;
  const activeQueueRef = useRef<Track[] | null>(null);
  const repeatRef = useRef(repeatMode);
  repeatRef.current = repeatMode;
  const shuffleRef = useRef(shuffle);
  shuffleRef.current = shuffle;
  const currentTrackRef = useRef(currentTrack);
  currentTrackRef.current = currentTrack;
  const onTrackPlayedRef = useRef(onTrackPlayed);
  onTrackPlayedRef.current = onTrackPlayed;

  const getActiveQueue = useCallback(() => {
    const custom = activeQueueRef.current;
    return custom && custom.length > 0 ? custom : queueRef.current;
  }, []);

  const loadAndPlayTrack = useCallback((track: Track, autoPlay = true) => {
    const audio = audioRef.current;
    setCurrentTrack(track);
    currentTrackRef.current = track;
    setCurrentTime(0);
    setDuration(track.duration);

    if (!audio) return;

    const srcUrl = getOrCreateTrackAudioUrl(track);
    if (audio.src !== srcUrl) {
      audio.src = srcUrl;
      audio.load();
    } else {
      audio.currentTime = 0;
    }

    if (autoPlay) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          onTrackPlayedRef.current?.(track);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(false);
    }
  }, []);

  const playNext = useCallback(() => {
    const list = getActiveQueue();
    if (list.length === 0) return;

    const active = currentTrackRef.current;
    if (shuffleRef.current && list.length > 1) {
      const candidates = list.filter((t) => t.id !== active?.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) loadAndPlayTrack(next, true);
      return;
    }

    const idx = active ? list.findIndex((t) => t.id === active.id) : -1;
    const nextIdx = idx + 1;
    if (nextIdx < list.length) {
      loadAndPlayTrack(list[nextIdx], true);
    } else if (repeatRef.current === 'all') {
      loadAndPlayTrack(list[0], true);
    } else {
      setIsPlaying(false);
    }
  }, [getActiveQueue, loadAndPlayTrack]);

  const playPrevious = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const list = getActiveQueue();
    if (list.length === 0) return;
    const active = currentTrackRef.current;
    const idx = active ? list.findIndex((t) => t.id === active.id) : 0;
    const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
    loadAndPlayTrack(list[prevIdx], true);
  }, [getActiveQueue, loadAndPlayTrack]);

  // Create persistent Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    if (currentTrackRef.current) {
      audio.src = getOrCreateTrackAudioUrl(currentTrackRef.current);
    }

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      playNext();
    };
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync volume & mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrackRef.current) return;

    if (audio.paused) {
      if (!audio.src) {
        audio.src = getOrCreateTrackAudioUrl(currentTrackRef.current);
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          if (currentTrackRef.current) {
            onTrackPlayedRef.current?.(currentTrackRef.current);
          }
        })
        .catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, duration || 0));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const playTrack = useCallback(
    (track: Track, customQueue?: Track[]) => {
      activeQueueRef.current = customQueue && customQueue.length > 0 ? customQueue : null;
      loadAndPlayTrack(track, true);
    },
    [loadAndPlayTrack]
  );

  return {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    playTrack,
    selectTrack: (track: Track) => loadAndPlayTrack(track, false),
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
  };
}
