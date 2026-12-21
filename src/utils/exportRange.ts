/** Only whole output frames, without extending past the selected end. */
export function getExportRange(start: number, end: number, duration: number, fps: number) {
  if (
    ![start, end, duration, fps].every(Number.isFinite) ||
    fps <= 0 ||
    start < 0 ||
    end > duration ||
    end <= start
  ) {
    return null;
  }
  const frames = Math.floor((end - start) * fps + 1e-8);
  if (frames < 1) return null;
  const seconds = frames / fps;
  return { start, end: start + seconds, duration: seconds, frames };
}
