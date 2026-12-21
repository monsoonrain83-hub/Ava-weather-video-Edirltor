import {
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  EncodedPacketSink,
  EncodedVideoPacketSource,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
  WEBM,
  WebMOutputFormat,
} from 'mediabunny';

let aacReady;

export async function bindVideoAudio(visual, pcm, signal, mp4 = false) {
  const guard = () => {
    if (signal?.aborted) throw new DOMException('لغو شد.', 'AbortError');
  };
  guard();
  if (mp4) {
    const native = await globalThis.AudioEncoder?.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: pcm.sampleRate,
      numberOfChannels: pcm.numberOfChannels,
      bitrate: 128000,
    }).catch(() => null);
    if (!native?.supported) {
      aacReady ??= import('@mediabunny/aac-encoder')
        .then((m) => m.registerAacEncoder())
        .catch((e) => {
          aacReady = null;
          throw e;
        });
      try {
        await aacReady;
      } catch (e) {
        throw Error('راه‌اندازی AAC محلی ممکن نشد. قالب WebM را انتخاب کنید.', { cause: e });
      }
    }
  }
  guard();
  const input = new Input({ source: new BlobSource(visual), formats: mp4 ? [MP4] : [WEBM] });
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
  try {
    const track = await input.getPrimaryVideoTrack();
    const previousAudio = await input.getPrimaryAudioTrack();
    const codec = await track?.getCodec();
    if (!track || previousAudio || !(mp4 ? ['avc'] : ['vp8', 'vp9']).includes(codec)) {
      throw Error('مسیر تصویر بدون صدا با قالب انتخاب‌شده سازگار نیست.');
    }
    const source = new EncodedVideoPacketSource(codec);
    const voice = new AudioBufferSource({ codec: mp4 ? 'aac' : 'opus', bitrate: 128000 });
    output.addVideoTrack(source);
    output.addAudioTrack(voice);
    await output.start();
    await Promise.all([
      (async () => {
        const config = await track.getDecoderConfig();
        let first = null;
        let lastEnd = 0;
        for await (const packet of new EncodedPacketSink(track).packets()) {
          guard();
          if (first === null) {
            if (packet.type !== 'key') throw Error('فریم آغاز خروجی معتبر نیست.');
            first = packet.timestamp;
          }
          const t = packet.timestamp - first;
          if (t < 0) throw Error('ترتیب زمانی ویدئو نامعتبر است.');
          lastEnd = Math.max(lastEnd, t + packet.duration);
          await source.add(packet.clone({ timestamp: t }), config ? { decoderConfig: config } : undefined);
        }
        if (first === null || Math.abs(lastEnd - pcm.duration) > 0.15) {
          throw Error('مدت تصویر و صدا هم‌خوان نیست؛ فایل ذخیره نشد.');
        }
        source.close();
      })(),
      (async () => {
        guard();
        await voice.add(pcm);
        voice.close();
      })(),
    ]);
    guard();
    await output.finalize();
    guard();
    if (!output.target.buffer?.byteLength) throw Error('فایل خروجی ساخته نشد.');
    return new Blob([output.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  } finally {
    input.dispose();
  }
}
