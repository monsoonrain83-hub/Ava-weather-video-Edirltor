import {
  COLD_AIR_PATH,
  FARS_BORDER_POLY,
  FARS_CITIES,
  IRAN_BORDER_POLY,
  JET_STREAM_PATH,
  MOISTURE_PATH,
  PRESSURE_CENTERS,
  SNOW_ZONE_POLY,
  STORM_TRACK_PATH,
  WARNING_ORANGE_POLY,
  WARNING_RED_POLY,
  WARNING_YELLOW_POLY,
} from '../data/gisData';
import {
  ColorAdjustments,
  GisLayerConfig,
  LayoutScene,
  MAP_ASSET_PATHS,
  MapAssetKey,
  PanelTransform,
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { toPersianDigits } from './formatters';
import { applyEasing, evaluateKeyframes, lerp } from './keyframes';

export interface RenderOptions {
  showOverlays?: boolean; // Grid, safe area, selection box (false on export)
  selectedPanelId?: string | null;
  scaleFactor?: number; // Preview quality multiplier (0.25..1)
}

function buildCssFilter(adj: ColorAdjustments, effect: string, intensity: number): string {
  const b = 1 + adj.brightness / 100 + adj.exposure / 160;
  const c = Math.max(0.1, 1 + adj.contrast / 100 + adj.dehaze / 220);
  const s = Math.max(0, 1 + (adj.saturation + adj.vibrance * 0.5) / 100);
  const hue = adj.temperature * 0.45 + adj.tint * 0.25;
  const blurPx = adj.blur + (effect === 'gaussian-blur' ? (intensity / 100) * 14 : 0);
  const parts = [
    `brightness(${Math.max(0.1, b).toFixed(2)})`,
    `contrast(${c.toFixed(2)})`,
    `saturate(${s.toFixed(2)})`,
  ];
  if (Math.abs(hue) > 0.5) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  if (blurPx > 0.2) parts.push(`blur(${blurPx.toFixed(1)}px)`);
  return parts.join(' ');
}

function traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawTrimmedPath(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  closed = false
) {
  if (pts.length < 2 || progress <= 0) return;
  const all = closed ? [...pts, pts[0]] : pts;
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < all.length - 1; i++) {
    const dx = (all[i + 1][0] - all[i][0]) * w;
    const dy = (all[i + 1][1] - all[i][1]) * h;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  const target = Math.min(1, Math.max(0, progress)) * total;
  let acc = 0;
  ctx.beginPath();
  ctx.moveTo(x + all[0][0] * w, y + all[0][1] * h);
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len <= target) {
      ctx.lineTo(x + all[i + 1][0] * w, y + all[i + 1][1] * h);
      acc += len;
    } else {
      const rem = (target - acc) / Math.max(0.001, len);
      const px = lerp(all[i][0], all[i + 1][0], rem);
      const py = lerp(all[i][1], all[i + 1][1], rem);
      ctx.lineTo(x + px * w, y + py * h);
      break;
    }
  }
  ctx.stroke();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  size: number,
  color: string
) {
  if (pts.length < 2 || progress < 0.08) return;
  const idx = Math.min(pts.length - 2, Math.floor(progress * (pts.length - 1)));
  const segT = progress * (pts.length - 1) - idx;
  const p1 = pts[idx];
  const p2 = pts[idx + 1];
  const ex = x + lerp(p1[0], p2[0], segT) * w;
  const ey = y + lerp(p1[1], p2[1], segT) * h;
  const ang = Math.atan2((p2[1] - p1[1]) * h, (p2[0] - p1[0]) * w);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size * 0.6, 0);
  ctx.lineTo(-size, -size * 0.65);
  ctx.lineTo(-size * 0.65, 0);
  ctx.lineTo(-size, size * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawColorbar(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  ph: number,
  preset: ViewportPanel['colorbarPreset'],
  unit: string
) {
  const barW = Math.min(pw * 0.44, 240);
  const barH = Math.max(8, Math.min(12, ph * 0.022));
  const bx = px + pw - barW - 14;
  const by = py + ph - barH - 28;
  if (pw < 180 || ph < 140) return;

  const grad = ctx.createLinearGradient(bx, by, bx + barW, by);
  let labels = ['0', '10', '25', '50', '100+'];
  if (preset === 'height500') {
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(0.3, '#0284c7');
    grad.addColorStop(0.6, '#22d3ee');
    grad.addColorStop(0.82, '#f59e0b');
    grad.addColorStop(1, '#dc2626');
    labels = ['540', '552', '564', '576', '588'];
  } else if (preset === 'ir_temp') {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.35, '#e2e8f0');
    grad.addColorStop(0.6, '#06b6d4');
    grad.addColorStop(0.82, '#facc15');
    grad.addColorStop(1, '#dc2626');
    labels = ['+20', '-10', '-30', '-50', '-70'];
  } else if (preset === 'radar_dbz') {
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.3, '#22c55e');
    grad.addColorStop(0.6, '#eab308');
    grad.addColorStop(0.82, '#f97316');
    grad.addColorStop(1, '#dc2626');
    labels = ['10', '25', '40', '55', '65+'];
  } else {
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(0.3, '#0ea5e9');
    grad.addColorStop(0.55, '#10b981');
    grad.addColorStop(0.8, '#eab308');
    grad.addColorStop(1, '#ea580c');
  }

  ctx.save();
  ctx.fillStyle = 'rgba(10,13,20,0.82)';
  traceRoundedRect(ctx, bx - 8, by - 14, barW + 16, barH + 34, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, barW, barH);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `500 ${Math.max(9, Math.min(12, barH * 1.05))}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  labels.forEach((lbl, idx) => {
    const lx = bx + (barW * idx) / (labels.length - 1);
    ctx.textAlign = idx === 0 ? 'left' : idx === labels.length - 1 ? 'right' : 'center';
    ctx.fillText(lbl, lx, by + barH + 3);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 10px "JetBrains Mono", monospace`;
  ctx.fillText(unit, bx + barW, by - 12);
  ctx.restore();
}

