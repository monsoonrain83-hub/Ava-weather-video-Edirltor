import { FARS_CALIBRATED_RINGS } from '../data/verifiedFars';

export const farsPlot = { left: 2, top: 2, right: 758, bottom: 615, size: 760 };

/** Valid WGS84 lon/lat projection calibrated strictly for the bundled 760×760 Fars archive raster. */
export function projectFarsPoint(lon: number, lat: number): [number, number] {
  return [
    (-4387.15 + 89.808 * lon + 0.5) / farsPlot.size,
    (3366.55 - 103.991 * lat + 0.5) / farsPlot.size,
  ];
}

export function isInsideFarsPlot(normX: number, normY: number): boolean {
  const px = normX * farsPlot.size;
  const py = normY * farsPlot.size;
  return px >= farsPlot.left && px <= farsPlot.right && py >= farsPlot.top && py <= farsPlot.bottom;
}

const rings = FARS_CALIBRATED_RINGS.map((r) => r.map(([x, y]) => projectFarsPoint(x, y)));

export function drawVerifiedFars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  color: string
) {
  if (!Number.isFinite(progress) || progress <= 0) return;
  const scale = farsPlot.size;
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    x + (farsPlot.left * w) / scale,
    y + (farsPlot.top * h) / scale,
    ((farsPlot.right - farsPlot.left) * w) / scale,
    ((farsPlot.bottom - farsPlot.top) * h) / scale
  );
  ctx.clip();
  ctx.beginPath();
  const segments = rings.flatMap((r) =>
    r.slice(1).map((b, i) => {
      const a = r[i];
      const dx = (b[0] - a[0]) * w;
      const dy = (b[1] - a[1]) * h;
      return { a, b, len: Math.hypot(dx, dy) };
    })
  );
  let remaining = Math.min(1, progress) * segments.reduce((sum, s) => sum + s.len, 0);
  for (const { a, b, len } of segments) {
    if (remaining <= 0) break;
    if (len <= 0) continue;
    const t = Math.min(1, remaining / len);
    ctx.moveTo(x + a[0] * w, y + a[1] * h);
    ctx.lineTo(x + (a[0] + (b[0] - a[0]) * t) * w, y + (a[1] + (b[1] - a[1]) * t) * h);
    remaining -= len;
  }
  const width = Math.max(0.75, Math.min(4, w / 380));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.1 * width;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}
