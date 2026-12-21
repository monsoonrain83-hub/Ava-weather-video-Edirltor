import { BezierControlPoints, EasingType, Keyframe } from '../types/studio';

function solveCubicBezier(t: number, p: BezierControlPoints): number {
  // Newton-Raphson approximation for cubic-bezier(x1, y1, x2, y2)
  const cx = 3 * p.x1;
  const bx = 3 * (p.x2 - p.x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * p.y1;
  const by = 3 * (p.y2 - p.y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  let u = t;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 1e-4) break;
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-5) break;
    u -= err / dx;
  }
  return sampleY(Math.min(1, Math.max(0, u)));
}

export function applyEasing(t: number, easing: EasingType, bezier?: BezierControlPoints): number {
  const x = Math.min(1, Math.max(0, t));
  switch (easing) {
    case 'hold':
      return 0;
    case 'ease-in':
      return x * x * x;
    case 'ease-out':
      return 1 - Math.pow(1 - x, 3);
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'bezier':
      return solveCubicBezier(x, bezier || { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 });
    case 'linear':
    default:
      return x;
  }
}

export function evaluateKeyframes(
  keyframes: Keyframe[] | undefined,
  time: number,
  fallbackValue: number
): number {
  if (!keyframes || keyframes.length === 0) return fallbackValue;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (sorted.length === 1) return sorted[0].value;

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = Math.max(0.001, last.time - first.time);

  let effectiveTime = time;
  if (time > last.time && last.loopMode && last.loopMode !== 'none') {
    const offset = time - first.time;
    if (last.loopMode === 'loop') {
      effectiveTime = first.time + (offset % span);
    } else if (last.loopMode === 'ping-pong') {
      const cycle = Math.floor(offset / span);
      const local = offset % span;
      effectiveTime = cycle % 2 === 0 ? first.time + local : last.time - local;
    }
  }

  if (effectiveTime <= first.time) return first.value;
  if (effectiveTime >= last.time) return last.value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (effectiveTime >= a.time && effectiveTime <= b.time) {
      const segDur = Math.max(0.0001, b.time - a.time);
      const rawT = (effectiveTime - a.time) / segDur;
      const easedT = applyEasing(rawT, a.easing, a.bezier);
      return a.value + (b.value - a.value) * easedT;
    }
  }

  return fallbackValue;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
