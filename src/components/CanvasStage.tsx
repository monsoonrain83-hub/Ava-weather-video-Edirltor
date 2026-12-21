import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Grid2x2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ASPECT_PRESETS, AspectRatioKey, StudioProject } from '../types/studio';
import { clamp, formatTimecode } from '../utils/formatters';
import { renderFrameToCanvas, resolvePanelSceneState } from '../utils/canvasRenderer';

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
  onPanZoomPanel: (panelId: string, panX: number, panY: number, zoom: number) => void;
  onChangeAspect: (aspect: AspectRatioKey) => void;
  onUpdateCanvas: (patch: Partial<StudioProject['canvas']>) => void;
  canvasRefExternal: React.RefObject<HTMLCanvasElement | null>;
}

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
  onPanZoomPanel,
  onChangeAspect,
  onUpdateCanvas,
  canvasRefExternal,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    panelId: string;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    zoom: number;
  } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  // Render current frame synchronously whenever state/time/assets update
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

  const activeScene = project.layoutScenes.find(
    (s) => currentTime >= s.startTime && currentTime < s.endTime
  ) || project.layoutScenes[project.layoutScenes.length - 1];

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const candidates = [...project.panels].sort((a, b) => b.zIndex - a.zIndex);
    const hit = candidates.find((p) => {
      if (project.canvas.soloPanelId) return p.id === project.canvas.soloPanelId;
      const st = resolvePanelSceneState(project, p, currentTime);
      if (!st.visible) return false;
      return nx >= st.rect.x && nx <= st.rect.x + st.rect.width && ny >= st.rect.y && ny <= st.rect.y + st.rect.height;
    });

    if (hit) {
      onSelectPanel(hit.id);
      if (!hit.lockedPosition) {
        dragRef.current = {
          panelId: hit.id,
          startX: e.clientX,
          startY: e.clientY,
          origPanX: hit.panX,
          origPanY: hit.panY,
          zoom: hit.zoom,
        };
        canvas.setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / Math.max(100, rect.width);
    const dy = (e.clientY - dragRef.current.startY) / Math.max(100, rect.height);
    const factor = 1.4 / Math.max(0.8, dragRef.current.zoom);
    onPanZoomPanel(
      dragRef.current.panelId,
      clamp(dragRef.current.origPanX + dx * factor, -1.2, 1.2),
      clamp(dragRef.current.origPanY + dy * factor, -1.2, 1.2),
      dragRef.current.zoom
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const targetId = project.canvas.soloPanelId || selectedPanelId || project.panels[0]?.id;
    const panel = project.panels.find((p) => p.id === targetId);
    if (!panel) return;
    e.preventDefault();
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

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelId);
  const frameStep = 1 / project.canvas.fps;
  const currentFrame = Math.floor(currentTime * project.canvas.fps);

  return (
    <div ref={stageRef} className="flex flex-col h-full bg-[#090B10] border-x border-[#1E2432] min-w-0">
      {/* Stage Top Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#1E2432] bg-[#0E1118] text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#94A3B8] whitespace-nowrap shrink-0">نسبت:</span>
          <select
            value={project.canvas.aspectRatio}
            onChange={(e) => onChangeAspect(e.target.value as AspectRatioKey)}
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 text-[11px] text-[#E6E9EF] outline-none focus:border-sky-500"
          >
            {(Object.keys(ASPECT_PRESETS) as Array<Exclude<AspectRatioKey, 'custom'>>).map((key) => (
              <option key={key} value={key}>
                {ASPECT_PRESETS[key].label}
              </option>
            ))}
          </select>
          <span className="font-mono-num text-[11px] text-[#64748B] whitespace-nowrap shrink-0">
            {project.canvas.width}×{project.canvas.height}
          </span>
          <span className="text-[#334155]">·</span>
          <span className="text-[11px] text-sky-400 truncate max-w-[200px]">
            {activeScene?.name || 'صحنه اصلی'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpdateCanvas({ showGrid: !project.canvas.showGrid })}
            title="نمایش شبکه (Grid)"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showGrid ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>شبکه</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ showSafeArea: !project.canvas.showSafeArea })}
            title="محدوده امن اینستاگرام و کپشن"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showSafeArea ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>محدوده امن</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ beforeAfterCompare: !project.canvas.beforeAfterCompare })}
            title="نمایش قبل/بعد از افکت"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.beforeAfterCompare ? 'bg-amber-500/20 text-amber-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>قبل/بعد</span>
          </button>
          {project.canvas.soloPanelId ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: null })}
              className="px-2 py-1 rounded text-[11px] bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
            >
              بازگشت به کل بوم
            </button>
          ) : selectedPanel ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: selectedPanel.id })}
              title="نمایش تمام‌صفحه پنل انتخاب‌شده"
              className="px-2 py-1 rounded text-[11px] text-[#94A3B8] hover:bg-[#1A202D] whitespace-nowrap shrink-0"
            >
              نمای تکی پنل
            </button>
          ) : null}
          <select
            value={project.canvas.previewQuality}
            onChange={(e) => onUpdateCanvas({ previewQuality: e.target.value as StudioProject['canvas']['previewQuality'] })}
            title="کیفیت پیش‌نمایش"
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 text-[11px] text-[#CBD5E1] outline-none"
          >
            <option value="full">کیفیت کامل</option>
            <option value="half">نصف (سریع)</option>
            <option value="quarter">۱/۴ (سبک)</option>
          </select>
          <button
            onClick={toggleFullscreen}
            title="پیش‌نمایش تمام‌صفحه"
            className="p-1 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Centered Canvas Viewport */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden relative select-none">
        <div className="relative h-full w-full flex items-center justify-center">
          <canvas
            ref={canvasRefExternal}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="max-h-full max-w-full shadow-[0_12px_40px_rgba(0,0,0,0.75)] border border-[#252D3F] cursor-grab active:cursor-grabbing rounded-[3px]"
          />

          {/* Compact interactive hint for selected panel camera */}
          {selectedPanel && (
            <div className="absolute bottom-2 right-2 bg-[#0E1118]/90 border border-[#252D3F] rounded px-2.5 py-1 flex items-center gap-2 text-[11px]">
              <span className="text-[#94A3B8]">{selectedPanel.name}</span>
              <span className="text-[#334155]">·</span>
              <span className="font-mono-num text-sky-400">×{selectedPanel.zoom.toFixed(2)}</span>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom + 0.25, 1, 5))}
                className="text-[#CBD5E1] hover:text-white"
                title="زوم داخل پنل"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom - 0.25, 1, 5))}
                className="text-[#CBD5E1] hover:text-white"
                title="دورنما داخل پنل"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, 0, 0, 1)}
                className="text-[#CBD5E1] hover:text-white"
                title="بازنشانی دوربین پنل"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transport Controls Bar */}
      <div className="h-11 shrink-0 px-3 flex items-center justify-between gap-4 border-t border-[#1E2432] bg-[#0E1118]">
        <div className="flex items-center gap-2">
          <span className="font-mono-num text-sm font-semibold text-sky-400 w-[96px]">
            {formatTimecode(currentTime, project.canvas.fps)}
          </span>
          <span className="text-[#334155] text-xs">/</span>
          <span className="font-mono-num text-xs text-[#64748B]">
            {formatTimecode(project.duration, project.canvas.fps)}
          </span>
          <span className="text-[#334155] text-xs mx-1">·</span>
          <span className="font-mono-num text-[11px] text-[#94A3B8]">
            F{currentFrame}
          </span>
        </div>

        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            onClick={() => onSeek(0)}
            title="ابتدای پروژه"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime - frameStep, 0, project.duration))}
            title="یک فریم قبل (←)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            title="پخش / توقف (Space)"
            className="w-8 h-8 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] flex items-center justify-center transition-colors"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            onClick={() => {
              if (isPlaying) onTogglePlay();
              onSeek(0);
            }}
            title="توقف و بازگشت به ابتدا"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime + frameStep, 0, project.duration))}
            title="یک فریم بعد (→)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(project.duration)}
            title="انتهای پروژه"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLoop}
            title="پخش تکراری (Loop)"
            className={`p-1.5 rounded transition-colors ${
              loopEnabled ? 'bg-sky-500/20 text-sky-400' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <select
            value={playbackRate}
            onChange={(e) => onChangePlaybackRate(Number(e.target.value))}
            title="سرعت پیش‌نمایش"
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 font-mono-num text-[11px] text-[#CBD5E1] outline-none"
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
