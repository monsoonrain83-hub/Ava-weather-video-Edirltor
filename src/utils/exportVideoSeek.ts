export function awaitVideoEvent(
  video: HTMLVideoElement,
  event: 'loadeddata' | 'seeked',
  signal: AbortSignal,
  trigger: () => void
) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = window.setTimeout(
      () => finish(new Error('خواندن فریم ویدئو بیش از حد طول کشید.')),
      5000
    );
    function finish(error?: unknown) {
      window.clearTimeout(timer);
      video.removeEventListener(event, ok);
      video.removeEventListener('error', bad);
      signal.removeEventListener('abort', aborted);
      if (error) reject(error);
      else resolve();
    }
    const ok = () => finish();
    const bad = () => finish(new Error('خواندن فایل ویدئو با خطا روبه‌رو شد.'));
    const aborted = () => finish(signal.reason);
    video.addEventListener(event, ok, { once: true });
    video.addEventListener('error', bad, { once: true });
    signal.addEventListener('abort', aborted, { once: true });
    try {
      trigger();
    } catch (error) {
      finish(error);
    }
  });
}

export async function seekExportVideo(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  const target =
    Number.isFinite(video.duration) && video.duration > 0 ? Math.min(Math.max(0, time), Math.max(0, video.duration - 0.008)) : 0;
  if (!video.seeking && Math.abs(video.currentTime - target) < 0.001) return;
  await awaitVideoEvent(video, 'seeked', signal, () => {
    video.currentTime = target;
  });
}
