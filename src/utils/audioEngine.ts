import { AudioEffects, ClipItem, TrackItem } from '../types/studio';
import { extractWaveformBarsFromBuffer, detectSilencesFromBuffer, SilenceInterval } from './audioSilence';
import { dbToGain } from './formatters';

export interface AudioMeterReadings {
  peakDb: number;
  rmsDb: number;
  clipping: boolean;
}

/**
 * Deterministic fallback bars only when no real audio buffer is connected.
 */
export function generateWaveformBars(seed: number, count: number): number[] {
  const bars: number[] = [];
  let s = Math.abs(seed || 17) * 9301 + 49297;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const r = s / 233280;
    const envelope = Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 0.55 + 0.45;
    const syllabic = Math.abs(Math.sin(i * 0.45 + seed)) * 0.55 + 0.45;
    bars.push(Math.min(1, Math.max(0.08, (r * 0.65 + 0.35) * envelope * syllabic)));
  }
  return bars;
}

export const SILENT_METERS: AudioMeterReadings = { peakDb: -60, rmsDb: -60, clipping: false };

export function measurePcmChannels(channels: readonly Float32Array[]): AudioMeterReadings {
  let peak = 0;
  let sum = 0;
  let samples = 0;
  for (const channel of channels) {
    for (const value of channel) {
      if (!Number.isFinite(value)) continue;
      peak = Math.max(peak, Math.abs(value));
      sum += value * value;
      samples++;
    }
  }
  if (!samples || peak === 0) return SILENT_METERS;
  const toDb = (v: number) => Math.max(-60, 20 * Math.log10(v));
  return { peakDb: toDb(peak), rmsDb: toDb(Math.sqrt(sum / samples)), clipping: peak >= 1 };
}

/** Monitor the actual post-mix PCM without processing the audible path. */
export function createPreviewMeter(ctx: AudioContext) {
  const input = ctx.createGain();
  input.channelCount = 2;
  input.channelCountMode = 'explicit';
  input.connect(ctx.destination);
  const splitter = ctx.createChannelSplitter(2);
  input.connect(splitter);
  const analysers = [ctx.createAnalyser(), ctx.createAnalyser()];
  const samples = analysers.map((analyser, index) => {
    analyser.fftSize = 2048;
    splitter.connect(analyser, index);
    return new Float32Array(analyser.fftSize);
  });
  return {
    input,
    read: () => {
      if (ctx.state !== 'running') return SILENT_METERS;
      analysers.forEach((analyser, index) => analyser.getFloatTimeDomainData(samples[index]));
      return measurePcmChannels(samples);
    },
  };
}

function buildFxChain(ctx: BaseAudioContext, fx: AudioEffects | undefined, destination: AudioNode): AudioNode {
  if (!fx) return destination;

  const eqLow = ctx.createBiquadFilter();
  eqLow.type = 'lowshelf';
  eqLow.frequency.value = 220;
  eqLow.gain.value = fx.eqLowDb || 0;

  const eqMid = ctx.createBiquadFilter();
  eqMid.type = 'peaking';
  eqMid.frequency.value = 1200;
  eqMid.Q.value = 1.0;
  eqMid.gain.value = fx.eqMidDb || 0;

  const eqHigh = ctx.createBiquadFilter();
  eqHigh.type = 'highshelf';
  eqHigh.frequency.value = 4200;
  eqHigh.gain.value = fx.eqHighDb || 0;

  const voiceFilter = ctx.createBiquadFilter();
  voiceFilter.type = 'allpass';
  if (fx.voiceFilter === 'radio') {
    voiceFilter.type = 'bandpass';
    voiceFilter.frequency.value = 1400;
    voiceFilter.Q.value = 1.6;
  } else if (fx.voiceFilter === 'telephone') {
    voiceFilter.type = 'bandpass';
    voiceFilter.frequency.value = 1100;
    voiceFilter.Q.value = 2.8;
  } else if (fx.voiceFilter === 'warm') {
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.value = 1800;
  } else if (fx.voiceFilter === 'deep') {
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.value = 950;
  }

  eqLow.connect(eqMid);
  eqMid.connect(eqHigh);
  eqHigh.connect(voiceFilter);

  if (fx.compressorEnabled) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 16;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;
    voiceFilter.connect(comp);
    comp.connect(destination);
  } else {
    voiceFilter.connect(destination);
  }

  return eqLow;
}

/**
 * Generates an audible preview tone through the selected Web Audio FX chain.
 */
