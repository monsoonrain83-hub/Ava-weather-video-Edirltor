import { settingsOnly } from '../utils/settingsOnly.mjs';
import React, { useRef, useState } from 'react';
import { Download, FileJson, Film, History, RotateCcw, Upload, X } from 'lucide-react';
import { StudioProject } from '../types/studio';
import { exportTimelineWavBlob, scheduleTimelineAudio } from '../utils/audioEngine';
import { renderFrameToCanvas } from '../utils/canvasRenderer';
import { formatShortTime } from '../utils/formatters';
import { ProjectSnapshot, triggerFileDownload } from '../utils/storage';
import { exportToAss, exportToSrt, exportToVtt } from '../utils/subtitles';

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
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(Math.min(15, project.duration));
  const [format, setFormat] = useState<'webm' | 'mp4'>('mp4');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const cancelRef = useRef(false);
  const importRef = useRef<HTMLInputElement>(null);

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

  const handleVideoExport = async () => {
    const dur = Math.max(1, Math.min(endSec, project.duration) - startSec);
    setExporting(true);
    setProgress(0);
    setStatusMsg('در حال آماده‌سازی موتور رندر مشترک...');
    cancelRef.current = false;

    try {
      const offscreen = document.createElement('canvas');
      const ctx = offscreen.getContext('2d');
      if (!ctx) throw new Error('عدم پشتیبانی مرورگر از Canvas 2D');

      const scaleFactor = getScaleFactor();
      const exportCache = new Map(imageCache);
      for (const [url, el] of imageCache) {
        if ((el as unknown) instanceof HTMLVideoElement) {
          const v = document.createElement('video');
          v.muted = true;
          v.preload = 'auto';
          v.src = url;
          await new Promise((r) => { v.onloadeddata = r; v.onerror = r; });
          Object.defineProperties(v, {
            naturalWidth: { get: () => v.videoWidth },
            naturalHeight: { get: () => v.videoHeight },
            complete: { get: () => v.readyState >= 2 },
          });
          exportCache.set(url, v as unknown as HTMLImageElement);
        }
      }
      renderFrameToCanvas(ctx, project, startSec, exportCache, {
        showOverlays: false,
        scaleFactor,
      });

      const audioCtx = new AudioContext();
      const audioOut = audioCtx.createMediaStreamDestination();
      const nodes = await scheduleTimelineAudio(
        audioCtx, audioOut, project.clips, project.tracks, startSec, startSec + dur, project.audioMasterDb
      );
      const stream = offscreen.captureStream(fps);
      if (nodes.length) audioOut.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      const candidates = format === 'mp4'
        ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
        : ['video/webm;codecs=vp9,opus', 'video/webm'];
      const preferredMime = candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

      const rec = new MediaRecorder(stream, {
        mimeType: preferredMime,
        videoBitsPerSecond: resolution === '4k' ? 16_000_000 : resolution === '1080p' ? 8_000_000 : 4_000_000,
      });

      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: preferredMime }));
      });

      // MediaRecorder stamps wall-clock time, so frames must follow real elapsed time.
      rec.start();
      const t0 = performance.now();
      let elapsed = 0;
      while (elapsed < dur && !cancelRef.current) {
        renderFrameToCanvas(ctx, project, startSec + elapsed, exportCache, { showOverlays: false, scaleFactor });
        setProgress(Math.round((elapsed / dur) * 100));
        setStatusMsg(`ضبط ${elapsed.toFixed(1)} از ${dur} ثانیه (${offscreen.width}×${offscreen.height})؛ این تب باز و جلو بماند.`);
        await new Promise((r) => requestAnimationFrame(r));
        elapsed = (performance.now() - t0) / 1000;
      }

      rec.stop();
      const blob = await done;
      void audioCtx.close();
      if (!cancelRef.current) {
        const ext = preferredMime.includes('mp4') ? 'mp4' : 'webm';
        triggerFileDownload(blob, `ava-studio-${resolution}.${ext}`, preferredMime);
        setStatusMsg(`خروجی آماده و دانلود شد (${ext.toUpperCase()} · ${offscreen.width}×${offscreen.height}).`);
      } else {
        setStatusMsg('رندر توسط کاربر لغو شد.');
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'خطا در رندر ویدئو');
    } finally {
      setExporting(false);
    }
  };

  const handlePngSnapshot = () => {
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderFrameToCanvas(ctx, project, startSec, imageCache, {
      showOverlays: false,
      scaleFactor: getScaleFactor(),
    });
    off.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `ava-frame-${resolution}.png`, 'image/png');
    }, 'image/png');
  };

  const handleImportJson = async (file: File) => {
    try {
      if(file.size>2_000_000)throw Error('فایل تنظیمات بیش از حد بزرگ است.');
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (parsed && parsed.id && Array.isArray(parsed.panels)) {
        onImportProjectJson(settingsOnly(parsed));
        setStatusMsg('فایل پروژه با موفقیت وارد شد.');
      } else {
        setStatusMsg('ساختار فایل پروژه نامعتبر است.');
      }
    } catch {
      setStatusMsg('خطا در خواندن فایل JSON پروژه.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#0F131C] border border-[#263044] rounded-lg shadow-2xl overflow-hidden text-[#E6E9EF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#1E2432] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold">خروجی حرفه‌ای و مدیریت نسخه‌های پروژه</h2>
          </div>
          <button onClick={onClose} className="p-1 text-[#94A3B8] hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Video Render Settings */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-sky-400">رندر ویدئو (هماهنگ با پیش‌نمایش)</div>
            <div className="grid grid-cols-4 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">رزولوشن</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as typeof resolution)}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 outline-none"
                >
                  <option value="480p">480p</option>
                  <option value="720p">720p</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="1440p">1440p (2K)</option>
                  <option value="4k">4K UHD</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">نرخ فریم</label>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as typeof fps)}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value={24}>24 FPS</option>
                  <option value={25}>25 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={50}>50 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">فرمت ترجیحی</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'mp4' | 'webm')}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value="mp4">MP4 (H.264 در مرورگرهای سازگار)</option>
                  <option value="webm">WebM (VP9)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">محدوده زمانی (ثانیه)</label>
                <div className="flex gap-1" dir="ltr">
                  <input
                    type="number"
                    min={0}
                    max={project.duration - 1}
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value))}
                    className="w-1/2 bg-[#161C29] border border-[#263044] rounded px-1.5 py-1.5 font-mono-num text-[11px]"
                  />
                  <input
                    type="number"
                    min={startSec + 1}
                    max={project.duration}
                    value={endSec}
                    onChange={(e) => setEndSec(Number(e.target.value))}
                    className="w-1/2 bg-[#161C29] border border-[#263044] rounded px-1.5 py-1.5 font-mono-num text-[11px]"
                  />
                </div>
              </div>
            </div>

            {exporting && (
              <div className="space-y-1.5">
                <div className="h-2 bg-[#19202F] rounded overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-[#94A3B8]">
                  <span>{statusMsg}</span>
                  <span className="font-mono-num">{progress}%</span>
                </div>
              </div>
            )}

            {!exporting && statusMsg && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded px-3 py-2">
                {statusMsg}
              </div>
            )}

            <div className="flex items-center gap-2">
              {exporting ? (
                <button
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="px-4 py-2 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-medium"
                >
                  توقف و لغو رندر
                </button>
              ) : (
                <button
                  onClick={() => void handleVideoExport()}
                  className="px-4 py-2 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>شروع رندر ویدئو ({Math.round(endSec - startSec)} ثانیه)</span>
                </button>
              )}
              <button
                onClick={handlePngSnapshot}
                className="px-3 py-2 rounded bg-[#182030] hover:bg-[#212C42] border border-[#2A354E] text-xs"
              >
                فریم PNG
              </button>
              <button
                onClick={() => {
                  exportTimelineWavBlob(project.clips, project.tracks, project.duration, project.audioMasterDb)
                    .then((blob) => triggerFileDownload(blob, 'ava-studio-audio.wav', 'audio/wav'))
                    .catch((e: Error) => setStatusMsg(e.message));
                }}
                className="px-3 py-2 rounded bg-[#182030] hover:bg-[#212C42] border border-[#2A354E] text-xs"
              >
                صوت WAV
              </button>
            </div>
          </div>

          {/* Subtitles & Project Files */}
          <div className="pt-4 border-t border-[#1E2432] grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#CBD5E1]">خروجی زیرنویس</div>
              <div className="flex gap-2">
                <button
                  onClick={() => triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  SRT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  VTT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  ASS
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#CBD5E1]">فایل پروژه (محلی)</div>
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
                    triggerFileDownload(JSON.stringify(settingsOnly(project), null, 2), `${project.id}.json`, 'application/json')
                  }
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs flex items-center justify-center gap-1"
                >
                  <FileJson className="w-3.5 h-3.5 text-amber-400" />
                  <span>خروجی JSON</span>
                </button>
                <button
                  onClick={() => importRef.current?.click()}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  <span>ورود JSON</span>
                </button>
              </div>
              <a
                href="/api/download-code-md"
                download="AVA_STUDIO_FULL_CODE.md"
                className="w-full py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود کل کدها و پرامپت (MD)</span>
              </a>
            </div>
          </div>

          {/* Version Snapshot History */}
          <div className="pt-4 border-t border-[#1E2432] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
                <History className="w-3.5 h-3.5 text-sky-400" />
                <span>تاریخچه نسخه‌های ذخیره‌شده ({snapshots.length})</span>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="عنوان نسخه جدید (مثلاً: قبل از تغییر زوم فارس)..."
                className="flex-1 bg-[#161C29] border border-[#263044] rounded px-2.5 py-1.5 text-xs outline-none focus:border-sky-500"
              />
              <button
                onClick={() => {
                  onSaveSnapshot(snapshotLabel.trim() || `نسخه ${new Date().toLocaleTimeString('fa-IR')}`);
                  setSnapshotLabel('');
                }}
                className="px-3 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs"
              >
                ثبت نسخه
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {snapshots.length === 0 ? (
                <div className="text-[11px] text-[#64748B] py-2">هنوز نسخه‌ای ثبت نشده است.</div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#141925] border border-[#1E2432] text-xs"
                  >
                    <div className="truncate">
                      <span>{snap.label}</span>
                      <span className="text-[10px] text-[#64748B] mr-2 font-mono-num">
                        {formatShortTime(snap.project.duration)}
                      </span>
                    </div>
                    <button
                      onClick={() => onRestoreSnapshot(snap)}
                      className="text-sky-400 hover:text-sky-300 text-[11px] flex items-center gap-1 shrink-0"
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
