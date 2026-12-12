import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RepeatMode, Track } from '../types/music';
import { getOrCreateTrackAudioUrl } from '../utils/synthAudio';

interface UseAudioPlayerOptions {
  queue: Track[];
  onTrackPlayed?: (track: Track) => void;
  onPlaybackError?: (track: Track, reason: string) => void;
}

export function useAudioPlayer({
  queue,
  onTrackPlayed,
  onPlaybackError,
}: UseAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(queue[0] ?? null);
  const [activeQueue, setActiveQueue] = useState<Track[]>(queue);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(queue[0]?.duration ?? 0);
  const [volume, setVolumeState] = useState(0.78);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  const queueRef = useRef(queue);
  queueRef.current = queue;
  const customQueueRef = useRef<Track[] | null>(null);
  const repeatRef = useRef(repeatMode);
  repeatRef.current = repeatMode;
  const shuffleRef = useRef(shuffle);
  shuffleRef.current = shuffle;
  const currentTrackRef = useRef(currentTrack);
  currentTrackRef.current = currentTrack;
  const onTrackPlayedRef = useRef(onTrackPlayed);
  onTrackPlayedRef.current = onTrackPlayed;
  const onPlaybackErrorRef = useRef(onPlaybackError);
  onPlaybackErrorRef.current = onPlaybackError;

  const playTokenRef = useRef(0);
  const isSwitchingRef = useRef(false);

  // Keep default activeQueue synced when library tracks change and no custom sub-queue is active
  useEffect(() => {
    if (!customQueueRef.current) {
      setActiveQueue(queue);
    }
  }, [queue]);

  const getActiveQueue = useCallback(() => {
    const custom = customQueueRef.current;
    return custom && custom.length > 0 ? custom : queueRef.current;
  }, []);

  const loadAndPlayTrack = useCallback((track: Track, autoPlay = true) => {
    const audio = audioRef.current;
    const token = ++playTokenRef.current;

    setCurrentTrack(track);
    currentTrackRef.current = track;
    setCurrentTime(0);
    setDuration(track.duration || 0);

    if (!audio) return;

    let srcUrl = '';
    try {
      srcUrl = getOrCreateTrackAudioUrl(track);
    } catch {
      srcUrl = '';
    }

    if (!srcUrl) {
      isSwitchingRef.current = true;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      isSwitchingRef.current = false;
      setIsPlaying(false);
      onPlaybackErrorRef.current?.(track, 'Audio source is unavailable for this track.');
      return;
    }

    isSwitchingRef.current = true;
    if (!audio.paused) {
      audio.pause();
    }

    const currentSrc = audio.getAttribute('src') || audio.src;
    if (currentSrc !== srcUrl) {
      audio.src = srcUrl;
      audio.load();
    } else {
      audio.currentTime = 0;
    }
    isSwitchingRef.current = false;

    if (autoPlay) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (playTokenRef.current !== token) return;
            setIsPlaying(true);
            onTrackPlayedRef.current?.(track);
          })
          .catch((err: unknown) => {
            if (playTokenRef.current !== token) return;
            const errName = err instanceof DOMException ? err.name : '';
            setIsPlaying(false);
            if (errName !== 'AbortError') {
              onPlaybackErrorRef.current?.(
                track,
                'Unable to decode or start playback for this audio file.'
              );
            }
          });
      }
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
      const audio = audioRef.current;
      if (audio) {
        isSwitchingRef.current = true;
        audio.pause();
        audio.currentTime = 0;
        isSwitchingRef.current = false;
      }
      setCurrentTime(0);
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

  // Create single shared global Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    if (currentTrackRef.current) {
      try {
        audio.src = getOrCreateTrackAudioUrl(currentTrackRef.current);
      } catch {
        // Invalid initial audio handled cleanly on play attempt
      }
    }

    const handleTimeUpdate = () => {
      if (!isSwitchingRef.current) {
        setCurrentTime(audio.currentTime || 0);
      }
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
        return;
      }
      playNext();
    };
    const handlePause = () => {
      if (!isSwitchingRef.current) {
        setIsPlaying(false);
      }
    };
    const handlePlay = () => {
      setIsPlaying(true);
    };
    const handleError = () => {
      if (isSwitchingRef.current) return;
      setIsPlaying(false);
      if (currentTrackRef.current) {
        onPlaybackErrorRef.current?.(
          currentTrackRef.current,
          'Missing or unsupported audio source.'
        );
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('error', handleError);

    return () => {
      isSwitchingRef.current = true;
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('error', handleError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync volume & mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const pausePlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.paused) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    const active = currentTrackRef.current;
    if (!audio || !active) return;

    if (audio.paused) {
      let srcUrl = '';
      try {
        srcUrl = getOrCreateTrackAudioUrl(active);
      } catch {
        srcUrl = '';
      }

      if (!srcUrl) {
        onPlaybackErrorRef.current?.(active, 'Audio source is unavailable for this track.');
        return;
      }

      const currentSrc = audio.getAttribute('src') || audio.src;
      if (!currentSrc || currentSrc !== srcUrl) {
        audio.src = srcUrl;
        audio.load();
      }

      const token = ++playTokenRef.current;
      audio
        .play()
        .then(() => {
          if (playTokenRef.current !== token) return;
          setIsPlaying(true);
          onTrackPlayedRef.current?.(active);
        })
        .catch((err: unknown) => {
          if (playTokenRef.current !== token) return;
          const errName = err instanceof DOMException ? err.name : '';
          setIsPlaying(false);
          if (errName !== 'AbortError') {
            onPlaybackErrorRef.current?.(active, 'Playback failed for this track.');
          }
        });
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDur =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : currentTrackRef.current?.duration || duration || 0;
    const clamped = Math.max(0, Math.min(seconds, maxDur));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const setVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      setVolumeState(clamped);
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
      }
    },
    [isMuted]
  );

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
      if (customQueue && customQueue.length > 0) {
        customQueueRef.current = customQueue;
        setActiveQueue(customQueue);
      } else {
        customQueueRef.current = null;
        setActiveQueue(queueRef.current);
      }
      loadAndPlayTrack(track, true);
    },
    [loadAndPlayTrack]
  );

  const selectTrack = useCallback((track: Track) => {
    loadAndPlayTrack(track, false);
  }, [loadAndPlayTrack]);

  return useMemo(
    () => ({
      currentTrack,
      activeQueue,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      playTrack,
      selectTrack,
      pausePlayback,
      togglePlayPause,
      playNext,
      playPrevious,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
    }),
    [
      currentTrack,
      activeQueue,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      playTrack,
      selectTrack,
      pausePlayback,
      togglePlayPause,
      playNext,
      playPrevious,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
    ]
  );
}