export async function previewAudioEffectChain(fx: AudioEffects): Promise<void> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const panner = ctx.createStereoPanner();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.value = 196 * Math.pow(2, fx.pitchSemitones / 12);
  sub.type = 'triangle';
  sub.frequency.value = 294 * Math.pow(2, fx.pitchSemitones / 12);

  panner.pan.value = fx.pan;
  const targetGain = fx.muted ? 0 : Math.min(0.45, dbToGain(fx.volumeDb) * 0.18);
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, targetGain), ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

  const fxIn = buildFxChain(ctx, fx, panner);
  osc.connect(fxIn);
  sub.connect(fxIn);
  panner.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  sub.start();
  osc.stop(ctx.currentTime + 0.9);
  sub.stop(ctx.currentTime + 0.9);
  setTimeout(() => void ctx.close(), 1100);
}

const buffers = new Map<string, Promise<AudioBuffer | null>>();
const waveformCache = new Map<string, number[]>();

function loadBuffer(ctx: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  if (!url.startsWith(`blob:${window.location.origin}/`)) return Promise.resolve(null);
  let p = buffers.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => r.arrayBuffer())
      .then((d) => ctx.decodeAudioData(d))
      .catch(() => null);
    if (buffers.size >= 16) buffers.delete(buffers.keys().next().value!);
    buffers.set(url, p);
  }
  return p;
}

export function getCachedWaveformBars(url: string | undefined, barCount = 80): number[] | null {
  if (!url) return null;
  return waveformCache.get(`${url}:${barCount}`) ?? null;
}

export async function decodeWaveformBars(url: string, barCount = 80): Promise<number[] | null> {
  const key = `${url}:${barCount}`;
  if (waveformCache.has(key)) return waveformCache.get(key)!;
  if (typeof OfflineAudioContext !== 'function') return null;
  const audio = await loadBuffer(new OfflineAudioContext(2, 1, 44100), url);
  if (!audio) return null;
  const bars = extractWaveformBarsFromBuffer(audio, barCount);
  waveformCache.set(key, bars);
  return bars;
}

export async function analyzeAudioSilences(
  url: string,
  thresholdDb = -34,
  minDurationSec = 0.2
): Promise<{ duration: number; silences: SilenceInterval[] } | null> {
  if (typeof OfflineAudioContext !== 'function') return null;
  const audio = await loadBuffer(new OfflineAudioContext(2, 1, 44100), url);
  if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return null;
  const silences = detectSilencesFromBuffer(audio, thresholdDb, minDurationSec);
  return { duration: audio.duration, silences };
}

/** Decode the original soundtrack locally; no transfer or transcoding on the server. */
export async function probeLocalVideoSound(url: string): Promise<number | null> {
  if (typeof OfflineAudioContext !== 'function') return null;
  const audio = await loadBuffer(new OfflineAudioContext(2, 1, 44100), url);
  return audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
}

/** Computes auto-ducking multiplier (0..1) based on active voiceover clip intervals. */
function computeDuckingMultiplier(
  t: number,
  duckingEnabled: boolean,
  duckingAmountDb: number,
  voiceIntervals: Array<{ start: number; end: number }>
): number {
  if (!duckingEnabled || voiceIntervals.length === 0) return 1;
  const duckGain = dbToGain(Math.min(0, duckingAmountDb));
  const ramp = 0.22;
  let minFactor = 1;
  for (const iv of voiceIntervals) {
    if (t >= iv.start && t <= iv.end) return duckGain;
    if (t >= iv.start - ramp && t < iv.start) {
      const f = (t - (iv.start - ramp)) / ramp;
      minFactor = Math.min(minFactor, 1 - f * (1 - duckGain));
    } else if (t > iv.end && t <= iv.end + ramp) {
      const f = (t - iv.end) / ramp;
      minFactor = Math.min(minFactor, duckGain + f * (1 - duckGain));
    }
  }
  return minFactor;
}