function drawGisLayers(
  ctx: CanvasRenderingContext2D,
  layers: GisLayerConfig[],
  customFeatures: StudioProject['customGeoJson'],
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  time: number,
  zoomCompensation: number
) {
  const s = 1 / Math.max(0.6, Math.sqrt(zoomCompensation));
  const fillPoly = (pts: Array<[number, number]>, color: string, alpha: number, strokeColor?: string) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const sx = drawX + px * drawW;
      const sy = drawY + py * drawH;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2 * s;
      ctx.globalAlpha = Math.min(1, alpha + 0.35);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (const layer of layers) {
    if (!layer.enabled) continue;
    const progress = layer.animated
      ? Math.min(1, Math.max(0, (time - layer.startTime) / Math.max(0.5, layer.duration)))
      : 1;
    if (progress <= 0) continue;

    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (layer.key) {
      case 'iran_border':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([6 * s, 4 * s]);
        drawTrimmedPath(ctx, IRAN_BORDER_POLY, drawX, drawY, drawW, drawH, progress, true);
        break;
      case 'snow_zone':
        fillPoly(SNOW_ZONE_POLY, layer.color, layer.opacity * 0.45 * progress, '#e0f2fe');
        break;
      case 'warning_yellow':
        fillPoly(WARNING_YELLOW_POLY, layer.color, layer.opacity * 0.35 * progress, layer.color);
        break;
      case 'warning_orange':
        fillPoly(WARNING_ORANGE_POLY, layer.color, layer.opacity * 0.42 * progress, '#fb923c');
        break;
      case 'warning_red':
        fillPoly(WARNING_RED_POLY, layer.color, layer.opacity * 0.5 * progress, '#fca5a5');
        break;
      case 'fars_border':
        if (progress > 0.1) {
          fillPoly(FARS_BORDER_POLY, layer.color, 0.14 * progress);
        }
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = 10 * s;
        drawTrimmedPath(ctx, FARS_BORDER_POLY, drawX, drawY, drawW, drawH, progress, true);
        break;
      case 'storm_track': {
        const dashOffset = -(time * 28) * s;
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([12 * s, 8 * s]);
        ctx.lineDashOffset = dashOffset;
        drawTrimmedPath(ctx, STORM_TRACK_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, STORM_TRACK_PATH, drawX, drawY, drawW, drawH, progress, 14 * s, layer.color);
        break;
      }
      case 'moisture_transport':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([10 * s, 6 * s]);
        ctx.lineDashOffset = -(time * 22) * s;
        drawTrimmedPath(ctx, MOISTURE_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, MOISTURE_PATH, drawX, drawY, drawW, drawH, progress, 12 * s, layer.color);
        break;
      case 'cold_advection':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        drawTrimmedPath(ctx, COLD_AIR_PATH, drawX, drawY, drawW, drawH, progress, false);
        drawArrowHead(ctx, COLD_AIR_PATH, drawX, drawY, drawW, drawH, progress, 12 * s, layer.color);
        break;
      case 'jet_stream':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * 1.4 * s;
        ctx.setLineDash([16 * s, 6 * s]);
        ctx.lineDashOffset = -(time * 40) * s;
        drawTrimmedPath(ctx, JET_STREAM_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, JET_STREAM_PATH, drawX, drawY, drawW, drawH, progress, 13 * s, layer.color);
        break;
      case 'h_l_centers':
        PRESSURE_CENTERS.forEach((c) => {
          const cx = drawX + c.x * drawW;
          const cy = drawY + c.y * drawH;
          const isLow = c.type === 'L';
          ctx.save();
          ctx.fillStyle = isLow ? '#ef4444' : '#3b82f6';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.arc(cx, cy, 16 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 ${17 * s}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.type, cx, cy + 0.5 * s);
          ctx.font = `500 ${10 * s}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(c.label, cx, cy + 25 * s);
          ctx.restore();
        });
        break;
      case 'cities_fars':
        FARS_CITIES.forEach((city) => {
          const cx = drawX + city.x * drawW;
          const cy = drawY + city.y * drawH;
          const isHl = layer.highlightCity === city.name;
          if (isHl) {
            const pulse = 1 + Math.sin(time * 5) * 0.25;
            ctx.beginPath();
            ctx.arc(cx, cy, 13 * s * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5 * s;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(cx, cy, (isHl ? 6 : city.isCapital ? 5 : 3.5) * s, 0, Math.PI * 2);
          ctx.fillStyle = isHl ? '#f59e0b' : city.isCapital ? '#38bdf8' : '#f8fafc';
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.5 * s;
          ctx.stroke();

          ctx.font = `${isHl || city.isCapital ? 700 : 500} ${(isHl ? 16 : city.isCapital ? 14 : 11) * s}px "Vazirmatn", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = 3.5 * s;
          ctx.strokeStyle = 'rgba(2,6,23,0.92)';
          ctx.strokeText(city.name, cx, cy - 8 * s);
          ctx.fillStyle = isHl ? '#fef3c7' : '#f8fafc';
          ctx.fillText(city.name, cx, cy - 8 * s);
        });
        break;
    }

    ctx.restore();
  }

  // Render custom user-uploaded GeoJSON features locked to map coordinates
  for (const feat of customFeatures) {
    ctx.save();
    ctx.strokeStyle = feat.color;
    ctx.fillStyle = feat.color;
    ctx.lineWidth = 3 * s;
    if (feat.type === 'Point' && feat.coordinates[0]) {
      const [px, py] = feat.coordinates[0];
      const cx = drawX + px * drawW;
      const cy = drawY + py * drawH;
      ctx.beginPath();
      ctx.arc(cx, cy, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 ${12 * s}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(feat.name, cx, cy - 10 * s);
    } else if (feat.type === 'LineString' && feat.coordinates.length > 1) {
      drawTrimmedPath(ctx, feat.coordinates, drawX, drawY, drawW, drawH, 1, false);
    } else if (feat.type === 'Polygon' && feat.coordinates.length > 2) {
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      feat.coordinates.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(drawX + px * drawW, drawY + py * drawH);
        else ctx.lineTo(drawX + px * drawW, drawY + py * drawH);
      });
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function resolvePanelSceneState(
  project: StudioProject,
  panel: ViewportPanel,
  time: number
): {
  rect: PanelTransform;
  visible: boolean;
  mapKey: MapAssetKey | undefined;
  labelTitle: string;
} {
  const scenes: LayoutScene[] = [...project.layoutScenes].sort((a, b) => a.startTime - b.startTime);
  if (scenes.length === 0) {
    return { rect: panel.rect, visible: panel.visible, mapKey: panel.mapKey, labelTitle: panel.labelTitle };
  }

  let activeIdx = scenes.findIndex((sc) => time >= sc.startTime && time < sc.endTime);
  if (activeIdx === -1) activeIdx = time < scenes[0].startTime ? 0 : scenes.length - 1;
  const active = scenes[activeIdx];
  const prev = activeIdx > 0 ? scenes[activeIdx - 1] : null;

  const target = active.panelRects[panel.id];
  const baseRect = target ? { x: target.x, y: target.y, width: target.width, height: target.height } : panel.rect;
  const visible = target ? target.visible : panel.visible;

  let rect = baseRect;
  if (prev && active.transitionDuration > 0 && time - active.startTime < active.transitionDuration) {
    const rawT = (time - active.startTime) / active.transitionDuration;
    const t = applyEasing(rawT, 'ease-in-out');
    const prevRect = prev.panelRects[panel.id] || { x: 0.5, y: 0.5, width: 0.01, height: 0.01, visible: false };
    rect = {
      x: lerp(prevRect.x, baseRect.x, t),
      y: lerp(prevRect.y, baseRect.y, t),
      width: lerp(prevRect.width, baseRect.width, t),
      height: lerp(prevRect.height, baseRect.height, t),
    };
  }

  const mapKey = active.panelMapKeys?.[panel.id] ?? panel.mapKey;
  const labelTitle = active.panelLabels?.[panel.id] ?? panel.labelTitle;

  return { rect, visible, mapKey, labelTitle };
}

export function renderFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  project: StudioProject,
  time: number,
  imageCache: Map<string, HTMLImageElement>,
  options: RenderOptions = {}
): void {
  const { width: canvasW, height: canvasH } = project.canvas;
  const scale = options.scaleFactor ?? 1;
  const W = Math.round(canvasW * scale);
  const H = Math.round(canvasH * scale);

  if (ctx.canvas.width !== W || ctx.canvas.height !== H) {
    ctx.canvas.width = W;
    ctx.canvas.height = H;
  }

  ctx.save();
  ctx.fillStyle = project.canvas.backgroundColor || '#070a10';
  ctx.fillRect(0, 0, W, H);

  // Subtle background atmospheric grid on base canvas
  ctx.strokeStyle = 'rgba(148,163,184,0.045)';
  ctx.lineWidth = Math.max(1, scale);
  const bgStep = 64 * scale;
  for (let gx = bgStep; gx < W; gx += bgStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = bgStep; gy < H; gy += bgStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Determine linked group master cameras so Linked View stays synced
  const linkedCameraMap = new Map<string, { zoom: number; panX: number; panY: number }>();
  for (const p of project.panels) {
    if (p.linkedGroupId && !linkedCameraMap.has(p.linkedGroupId)) {
      linkedCameraMap.set(p.linkedGroupId, {
        zoom: evaluateKeyframes(p.keyframes.zoom, time, p.zoom),
        panX: evaluateKeyframes(p.keyframes.panX, time, p.panX),
        panY: evaluateKeyframes(p.keyframes.panY, time, p.panY),
      });
    }
  }

  const orderedPanels = [...project.panels].sort((a, b) => a.zIndex - b.zIndex);
  const soloId = project.canvas.soloPanelId;

  for (const panel of orderedPanels) {
    if (soloId && panel.id !== soloId) continue;

    const sceneState = resolvePanelSceneState(project, panel, time);
    if (!soloId && !sceneState.visible) continue;

    const r = soloId ? { x: 0, y: 0, width: 1, height: 1 } : sceneState.rect;
    const px = evaluateKeyframes(panel.keyframes.x, time, r.x) * W;
    const py = evaluateKeyframes(panel.keyframes.y, time, r.y) * H;
    const pw = Math.max(20, evaluateKeyframes(panel.keyframes.width, time, r.width) * W);
    const ph = Math.max(20, evaluateKeyframes(panel.keyframes.height, time, r.height) * H);

    // Camera zoom/pan (independent per panel unless in Linked View group)
    const linked = panel.linkedGroupId ? linkedCameraMap.get(panel.linkedGroupId) : undefined;
    const zoom = linked ? linked.zoom : evaluateKeyframes(panel.keyframes.zoom, time, panel.zoom);
    const panX = linked ? linked.panX : evaluateKeyframes(panel.keyframes.panX, time, panel.panX);
    const panY = linked ? linked.panY : evaluateKeyframes(panel.keyframes.panY, time, panel.panY);
    const rotation = evaluateKeyframes(panel.keyframes.rotation, time, panel.rotation);
    const opacity = Math.min(1, Math.max(0, evaluateKeyframes(panel.keyframes.opacity, time, panel.opacity)));
    const borderRadius = soloId ? 0 : evaluateKeyframes(panel.keyframes.borderRadius, time, panel.borderRadius) * scale;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Outer drop shadow around panel viewport
    if (!soloId && panel.shadowBlur > 0) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = panel.shadowBlur * scale;
      ctx.shadowOffsetY = 6 * scale;
      ctx.fillStyle = panel.backgroundColor;
      traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
      ctx.fill();
      ctx.restore();
    }

    // Strict Viewport Clipping Mask: prevents ANY zoomed content from spilling outside this panel!
    traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
    ctx.clip();

    // Panel background fill
    ctx.fillStyle = panel.backgroundColor;
    ctx.fillRect(px, py, pw, ph);

    // Apply panel-local crop
    const cropL = panel.cropLeft * pw;
    const cropR = panel.cropRight * pw;
    const cropT = panel.cropTop * ph;
    const cropB = panel.cropBottom * ph;
    if (cropL > 0 || cropR > 0 || cropT > 0 || cropB > 0) {
      ctx.beginPath();
      ctx.rect(px + cropL, py + cropT, Math.max(10, pw - cropL - cropR), Math.max(10, ph - cropT - cropB));
      ctx.clip();
    }

    // Local camera coordinate transform centered on viewport
    const cx = px + pw / 2;
    const cy = py + ph / 2;

    const mapMeta = sceneState.mapKey ? MAP_ASSET_PATHS[sceneState.mapKey] : undefined;
    const srcUrl = panel.contentType === 'map' && mapMeta ? mapMeta.url : panel.srcUrl || mapMeta?.url;
    const img = srcUrl ? imageCache.get(srcUrl) : undefined;
    // Video panels follow the timeline clock
    if (typeof HTMLVideoElement !== 'undefined' && (img as unknown) instanceof HTMLVideoElement) {
      const v = img as unknown as HTMLVideoElement;
      const target = v.duration ? time % v.duration : 0;
      if (!v.seeking && Math.abs(v.currentTime - target) > 0.04) v.currentTime = target;
    }

    ctx.save();
    ctx.translate(cx + panX * pw * zoom * 0.65, cy + panY * ph * zoom * 0.65);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom, zoom);

    // Calculate cover fit rectangle inside viewport
    let drawW = pw;
    let drawH = ph;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = pw / ph;
      if (imgAspect > boxAspect) {
        drawH = ph;
        drawW = ph * imgAspect;
      } else {
        drawW = pw;
        drawH = pw / imgAspect;
      }
    }
    const drawX = -drawW / 2;
    const drawY = -drawH / 2;

    const isSampleMap = !!mapMeta && srcUrl === mapMeta.url;
    // Image / Map Rendering with scientific guard
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (!panel.scientificGuard && !project.canvas.beforeAfterCompare) {
        ctx.filter = buildCssFilter(panel.adjustments, panel.effect, panel.effectIntensity);
      } else if (project.canvas.beforeAfterCompare) {
        // Leave left half raw, apply filter on right half
        ctx.filter = 'none';
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      if (panel.effect === 'vignette' && !panel.scientificGuard) {
        const vig = ctx.createRadialGradient(0, 0, Math.min(pw, ph) * 0.25, 0, 0, Math.max(pw, ph) * 0.65);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${(panel.effectIntensity / 100) * 0.8})`);
        ctx.fillStyle = vig;
        ctx.fillRect(drawX, drawY, drawW, drawH);
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${18 * scale}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sceneState.labelTitle || panel.name, 0, 0);
    }

    // Georeferenced GIS vector layers rendered INSIDE the exact same camera transform
    if (panel.showGisOverlay) {
      drawGisLayers(ctx, project.gisLayers, project.customGeoJson, drawX, drawY, drawW, drawH, time, zoom);
    }

    ctx.restore();
    if (isSampleMap) {
      ctx.save();
      ctx.font = `bold ${Math.max(12, pw * 0.035)}px Vazirmatn, Tahoma`;
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(200,0,0,0.85)';
      ctx.fillRect(px, py + ph * 0.46, pw, ph * 0.08);
      ctx.fillStyle = '#fff';
      ctx.fillText('نقشهٔ نمونهٔ ساختگی؛ داده واقعی نیست', cx, py + ph * 0.515, pw * 0.95);
      ctx.restore();
    } // exit local camera transform

    // Crisp HUD overlay inside viewport (NOT zoomed with map!)
    const padX = 14 * scale;
    const padY = 14 * scale;
    const headerFs = Math.max(10, Math.min(20, Math.min(pw, ph) * 0.036));
    const subFs = Math.max(8, Math.min(13, headerFs * 0.72));

    // Top scrim inside panel for guaranteed readability
    const topGrad = ctx.createLinearGradient(px, py, px, py + 76 * scale);
    topGrad.addColorStop(0, 'rgba(7,10,16,0.88)');
    topGrad.addColorStop(1, 'rgba(7,10,16,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(px, py, pw, 76 * scale);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${headerFs}px "Vazirmatn", sans-serif`;
    ctx.fillText(sceneState.labelTitle || panel.labelTitle, px + pw - padX, py + padY);

    if (mapMeta || panel.validTime) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${subFs}px "JetBrains Mono", monospace`;
      const metaLine = `${mapMeta?.model || panel.modelName || ''} · ${mapMeta?.validTime || panel.validTime || ''}`;
      ctx.fillText(metaLine, px + pw - padX, py + padY + headerFs * 1.28);
    }

    // Linked View indicator text
    if (panel.linkedGroupId) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = `600 ${Math.max(9, subFs)}px "Vazirmatn", sans-serif`;
      ctx.fillText('همگام', px + padX, py + padY);
    }

    // Independent zoom readout if zoomed > 1.05x
    if (zoom > 1.05) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f59e0b';
      ctx.font = `600 ${Math.max(9, subFs)}px "JetBrains Mono", monospace`;
      ctx.fillText(`×${zoom.toFixed(2)}`, px + padX, py + padY + (panel.linkedGroupId ? subFs * 1.5 : 0));
    }

    // Panel-specific scientific colorbar
    if (panel.showColorbar && (mapMeta?.colorbar || panel.colorbarPreset)) {
      drawColorbar(
        ctx,
        px,
        py,
        pw,
        ph,
        mapMeta?.colorbar || panel.colorbarPreset,
        mapMeta?.unit || panel.colorbarUnit || 'mm'
      );
    }

    // Optional independent panel text/subtitle
    if (panel.panelText) {
      ctx.fillStyle = 'rgba(7,10,16,0.78)';
      ctx.fillRect(px, py + ph - 48 * scale, pw, 48 * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 ${Math.max(11, 15 * scale)}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(panel.panelText, px + pw / 2, py + ph - 24 * scale);
    }

    ctx.restore(); // exit clipping mask

    // Panel hairline border
    if (!soloId && panel.borderWidth > 0) {
      ctx.save();
      traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
      ctx.strokeStyle =
        options.showOverlays && options.selectedPanelId === panel.id
          ? '#38bdf8'
          : panel.borderColor || 'rgba(148,163,184,0.35)';
      ctx.lineWidth = (options.showOverlays && options.selectedPanelId === panel.id ? 3.5 : panel.borderWidth) * scale;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Render active Text / Lower Third Clips on main canvas
  const textTracks = new Set(project.tracks.filter((t) => t.type === 'text' && !t.hidden).map((t) => t.id));
  for (const clip of project.clips) {
    if (!textTracks.has(clip.trackId) || !clip.textContent) continue;
    if (time < clip.startTime || time > clip.startTime + clip.duration) continue;

    const local = time - clip.startTime;
    const rem = clip.startTime + clip.duration - time;
    const fadeDur = Math.max(0.15, clip.transitionDuration || 0.5);
    const alpha = Math.min(1, local / fadeDur, rem / fadeDur) * clip.opacity;

    let displayText = clip.textContent;
    if (clip.textAnimation === 'typewriter') {
      const ratio = Math.min(1, local / Math.max(0.8, Math.min(3, clip.duration * 0.6)));
      displayText = clip.textContent.slice(0, Math.ceil(clip.textContent.length * ratio));
    }

    const tx = clip.positionX * W;
    const ty = clip.positionY * H + (clip.textAnimation === 'fade-up' ? (1 - Math.min(1, local / 0.5)) * 24 * scale : 0);
    const fs = (clip.fontSize || 38) * scale;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${clip.fontWeight || 700} ${fs}px "Vazirmatn", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const measured = ctx.measureText(displayText);
    const boxW = Math.min(W * 0.92, measured.width + 52 * scale);
    const boxH = fs * 1.95;

    ctx.fillStyle = clip.textBg || 'rgba(11,13,18,0.86)';
    traceRoundedRect(ctx, tx - boxW / 2, ty - boxH / 2, boxW, boxH, 10 * scale);
    ctx.fill();
    ctx.strokeStyle = clip.textStroke || '#38bdf8';
    ctx.lineWidth = 2 * scale;
    ctx.stroke();

    ctx.fillStyle = clip.textColor || '#f8fafc';
    ctx.fillText(displayText, tx, ty + 1 * scale, boxW - 28 * scale);
    ctx.restore();
  }

  // Render global Persian RTL Subtitles with optional Karaoke word-level highlighting
  const subTrackHidden = project.tracks.some((t) => t.type === 'subtitle' && t.hidden);
  if (!subTrackHidden) {
    const activeCue = project.subtitles.find((s) => time >= s.startTime && time <= s.endTime);
    if (activeCue) {
      const st = project.subtitleStyle;
      const rawText = st.persianDigits ? toPersianDigits(activeCue.text) : activeCue.text;
      const fs = st.fontSize * scale;
      const maxWidth = W - st.safeAreaMargin * 2 * scale;
      const subY = st.positionY * H;

      ctx.save();
      ctx.font = `${st.fontWeight} ${fs}px "${st.fontFamily}", "Vazirmatn", sans-serif`;
      ctx.textBaseline = 'middle';

      // Wrap lines cleanly for Persian RTL
      const words = rawText.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth - 40 * scale && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      const lineH = fs * st.lineHeight;
      const blockH = lines.length * lineH + 28 * scale + (st.showBilingual && activeCue.translation ? fs * 0.85 : 0);
      const blockW = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 52 * scale);

      // Background scrim box
      ctx.fillStyle = st.backgroundColor;
      ctx.globalAlpha = st.backgroundOpacity;
      traceRoundedRect(ctx, W / 2 - blockW / 2, subY - blockH / 2, blockW, blockH, 12 * scale);
      ctx.fill();
      ctx.globalAlpha = 1;

      const activeWordIdx = st.karaokeMode && activeCue.words
        ? activeCue.words.findIndex((w) => time >= w.start && time <= w.end)
        : -1;
      const activeWordText = activeWordIdx >= 0 && activeCue.words
        ? (st.persianDigits ? toPersianDigits(activeCue.words[activeWordIdx].word) : activeCue.words[activeWordIdx].word)
        : '';

      ctx.textAlign = 'center';
      lines.forEach((line, idx) => {
        const ly = subY - blockH / 2 + 22 * scale + idx * lineH + lineH * 0.35;
        ctx.lineWidth = st.strokeWidth * scale;
        ctx.strokeStyle = st.strokeColor;
        ctx.strokeText(line, W / 2, ly);
        ctx.fillStyle = activeWordText && line.includes(activeWordText) ? st.highlightColor : st.color;
        ctx.fillText(line, W / 2, ly);
      });

      if (st.showBilingual && activeCue.translation) {
        ctx.font = `400 ${fs * 0.56}px "Vazirmatn", sans-serif`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(activeCue.translation, W / 2, subY + blockH / 2 - fs * 0.42, maxWidth - 24 * scale);
      }

      ctx.restore();
    }
  }

  // Optional editor guides / safe area overlays (never exported)
  if (options.showOverlays) {
    if (project.canvas.showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((W * i) / 6, 0);
        ctx.lineTo((W * i) / 6, H);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (H * i) / 6);
        ctx.lineTo(W, (H * i) / 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (project.canvas.showGuides) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245,158,11,0.45)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.restore();
    }
    if (project.canvas.showSafeArea) {
      const mX = W * 0.06;
      const mT = H * 0.08;
      const mB = H * 0.14;
      ctx.save();
      ctx.strokeStyle = 'rgba(248,250,252,0.22)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mX, mT, W - mX * 2, H - mT - mB);
      ctx.restore();
    }
  }

  ctx.restore();
}
