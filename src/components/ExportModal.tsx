import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileJson,
  Film,
  History,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { FARS_CALIBRATED_RASTER } from '../data/verifiedFars';
import { StudioProject } from '../types/studio';
import { exportTimelineWavBlob, mixTimelinePcm } from '../utils/audioEngine';
import { renderFrameToCanvas } from '../utils/canvasRenderer';
import { getExportRange } from '../utils/exportRange';
import { awaitVideoEvent, seekExportVideo } from '../utils/exportVideoSeek';
import { formatBytes, formatShortTime } from '../utils/formatters';
import { getGifSequence } from '../utils/gifFrames';
import { settingsOnly } from '../utils/settingsOnly.mjs';
import { ProjectSnapshot, triggerFileDownload } from '../utils/storage';
import { exportToAss, exportToSrt, exportToVtt } from '../utils/subtitles';
import { panelShot, sourceTime, timedSource } from '../utils/timedPanelMedia';
import { encodeTimelineFrames } from '../vendor/frame-export.mjs';

interface ExportModalProps {
  open: boolean;
  project: StudioProject;
  imageCache: Map<string, HTMLImageElement>;
  snapshots: ProjectSnapshot[];
  onClose: () => void;
  onImportProjectJson: (project: StudioProject) => void;
  onRestoreSnapshot: (snap: ProjectSnapshot) => void;
  onSaveSnapshot: (label: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  imageCache,
  snapshots,
  onClose,
  onImportProjectJson,
  onRestoreSnapshot,
  onSaveSnapshot,
}) => {
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p' | '1440p' | '4k'>('1080p');
  const [fps, setFps] = useState<24 | 25 | 30 | 50 | 60>(30);
  const [bitrateMbps, setBitrateMbps] = useState<number>(8);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(Math.min(15, project.duration));
  const [format, setFormat] = useState<'webm' | 'mp4'>('mp4');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [readyVideo, setReadyVideo] = useState<{ url: string; name: string; size: number } | null>(null);

  const cancelRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const webCodecsSupported =
    typeof globalThis !== 'undefined' &&
    typeof (globalThis as unknown as { VideoEncoder?: unknown }).VideoEncoder === 'function';

  useEffect(() => () => {
    if (readyVideo) URL.revokeObjectURL(readyVideo.url);
  }, [readyVideo]);

  useEffect(() => {
    if (!open) {
      setReadyVideo(null);
      if (abortRef.current) {
        cancelRef.current = true;
        abortRef.current.abort();
      }
    } else {
      setStartSec((prev) => Math.min(Math.max(0, prev), Math.max(0, project.duration - 0.5)));
      setEndSec((prev) => {
        const clamped = prev > 0 && prev <= project.duration ? prev : Math.min(15, project.duration);
        return Math.max(0.5, Math.min(project.duration, clamped));
      });
    }
  }, [open, project.duration]);

  if (!open) return null;

  const getScaleFactor = () => {
    switch (resolution) {
      case '480p':
        return 0.45;
      case '720p':
        return 0.67;
      case '1440p':
        return 1.33;
      case '4k':
        return 2;
      case '1080p':
      default:
        return 1;
    }
  };

  const scaleFactor = getScaleFactor();
  const outW = Math.max(2, Math.round((project.canvas.width * scaleFactor) / 2) * 2);
  const outH = Math.max(2, Math.round((project.canvas.height * scaleFactor) / 2) * 2);
  const range = getExportRange(startSec, endSec, project.duration, fps);
  const estBytes = range ? Math.round(((bitrateMbps * 1_000_000) / 8) * range.duration + (128_000 * range.duration) / 8) : 0;

  const handleVideoExport = async () => {
    setErrorMsg(null);
    if (!webCodecsSupported) {
      setErrorMsg('رمزگذار WebCodecs در این مرورگر فعال نیست. لطفاً Chrome یا Edge به‌روز را امتحان کنید.');
      return;
    }
    if (!range) return;

    const dur = range.duration;
    setReadyVideo(null);
    setExporting(true);
    setProgress(0);
    setStatusMsg('در حال آماده‌سازی موتور رندر مشترک...');
    cancelRef.current = false;
    const abort = new AbortController();
    abortRef.current = abort;
    const loadedVideos = new Map<string, HTMLVideoElement>();

    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = outW;
      offscreen.height = outH;
      const ctx = offscreen.getContext('2d');
      if (!ctx) throw new Error('عدم پشتیبانی مرورگر از Canvas 2D');

      const exportProject = { ...project, canvas: { ...project.canvas, width: outW, height: outH } };
      const exportCache = new Map(imageCache);

      if (
        project.panels.some((p) => p.calibratedMap === 'fars-archive-20261205') &&
        !exportCache.get(FARS_CALIBRATED_RASTER)?.complete
      ) {
        throw new Error('نقشهٔ کالیبره هنوز آماده نیست؛ پس از نمایش نقشه دوباره خروجی بگیرید.');
      }

      for (const panel of project.panels) {
        if (panel.contentType !== 'gif') continue;
        const image = panel.srcUrl && exportCache.get(panel.srcUrl);
        if (!image || !getGifSequence(image)) {
          throw new Error('GIF هنوز آماده نیست یا قابل‌خواندن نیست. فایل را دوباره وارد کنید و پیش‌نمایش را بررسی کنید.');
        }
      }

      const visuals = new Set(
        project.tracks.filter((t) => !t.hidden && ['video', 'motion', 'image', 'gif', 'map'].includes(t.type)).map((t) => t.id)
      );
      for (const clip of project.clips) {
        if (
          !clip.targetPanelId ||
          !clip.mediaAssetId ||
          !visuals.has(clip.trackId) ||
          !project.panels.some((p) => p.id === clip.targetPanelId) ||
          clip.startTime >= range.end ||
          clip.startTime + clip.duration <= range.start
        ) {
          continue;
        }
        const shot = timedSource(project, clip);
        const cached = shot && exportCache.get(shot.key);
        if (!cached || (shot.asset.kind === 'gif' && !getGifSequence(cached))) {
          throw new Error(`رسانه هنوز آماده نیست یا باید دوباره وارد شود: ${clip.name}`);
        }
      }

      for (const [url, el] of imageCache) {
        if ((el as unknown) instanceof HTMLVideoElement) {
          const v = document.createElement('video');
          v.muted = true;
          v.playsInline = true;
          v.preload = 'auto';
          loadedVideos.set(url, v);
          const src = (el as unknown as HTMLVideoElement).currentSrc || (el as unknown as HTMLVideoElement).src;
          await awaitVideoEvent(v, 'loadeddata', abort.signal, () => {
            v.src = src;
          });
          Object.defineProperties(v, {
            naturalWidth: { get: () => v.videoWidth },
            naturalHeight: { get: () => v.videoHeight },
            complete: { get: () => v.readyState >= 2 },
          });
          exportCache.set(url, v as unknown as HTMLImageElement);
        }
      }

      renderFrameToCanvas(ctx, exportProject, range.start, exportCache, {
        showOverlays: false,
        scaleFactor: 1,
      });

      const pcm = await mixTimelinePcm(project.clips, project.tracks, range.start, range.end, project.audioMasterDb);
      if (cancelRef.current) {
        setStatusMsg('رندر توسط کاربر لغو شد.');
        return;
      }

      const blob = await encodeTimelineFrames({
        canvas: offscreen,
        pcm,
        duration: dur,
        fps,
        format,
        signal: abort.signal,
        bitrate: Math.round(bitrateMbps * 1_000_000),
        draw: async (offset: number) => {
          const time = range.start + offset;
          const active = new Map(
            exportProject.panels
              .map((p) => panelShot(exportProject, p.id, time))
              .filter((x) => x?.asset.kind === 'video')
              .map((x) => [x!.key, x!.clip])
          );
          await Promise.all(
            [...loadedVideos].flatMap(([key, v]) => {
              if (!key.startsWith('timeline-video:')) return [seekExportVideo(v, time, abort.signal)];
              const clip = active.get(key);
              return clip ? [seekExportVideo(v, Math.min(sourceTime(clip, time), Math.max(0, v.duration - 0.008)), abort.signal)] : [];
            })
          );
          renderFrameToCanvas(ctx, exportProject, time, exportCache, {
            showOverlays: false,
            scaleFactor: 1,
            videosPrepared: true,
          });
        },
        onFrame: (index: number, total: number) => {
          if (index === total || index % 4 === 0) {
            setProgress(Math.round((index / Math.max(1, total)) * 100));
            setStatusMsg(`آماده‌سازی فریم ${index} از ${total}…`);
          }
        },
      });

      if (!cancelRef.current) {
        setReadyVideo({
          url: URL.createObjectURL(blob),
          name: `ava-studio-${outW}x${outH}-${resolution}.${format}`,
          size: blob.size,
        });
        setStatusMsg(`خروجی آمادهٔ دانلود است (${format.toUpperCase()} · ${outW}×${outH}).`);
      } else {
        setStatusMsg('رندر توسط کاربر لغو شد.');
      }
    } catch (err: unknown) {
      if (cancelRef.current || (err as { name?: string })?.name === 'AbortError') {
        setStatusMsg('رندر توسط کاربر لغو شد.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'خطا در رندر ویدئو');
        setStatusMsg(null);
      }
    } finally {
      loadedVideos.forEach((video) => {
        video.removeAttribute('src');
        video.load();
      });
      abortRef.current = null;
      setExporting(false);
    }
  };

  const handlePngSnapshot = () => {
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderFrameToCanvas(
      ctx,
      { ...project, canvas: { ...project.canvas, width: outW, height: outH } },
      startSec,
      imageCache,
      { showOverlays: false, scaleFactor: 1 }
    );
    off.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `ava-frame-${resolution}.png`, 'image/png');
    }, 'image/png');
  };

  const handleImportJson = async (file: File) => {
    setErrorMsg(null);
    try {
      if (file.size > 2_000_000) throw new Error('فایل تنظیمات بیش از حد بزرگ است.');
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (parsed && parsed.id && Array.isArray(parsed.panels)) {
        onImportProjectJson(settingsOnly(parsed));
        setStatusMsg('فایل پروژه با موفقیت وارد شد.');
      } else {
        setErrorMsg('ساختار فایل پروژه نامعتبر است.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در خواندن فایل JSON پروژه.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#183b53]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#c2dfed] rounded-xl shadow-2xl overflow-hidden text-[#183b53]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#c2dfed] bg-[#f8f9fd] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#12618e]" />
            <h2 className="text-sm font-bold">خروجی حرفه‌ای و مدیریت نسخه‌های پروژه</h2>
          </div>
          <button onClick={onClose} className="p-1 text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9] rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto text-xs">
          {!webCodecsSupported && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg border border-[#e6c486] bg-[#fff7e6] text-[#875000]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">رمزگذار WebCodecs در این مرورگر فعال نیست</p>
                <p className="text-[11px] mt-0.5">
                  برای رندر MP4/WebM فریم‌به‌فریم از Chrome یا Edge به‌روز استفاده کنید. خروجی زیرنویس، WAV، PNG و JSON فعال است.
                </p>
              </div>
            </div>
          )}

          {/* Video Render Settings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#12618e]">رندر ویدئو (هماهنگ با پیش‌نمایش)</div>
              <span className="font-mono-num text-[11px] text-[#50677b]">
                {outW}×{outH} · تخمین {formatBytes(estBytes)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] text-[#50677b]">رزولوشن</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as typeof resolution)}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-2 py-1.5 outline-none"
                >
                  <option value="480p">480p</option>
                  <option value="720p">720p</option>
                  <option value="1080p">1080p FHD</option>
                  <option value="1440p">1440p (2K)</option>
                  <option value="4k">4K UHD</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#50677b]">نرخ فریم</label>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as typeof fps)}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value={24}>24 FPS</option>
                  <option value={25}>25 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={50}>50 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#50677b]">فرمت</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'mp4' | 'webm')}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value="mp4">MP4 (H.264)</option>
                  <option value="webm">WebM (VP9)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#50677b]">بیت‌ریت (Mbps)</label>
                <input
                  type="number"
                  min={2}
                  max={24}
                  value={bitrateMbps}
                  onChange={(e) => setBitrateMbps(Math.min(24, Math.max(2, Number(e.target.value) || 8)))}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-2 py-1.5 font-mono-num outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#50677b]">بازه (ثانیه)</label>
                <div className="flex gap-1" dir="ltr">
                  <input
                    type="number"
                    min={0}
                    max={project.duration}
                    step="any"
                    aria-label="شروع خروجی (ثانیه)"
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value))}
                    className="w-1/2 bg-[#f8f9fd] border border-[#c2dfed] rounded px-1 py-1.5 font-mono-num text-[11px]"
                  />
                  <input
                    type="number"
                    min={startSec}
                    step="any"
                    aria-label="پایان خروجی (ثانیه)"
                    max={project.duration}
                    value={endSec}
                    onChange={(e) => setEndSec(Number(e.target.value))}
                    className="w-1/2 bg-[#f8f9fd] border border-[#c2dfed] rounded px-1 py-1.5 font-mono-num text-[11px]"
                  />
                </div>
              </div>
            </div>

            {!range && (
              <p role="status" className="text-xs text-[#a42d42] font-medium">
                بازه باید داخل زمان پروژه و دست‌کم به اندازهٔ یک فریم باشد.
              </p>
            )}
            {range && Math.abs(range.end - endSec) > 1e-7 && (
              <p className="text-[11px] text-[#50677b]">
                پایان خروجی روی آخرین فریم کامل داخل این بازه قرار می‌گیرد.
              </p>
            )}

            {exporting && (
              <div className="space-y-1.5">
                <div className="h-2.5 bg-[#dcebf5] rounded-full overflow-hidden">
                  <div className="h-full bg-[#12618e] transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-[#50677b]">
                  <span>{statusMsg}</span>
                  <span className="font-mono-num font-bold text-[#12618e]">{progress}%</span>
                </div>
              </div>
            )}

            {readyVideo && (
              <div className="space-y-2 p-3 rounded-lg border border-[#b4ddcb] bg-[#f8f9fd]">
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={readyVideo.url}
                  aria-label="پیش‌نمایش فایل خروجی"
                  style={{ maxHeight: '26vh', maxWidth: '100%' }}
                  className="block rounded border border-[#c2dfed] bg-black"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-num text-[#50677b]">
                    {readyVideo.name} · {formatBytes(readyVideo.size)}
                  </span>
                  <a
                    href={readyVideo.url}
                    download={readyVideo.name}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#08764e] text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <Download size={14} /> دانلود فایل ویدئو
                  </a>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="text-xs text-[#a42d42] bg-[#fbe9ec] border border-[#e3b0b8] rounded-lg px-3 py-2 font-medium">
                {errorMsg}
              </div>
            )}
            {!exporting && !errorMsg && statusMsg && (
              <div className="text-xs text-[#08764e] bg-[#eaf8f1] border border-[#b4ddcb] rounded-lg px-3 py-2 font-medium">
                {statusMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {exporting ? (
                <button
                  onClick={() => {
                    cancelRef.current = true;
                    abortRef.current?.abort();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#fbe9ec] hover:bg-[#f7d3da] border border-[#a42d42] text-[#a42d42] text-xs font-semibold"
                >
                  توقف و لغو رندر
                </button>
              ) : (
                <button
                  onClick={() => void handleVideoExport()}
                  disabled={!range}
                  className="disabled:opacity-50 px-4 py-2 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    شروع رندر ویدئو ({range ? Number(range.duration.toFixed(3)).toLocaleString('fa-IR') : '—'} ثانیه)
                  </span>
                </button>
              )}
              <button
                onClick={handlePngSnapshot}
                className="px-3 py-2 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[#183b53] text-xs font-medium"
              >
                فریم PNG
              </button>
              <button
                onClick={() => {
                  exportTimelineWavBlob(project.clips, project.tracks, project.duration, project.audioMasterDb)
                    .then((blob) => {
                      triggerFileDownload(blob, 'ava-studio-audio.wav', 'audio/wav');
                      setStatusMsg('فایل صوتی WAV آماده و دانلود شد.');
                    })
                    .catch((e: Error) => setErrorMsg(e.message));
                }}
                className="px-3 py-2 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[#183b53] text-xs font-medium"
              >
                صوت WAV
              </button>
              <button
                onClick={() => {
                  setStartSec(0);
                  setEndSec(project.duration);
                }}
                disabled={exporting}
                className="px-3 py-2 rounded-lg bg-white hover:bg-[#eaf3f9] border border-[#c2dfed] text-[#50677b] text-xs"
              >
                کل پروژه
              </button>
            </div>
          </div>

          {/* Subtitles & Project Files */}
          <div className="pt-4 border-t border-[#d9ebf4] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#183b53]">خروجی زیرنویس ({project.subtitles.length} خط)</div>
              <div className="flex gap-2">
                <button
                  onClick={() => triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt')}
                  className="flex-1 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-mono-num font-semibold"
                >
                  SRT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt')}
                  className="flex-1 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-mono-num font-semibold"
                >
                  VTT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass')}
                  className="flex-1 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-mono-num font-semibold"
                >
                  ASS
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#183b53]">فایل پروژه (محلی · فقط تنظیمات)</div>
              <input
                ref={importRef}
                type="file"
                accept=".json"
                onChange={(e) => {
                  if (e.target.files?.[0]) void handleImportJson(e.target.files[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    triggerFileDownload(
                      JSON.stringify(settingsOnly(project), null, 2),
                      `${project.id}.json`,
                      'application/json'
                    )
                  }
                  className="flex-1 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-medium flex items-center justify-center gap-1"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#875000]" />
                  <span>خروجی JSON</span>
                </button>
                <button
                  onClick={() => importRef.current?.click()}
                  className="flex-1 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-medium flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-[#12618e]" />
                  <span>ورود JSON</span>
                </button>
              </div>
            </div>
          </div>

          {/* Version Snapshot History */}
          <div className="pt-4 border-t border-[#d9ebf4] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#183b53]">
              <History className="w-3.5 h-3.5 text-[#12618e]" />
              <span>تاریخچه نسخه‌های ذخیره‌شده ({snapshots.length})</span>
            </div>
            <div className="flex gap-2">
              <input
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="عنوان نسخه جدید (مثلاً: قبل از تغییر زوم فارس)..."
                className="flex-1 bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#12618e]"
              />
              <button
                onClick={() => {
                  onSaveSnapshot(snapshotLabel.trim() || `نسخه ${new Date().toLocaleTimeString('fa-IR')}`);
                  setSnapshotLabel('');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#eaf8f1] hover:bg-[#d7f0e3] border border-[#b4ddcb] text-[#08764e] font-semibold text-xs"
              >
                ثبت نسخه
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1">
              {snapshots.length === 0 ? (
                <div className="text-[11px] text-[#647b8f] py-2">هنوز نسخه‌ای ثبت نشده است.</div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#f8f9fd] border border-[#d9ebf4] text-xs"
                  >
                    <div className="truncate">
                      <span className="font-medium text-[#183b53]">{snap.label}</span>
                      <span className="text-[10px] text-[#647b8f] mr-2 font-mono-num">
                        {formatShortTime(snap.project.duration)}
                      </span>
                    </div>
                    <button
                      onClick={() => onRestoreSnapshot(snap)}
                      className="text-[#12618e] hover:underline text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>بازگردانی</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
