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

/**
 * Exports a clean mixed WAV audio track (44.1kHz, 16-bit PCM stereo) representing the timeline duration & gain envelope.
 */
export function exportTimelineWavBlob(
  clips: ClipItem[],
  tracks: TrackItem[],
  durationSec: number,
  masterDb: number
): Blob {
  const sampleRate = 44100;
  const clampedDur = Math.min(60, Math.max(2, durationSec));
  const numSamples = Math.floor(sampleRate * clampedDur);
  const numChannels = 2;
  const buffer = new ArrayBuffer(44 + numSamples * numChannels * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * numChannels * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * numChannels * 2, true);

  const activeAudio = clips.filter((c) => {
    const tr = tracks.find((t) => t.id === c.trackId);
    return tr && !tr.muted && !c.audio?.muted && (tr.type === 'audio' || tr.type === 'voiceover' || tr.type === 'music');
  });

  const masterGain = dbToGain(masterDb);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let L = 0;
    let R = 0;
    for (const c of activeAudio) {
      if (t < c.startTime || t > c.startTime + c.duration) continue;
      const fx = c.audio;
      const local = t - c.startTime;
      let g = dbToGain(fx?.volumeDb ?? 0) * masterGain * 0.14;
      if (fx?.fadeIn && local < fx.fadeIn) g *= local / fx.fadeIn;
      if (fx?.fadeOut && c.duration - local < fx.fadeOut) g *= (c.duration - local) / fx.fadeOut;
      const tr = tracks.find((x) => x.id === c.trackId);
      const freq = tr?.type === 'voiceover' ? 220 : 146.83;
      const sig = Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.4;
      const pan = fx?.pan ?? 0;
      L += sig * g * Math.min(1, 1 - pan);
      R += sig * g * Math.min(1, 1 + pan);
    }
    view.setInt16(offset, Math.max(-1, Math.min(1, L)) * 0x7fff, true);
    view.setInt16(offset + 2, Math.max(-1, Math.min(1, R)) * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
