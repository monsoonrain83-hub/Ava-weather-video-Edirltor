export interface SilenceInterval {
  start: number;
  end: number;
}

/**
 * Pure PCM silence detector equivalent to ffmpeg silencedetect (noise=-34dB:d=0.2).
 * Runs entirely locally in the browser on decoded AudioBuffer channels.
 */
export function detectSilencesFromChannels(
  channels: readonly Float32Array[],
  sampleRate: number,
  thresholdDb = -34,
  minDurationSec = 0.2
): SilenceInterval[] {
  if (!channels.length || !sampleRate || sampleRate <= 0) return [];
  const totalSamples = channels[0].length;
  if (totalSamples === 0) return [];

  const winSamples = Math.max(1, Math.floor(sampleRate * 0.01)); // 10 ms windows
  const thresholdAmp = Math.pow(10, thresholdDb / 20);
  const silences: SilenceInterval[] = [];

  let silentStartSample: number | null = null;
  for (let offset = 0; offset < totalSamples; offset += winSamples) {
    const end = Math.min(totalSamples, offset + winSamples);
    let sumSq = 0;
    let count = 0;
    for (let c = 0; c < channels.length; c++) {
      const ch = channels[c];
      for (let i = offset; i < end; i++) {
        const v = ch[i];
        sumSq += v * v;
      }
      count += end - offset;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    const isSilent = rms < thresholdAmp;

    if (isSilent && silentStartSample === null) {
      silentStartSample = offset;
    } else if (!isSilent && silentStartSample !== null) {
      const start = silentStartSample / sampleRate;
      const stop = offset / sampleRate;
      if (stop - start >= minDurationSec) {
        silences.push({ start: Number(start.toFixed(2)), end: Number(stop.toFixed(2)) });
      }
      silentStartSample = null;
    }
  }

  if (silentStartSample !== null) {
    const start = silentStartSample / sampleRate;
    const stop = totalSamples / sampleRate;
    if (stop - start >= minDurationSec) {
      silences.push({ start: Number(start.toFixed(2)), end: Number(stop.toFixed(2)) });
    }
  }

  return silences;
}

export function detectSilencesFromBuffer(
  buffer: AudioBuffer,
  thresholdDb = -34,
  minDurationSec = 0.2
): SilenceInterval[] {
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }
  return detectSilencesFromChannels(channels, buffer.sampleRate, thresholdDb, minDurationSec);
}

/**
 * Extracts normalized peak amplitude bars (0..1) from an AudioBuffer for real timeline waveforms.
 */
export function extractWaveformBarsFromBuffer(buffer: AudioBuffer, barCount: number): number[] {
  const safeCount = Math.max(1, Math.min(2048, Math.floor(barCount)));
  const total = buffer.length;
  if (total === 0) return new Array(safeCount).fill(0.05);
  const blockSize = total / safeCount;
  const chCount = buffer.numberOfChannels;
  const bars: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < safeCount; i++) {
    const start = Math.floor(i * blockSize);
    const end = Math.min(total, Math.floor((i + 1) * blockSize));
    const step = Math.max(1, Math.floor((end - start) / 128));
    let peak = 0;
    for (let c = 0; c < chCount; c++) {
      const data = buffer.getChannelData(c);
      for (let s = start; s < end; s += step) {
        const a = Math.abs(data[s]);
        if (a > peak) peak = a;
      }
    }
    bars.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return bars.map((v) => Math.max(0.06, Math.min(1, v / maxPeak)));
}
