import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
} from 'mediabunny';

let setupAac;

async function ensureAac(pcm) {
  const cfg = {
    codec: 'mp4a.40.2',
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    bitrate: 128000,
  };
  if ((await globalThis.AudioEncoder?.isConfigSupported(cfg).catch(() => null))?.supported) return;
  setupAac ??= import('@mediabunny/aac-encoder')
    .then((m) => m.registerAacEncoder())
    .catch((e) => {
      setupAac = null;
      throw e;
    });
  await setupAac;
}

export async function encodeTimelineFrames({ canvas, pcm, duration, fps, format, bitrate, signal, draw, onFrame }) {
  signal.throwIfAborted();
  if (!globalThis.VideoEncoder) throw Error('این مرورگر رمزگذار ویدئوی فریم‌به‌فریم (WebCodecs) ندارد.');
  if (!Number.isFinite(duration) || duration <= 0 || ![24, 25, 30, 50, 60].includes(fps)) {
    throw Error('مدت یا نرخ فریم نامعتبر است.');
  }
  const mp4 = format === 'mp4';
  if (mp4 && pcm) await ensureAac(pcm);
  signal.throwIfAborted();
  const output = new Output({
    target: new BufferTarget(),
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
  });
  const frames = new CanvasSource(canvas, { codec: mp4 ? 'avc' : 'vp9', bitrate, latencyMode: 'quality' });
  const sound = pcm ? new AudioBufferSource({ codec: mp4 ? 'aac' : 'opus', bitrate: 128000 }) : null;
  output.addVideoTrack(frames, { frameRate: fps });
  if (sound) output.addAudioTrack(sound);
  try {
    await output.start();
    const n = Math.ceil(duration * fps - 1e-8);
    await Promise.all([
      (async () => {
        for (let i = 0; i < n; i++) {
          signal.throwIfAborted();
          const pts = i / fps;
          await draw(pts);
          signal.throwIfAborted();
          await frames.add(pts, Math.min(1 / fps, duration - pts), { keyFrame: i % (fps * 2) === 0 });
          onFrame(i + 1, n);
          if (i % 6 === 0) await new Promise((r) => setTimeout(r, 0));
        }
        frames.close();
      })(),
      (async () => {
        if (sound) {
          signal.throwIfAborted();
          await sound.add(pcm);
          sound.close();
        }
      })(),
    ]);
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if (!output.target.buffer?.byteLength) throw Error('فایل خروجی ساخته نشد.');
    return new Blob([output.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
}