/** Schedules the real audio files of the timeline window [from, to] into dest. Shared by preview, video export, and WAV. */
export async function scheduleTimelineAudio(
  ctx: BaseAudioContext,
  dest: AudioNode,
  clips: ClipItem[],
  tracks: TrackItem[],
  from: number,
  to: number,
  masterDb: number,
  rate = 1,
  options: { leadIn?: number; failOnUndecodableAudio?: boolean } = {}
): Promise<AudioScheduledSourceNode[]> {
  const audioOnly = (t: TrackItem) => ['audio', 'voiceover', 'music'].includes(t.type);
  const audible = (t?: TrackItem) =>
    !!t && !t.muted && (audioOnly(t) || (['video', 'motion'].includes(t.type) && !t.hidden));
  const solo = tracks.some(
    (t) => t.solo && audible(t) && (audioOnly(t) || clips.some((c) => c.trackId === t.id && !!c.audio))
  );

  // Real active voiceover regions for auto-ducking
  const voTrackIds = new Set(tracks.filter((t) => t.type === 'voiceover' && audible(t)).map((t) => t.id));
  const voiceIntervals = clips
    .filter((c) => voTrackIds.has(c.trackId) && !c.audio?.muted && !!c.srcUrl)
    .map((c) => ({ start: c.startTime, end: c.startTime + c.duration }));

  const list = clips.filter((c) => {
    const t = tracks.find((x) => x.id === c.trackId);
    return (
      c.srcUrl &&
      audible(t) &&
      (audioOnly(t!) || !!c.audio) &&
      (!solo || t!.solo) &&
      !c.audio?.muted &&
      c.startTime < to &&
      c.startTime + c.duration > from
    );
  });

  const loaded = await Promise.all(list.map((c) => loadBuffer(ctx, c.srcUrl!)));
  if (options.failOnUndecodableAudio && list.some((_, index) => !loaded[index])) {
    throw new Error('خواندن یک فایل صوتی روی تایم‌لاین ممکن نشد. فایل اصلی را دوباره وارد کنید.');
  }

  const zero = ctx.currentTime + (options.leadIn ?? 0.05);
  const nodes: AudioScheduledSourceNode[] = [];

  list.forEach((c, i) => {
    const buf = loaded[i];
    if (!buf) return;
    const track = tracks.find((x) => x.id === c.trackId);
    const speed = c.speed || 1;
    const begin = Math.max(from, c.startTime);
    const offset = (c.trimStart || 0) + (begin - c.startTime) * speed;
    const length = Math.min(to, c.startTime + c.duration) - begin;
    if (offset >= buf.duration || length <= 0) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = speed * rate;

    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = c.audio?.pan ?? 0;

    const level = dbToGain((c.audio?.volumeDb ?? 0) + masterDb);
    const fadeIn = c.audio?.fadeIn ?? 0;
    const fadeOut = c.audio?.fadeOut ?? 0;
    const applyDuck = !!c.audio?.duckingEnabled && track?.type !== 'voiceover';
    const duckDb = c.audio?.duckingAmountDb ?? -12;

    const env = (t: number) => {
      const l = t - c.startTime;
      let g = level;
      if (fadeIn && l < fadeIn) g *= Math.max(0, l / fadeIn);
      if (fadeOut && c.duration - l < fadeOut) g *= Math.max(0, (c.duration - l) / fadeOut);
      if (applyDuck) g *= computeDuckingMultiplier(t, true, duckDb, voiceIntervals);
      return g;
    };

    const at = (t: number) => zero + (t - from) / rate;
    const end = begin + length;
    const keyPoints = new Set<number>([begin, end]);
    [c.startTime + fadeIn, c.startTime + c.duration - fadeOut].forEach((t) => {
      if (t > begin && t < end) keyPoints.add(t);
    });
    if (applyDuck) {
      const ramp = 0.22;
      voiceIntervals.forEach((iv) => {
        [iv.start - ramp, iv.start, iv.end, iv.end + ramp].forEach((t) => {
          if (t > begin && t < end) keyPoints.add(t);
        });
      });
    }

    const sortedPoints = [...keyPoints].sort((a, b) => a - b);
    gain.gain.setValueAtTime(env(begin), at(begin));
    sortedPoints.slice(1).forEach((t) => {
      gain.gain.linearRampToValueAtTime(env(t), at(t));
    });

    const fxIn = buildFxChain(ctx, c.audio, gain);
    src.connect(fxIn);
    gain.connect(pan);
    pan.connect(dest);

    src.start(at(begin), offset, length * speed);
    nodes.push(src);
  });

  return nodes;
}

/** Offline PCM uses time zero for the left edge of the requested export window. */
export async function mixTimelinePcm(
  clips: ClipItem[],
  tracks: TrackItem[],
  from: number,
  to: number,
  masterDb: number
): Promise<AudioBuffer | null> {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to - from > 900) {
    throw new Error('بازهٔ خروجی صوت نامعتبر است یا بیشتر از ۱۵ دقیقه است.');
  }
  const rate = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * (to - from)), rate);
  const nodes = await scheduleTimelineAudio(ctx, ctx.destination, clips, tracks, from, to, masterDb, 1, {
    leadIn: 0,
    failOnUndecodableAudio: true,
  });
  return nodes.length ? ctx.startRendering() : null;
}

export async function exportTimelineWavBlob(
  clips: ClipItem[],
  tracks: TrackItem[],
  durationSec: number,
  masterDb: number
): Promise<Blob> {
  const out = await mixTimelinePcm(clips, tracks, 0, durationSec, masterDb);
  if (!out) throw new Error('هیچ فایل صوتی واقعی روی تایم‌لاین نیست.');
  const rate = out.sampleRate;
  const n = out.length;
  const view = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  view.setUint32(4, 36 + n * 4, true);
  str(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, n * 4, true);
  const ch = [out.getChannelData(0), out.getChannelData(1)];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2; k++) {
      view.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, ch[k][i])) * 0x7fff, true);
    }
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}
