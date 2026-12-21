import { AudioEffects, ClipItem, TrackItem } from '../types/studio';
import { dbToGain } from './formatters';

export interface AudioMeterReadings {
  peakDb: number;
  rmsDb: number;
  lufsApprox: number;
  clipping: boolean;
}

/**
 * Generates deterministic pseudo-waveform bars for timeline rendering when no decoded buffer is loaded.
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

/**
 * Computes live approximate Peak / RMS / LUFS meter values for active audio clips at playhead time.
 */
export function computeAudioMeters(
  clips: ClipItem[],
  tracks: TrackItem[],
  time: number,
  masterDb: number,
  isPlaying: boolean
): AudioMeterReadings {
  if (!isPlaying) {
    return { peakDb: -48, rmsDb: -54, lufsApprox: -48, clipping: false };
  }

  const audioTrackIds = new Set(
    tracks
      .filter((t) => (t.type === 'audio' || t.type === 'voiceover' || t.type === 'music') && !t.muted)
      .map((t) => t.id)
  );
  const soloActive = tracks.some((t) => t.solo && (t.type === 'audio' || t.type === 'voiceover' || t.type === 'music'));

  const voiceActive = clips.some((c) => {
    const t = tracks.find((tr) => tr.id === c.trackId);
    return t?.type === 'voiceover' && !t.muted && !c.audio?.muted && time >= c.startTime && time <= c.startTime + c.duration;
  });

  let energy = 0;
  for (const clip of clips) {
    if (!audioTrackIds.has(clip.trackId)) continue;
    const track = tracks.find((t) => t.id === clip.trackId);
    if (!track) continue;
    if (soloActive && !track.solo) continue;
    if (clip.audio?.muted) continue;
    if (time < clip.startTime || time > clip.startTime + clip.duration) continue;

    const local = time - clip.startTime;
    const fx = clip.audio;
    let gain = dbToGain((fx?.volumeDb ?? 0) + masterDb);
    if (fx?.fadeIn && local < fx.fadeIn) gain *= local / fx.fadeIn;
    if (fx?.fadeOut && clip.duration - local < fx.fadeOut) gain *= (clip.duration - local) / fx.fadeOut;
    if (fx?.duckingEnabled && voiceActive && track.type === 'music') {
      gain *= dbToGain(fx.duckingAmountDb);
    }

    const pulse = track.type === 'voiceover'
      ? Math.abs(Math.sin(time * 9.5)) * 0.45 + 0.35
      : Math.abs(Math.sin(time * 3.2 + 1.1)) * 0.25 + 0.4;

    energy += gain * pulse;
  }

  if (energy <= 0.001) {
    return { peakDb: -48, rmsDb: -54, lufsApprox: -48, clipping: false };
  }

  const peakDb = Math.min(3, Math.max(-48, 20 * Math.log10(energy)));
  const rmsDb = Math.max(-54, peakDb - 4.5);
  const lufsApprox = Math.max(-48, rmsDb - 1.2);
  return { peakDb, rmsDb, lufsApprox, clipping: peakDb > -0.3 };
}

/**
 * Generates an audio preview tone or processes a real uploaded audio file using Web Audio API.
 */
export async function previewAudioEffectChain(fx: AudioEffects): Promise<void> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const eqLow = ctx.createBiquadFilter();
  const eqMid = ctx.createBiquadFilter();
  const eqHigh = ctx.createBiquadFilter();
  const voiceFilter = ctx.createBiquadFilter();
  const comp = ctx.createDynamicsCompressor();
  const panner = ctx.createStereoPanner();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.value = 196 * Math.pow(2, fx.pitchSemitones / 12);
  sub.type = 'triangle';
  sub.frequency.value = 294 * Math.pow(2, fx.pitchSemitones / 12);

  eqLow.type = 'lowshelf';
  eqLow.frequency.value = 220;
  eqLow.gain.value = fx.eqLowDb;

  eqMid.type = 'peaking';
  eqMid.frequency.value = 1200;
  eqMid.gain.value = fx.eqMidDb;

  eqHigh.type = 'highshelf';
  eqHigh.frequency.value = 4200;
  eqHigh.gain.value = fx.eqHighDb;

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

  panner.pan.value = fx.pan;
  const targetGain = fx.muted ? 0 : Math.min(0.45, dbToGain(fx.volumeDb) * 0.18);
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, targetGain), ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

  osc.connect(eqLow);
  sub.connect(eqLow);
  eqLow.connect(eqMid);
  eqMid.connect(eqHigh);
  eqHigh.connect(voiceFilter);
  if (fx.compressorEnabled) {
    voiceFilter.connect(comp);
    comp.connect(panner);
  } else {
    voiceFilter.connect(panner);
  }
  panner.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  sub.start();
  osc.stop(ctx.currentTime + 0.9);
  sub.stop(ctx.currentTime + 0.9);
  setTimeout(() => void ctx.close(), 1100);
}

