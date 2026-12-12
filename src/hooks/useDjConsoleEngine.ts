import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DawMediaItem } from '../types/daw';
import {
  DeckId,
  DjAudioBandSnapshot,
  DjDeckState,
  DjEqState,
  DjMeterReading,
} from '../types/dj';
import { Track } from '../types/music';
import { decodedAudioBufferCache, getSharedAudioContext } from '../utils/audioContext';
import { getOrCreateTrackAudioUrl } from '../utils/synthAudio';

interface DeckAudioGraph {
  audioEl: HTMLAudioElement;
  sourceNode: MediaElementAudioSourceNode;
  trimGain: GainNode;
  eqLow: BiquadFilterNode;
  eqMid: BiquadFilterNode;
  eqHigh: BiquadFilterNode;
  sweepFilter: BiquadFilterNode;
  channelGain: GainNode;
  crossfadeGain: GainNode;
  splitter: ChannelSplitterNode;
  analyserL: AnalyserNode;
  analyserR: AnalyserNode;
  onEnded: () => void;
  onError: () => void;
  onLoadedMetadata: () => void;
}

const EMPTY_METER: DjMeterReading = {
  left: 0,
  right: 0,
  peakLeft: 0,
  peakRight: 0,
  clip: false,
};

const HOT_CUE_COLORS = ['#22D3EE', '#A855F7', '#F59E0B', '#EC4899'];

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Pioneer/Serato equal-center crossfader curve:
 *  -1 => A=1, B=0
 *   0 => A=1, B=1
 *  +1 => A=0, B=1
 */
function computeCrossfadeGains(crossfader: number): { a: number; b: number } {
  const x = Math.max(-1, Math.min(1, crossfader));
  if (x <= 0) {
    return {
      a: 1,
      b: Math.sin(((x + 1) * Math.PI) / 2),
    };
  }
  return {
    a: Math.cos((x * Math.PI) / 2),
    b: 1,
  };
}

function createInitialDeck(id: DeckId): DjDeckState {
  return {
    id,
    mediaId: null,
    title: 'No Track Loaded',
    artist: 'Select from Library',
    format: 'WAV',
    baseBpm: 120,
    musicalKey: 'Am',
    durationSec: 0,
    currentTimeSec: 0,
    isPlaying: false,
    volume: 0.9,
    gainDb: 0,
    eq: { low: 0, mid: 0, high: 0 },
    filterValue: 0,
    tempoPct: 0,
    keyLock: true,
    vinylMode: true,
    cuePointSec: 0,
    hotCues: [],
    loopActive: false,
    loopBeats: 4,
    loopStartSec: 0,
    loopEndSec: 0,
    jogAngleDeg: 0,
    scratchVelocity: 0,
    error: null,
  };
}

function measureAnalyserSignal(
  analyser: AnalyserNode,
  scratch: Uint8Array<ArrayBuffer>
): { rms: number; truePeak: number } {
  analyser.getByteTimeDomainData(scratch);
  let sumSq = 0;
  let maxPeak = 0;
  for (let i = 0; i < scratch.length; i += 1) {
    const norm = (scratch[i] - 128) / 128;
    const abs = Math.abs(norm);
    if (abs > maxPeak) maxPeak = abs;
    sumSq += norm * norm;
  }
  return {
    rms: Math.min(1, Math.sqrt(sumSq / scratch.length) * 3.1),
    truePeak: Math.min(1, maxPeak),
  };
}

function measureFrequencyBands(
  analyser: AnalyserNode,
  sampleRate: number,
  timeScratch: Uint8Array<ArrayBuffer>,
  freqScratch: Uint8Array<ArrayBuffer>
): DjAudioBandSnapshot {
  const sig = measureAnalyserSignal(analyser, timeScratch);
  analyser.getByteFrequencyData(freqScratch);

  const nyquist = sampleRate / 2;
  const hzPerBin = nyquist / Math.max(1, freqScratch.length);

  let lowSum = 0;
  let lowCount = 0;
  let midSum = 0;
  let midCount = 0;
  let highSum = 0;
  let highCount = 0;

  for (let i = 0; i < freqScratch.length; i += 1) {
    const hz = i * hzPerBin;
    const val = freqScratch[i] / 255;
    if (hz >= 20 && hz < 260) {
      lowSum += val;
      lowCount += 1;
    } else if (hz >= 300 && hz < 2400) {
      midSum += val;
      midCount += 1;
    } else if (hz >= 2600 && hz <= 16000) {
      highSum += val;
      highCount += 1;
    }
  }

  return {
    rms: sig.rms,
    truePeak: sig.truePeak,
    lowEnergy: lowCount > 0 ? Number((lowSum / lowCount).toFixed(4)) : 0,
    midEnergy: midCount > 0 ? Number((midSum / midCount).toFixed(4)) : 0,
    highEnergy: highCount > 0 ? Number((highSum / highCount).toFixed(4)) : 0,
  };
}

