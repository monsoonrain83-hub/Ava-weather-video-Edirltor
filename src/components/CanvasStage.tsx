import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Grid2x2,
  Lock,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Scan,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Square,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ASPECT_PRESETS, AspectRatioKey, StudioProject, ViewportPanel } from '../types/studio';
import { clamp, formatTimecode } from '../utils/formatters';
import { renderFrameToCanvas, resolvePanelSceneState } from '../utils/canvasRenderer';
import { evaluateKeyframes } from '../utils/keyframes';
import { sceneAt } from '../utils/layoutScenes';

interface CanvasStageProps {
  project: StudioProject;
  currentTime: number;
  isPlaying: boolean;
  loopEnabled: boolean;
  playbackRate: number;
  selectedPanelId: string | null;
  imageCache: Map<string, HTMLImageElement>;
  cacheVersion: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleLoop: () => void;
  onChangePlaybackRate: (rate: number) => void;
  onSelectPanel: (panelId: string) => void;
  onUpdatePanel: (panelId: string, patch: Partial<ViewportPanel>, recordHistory?: boolean) => void;
  onPanZoomPanel: (panelId: string, panX: number, panY: number, zoom: number) => void;
  onChangeAspect: (aspect: AspectRatioKey) => void;
  onUpdateCanvas: (patch: Partial<StudioProject['canvas']>) => void;
  canvasRefExternal: React.RefObject<HTMLCanvasElement | null>;
}

