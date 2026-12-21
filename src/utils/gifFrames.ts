/** GIF frames follow project time, never the browser's independent image clock. */
type DecodedFrame = VideoFrame;
type Decoder = {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  completed: Promise<void>;
  decode(options: { frameIndex: number; completeFramesOnly: boolean }): Promise<{ image: DecodedFrame }>;
  close(): void;
};
type Frame = { image: DecodedFrame; until: number };
export type GifSequence = { frames: Frame[]; duration: number };

const sequences = new WeakMap<HTMLImageElement, GifSequence>();

export function gifFrameAt(seq: GifSequence, seconds: number): DecodedFrame {
  const phase = (Math.max(0, Number.isFinite(seconds) ? seconds : 0) * 1e6) % seq.duration;
  let lo = 0;
  let hi = seq.frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (phase < seq.frames[mid].until) hi = mid;
    else lo = mid + 1;
  }
  return seq.frames[lo].image;
}

export const getGifSequence = (image: HTMLImageElement) => sequences.get(image);

export function releaseGif(image: HTMLImageElement) {
  sequences.get(image)?.frames.forEach((frame) => frame.image.close());
  sequences.delete(image);
}

export async function prepareGif(image: HTMLImageElement, url: string, signal?: AbortSignal) {
  const ImageDecoderCtor = (
    globalThis as unknown as {
      ImageDecoder?: new (options: {
        type: string;
        data: ArrayBuffer;
        preferAnimation: boolean;
      }) => Decoder;
    }
  ).ImageDecoder;
  if (!ImageDecoderCtor) {
    throw Error('پخش دقیق فریم‌به‌فریم GIF در این مرورگر در دسترس نیست. Chrome یا Edge را امتحان کنید.');
  }
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('خواندن GIF ممکن نشد.');
  const blob = await response.blob();
  if (blob.size > 24 * 1024 * 1024) throw Error('حجم GIF بیشتر از ۲۴ مگابایت است.');
  const data = await blob.arrayBuffer();
  signal?.throwIfAborted();
  const decoder = new ImageDecoderCtor({ type: 'image/gif', data, preferAnimation: true });
  const frames: Frame[] = [];
  let duration = 0;
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const count = decoder.tracks.selectedTrack?.frameCount || 0;
    const decodedBytes = count * Math.max(1, image.naturalWidth) * Math.max(1, image.naturalHeight) * 4;
    if (!count || count > 600 || decodedBytes > 96 * 1024 * 1024) {
      throw Error('GIF برای پیش‌نمایش دقیق بیش از حد بزرگ است؛ نسخه‌ای کوتاه‌تر یا کوچک‌تر وارد کنید.');
    }
    for (let frameIndex = 0; frameIndex < count; frameIndex++) {
      signal?.throwIfAborted();
      const { image: frame } = await decoder.decode({ frameIndex, completeFramesOnly: true });
      duration += (frame.duration ?? 0) >= 20000 ? frame.duration! : 100000;
      frames.push({ image: frame, until: duration });
    }
    signal?.throwIfAborted();
    sequences.set(image, { frames, duration });
  } catch (error) {
    frames.forEach((f) => f.image.close());
    throw error;
  } finally {
    decoder.close();
  }
}