interface UseDjConsoleEngineArgs {
  catalogTracks: Track[];
  masterVolume: number;
  masterMuted: boolean;
  onBeforeDjPlay: () => void;
  globalIsPlaying: boolean;
  onAudioError?: (deckId: DeckId, message: string) => void;
}

export function useDjConsoleEngine({
  catalogTracks,
  masterVolume,
  masterMuted,
  onBeforeDjPlay,
  globalIsPlaying,
  onAudioError,
}: UseDjConsoleEngineArgs) {
  const [decks, setDecks] = useState<Record<DeckId, DjDeckState>>({
    A: createInitialDeck('A'),
    B: createInitialDeck('B'),
  });
  const [crossfader, setCrossfader] = useState(0); // -1 (A) to +1 (B)
  const [meterA, setMeterA] = useState<DjMeterReading>(EMPTY_METER);
  const [meterB, setMeterB] = useState<DjMeterReading>(EMPTY_METER);
  const [masterMeter, setMasterMeter] = useState<DjMeterReading>(EMPTY_METER);
  const [pitchBend, setPitchBend] = useState<Record<DeckId, number>>({ A: 0, B: 0 });
  const [scratchBurstToken, setScratchBurstToken] = useState(0);
  const [keyLockSupported] = useState(() =>
    typeof HTMLAudioElement !== 'undefined' && 'preservesPitch' in HTMLAudioElement.prototype
  );

  const decksRef = useRef(decks);
  decksRef.current = decks;
  const crossfaderRef = useRef(crossfader);
  crossfaderRef.current = crossfader;
  const pitchBendRef = useRef(pitchBend);
  pitchBendRef.current = pitchBend;
  const masterVolRef = useRef(masterVolume);
  masterVolRef.current = masterVolume;
  const masterMutedRef = useRef(masterMuted);
  masterMutedRef.current = masterMuted;
  const onBeforeDjPlayRef = useRef(onBeforeDjPlay);
  onBeforeDjPlayRef.current = onBeforeDjPlay;
  const onAudioErrorRef = useRef(onAudioError);
  onAudioErrorRef.current = onAudioError;
  const catalogTracksRef = useRef(catalogTracks);
  catalogTracksRef.current = catalogTracks;

  // Reusable zero-GC typed array buffers
  const timeScratchRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(256));
  const freqScratchRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(128));

  // Web Audio graph refs (connected to single shared AudioContext)
  const ctxRef = useRef<AudioContext | null>(null);
  const masterBusGainRef = useRef<GainNode | null>(null);
  const masterLimiterRef = useRef<DynamicsCompressorNode | null>(null);
  const masterSplitterRef = useRef<ChannelSplitterNode | null>(null);
  const masterAnalyserLRef = useRef<AnalyserNode | null>(null);
  const masterAnalyserRRef = useRef<AnalyserNode | null>(null);
  const deckGraphRef = useRef<Partial<Record<DeckId, DeckAudioGraph>>>({});
  const lastScratchAtRef = useRef<Record<DeckId, number>>({ A: 0, B: 0 });
  const wasPlayingBeforeScratchRef = useRef<Record<DeckId, boolean>>({ A: false, B: false });
  const isScratchHoldRef = useRef<Record<DeckId, boolean>>({ A: false, B: false });
  const peakHoldRef = useRef<Record<'A' | 'B' | 'M', { l: number; r: number; t: number; clip: boolean }>>({
    A: { l: 0, r: 0, t: 0, clip: false },
    B: { l: 0, r: 0, t: 0, clip: false },
    M: { l: 0, r: 0, t: 0, clip: false },
  });

  const applyFilterNode = (filter: BiquadFilterNode, val: number, now: number) => {
    if (Math.abs(val) < 0.03) {
      filter.type = 'lowpass';
      filter.Q.setTargetAtTime(0.7, now, 0.015);
      filter.frequency.setTargetAtTime(20000, now, 0.015);
    } else if (val < 0) {
      const t = Math.min(1, Math.abs(val));
      const freq = 18000 * Math.pow(130 / 18000, t);
      filter.type = 'lowpass';
      filter.Q.setTargetAtTime(2.4, now, 0.015);
      filter.frequency.setTargetAtTime(freq, now, 0.015);
    } else {
      const t = Math.min(1, val);
      const freq = 60 * Math.pow(7200 / 60, t);
      filter.type = 'highpass';
      filter.Q.setTargetAtTime(2.4, now, 0.015);
      filter.frequency.setTargetAtTime(freq, now, 0.015);
    }
  };

  const ensureAudioGraph = useCallback((): AudioContext => {
    const ctx = getSharedAudioContext();
    ctxRef.current = ctx;

    if (!masterBusGainRef.current) {
      const masterGain = ctx.createGain();
      masterGain.gain.value = masterMutedRef.current ? 0 : masterVolRef.current;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.2;
      limiter.knee.value = 5;
      limiter.ratio.value = 14;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;

      const splitter = ctx.createChannelSplitter(2);
      const analyserL = ctx.createAnalyser();
      const analyserR = ctx.createAnalyser();
      analyserL.fftSize = 256;
      analyserR.fftSize = 256;

      masterGain.connect(limiter);
      limiter.connect(splitter);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);
      limiter.connect(ctx.destination);

      masterBusGainRef.current = masterGain;
      masterLimiterRef.current = limiter;
      masterSplitterRef.current = splitter;
      masterAnalyserLRef.current = analyserL;
      masterAnalyserRRef.current = analyserR;
    }

    (['A', 'B'] as DeckId[]).forEach((id) => {
      if (deckGraphRef.current[id] || !masterBusGainRef.current) return;

      const audioEl = new Audio();
      audioEl.crossOrigin = 'anonymous';
      audioEl.preload = 'auto';
      audioEl.volume = 1;
      audioEl.preservesPitch = decksRef.current[id].keyLock;

      const sourceNode = ctx.createMediaElementSource(audioEl);
      const trimGain = ctx.createGain();
      const eqLow = ctx.createBiquadFilter();
      eqLow.type = 'lowshelf';
      eqLow.frequency.value = 240;

      const eqMid = ctx.createBiquadFilter();
      eqMid.type = 'peaking';
      eqMid.frequency.value = 1100;
      eqMid.Q.value = 0.85;

      const eqHigh = ctx.createBiquadFilter();
      eqHigh.type = 'highshelf';
      eqHigh.frequency.value = 3800;

      const sweepFilter = ctx.createBiquadFilter();
      sweepFilter.type = 'lowpass';
      sweepFilter.frequency.value = 20000;

      const channelGain = ctx.createGain();
      const crossfadeGain = ctx.createGain();

      const splitter = ctx.createChannelSplitter(2);
      const analyserL = ctx.createAnalyser();
      const analyserR = ctx.createAnalyser();
      analyserL.fftSize = 256;
      analyserR.fftSize = 256;

      sourceNode.connect(trimGain);
      trimGain.connect(eqLow);
      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);
      eqHigh.connect(sweepFilter);
      sweepFilter.connect(channelGain);
      channelGain.connect(crossfadeGain);

      channelGain.connect(splitter);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);

      crossfadeGain.connect(masterBusGainRef.current);

      const onEnded = () => {
        audioEl.currentTime = 0;
        setDecks((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            isPlaying: false,
            currentTimeSec: 0,
            scratchVelocity: 0,
          },
        }));
      };

      const onError = () => {
        // Ignore intentionally cleared src during unmount cleanup
        if (!audioEl.getAttribute('src')) return;
        const msg = 'Unsupported or unreadable audio file on this browser.';
        setDecks((prev) => ({
          ...prev,
          [id]: { ...prev[id], isPlaying: false, error: msg },
        }));
        onAudioErrorRef.current?.(id, msg);
      };

      const onLoadedMetadata = () => {
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
          setDecks((prev) => ({
            ...prev,
            [id]: {
              ...prev[id],
              durationSec: Number(audioEl.duration.toFixed(2)),
              error: null,
            },
          }));
        }
      };

      audioEl.addEventListener('ended', onEnded);
      audioEl.addEventListener('error', onError);
      audioEl.addEventListener('loadedmetadata', onLoadedMetadata);

      deckGraphRef.current[id] = {
        audioEl,
        sourceNode,
        trimGain,
        eqLow,
        eqMid,
        eqHigh,
        sweepFilter,
        channelGain,
        crossfadeGain,
        splitter,
        analyserL,
        analyserR,
        onEnded,
        onError,
        onLoadedMetadata,
      };
    });

    return ctx;
  }, []);

  // Expose lazy on-demand Web Audio telemetry helper (zero RAF overhead)
  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    win.__getNovaAudioTelemetry = () => {
      const ctx = ctxRef.current;
      if (!ctx) return null;
      const gA = deckGraphRef.current.A;
      const gB = deckGraphRef.current.B;
      const sr = ctx.sampleRate;
      const ts = timeScratchRef.current;
      const fs = freqScratchRef.current;
      return {
        contextState: ctx.state,
        sampleRate: sr,
        crossfader: crossfaderRef.current,
        masterVolume: masterMutedRef.current ? 0 : masterVolRef.current,
        masterBands: masterAnalyserLRef.current
          ? measureFrequencyBands(masterAnalyserLRef.current, sr, ts, fs)
          : null,
        deckA: {
          isPlaying: decksRef.current.A.isPlaying,
          playbackRate: gA?.audioEl.playbackRate ?? 1,
          preservesPitch: gA?.audioEl.preservesPitch ?? decksRef.current.A.keyLock,
          currentTime: gA?.audioEl.currentTime ?? decksRef.current.A.currentTimeSec,
          bands: gA ? measureFrequencyBands(gA.analyserL, sr, ts, fs) : null,
        },
        deckB: {
          isPlaying: decksRef.current.B.isPlaying,
          playbackRate: gB?.audioEl.playbackRate ?? 1,
          preservesPitch: gB?.audioEl.preservesPitch ?? decksRef.current.B.keyLock,
          currentTime: gB?.audioEl.currentTime ?? decksRef.current.B.currentTimeSec,
          bands: gB ? measureFrequencyBands(gB.analyserL, sr, ts, fs) : null,
        },
        decodedBuffers: decodedAudioBufferCache.size,
      };
    };
    return () => {
      delete win.__getNovaAudioTelemetry;
    };
  }, []);

  // Synchronize DSP nodes cleanly when mixer/deck parameters change
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;

    if (masterBusGainRef.current) {
      masterBusGainRef.current.gain.setTargetAtTime(masterMuted ? 0 : masterVolume, now, 0.015);
    }

    const xf = computeCrossfadeGains(crossfader);

    (['A', 'B'] as DeckId[]).forEach((id) => {
      const d = decks[id];
      const g = deckGraphRef.current[id];
      if (!g) return;

      g.trimGain.gain.setTargetAtTime(dbToGain(d.gainDb), now, 0.015);
      g.eqLow.gain.setTargetAtTime(d.eq.low, now, 0.015);
      g.eqMid.gain.setTargetAtTime(d.eq.mid, now, 0.015);
      g.eqHigh.gain.setTargetAtTime(d.eq.high, now, 0.015);
      applyFilterNode(g.sweepFilter, d.filterValue, now);
      g.channelGain.gain.setTargetAtTime(d.volume, now, 0.015);
      g.crossfadeGain.gain.setTargetAtTime(id === 'A' ? xf.a : xf.b, now, 0.015);

      const rate = Math.max(0.5, Math.min(1.8, 1 + d.tempoPct / 100 + pitchBend[id]));
      if (Math.abs(g.audioEl.playbackRate - rate) > 0.001) {
        g.audioEl.playbackRate = rate;
      }
      if ('preservesPitch' in g.audioEl && g.audioEl.preservesPitch !== d.keyLock) {
        g.audioEl.preservesPitch = d.keyLock;
      }
    });
  }, [decks, crossfader, masterVolume, masterMuted, pitchBend]);

  // Demand-driven throttled RAF (~24fps) ONLY when playing or peak-hold meters are decaying
  const anyDeckPlaying = decks.A.isPlaying || decks.B.isPlaying;

  useEffect(() => {
    const hasResidualMeters =
      peakHoldRef.current.A.l > 0.01 ||
      peakHoldRef.current.B.l > 0.01 ||
      peakHoldRef.current.M.l > 0.01;

    if (!anyDeckPlaying && !hasResidualMeters && scratchBurstToken === 0) {
      return;
    }

    let rafId = 0;
    let lastClockTime = performance.now();
    let lastEmitTime = 0;
    const ts = timeScratchRef.current;

    const updatePeak = (
      key: 'A' | 'B' | 'M',
      sigL: { rms: number; truePeak: number },
      sigR: { rms: number; truePeak: number },
      nowMs: number
    ): DjMeterReading => {
      const hold = peakHoldRef.current[key];
      const pL = Math.max(sigL.rms, sigL.truePeak);
      const pR = Math.max(sigR.rms, sigR.truePeak);

      if (pL >= hold.l || nowMs - hold.t > 1100) hold.l = pL;
      else hold.l = Math.max(pL, hold.l - 0.02);
      if (pR >= hold.r || nowMs - hold.t > 1100) hold.r = pR;
      else hold.r = Math.max(pR, hold.r - 0.02);

      const isOverload = sigL.truePeak >= 0.96 || sigR.truePeak >= 0.96;
      if (isOverload || pL >= hold.l || pR >= hold.r) {
        hold.t = nowMs;
      }
      hold.clip = isOverload || (nowMs - hold.t < 800 && (hold.l >= 0.96 || hold.r >= 0.96));

      return {
        left: sigL.rms,
        right: sigR.rms,
        peakLeft: hold.l,
        peakRight: hold.r,
        clip: hold.clip,
      };
    };

    const tick = (nowMs: number) => {
      // Throttle state commits to ~24Hz (42ms) to keep waveforms & DOM fast
      if (nowMs - lastEmitTime < 42) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.15, (nowMs - lastClockTime) / 1000);
      lastClockTime = nowMs;
      lastEmitTime = nowMs;

      const playingA = decksRef.current.A.isPlaying && !isScratchHoldRef.current.A;
      const playingB = decksRef.current.B.isPlaying && !isScratchHoldRef.current.B;

      if (playingA || playingB) {
        setDecks((prev) => {
          let nextA = prev.A;
          let nextB = prev.B;

          (['A', 'B'] as DeckId[]).forEach((id) => {
            const g = deckGraphRef.current[id];
            const d = id === 'A' ? prev.A : prev.B;
            if (!g || !d.isPlaying || isScratchHoldRef.current[id]) return;

            let cur = g.audioEl.currentTime;
            if (d.loopActive && d.loopEndSec > d.loopStartSec + 0.1 && cur >= d.loopEndSec) {
              cur = d.loopStartSec;
              g.audioEl.currentTime = cur;
            }
            const rate = 1 + d.tempoPct / 100 + pitchBendRef.current[id];
            const deltaDeg = dt * 200 * rate;
            const updated: DjDeckState = {
              ...d,
              currentTimeSec: Number(cur.toFixed(2)),
              jogAngleDeg: (d.jogAngleDeg + deltaDeg) % 360000,
              scratchVelocity: 0,
            };
            if (id === 'A') nextA = updated;
            else nextB = updated;
          });

          return { A: nextA, B: nextB };
        });
      }

      const gA = deckGraphRef.current.A;
      const gB = deckGraphRef.current.B;
      const sigA_L = gA ? measureAnalyserSignal(gA.analyserL, ts) : { rms: 0, truePeak: 0 };
      const sigA_R = gA ? measureAnalyserSignal(gA.analyserR, ts) : { rms: 0, truePeak: 0 };
      const sigB_L = gB ? measureAnalyserSignal(gB.analyserL, ts) : { rms: 0, truePeak: 0 };
      const sigB_R = gB ? measureAnalyserSignal(gB.analyserR, ts) : { rms: 0, truePeak: 0 };

      if (sigA_L.rms > 0.005 || sigA_R.rms > 0.005 || peakHoldRef.current.A.l > 0.01) {
        setMeterA(updatePeak('A', sigA_L, sigA_R, nowMs));
      } else {
        setMeterA((prev) => (prev === EMPTY_METER ? prev : EMPTY_METER));
      }

      if (sigB_L.rms > 0.005 || sigB_R.rms > 0.005 || peakHoldRef.current.B.l > 0.01) {
        setMeterB(updatePeak('B', sigB_L, sigB_R, nowMs));
      } else {
        setMeterB((prev) => (prev === EMPTY_METER ? prev : EMPTY_METER));
      }

      if (masterAnalyserLRef.current && masterAnalyserRRef.current) {
        const sigM_L = measureAnalyserSignal(masterAnalyserLRef.current, ts);
        const sigM_R = measureAnalyserSignal(masterAnalyserRRef.current, ts);
        if (sigM_L.rms > 0.005 || sigM_R.rms > 0.005 || peakHoldRef.current.M.l > 0.01) {
          setMasterMeter(updatePeak('M', sigM_L, sigM_R, nowMs));
        } else {
          setMasterMeter((prev) => (prev === EMPTY_METER ? prev : EMPTY_METER));
        }
      }

      const stillActive =
        decksRef.current.A.isPlaying ||
        decksRef.current.B.isPlaying ||
        peakHoldRef.current.A.l > 0.01 ||
        peakHoldRef.current.B.l > 0.01 ||
        peakHoldRef.current.M.l > 0.01;

      if (stillActive) {
        rafId = requestAnimationFrame(tick);
      } else {
        setMeterA(EMPTY_METER);
        setMeterB(EMPTY_METER);
        setMasterMeter(EMPTY_METER);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [anyDeckPlaying, scratchBurstToken]);

  const resolveMediaUrl = useCallback((media: DawMediaItem): { url?: string; catalog?: Track } => {
    const cat = catalogTracksRef.current.find((t) => t.id === media.sourceTrackId);
    const url = media.audioUrl || (cat ? getOrCreateTrackAudioUrl(cat) : undefined);
    return { url, catalog: cat };
  }, []);

  const loadTrackToDeck = useCallback(
    (id: DeckId, media: DawMediaItem, autoPlay = false) => {
      const { url, catalog } = resolveMediaUrl(media);
      const cleanName = media.name.replace(/\.[^/.]+$/, '');
      const baseBpm = catalog?.bpm ?? 120;
      const musicalKey = catalog?.musicalKey ?? 'Cm';
      const beatSec = 60 / baseBpm;

      if (ctxRef.current || autoPlay) {
        ensureAudioGraph();
      }

      const g = deckGraphRef.current[id];
      if (g) {
        g.audioEl.pause();
        if (url && g.audioEl.src !== url) {
          g.audioEl.src = url;
          g.audioEl.load();
        }
        g.audioEl.currentTime = 0;
      }

      setDecks((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          mediaId: media.id,
          title: catalog?.title ?? cleanName,
          artist: catalog?.artist ?? (media.isRecording ? 'Nova Mic Recording' : 'Imported Audio'),
          format: media.format,
          artworkUrl: catalog?.artworkUrl,
          coverGradient: catalog?.coverGradient,
          baseBpm,
          musicalKey,
          durationSec: media.durationSec,
          currentTimeSec: 0,
          isPlaying: false,
          cuePointSec: 0,
          hotCues: [],
          loopActive: false,
          loopBeats: 4,
          loopStartSec: 0,
          loopEndSec: Number(Math.min(media.durationSec, beatSec * 4).toFixed(2)),
          jogAngleDeg: 0,
          error: url ? null : 'Audio source unavailable for this track.',
        },
      }));

      if (autoPlay && url) {
        window.setTimeout(() => {
          const graph = deckGraphRef.current[id];
          if (graph) {
            onBeforeDjPlayRef.current();
            void graph.audioEl
              .play()
              .then(() => {
                setDecks((prev) => ({ ...prev, [id]: { ...prev[id], isPlaying: true } }));
              })
              .catch(() => {
                setDecks((prev) => ({
                  ...prev,
                  [id]: { ...prev[id], isPlaying: false, error: 'Browser blocked autoplay or unsupported codec.' },
                }));
              });
          }
        }, 50);
      }
    },
    [resolveMediaUrl, ensureAudioGraph]
  );

  const pauseBothDecks = useCallback(() => {
    (['A', 'B'] as DeckId[]).forEach((id) => {
      deckGraphRef.current[id]?.audioEl.pause();
    });
    setDecks((prev) => {
      if (!prev.A.isPlaying && !prev.B.isPlaying) return prev;
      return {
        A: { ...prev.A, isPlaying: false },
        B: { ...prev.B, isPlaying: false },
      };
    });
  }, []);

  useEffect(() => {
    if (globalIsPlaying) {
      pauseBothDecks();
    }
  }, [globalIsPlaying, pauseBothDecks]);

  // Clean up deck HTMLAudioElements, event listeners, and DSP nodes on unmount (preserve shared AudioContext)
  useEffect(() => {
    return () => {
      (['A', 'B'] as DeckId[]).forEach((id) => {
        const g = deckGraphRef.current[id];
        if (!g) return;
        g.audioEl.pause();
        g.audioEl.removeEventListener('ended', g.onEnded);
        g.audioEl.removeEventListener('error', g.onError);
        g.audioEl.removeEventListener('loadedmetadata', g.onLoadedMetadata);
        g.audioEl.removeAttribute('src');
        g.audioEl.load();
        try {
          g.sourceNode.disconnect();
          g.trimGain.disconnect();
          g.eqLow.disconnect();
          g.eqMid.disconnect();
          g.eqHigh.disconnect();
          g.sweepFilter.disconnect();
          g.channelGain.disconnect();
          g.crossfadeGain.disconnect();
          g.splitter.disconnect();
        } catch {
          // ignore already disconnected nodes
        }
      });
      deckGraphRef.current = {};

      try {
        masterBusGainRef.current?.disconnect();
        masterLimiterRef.current?.disconnect();
        masterSplitterRef.current?.disconnect();
      } catch {
        // ignore
      }
      masterBusGainRef.current = null;
      masterLimiterRef.current = null;
      masterSplitterRef.current = null;
      masterAnalyserLRef.current = null;
      masterAnalyserRRef.current = null;
    };
  }, []);

  const togglePlayDeck = useCallback(
    async (id: DeckId, mediaItems: DawMediaItem[]) => {
      const deck = decksRef.current[id];
      const media = mediaItems.find((m) => m.id === deck.mediaId);
      if (!media) return;

      const ctx = ensureAudioGraph();
      if (ctx.state === 'suspended') await ctx.resume();

      const g = deckGraphRef.current[id];
      if (!g) return;

      const { url } = resolveMediaUrl(media);
      if (!url) {
        const msg = 'No playable audio source available for this item.';
        setDecks((prev) => ({ ...prev, [id]: { ...prev[id], error: msg } }));
        onAudioErrorRef.current?.(id, msg);
        return;
      }

      if (g.audioEl.src !== url) {
        g.audioEl.src = url;
        g.audioEl.currentTime = deck.currentTimeSec;
      }

      if (deck.isPlaying) {
        g.audioEl.pause();
        setDecks((prev) => ({
          ...prev,
          [id]: { ...prev[id], isPlaying: false },
        }));
      } else {
        onBeforeDjPlayRef.current();
        g.audioEl.playbackRate = Math.max(0.5, Math.min(1.8, 1 + deck.tempoPct / 100));
        g.audioEl.preservesPitch = deck.keyLock;
        if (Math.abs(g.audioEl.currentTime - deck.currentTimeSec) > 0.15) {
          g.audioEl.currentTime = deck.currentTimeSec;
        }
        try {
          await g.audioEl.play();
          setDecks((prev) => ({
            ...prev,
            [id]: { ...prev[id], isPlaying: true, error: null },
          }));
        } catch {
          const msg = 'Unable to play this audio file in current browser.';
          setDecks((prev) => ({
            ...prev,
            [id]: { ...prev[id], isPlaying: false, error: msg },
          }));
          onAudioErrorRef.current?.(id, msg);
        }
      }
    },
    [ensureAudioGraph, resolveMediaUrl]
  );

  const stopDeck = useCallback((id: DeckId) => {
    const g = deckGraphRef.current[id];
    if (g) {
      g.audioEl.pause();
      if (g.audioEl.src) {
        g.audioEl.currentTime = 0;
      }
    }
    wasPlayingBeforeScratchRef.current[id] = false;
    isScratchHoldRef.current[id] = false;
    setPitchBend((prev) => ({ ...prev, [id]: 0 }));
    setDecks((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        isPlaying: false,
        currentTimeSec: 0,
        scratchVelocity: 0,
      },
    }));
  }, []);

  const seekDeck = useCallback((id: DeckId, sec: number) => {
    const deck = decksRef.current[id];
    const dur = deck.durationSec || 1;
    const clamped = Math.max(0, Math.min(dur - 0.02, sec));
    const g = deckGraphRef.current[id];
    if (g && g.audioEl.src) {
      g.audioEl.currentTime = clamped;
    }
    setDecks((prev) => ({
      ...prev,
      [id]: { ...prev[id], currentTimeSec: Number(clamped.toFixed(2)) },
    }));
  }, []);

  const handleCueButton = useCallback((id: DeckId) => {
    const deck = decksRef.current[id];
    const g = deckGraphRef.current[id];
    if (deck.isPlaying) {
      g?.audioEl.pause();
      if (g && g.audioEl.src) g.audioEl.currentTime = deck.cuePointSec;
      setDecks((prev) => ({
        ...prev,
        [id]: { ...prev[id], isPlaying: false, currentTimeSec: deck.cuePointSec },
      }));
      return;
    }
    if (Math.abs(deck.currentTimeSec - deck.cuePointSec) > 0.25) {
      setDecks((prev) => ({
        ...prev,
        [id]: { ...prev[id], cuePointSec: Number(deck.currentTimeSec.toFixed(2)) },
      }));
    } else {
      if (g && g.audioEl.src) g.audioEl.currentTime = deck.cuePointSec;
      setDecks((prev) => ({
        ...prev,
        [id]: { ...prev[id], currentTimeSec: deck.cuePointSec },
      }));
    }
  }, []);

  const setCuePointAtPlayhead = useCallback((id: DeckId) => {
    setDecks((prev) => ({
      ...prev,
      [id]: { ...prev[id], cuePointSec: Number(prev[id].currentTimeSec.toFixed(2)) },
    }));
  }, []);

  const triggerHotCue = useCallback((id: DeckId, slot: number) => {
    const deck = decksRef.current[id];
    const existing = deck.hotCues.find((hc) => hc.slot === slot);
    if (existing) {
      const g = deckGraphRef.current[id];
      if (g && g.audioEl.src) g.audioEl.currentTime = existing.timeSec;
      setDecks((prev) => ({
        ...prev,
        [id]: { ...prev[id], currentTimeSec: existing.timeSec },
      }));
    } else {
      const newCue = {
        slot,
        timeSec: Number(deck.currentTimeSec.toFixed(2)),
        color: HOT_CUE_COLORS[(slot - 1) % HOT_CUE_COLORS.length],
      };
      setDecks((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          hotCues: [...prev[id].hotCues.filter((hc) => hc.slot !== slot), newCue].sort(
            (a, b) => a.slot - b.slot
          ),
        },
      }));
    }
  }, []);

  const clearHotCue = useCallback((id: DeckId, slot: number) => {
    setDecks((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        hotCues: prev[id].hotCues.filter((hc) => hc.slot !== slot),
      },
    }));
  }, []);

  const toggleBeatLoop = useCallback((id: DeckId, beats?: number) => {
    setDecks((prev) => {
      const d = prev[id];
      const nextBeats = beats ?? d.loopBeats;
      const turningOff = d.loopActive && (beats === undefined || beats === d.loopBeats);
      if (turningOff) {
        return { ...prev, [id]: { ...d, loopActive: false } };
      }
      const beatSec = 60 / Math.max(40, d.baseBpm);
      const lenSec = Math.max(0.25, nextBeats * beatSec);
      const startSec = Math.min(d.currentTimeSec, Math.max(0, d.durationSec - lenSec));
      const endSec = Math.min(d.durationSec || startSec + lenSec, startSec + lenSec);
      return {
        ...prev,
        [id]: {
          ...d,
          loopActive: true,
          loopBeats: nextBeats,
          loopStartSec: Number(startSec.toFixed(2)),
          loopEndSec: Number(endSec.toFixed(2)),
        },
      };
    });
  }, []);

  const syncDeckBpm = useCallback((id: DeckId) => {
    const otherId: DeckId = id === 'A' ? 'B' : 'A';
    const targetDeck = decksRef.current[otherId];
    const sourceDeck = decksRef.current[id];
    const targetEffectiveBpm = targetDeck.baseBpm * (1 + targetDeck.tempoPct / 100);
    const neededTempoPct = ((targetEffectiveBpm / Math.max(40, sourceDeck.baseBpm)) - 1) * 100;
    const clamped = Math.max(-50, Math.min(50, Number(neededTempoPct.toFixed(1))));
    setDecks((prev) => ({
      ...prev,
      [id]: { ...prev[id], tempoPct: clamped },
    }));
  }, []);

  const grabJog = useCallback((id: DeckId, isVinylTouch: boolean) => {
    if (!isVinylTouch) return;
    isScratchHoldRef.current[id] = true;
    const deck = decksRef.current[id];
    const g = deckGraphRef.current[id];
    if (deck.isPlaying && g) {
      wasPlayingBeforeScratchRef.current[id] = true;
      g.audioEl.pause();
    } else {
      wasPlayingBeforeScratchRef.current[id] = false;
    }
  }, []);

  const scratchDeck = useCallback(
    (id: DeckId, deltaDeg: number, velocityDegPerSec: number, isVinylTouch: boolean) => {
      const deck = decksRef.current[id];
      const dur = deck.durationSec || 0;
      if (dur <= 0) return;

      if (isVinylTouch) {
        const secDelta = (deltaDeg / 360) * 1.8;
        const nextSec = Math.max(0, Math.min(dur - 0.05, deck.currentTimeSec + secDelta));
        const g = deckGraphRef.current[id];
        if (g && g.audioEl.src) {
          g.audioEl.currentTime = nextSec;
        }
        setDecks((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            currentTimeSec: Number(nextSec.toFixed(2)),
            jogAngleDeg: (prev[id].jogAngleDeg + deltaDeg) % 360000,
            scratchVelocity: velocityDegPerSec,
          },
        }));

        const nowPerf = performance.now();
        const srcBuf = deck.mediaId ? decodedAudioBufferCache.get(deck.mediaId) : undefined;
        if (
          Math.abs(velocityDegPerSec) > 35 &&
          nowPerf - lastScratchAtRef.current[id] > 42 &&
          srcBuf
        ) {
          lastScratchAtRef.current[id] = nowPerf;
          const ctx = ensureAudioGraph();
          const graph = deckGraphRef.current[id];
          if (graph) {
            const grainDur = 0.068;
            const grainSamples = Math.max(256, Math.floor(grainDur * srcBuf.sampleRate));
            const outBuf = ctx.createBuffer(srcBuf.numberOfChannels, grainSamples, srcBuf.sampleRate);
            const reverse = deltaDeg < 0;
            const centerSample = Math.floor(nextSec * srcBuf.sampleRate);

            for (let ch = 0; ch < srcBuf.numberOfChannels; ch += 1) {
              const inData = srcBuf.getChannelData(ch);
              const outData = outBuf.getChannelData(ch);
              for (let i = 0; i < grainSamples; i += 1) {
                const rawIdx = reverse ? centerSample - i : centerSample + i;
                const safeIdx = Math.max(0, Math.min(inData.length - 1, rawIdx));
                const env = Math.sin((i / grainSamples) * Math.PI);
                outData[i] = inData[safeIdx] * env * 0.72;
              }
            }

            const grainNode = ctx.createBufferSource();
            grainNode.buffer = outBuf;
            grainNode.playbackRate.value = Math.max(
              0.7,
              Math.min(1.85, Math.abs(velocityDegPerSec) / 260)
            );
            grainNode.connect(graph.trimGain);
            grainNode.start();
            setScratchBurstToken((n) => n + 1);
          }
        }
      } else {
        const bend = Math.max(-0.08, Math.min(0.08, (velocityDegPerSec / 600) * 0.08));
        setPitchBend((prev) => ({ ...prev, [id]: bend }));
        setDecks((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            jogAngleDeg: (prev[id].jogAngleDeg + deltaDeg) % 360000,
          },
        }));
      }
    },
    [ensureAudioGraph]
  );

  const releaseJog = useCallback((id: DeckId) => {
    isScratchHoldRef.current[id] = false;
    setPitchBend((prev) => ({ ...prev, [id]: 0 }));
    setDecks((prev) => ({
      ...prev,
      [id]: { ...prev[id], scratchVelocity: 0 },
    }));

    if (wasPlayingBeforeScratchRef.current[id]) {
      wasPlayingBeforeScratchRef.current[id] = false;
      const g = deckGraphRef.current[id];
      if (g && g.audioEl.src) {
        void g.audioEl.play().catch(() => {});
      }
    }
  }, []);

  const updateDeckParam = useCallback(
    <K extends keyof DjDeckState>(id: DeckId, key: K, value: DjDeckState[K]) => {
      setDecks((prev) => ({
        ...prev,
        [id]: { ...prev[id], [key]: value },
      }));
    },
    []
  );

  const updateDeckEq = useCallback((id: DeckId, band: keyof DjEqState, db: number) => {
    setDecks((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        eq: { ...prev[id].eq, [band]: db },
      },
    }));
  }, []);

  return useMemo(
    () => ({
      decks,
      crossfader,
      setCrossfader,
      meterA,
      meterB,
      masterMeter,
      keyLockSupported,
      loadTrackToDeck,
      togglePlayDeck,
      stopDeck,
      seekDeck,
      handleCueButton,
      setCuePointAtPlayhead,
      triggerHotCue,
      clearHotCue,
      toggleBeatLoop,
      syncDeckBpm,
      grabJog,
      scratchDeck,
      releaseJog,
      updateDeckParam,
      updateDeckEq,
      pauseBothDecks,
    }),
    [
      decks,
      crossfader,
      meterA,
      meterB,
      masterMeter,
      keyLockSupported,
      loadTrackToDeck,
      togglePlayDeck,
      stopDeck,
      seekDeck,
      handleCueButton,
      setCuePointAtPlayhead,
      triggerHotCue,
      clearHotCue,
      toggleBeatLoop,
      syncDeckBpm,
      grabJog,
      scratchDeck,
      releaseJog,
      updateDeckParam,
      updateDeckEq,
      pauseBothDecks,
    ]
  );
}