type InteractionMode = 'none' | 'move_frame' | 'resize_br' | 'pan_content';

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  currentTime,
  isPlaying,
  loopEnabled,
  playbackRate,
  selectedPanelId,
  imageCache,
  cacheVersion,
  onTogglePlay,
  onSeek,
  onToggleLoop,
  onChangePlaybackRate,
  onSelectPanel,
  onUpdatePanel,
  onPanZoomPanel,
  onChangeAspect,
  onUpdateCanvas,
  canvasRefExternal,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [stageZoom, setStageZoom] = useState(1);
  const [interactionTool, setInteractionTool] = useState<'camera' | 'frame'>('camera');
  const dragRef = useRef<{
    mode: InteractionMode;
    panelId: string;
    startX: number;
    startY: number;
    initRect: ViewportPanel['rect'];
    origPanX: number;
    origPanY: number;
    zoom: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleFactor =
      project.canvas.previewQuality === 'full'
        ? 0.72
        : project.canvas.previewQuality === 'half'
          ? 0.5
          : 0.34;

    renderFrameToCanvas(ctx, project, currentTime, imageCache, {
      showOverlays: true,
      selectedPanelId,
      scaleFactor,
    });
  }, [project, currentTime, selectedPanelId, imageCache, cacheVersion, canvasRefExternal]);

  const activeScene = sceneAt(project.layoutScenes, currentTime);
  const aspect = project.canvas.width / Math.max(1, project.canvas.height);

  const hitTestPanel = (clientX: number, clientY: number) => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    const soloId = project.canvas.soloPanelId;
    const candidates = [...project.panels].sort((a, b) => b.zIndex - a.zIndex);
    for (const p of candidates) {
      if (soloId && p.id !== soloId) continue;
      const st = soloId
        ? { visible: true, rect: { x: 0, y: 0, width: 1, height: 1 } }
        : resolvePanelSceneState(project, p, currentTime);
      if (!st.visible) continue;
      const r = {
        x: evaluateKeyframes(p.keyframes.x, currentTime, st.rect.x),
        y: evaluateKeyframes(p.keyframes.y, currentTime, st.rect.y),
        width: evaluateKeyframes(p.keyframes.width, currentTime, st.rect.width),
        height: evaluateKeyframes(p.keyframes.height, currentTime, st.rect.height),
      };
      if (nx >= r.x && nx <= r.x + r.width && ny >= r.y && ny <= r.y + r.height) {
        const nearCorner = nx > r.x + r.width - 0.06 && ny > r.y + r.height - 0.06;
        return { panel: p, rect: r, nearCorner };
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const hit = hitTestPanel(e.clientX, e.clientY);
    if (!hit) return;
    onSelectPanel(hit.panel.id);

    const mode: InteractionMode =
      interactionTool === 'frame'
        ? hit.nearCorner
          ? 'resize_br'
          : 'move_frame'
        : 'pan_content';

    if (mode === 'pan_content' && hit.panel.lockedPosition) return;
    dragRef.current = {
      mode,
      panelId: hit.panel.id,
      startX: e.clientX,
      startY: e.clientY,
      initRect: { ...hit.rect },
      origPanX: hit.panel.panX,
      origPanY: hit.panel.panY,
      zoom: hit.panel.zoom,
    };
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    const canvas = canvasRefExternal.current;
    if (!d || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - d.startX) / Math.max(100, rect.width);
    const dy = (e.clientY - d.startY) / Math.max(100, rect.height);
    const panel = project.panels.find((p) => p.id === d.panelId);
    if (!panel) return;

    if (d.mode === 'pan_content') {
      const factor = 1.4 / Math.max(0.8, d.zoom);
      onPanZoomPanel(
        d.panelId,
        clamp(d.origPanX + dx * factor, -1.2, 1.2),
        clamp(d.origPanY + dy * factor, -1.2, 1.2),
        d.zoom
      );
    } else if (d.mode === 'move_frame' && !panel.lockedPosition) {
      let nextX = clamp(d.initRect.x + dx, 0, 1 - d.initRect.width);
      let nextY = clamp(d.initRect.y + dy, 0, 1 - d.initRect.height);
      if (project.canvas.snapToGrid) {
        nextX = Math.round(nextX * 50) / 50;
        nextY = Math.round(nextY * 50) / 50;
      }
      onUpdatePanel(panel.id, { rect: { ...d.initRect, x: nextX, y: nextY } }, false);
    } else if (d.mode === 'resize_br' && !panel.lockedSize) {
      const w = clamp(d.initRect.width + dx, 0.12, 1 - d.initRect.x);
      const h = clamp(d.initRect.height + dy, 0.12, 1 - d.initRect.y);
      onUpdatePanel(panel.id, { rect: { ...d.initRect, width: w, height: h } }, false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore safely
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const hit = hitTestPanel(e.clientX, e.clientY);
    const targetId = hit?.panel.id || project.canvas.soloPanelId || selectedPanelId || project.panels[0]?.id;
    const panel = project.panels.find((p) => p.id === targetId);
    if (!panel) return;
    e.preventDefault();
    onSelectPanel(panel.id);
    const nextZoom = clamp(panel.zoom + (e.deltaY < 0 ? 0.14 : -0.14), 1, 5);
    onPanZoomPanel(panel.id, panel.panX, panel.panY, Number(nextZoom.toFixed(2)));
  };

  const toggleFullscreen = () => {
    if (!stageRef.current) return;
    if (!document.fullscreenElement) {
      void stageRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelId) || project.panels[0];
  const frameStep = 1 / project.canvas.fps;
  const currentFrame = Math.floor(currentTime * project.canvas.fps);

  return (
    <div ref={stageRef} className="flex flex-col h-full bg-[#e6f0f7] min-w-0 select-none" dir="rtl">
      {/* Stage Top Toolbar */}
      <div className="h-10 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#c2dfed] bg-white text-xs overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div className="flex items-center rounded border border-[#c2dfed] bg-[#f8f9fd] p-0.5">
            <button
              onClick={() => setInteractionTool('camera')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${
                interactionTool === 'camera' ? 'bg-[#12618e] text-white' : 'text-[#50677b] hover:text-[#183b53]'
              }`}
              title="جابه‌جایی و زوم محتوای داخلی پنل"
            >
              <Scan className="w-3 h-3" />
              <span>دوربین</span>
            </button>
            <button
              onClick={() => setInteractionTool('frame')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${
                interactionTool === 'frame' ? 'bg-[#12618e] text-white' : 'text-[#50677b] hover:text-[#183b53]'
              }`}
              title="جابه‌جایی و تغییر اندازه کادر پنل"
            >
              <Move className="w-3 h-3" />
              <span>کادر</span>
            </button>
          </div>

          <span className="text-[#50677b] whitespace-nowrap shrink-0">نسبت:</span>
          <select
            value={project.canvas.aspectRatio}
            onChange={(e) => onChangeAspect(e.target.value as AspectRatioKey)}
            className="bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-0.5 text-[11px] text-[#183b53] outline-none focus:border-[#12618e]"
          >
            {(Object.keys(ASPECT_PRESETS) as Array<Exclude<AspectRatioKey, 'custom'>>).map((key) => (
              <option key={key} value={key}>
                {ASPECT_PRESETS[key].label}
              </option>
            ))}
          </select>
          <span className="font-mono-num text-[11px] text-[#50677b] whitespace-nowrap shrink-0">
            {project.canvas.width}×{project.canvas.height}
          </span>
          <span className="text-[#c2dfed]">·</span>
          <span className="text-[11px] text-[#12618e] font-medium truncate max-w-[160px]">
            {activeScene?.name || 'صحنه اصلی'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpdateCanvas({ showGrid: !project.canvas.showGrid })}
            title="نمایش شبکه (Grid)"
            className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showGrid
                ? 'border-[#12618e] bg-[#e3f1f9] text-[#12618e] font-semibold'
                : 'border-[#c2dfed] bg-white text-[#50677b] hover:bg-[#eaf3f9]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>شبکه</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ showSafeArea: !project.canvas.showSafeArea })}
            title="محدوده امن اینستاگرام و کپشن"
            className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showSafeArea
                ? 'border-[#12618e] bg-[#e3f1f9] text-[#12618e] font-semibold'
                : 'border-[#c2dfed] bg-white text-[#50677b] hover:bg-[#eaf3f9]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>محدوده امن</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ beforeAfterCompare: !project.canvas.beforeAfterCompare })}
            title="نمایش قبل/بعد از افکت"
            className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.beforeAfterCompare
                ? 'border-[#875000] bg-[#fff7e6] text-[#875000] font-semibold'
                : 'border-[#c2dfed] bg-white text-[#50677b] hover:bg-[#eaf3f9]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>قبل/بعد</span>
          </button>
          {project.canvas.soloPanelId ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: null })}
              className="px-2 py-1 rounded border border-[#a42d42] text-[11px] bg-[#fbe9ec] text-[#a42d42] font-semibold whitespace-nowrap shrink-0"
            >
              بازگشت به کل بوم
            </button>
          ) : selectedPanel ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: selectedPanel.id })}
              title="نمایش تمام‌صفحه پنل انتخاب‌شده"
              className="px-2 py-1 rounded border border-[#c2dfed] bg-white text-[11px] text-[#183b53] hover:bg-[#eaf3f9] whitespace-nowrap shrink-0"
            >
              نمای تکی پنل
            </button>
          ) : null}

          {selectedPanel && (
            <button
              onClick={() =>
                onUpdatePanel(selectedPanel.id, {
                  lockedPosition: !selectedPanel.lockedPosition,
                  lockedSize: !selectedPanel.lockedSize,
                })
              }
              title="قفل موقعیت و اندازه پنل"
              className={`p-1 rounded border ${
                selectedPanel.lockedPosition
                  ? 'border-[#875000] bg-[#fff7e6] text-[#875000]'
                  : 'border-[#c2dfed] bg-white text-[#50677b]'
              }`}
            >
              {selectedPanel.lockedPosition ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          )}

          <select
            value={project.canvas.previewQuality}
            onChange={(e) =>
              onUpdateCanvas({ previewQuality: e.target.value as StudioProject['canvas']['previewQuality'] })
            }
            title="کیفیت پیش‌نمایش"
            className="bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-0.5 text-[11px] text-[#183b53] outline-none"
          >
            <option value="full">کیفیت کامل</option>
            <option value="half">نصف (سریع)</option>
            <option value="quarter">۱/۴ (سبک)</option>
          </select>

          <div className="flex items-center gap-0.5 border-r border-[#c2dfed] pr-1.5">
            <button
              onClick={() => setStageZoom((z) => clamp(z - 0.15, 0.5, 1.8))}
              className="p-1 text-[#50677b] hover:text-[#183b53]"
              title="کوچک‌نمایی نمایش بوم"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-num text-[10px] w-8 text-center text-[#183b53]">
              {Math.round(stageZoom * 100)}%
            </span>
            <button
              onClick={() => setStageZoom((z) => clamp(z + 0.15, 0.5, 1.8))}
              className="p-1 text-[#50677b] hover:text-[#183b53]"
              title="بزرگ‌نمایی نمایش بوم"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            title="پیش‌نمایش تمام‌صفحه"
            className="p-1 rounded border border-[#c2dfed] bg-white text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Centered Canvas Viewport (Dark internal video canvas) */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden relative"
        style={{
          backgroundImage: 'radial-gradient(rgba(18, 97, 142, 0.14) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div
          className="relative shadow-[0_16px_44px_rgba(24,59,83,0.24)] ring-1 ring-[#183b53]/20 rounded-sm overflow-hidden bg-[#070a10] flex items-center justify-center"
          style={{
            height: aspect < 1 ? `${Math.min(94, 88 * stageZoom)}%` : undefined,
            width: aspect >= 1 ? `${Math.min(94, 86 * stageZoom)}%` : undefined,
            aspectRatio: `${project.canvas.width} / ${project.canvas.height}`,
            maxHeight: '95%',
            maxWidth: '95%',
          }}
        >
          <canvas
            ref={canvasRefExternal}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="w-full h-full block"
            style={{ cursor: interactionTool === 'camera' ? 'grab' : 'move' }}
          />
        </div>

        {/* Compact floating camera pill for selected panel */}
        {selectedPanel && (
          <div className="absolute bottom-2.5 right-3 bg-white/95 border border-[#c2dfed] shadow-md rounded-lg px-2.5 py-1 flex items-center gap-2 text-[11px] text-[#183b53]">
            <span className="font-semibold truncate max-w-[140px]">{selectedPanel.name}</span>
            <span className="text-[#c2dfed]">·</span>
            <span className="font-mono-num text-[#12618e] font-bold">×{selectedPanel.zoom.toFixed(2)}</span>
            <button
              onClick={() =>
                onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom + 0.25, 1, 5))
              }
              className="text-[#50677b] hover:text-[#12618e]"
              title="زوم داخل پنل"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() =>
                onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom - 0.25, 1, 5))
              }
              className="text-[#50677b] hover:text-[#12618e]"
              title="دورنما داخل پنل"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onPanZoomPanel(selectedPanel.id, 0, 0, 1)}
              className="text-[#50677b] hover:text-[#12618e]"
              title="بازنشانی دوربین پنل"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Compact Panel Switcher Strip */}
      <div className="flex items-center justify-between gap-2 px-3 py-1 bg-[#f8f9fd] border-t border-[#c2dfed] text-[11px] shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[#50677b] font-medium">پنل فعال:</span>
          {project.panels.map((p) => {
            const st = resolvePanelSceneState(project, p, currentTime);
            const active = selectedPanelId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPanel(p.id)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded border whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'border-[#12618e] bg-[#e3f1f9] text-[#12618e] font-semibold'
                    : st.visible
                      ? 'border-[#c2dfed] bg-white text-[#183b53] hover:bg-[#eaf3f9]'
                      : 'border-[#d9ebf4] bg-[#f8f9fd] text-[#647b8f]'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.borderColor }} />
                <span>{p.name.split('·')[0].trim()}</span>
                {p.zoom > 1.05 && <span className="font-mono-num text-[10px] text-[#875000]">×{p.zoom.toFixed(1)}</span>}
                {p.calibratedMap && <span className="text-[9px] text-[#08764e] font-bold">کالیبره</span>}
              </button>
            );
          })}
        </div>
        <div className="text-[#50677b] font-mono-num whitespace-nowrap shrink-0">
          {project.canvas.width}×{project.canvas.height} · {project.canvas.fps}fps
        </div>
      </div>

      {/* Transport Controls Bar */}
      <div className="h-11 shrink-0 px-3 flex items-center justify-between gap-4 border-t border-[#c2dfed] bg-white">
        <div className="flex items-center gap-2">
          <span className="font-mono-num text-sm font-bold text-[#12618e] w-[96px]">
            {formatTimecode(currentTime, project.canvas.fps)}
          </span>
          <span className="text-[#c2dfed] text-xs">/</span>
          <span className="font-mono-num text-xs text-[#50677b]">
            {formatTimecode(project.duration, project.canvas.fps)}
          </span>
          <span className="text-[#c2dfed] text-xs mx-0.5">·</span>
          <span className="font-mono-num text-[11px] text-[#50677b] font-semibold">
            F{currentFrame}
          </span>
        </div>

        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            onClick={() => onSeek(0)}
            title="ابتدای پروژه"
            className="p-1.5 rounded text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime - frameStep, 0, project.duration))}
            title="یک فریم قبل (←)"
            className="p-1.5 rounded text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            title="پخش / توقف (Space)"
            className="w-8 h-8 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] text-white flex items-center justify-center transition-colors shadow-sm"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            onClick={() => {
              if (isPlaying) onTogglePlay();
              onSeek(0);
            }}
            title="توقف و بازگشت به ابتدا"
            className="p-1.5 rounded text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime + frameStep, 0, project.duration))}
            title="یک فریم بعد (→)"
            className="p-1.5 rounded text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(project.duration)}
            title="انتهای پروژه"
            className="p-1.5 rounded text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLoop}
            title="پخش تکراری (Loop)"
            className={`p-1.5 rounded border transition-colors ${
              loopEnabled
                ? 'bg-[#e3f1f9] border-[#78b3d6] text-[#12618e]'
                : 'border-transparent text-[#50677b] hover:bg-[#eaf3f9]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <select
            value={playbackRate}
            onChange={(e) => onChangePlaybackRate(Number(e.target.value))}
            title="سرعت پیش‌نمایش"
            className="bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-0.5 font-mono-num text-[11px] text-[#183b53] outline-none"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1.0×</option>
            <option value={1.5}>1.5×</option>
            <option value={2}>2.0×</option>
          </select>
        </div>
      </div>
    </div>
  );
};