const buffers = new Map<string, Promise<AudioBuffer | null>>();

function loadBuffer(ctx: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  if (!url.startsWith(`blob:${window.location.origin}/`)) return Promise.resolve(null);
  let p = buffers.get(url);
  if (!p) {
    p = fetch(url).then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d)).catch(() => null);
    if (buffers.size >= 16) buffers.delete(buffers.keys().next().value!);
    buffers.set(url, p);
  }
  return p;
}

/** Schedules the real audio files of the timeline window [from, to] into dest. Shared by preview, video export and WAV. */
export async function scheduleTimelineAudio(
  ctx: BaseAudioContext, dest: AudioNode, clips: ClipItem[], tracks: TrackItem[],
  from: number, to: number, masterDb: number, rate = 1
): Promise<AudioScheduledSourceNode[]> {
  const audible = (t?: TrackItem) => !!t && !t.muted && ['audio', 'voiceover', 'music'].includes(t.type);
  const solo = tracks.some((t) => t.solo && audible(t));
  const list = clips.filter((c) => {
    const t = tracks.find((x) => x.id === c.trackId);
    return c.srcUrl && audible(t) && (!solo || t!.solo) && !c.audio?.muted && c.startTime < to && c.startTime + c.duration > from;
  });
  const loaded = await Promise.all(list.map((c) => loadBuffer(ctx, c.srcUrl!)));
  const zero = ctx.currentTime + 0.05;
  const nodes: AudioScheduledSourceNode[] = [];
  list.forEach((c, i) => {
    const buf = loaded[i];
    if (!buf) return;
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
    const env = (t: number) => {
      const l = t - c.startTime;
      let g = level;
      if (fadeIn && l < fadeIn) g *= Math.max(0, l / fadeIn);
      if (fadeOut && c.duration - l < fadeOut) g *= Math.max(0, (c.duration - l) / fadeOut);
      return g;
    };
    const at = (t: number) => zero + (t - from) / rate;
    const end = begin + length;
    gain.gain.setValueAtTime(env(begin), at(begin));
    [c.startTime + fadeIn, c.startTime + c.duration - fadeOut, end]
      .filter((t) => t > begin && t <= end)
      .sort((a, b) => a - b)
      .forEach((t) => gain.gain.linearRampToValueAtTime(env(t), at(t)));
    src.connect(gain).connect(pan).connect(dest);
    src.start(at(begin), offset, (length * speed));
    nodes.push(src);
  });
  return nodes;
}

export async function exportTimelineWavBlob(
  clips: ClipItem[], tracks: TrackItem[], durationSec: number, masterDb: number
): Promise<Blob> {
  const rate = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * Math.max(1, durationSec)), rate);
  const nodes = await scheduleTimelineAudio(ctx, ctx.destination, clips, tracks, 0, durationSec, masterDb);
  if (!nodes.length) throw new Error('هیچ فایل صوتی واقعی روی تایم‌لاین نیست.');
  const out = await ctx.startRendering();
  const n = out.length;
  const view = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, n * 4, true);
  const ch = [out.getChannelData(0), out.getChannelData(1)];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 2; k++) view.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, ch[k][i])) * 0x7fff, true);
  return new Blob([view.buffer], { type: 'audio/wav' });
}
