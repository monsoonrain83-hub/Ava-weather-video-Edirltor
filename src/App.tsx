import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FilePlus2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Save,
  Smartphone,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { LeftDock, LeftDockTab } from './components/LeftDock';
import { RightInspector, RightInspectorTab } from './components/RightInspector';
import { Timeline } from './components/Timeline';
import {
  BulletinTemplate,
  createDefaultPanel,
  createDefaultProject,
  createEmptyProject,
  getLayoutRects,
} from './data/defaultProject';
import { FARS_CITIES, parseGeoJsonToFeatures } from './data/gisData';
import { FARS_CALIBRATED_RASTER } from './data/verifiedFars';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  AIActionPayload,
  ASPECT_PRESETS,
  AnimatableProp,
  AspectRatioKey,
  ClipItem,
  DEFAULT_AUDIO_EFFECTS,
  EasingType,
  GisLayerConfig,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  MapAssetKey,
  MediaAsset,
  SkillTimelineEvent,
  StudioProject,
  SubtitleCue,
  SubtitleStyle,
  TrackType,
  ViewportPanel,
} from './types/studio';
import {
  SILENT_METERS,
  createPreviewMeter,
  decodeWaveformBars,
  exportTimelineWavBlob,
  probeLocalVideoSound,
  scheduleTimelineAudio,
} from './utils/audioEngine';
import { renderFrameToCanvas } from './utils/canvasRenderer';
import { clamp, formatShortTime, makeId } from './utils/formatters';
import { prepareGif, releaseGif } from './utils/gifFrames';
import { insertTimedScene, sceneAt } from './utils/layoutScenes';
import { bindSubtitleCues, remapLinkedCues } from './utils/linkedSubtitles';
import {
  ProjectSnapshot,
  loadAllProjectsFromDb,
  loadSnapshotsForProject,
  saveProjectToDb,
  saveSnapshotToDb,
  triggerFileDownload,
} from './utils/storage';
import {
  buildWordsForCue,
  exportToAss,
  exportToSrt,
  exportToVtt,
  importSrtOrVtt,
  rippleShiftSubtitles,
} from './utils/subtitles';
import { timedSource, visualTrackType } from './utils/timedPanelMedia';
import weatherMotionHtml from './weather-motion.html?raw';

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => createEmptyProject());
  const [historyPast, setHistoryPast] = useState<StudioProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioProject[]>([]);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>('panel-1');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<LeftDockTab>('layouts');
  const [rightTab, setRightTab] = useState<RightInspectorTab>('panel');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [timelineHeight, setTimelineHeight] = useState(264);

  const [rippleMode, setRippleMode] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [zoomPxPerSec, setZoomPxPerSec] = useState(12);
  const [exportOpen, setExportOpen] = useState(false);
  const [motionOpen, setMotionOpen] = useState(false);
  const [motionFile, setMotionFile] = useState<{ name: string; url: string } | null>(null);
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [audioMeters, setAudioMeters] = useState(SILENT_METERS);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionFrameRef = useRef<HTMLIFrameElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const pendingGifs = useRef<Map<string, AbortController>>(new Map());
  const failedGifs = useRef<Set<string>>(new Set());
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timeRef = useRef(currentTime);
  timeRef.current = currentTime;

  const motionDoc = useMemo(
    () => weatherMotionHtml.replaceAll('__AVA_PARENT_ORIGIN__', window.location.origin),
    []
  );

  useEffect(
    () => () => {
      if (motionFile) URL.revokeObjectURL(motionFile.url);
    },
    [motionFile]
  );

  useEffect(
    () => () => {
      pendingGifs.current.forEach((c) => c.abort());
      pendingGifs.current.clear();
      imageCacheRef.current.forEach(releaseGif);
      imageCacheRef.current.clear();
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    },
    []
  );

  const showToast = useCallback((msg: string) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const commitProject = useCallback(
    (updater: (prev: StudioProject) => StudioProject, pushHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (pushHistory) {
          setHistoryPast((p) => [...p.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((f) => [project, ...f.slice(0, 29)]);
      setProject(previous);
      showToast('واگردانی (Undo) انجام شد');
      return past.slice(0, -1);
    });
  }, [project, showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setHistoryPast((p) => [...p.slice(-29), project]);
      setProject(next);
      showToast('ازنو (Redo) انجام شد');
      return future.slice(1);
    });
  }, [project, showToast]);

  // Restore last settings-only project & snapshots from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadAllProjectsFromDb().then((rows) => {
      if (!active || rows.length === 0) return;
      const latest = rows[0];
      if (latest && latest.id && Array.isArray(latest.panels) && latest.panels.length > 0) {
        setProject(latest);
        setSelectedPanelId(latest.panels[0].id);
        void loadSnapshotsForProject(latest.id).then((snaps) => {
          if (active) setSnapshots(snaps);
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Preload meteorological map, calibrated Fars raster, and uploaded media/GIF/video assets
  useEffect(() => {
    const urls = new Set<string>();
    (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).forEach((k) => urls.add(MAP_ASSET_PATHS[k].url));
    urls.add(FARS_CALIBRATED_RASTER);
    project.panels.forEach((p) => {
      if (p.srcUrl) urls.add(p.srcUrl);
    });
    project.mediaAssets.forEach((a) => {
      if (a.url && (a.kind === 'image' || a.kind === 'gif' || a.kind === 'map')) urls.add(a.url);
    });

    const timedVideos = new Map(
      project.clips
        .map((c) => timedSource(project, c))
        .filter((x) => x?.asset.kind === 'video')
        .map((x) => [x!.key, x!.asset.url])
    );
    timedVideos.forEach((_src, key) => urls.add(key));

    const gifUrls = new Set([
      ...project.mediaAssets.filter((a) => a.kind === 'gif' && a.url).map((a) => a.url),
      ...project.panels.filter((p) => p.contentType === 'gif' && p.srcUrl).map((p) => p.srcUrl!),
    ]);

    pendingGifs.current.forEach((controller, url) => {
      if (!urls.has(url)) {
        controller.abort();
        pendingGifs.current.delete(url);
      }
    });
    failedGifs.current.forEach((url) => {
      if (!urls.has(url)) failedGifs.current.delete(url);
    });
    imageCacheRef.current.forEach((image, url) => {
      if (!urls.has(url)) {
        if (image instanceof HTMLVideoElement) {
          image.onseeked = null;
          image.removeAttribute('src');
          image.load();
        }
        releaseGif(image);
        imageCacheRef.current.delete(url);
      }
    });

    urls.forEach((url) => {
      if (imageCacheRef.current.has(url)) return;
      if (timedVideos.has(url) || project.mediaAssets.some((a) => a.url === url && a.kind === 'video')) {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        v.onloadeddata = () => {
          Object.defineProperties(v, {
            naturalWidth: { get: () => v.videoWidth },
            naturalHeight: { get: () => v.videoHeight },
            complete: { get: () => v.readyState >= 2 },
          });
          imageCacheRef.current.set(url, v as unknown as HTMLImageElement);
          setCacheVersion((n) => n + 1);
        };
        v.onseeked = () => setCacheVersion((n) => n + 1);
        v.src = timedVideos.get(url) || url;
        return;
      }
      if (gifUrls.has(url)) {
        if (pendingGifs.current.has(url) || failedGifs.current.has(url)) return;
        const controller = new AbortController();
        pendingGifs.current.set(url, controller);
        const image = new Image();
        const fail = (error: unknown) => {
          if (controller.signal.aborted) return;
          failedGifs.current.add(url);
          showToast(error instanceof Error ? error.message : 'آماده‌سازی GIF ممکن نشد.');
        };
        image.onload = () => {
          void prepareGif(image, url, controller.signal)
            .then(() => {
              if (controller.signal.aborted) {
                releaseGif(image);
                return;
              }
              imageCacheRef.current.set(url, image);
              setCacheVersion((v) => v + 1);
            })
            .catch(fail)
            .finally(() => {
              if (pendingGifs.current.get(url) === controller) pendingGifs.current.delete(url);
            });
        };
        image.onerror = () => {
          if (pendingGifs.current.get(url) === controller) pendingGifs.current.delete(url);
          fail(new Error('فایل GIF خوانده نشد.'));
        };
        image.src = url;
        return;
      }
      const img = new Image();
      if (!/^(?:blob:|data:)/i.test(url)) img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(url, img);
        setCacheVersion((v) => v + 1);
      };
      img.src = url;
    });
  }, [project.panels, project.mediaAssets, project.clips, showToast]);

  // Playback loop via requestAnimationFrame
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * playbackRate;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= project.duration) {
          if (loopEnabled) return 0;
          setIsPlaying(false);
          return project.duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, playbackRate, loopEnabled, project.duration]);

  // Real Web Audio playback during preview + measured PCM meters
  useEffect(() => {
    if (!isPlaying) return;
    const ctx = new AudioContext();
    const meter = createPreviewMeter(ctx);
    void scheduleTimelineAudio(
      ctx,
      meter.input,
      project.clips,
      project.tracks,
      timeRef.current,
      project.duration,
      project.audioMasterDb,
      playbackRate
    ).catch(() => undefined);
    const refresh = window.setInterval(() => setAudioMeters(meter.read()), 45);
    return () => {
      window.clearInterval(refresh);
      setAudioMeters(SILENT_METERS);
      void ctx.close();
    };
  }, [isPlaying, playbackRate, project.clips, project.tracks, project.audioMasterDb, project.duration]);

  // Autosave settingsOnly to IndexedDB debounced
  useEffect(() => {
    const t = window.setTimeout(() => {
      void saveProjectToDb(project);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [project]);

  // Panel handlers
  const handleUpdatePanel = useCallback(
    (id: string, patch: Partial<ViewportPanel>, record = false) => {
      commitProject(
        (prev) => ({
          ...prev,
          panels: prev.panels.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  ...(('srcUrl' in patch || 'mapKey' in patch) && !('calibratedMap' in patch)
                    ? { calibratedMap: undefined }
                    : {}),
                }
              : p
          ),
        }),
        record
      );
    },
    [commitProject]
  );

  const handlePanZoomPanel = useCallback(
    (panelId: string, panX: number, panY: number, zoom: number) => {
      setProject((prev) => {
        const target = prev.panels.find((p) => p.id === panelId);
        if (!target) return prev;
        const groupId = target.linkedGroupId;
        return {
          ...prev,
          panels: prev.panels.map((p) =>
            p.id === panelId || (groupId && p.linkedGroupId === groupId) ? { ...p, panX, panY, zoom } : p
          ),
        };
      });
    },
    []
  );

  const handleAddPanel = useCallback(() => {
    commitProject((prev) => {
      const idx = prev.panels.length + 1;
      const newId = makeId('panel');
      const mapKeys: MapAssetKey[] = ['synoptic_500', 'ecmwf', 'gfs', 'satellite', 'radar'];
      const mk = mapKeys[(idx - 1) % mapKeys.length];
      const nextPanel = createDefaultPanel(newId, `پنل ${idx} · ${MAP_ASSET_PATHS[mk].label}`, mk, idx, {
        x: 0.1 + ((idx * 0.05) % 0.3),
        y: 0.1 + ((idx * 0.05) % 0.3),
        width: 0.44,
        height: 0.34,
      });
      nextPanel.borderColor = ['#12618e', '#875000', '#08764e', '#a42d42', '#653bab'][idx % 5];
      const panels = [...prev.panels, nextPanel];
      const layoutScenes = prev.layoutScenes.map((sc) =>
        currentTime >= sc.startTime && currentTime < sc.endTime
          ? {
              ...sc,
              panelRects: {
                ...sc.panelRects,
                [newId]: { ...nextPanel.rect, visible: true },
              },
            }
          : sc
      );
      setSelectedPanelId(newId);
      return { ...prev, panels, layoutScenes };
    });
    showToast('پنل مستقل جدید اضافه شد');
  }, [commitProject, currentTime, showToast]);

  const handleDuplicatePanel = useCallback(
    (id: string) => {
      commitProject((prev) => {
        const src = prev.panels.find((p) => p.id === id);
        if (!src) return prev;
        const newId = makeId('panel');
        const copy: ViewportPanel = {
          ...JSON.parse(JSON.stringify(src)),
          id: newId,
          name: `${src.name} (کپی)`,
          zIndex: prev.panels.length + 1,
          rect: {
            ...src.rect,
            x: Math.min(0.6, src.rect.x + 0.04),
            y: Math.min(0.6, src.rect.y + 0.04),
          },
        };
        setSelectedPanelId(newId);
        return {
          ...prev,
          panels: [...prev.panels, copy],
          layoutScenes: prev.layoutScenes.map((sc) => ({
            ...sc,
            panelRects: {
              ...sc.panelRects,
              [newId]: { ...copy.rect, visible: true },
            },
          })),
        };
      });
      showToast('پنل تکثیر شد');
    },
    [commitProject, showToast]
  );

  const handleDeletePanel = useCallback(
    (id: string) => {
      commitProject((prev) => {
        if (prev.panels.length <= 1) return prev;
        const nextPanels = prev.panels.filter((p) => p.id !== id);
        if (selectedPanelId === id) setSelectedPanelId(nextPanels[0].id);
        return { ...prev, panels: nextPanels };
      });
      showToast('پنل حذف شد');
    },
    [commitProject, selectedPanelId, showToast]
  );

  const handleApplyLayoutPreset = useCallback(
    (preset: LayoutPresetKey, createScene = false, length = 8, transition = 0.75) => {
      if (createScene && (!Number.isFinite(length) || length <= 0 || currentTime >= project.duration)) {
        showToast('طول صحنه یا موقعیت فعلی تایم‌لاین معتبر نیست.');
        return;
      }
      commitProject((prev) => {
        const needCount =
          preset === 'five_grid' ? 5 : preset === 'quad' ? 4 : preset === 'triple' || preset === 'asymmetric' ? 3 : preset === 'single' ? 1 : 2;
        const panels = [...prev.panels];
        while (panels.length < needCount) {
          const i = panels.length + 1;
          const panel = createDefaultPanel(makeId('panel'), `پنل ${i}`, undefined, i, {
            x: 0,
            y: 0,
            width: 0.5,
            height: 0.5,
          });
          panels.push({ ...panel, srcUrl: '', labelTitle: '', modelName: '', runTime: '', validTime: '', showColorbar: false });
        }
        const rects = getLayoutRects(preset, panels.map((p) => p.id));

        if (createScene) {
          const end = Math.min(prev.duration, currentTime + length);
          if (end <= currentTime) return prev;
          const name = {
            single: 'تمام‌صفحه',
            split_h: 'دو پنل افقی',
            split_v: 'دو پنل عمودی',
            triple: 'سه پنل',
            quad: 'چهار پنل',
            pip: 'تصویر در تصویر',
            asymmetric: 'نامتقارن',
            five_grid: 'پنج پنل',
          }[preset];
          return {
            ...prev,
            panels,
            layoutScenes: insertTimedScene(prev.layoutScenes, {
              id: makeId('scene'),
              name: `چیدمان · ${name}`,
              startTime: currentTime,
              endTime: end,
              preset,
              transitionType: transition > 0 ? 'slide' : 'none',
              transitionDuration: Math.min(end - currentTime, Math.max(0, transition)),
              panelRects: rects,
            }),
          };
        }

        const active = sceneAt(prev.layoutScenes, currentTime);
        const activeIdx = active ? prev.layoutScenes.indexOf(active) : -1;
        const layoutScenes =
          activeIdx >= 0
            ? prev.layoutScenes.map((s, idx) => (idx === activeIdx ? { ...s, preset, panelRects: rects } : s))
            : prev.layoutScenes;
        const basePanels =
          activeIdx >= 0
            ? panels
            : panels.map((panel) => {
                const { visible, ...rect } = rects[panel.id];
                return {
                  ...panel,
                  visible,
                  rect: !visible
                    ? panel.rect
                    : {
                        x: panel.lockedPosition ? panel.rect.x : rect.x,
                        y: panel.lockedPosition ? panel.rect.y : rect.y,
                        width: panel.lockedSize ? panel.rect.width : rect.width,
                        height: panel.lockedSize ? panel.rect.height : rect.height,
                      },
                };
              });
        return { ...prev, panels: basePanels, layoutScenes };
      });
      showToast(createScene ? 'صحنه انیمیشنی جدید درج شد' : 'چیدمان پنل‌ها به‌روزرسانی شد');
    },
    [commitProject, currentTime, project.duration, showToast]
  );

  // Keyframe handlers
  const handleAddPanelKeyframe = useCallback(
    (panelId: string, prop: AnimatableProp, value: number, easing: EasingType = 'ease-in-out') => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) => {
          if (p.id !== panelId) return p;
          const existing = (p.keyframes[prop] || []).filter((k) => Math.abs(k.time - currentTime) > 0.1);
          return {
            ...p,
            keyframes: {
              ...p.keyframes,
              [prop]: [...existing, { id: makeId('kf'), time: Number(currentTime.toFixed(2)), value, easing }].sort(
                (a, b) => a.time - b.time
              ),
            },
          };
        }),
      }));
      showToast(`کی‌فریم ${prop} ثبت شد`);
    },
    [commitProject, currentTime, showToast]
  );

  const handleDeletePanelKeyframe = useCallback(
    (panelId: string, prop: AnimatableProp, kfId: string) => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) =>
          p.id !== panelId
            ? p
            : {
                ...p,
                keyframes: {
                  ...p.keyframes,
                  [prop]: (p.keyframes[prop] || []).filter((k) => k.id !== kfId),
                },
              }
        ),
      }));
    },
    [commitProject]
  );

  // Timeline clip handlers
  const handleSplitAtPlayhead = useCallback(() => {
    commitProject((prev) => {
      const target =
        prev.clips.find(
          (c) => c.id === selectedClipId && currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3
        ) || prev.clips.find((c) => currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3);
      if (!target) {
        showToast('کلیپی در موقعیت فعلی برای برش یافت نشد');
        return prev;
      }
      if (target.locked || prev.tracks.some((t) => t.id === target.trackId && t.locked)) return prev;
      const leftDur = currentTime - target.startTime;
      const rightDur = target.duration - leftDur;
      const leftClip: ClipItem = { ...target, duration: leftDur };
      const rightClip: ClipItem = {
        ...JSON.parse(JSON.stringify(target)),
        id: makeId('clip'),
        name: `${target.name} (۲)`,
        startTime: currentTime,
        duration: rightDur,
        trimStart: target.trimStart + leftDur * (target.speed || 1),
      };
      setSelectedClipId(rightClip.id);
      showToast('کلیپ در موقعیت Playhead برش خورد');
      return {
        ...prev,
        clips: prev.clips.flatMap((c) => (c.id === target.id ? [leftClip, rightClip] : [c])),
        subtitles: remapLinkedCues(prev.subtitles, target, [leftClip, rightClip]),
      };
    });
  }, [commitProject, currentTime, selectedClipId, showToast]);

  const handleDeleteSelectedClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const target = prev.clips.find((c) => c.id === selectedClipId);
      if (!target || target.locked || prev.tracks.some((t) => t.id === target.trackId && t.locked)) return prev;
      const remaining = prev.clips.filter((c) => c.id !== selectedClipId);
      if (!rippleMode) {
        showToast('کلیپ حذف شد (فضای خالی حفظ شد)');
        return { ...prev, clips: remaining, subtitles: remapLinkedCues(prev.subtitles, target, []) };
      }
      const shiftedClips = remaining.map((c) =>
        c.trackId === target.trackId && c.startTime >= target.startTime + target.duration
          ? { ...c, startTime: Math.max(0, c.startTime - target.duration) }
          : c
      );
      const isVoiceTrack = prev.tracks.find((t) => t.id === target.trackId)?.type === 'voiceover';
      const hasLinks = prev.subtitles.some((c) => !!c.sourceClipId);
      const removed = remapLinkedCues(prev.subtitles, target, []);
      const nextSubs =
        isVoiceTrack && !hasLinks
          ? rippleShiftSubtitles(removed, target.startTime, target.duration)
          : remaining.reduce(
              (cues, c, i) => (shiftedClips[i] === c ? cues : remapLinkedCues(cues, c, [shiftedClips[i]])),
              removed
            );
      showToast(isVoiceTrack ? 'حذف ریپل + همگام‌سازی خودکار زیرنویس انجام شد' : 'حذف ریپل انجام شد');
      return { ...prev, clips: shiftedClips, subtitles: nextSubs };
    });
    setSelectedClipId(null);
  }, [commitProject, rippleMode, selectedClipId, showToast]);

  const handleDuplicateSelectedClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const src = prev.clips.find((c) => c.id === selectedClipId);
      if (!src) return prev;
      const copy: ClipItem = {
        ...JSON.parse(JSON.stringify(src)),
        id: makeId('clip'),
        name: `${src.name} (کپی)`,
        startTime: Math.max(0, Math.min(prev.duration - src.duration, src.startTime + src.duration + 0.5)),
      };
      setSelectedClipId(copy.id);
      return { ...prev, clips: [...prev.clips, copy] };
    });
  }, [commitProject, selectedClipId]);

  const handleAddTrack = useCallback(
    (type: TrackType) => {
      commitProject((prev) => ({
        ...prev,
        tracks: [
          ...prev.tracks,
          {
            id: makeId('tr'),
            name: `ترک ${type} جدید`,
            type,
            height: 38,
            muted: false,
            solo: false,
            hidden: false,
            locked: false,
            color: '#12618e',
            order: prev.tracks.length,
          },
        ],
      }));
      showToast(`ترک جدید (${type}) اضافه شد`);
    },
    [commitProject, showToast]
  );

  // Import files & real PCM waveforms
  const handleImportFiles = useCallback(
    async (files: FileList) => {
      for (const file of Array.from(files)) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.srt') || lower.endsWith('.vtt')) {
          const text = await file.text();
          const cues = importSrtOrVtt(text);
          if (cues.length > 0) {
            commitProject((prev) => ({ ...prev, subtitles: cues }));
            showToast(`${cues.length} خط زیرنویس از ${file.name} وارد شد`);
          }
          continue;
        }
        if (lower.endsWith('.geojson') || lower.endsWith('.json')) {
          try {
            const text = await file.text();
            const feats = parseGeoJsonToFeatures(text);
            if (feats.length > 0) {
              commitProject((prev) => ({ ...prev, customGeoJson: [...prev.customGeoJson, ...feats] }));
              showToast(`${feats.length} عارضه GIS از ${file.name} به نقشه متصل شد`);
            }
          } catch {
            showToast(`خطا در خواندن فایل GeoJSON: ${file.name}`);
          }
          continue;
        }

        const hashKey = `${file.name}-${file.size}`;
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        const kind: MediaAsset['kind'] = lower.endsWith('.gif')
          ? 'gif'
          : file.type.startsWith('image/')
            ? 'image'
            : file.type.startsWith('audio/')
              ? 'audio'
              : file.type.startsWith('video/')
                ? 'video'
                : 'image';

        let duration: number | undefined;
        if (kind === 'audio') {
          duration = await new Promise<number>((resolve) => {
            const a = new Audio(url);
            a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : 20);
            a.onerror = () => resolve(20);
          });
          void decodeWaveformBars(url, 64).then(() => setCacheVersion((v) => v + 1));
        } else if (kind === 'video') {
          duration = await new Promise<number | undefined>((res) => {
            const v = document.createElement('video');
            v.preload = 'metadata';
            v.src = url;
            v.onloadedmetadata = () => res(Number.isFinite(v.duration) ? v.duration : undefined);
            v.onerror = () => res(undefined);
          });
        }

        const asset: MediaAsset = {
          id: makeId('asset'),
          name: file.name,
          kind,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          duration,
          url,
          folder: kind === 'audio' ? 'فایل‌های صوتی' : 'واردشده از دستگاه',
          hashKey,
          createdAt: Date.now(),
        };

        let relinkedExisting = false;
        commitProject((prev) => {
          const existing = prev.mediaAssets.find((a) => a.hashKey === hashKey);
          if (existing) {
            if (!existing.url) {
              relinkedExisting = true;
              showToast(`رسانه دوباره متصل شد: ${file.name}`);
              return {
                ...prev,
                mediaAssets: prev.mediaAssets.map((a) => (a.id === existing.id ? { ...a, url, duration: duration ?? a.duration } : a)),
                clips: prev.clips.map((c) => (c.mediaAssetId === existing.id ? { ...c, srcUrl: url } : c)),
                panels: prev.panels.map((p) => (p.mediaAssetId === existing.id ? { ...p, srcUrl: url } : p)),
              };
            }
            showToast(`فایل تکراری شناسایی شد: ${file.name}`);
            return prev;
          }
          return { ...prev, mediaAssets: [asset, ...prev.mediaAssets] };
        });

        if (kind === 'audio' && !relinkedExisting) {
          const audioSeconds = duration || 20;
          commitProject((prev) => {
            const audioTrack = prev.tracks.find((t) => t.type === 'voiceover' || t.type === 'audio') || prev.tracks[0];
            return {
              ...prev,
              duration: Math.max(prev.duration, currentTime + audioSeconds),
              clips: [
                ...prev.clips,
                {
                  id: makeId('clip'),
                  trackId: audioTrack.id,
                  name: file.name,
                  startTime: currentTime,
                  duration: audioSeconds,
                  trimStart: 0,
                  mediaAssetId: asset.id,
                  srcUrl: url,
                  color: '#08764e',
                  locked: false,
                  opacity: 1,
                  scale: 1,
                  positionX: 0,
                  positionY: 0,
                  rotation: 0,
                  flipX: false,
                  flipY: false,
                  reverse: false,
                  freezeFrame: false,
                  speed: 1,
                  blendMode: 'source-over',
                  chromaKeyEnabled: false,
                  chromaKeyColor: '#00ff00',
                  transitionIn: 'none',
                  transitionOut: 'none',
                  transitionDuration: 0,
                  effect: 'none',
                  effectIntensity: 0,
                  audio: { ...DEFAULT_AUDIO_EFFECTS },
                  waveformSeed: Math.floor(Math.random() * 500),
                  keyframes: {},
                },
              ],
            };
          });
        }
        if (!relinkedExisting) showToast(`فایل «${file.name}» به کتابخانه اضافه شد`);
      }
    },
    [commitProject, currentTime, showToast]
  );

  // Explicit relink across mediaAssets, clips, and panels
  const handleRelinkAsset = useCallback(
    async (assetId: string, file: File) => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.add(url);
      const oldUrl = project.mediaAssets.find((a) => a.id === assetId)?.url;
      if (oldUrl && imageCacheRef.current.has(oldUrl)) {
        const prevEl = imageCacheRef.current.get(oldUrl);
        if (prevEl instanceof HTMLImageElement) releaseGif(prevEl);
        imageCacheRef.current.delete(oldUrl);
      }

      let duration: number | undefined;
      if (file.type.startsWith('audio/')) {
        duration = (await probeLocalVideoSound(url)) ?? undefined;
        void decodeWaveformBars(url, 64).then(() => setCacheVersion((v) => v + 1));
      }

      commitProject((prev) => ({
        ...prev,
        mediaAssets: prev.mediaAssets.map((a) =>
          a.id === assetId ? { ...a, url, mimeType: file.type || a.mimeType, duration: duration ?? a.duration } : a
        ),
        clips: prev.clips.map((c) => (c.mediaAssetId === assetId ? { ...c, srcUrl: url } : c)),
        panels: prev.panels.map((p) => (p.mediaAssetId === assetId ? { ...p, srcUrl: url } : p)),
      }));
      showToast(`فایل «${file.name}» با موفقیت دوباره متصل شد.`);
    },
    [commitProject, project.mediaAssets, showToast]
  );

  // Sandboxed weather-motion receiver (matches weather-motion.html postMessage({ avaMotion: File }))
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const file = e.data?.avaMotion;
      if (
        e.origin !== 'null' ||
        e.source !== motionFrameRef.current?.contentWindow ||
        !(file instanceof File) ||
        !file.size ||
        file.size > 60_000_000 ||
        !/^ava_weather_\d+\.(mp4|webm)$/.test(file.name) ||
        !['video/mp4', 'video/webm'].includes(file.type)
      ) {
        return;
      }
      setMotionFile({ name: file.name, url: URL.createObjectURL(file) });
      setLeftTab('media');
      void handleImportFiles([file] as unknown as FileList);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleImportFiles]);

  const handleAssignAssetToPanel = useCallback(
    (asset: MediaAsset) => {
      const targetId = selectedPanelId || project.panels[0]?.id;
      if (!targetId) return;
      if (asset.kind === 'map') {
        const mk = (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).find((k) => MAP_ASSET_PATHS[k].url === asset.url);
        if (mk) {
          const meta = MAP_ASSET_PATHS[mk];
          handleUpdatePanel(targetId, {
            contentType: 'map',
            mapKey: mk,
            mediaAssetId: asset.id,
            srcUrl: meta.url,
            labelTitle: meta.label,
            modelName: meta.model,
            runTime: meta.runTime,
            validTime: meta.validTime,
            colorbarPreset: meta.colorbar,
            colorbarUnit: meta.unit,
          });
          showToast(`نقشه «${meta.label}» روی پنل اعمال شد`);
        }
      } else if (asset.kind === 'image' || asset.kind === 'gif' || asset.kind === 'video') {
        handleUpdatePanel(targetId, {
          contentType: asset.kind,
          mediaAssetId: asset.id,
          srcUrl: asset.url,
          labelTitle: asset.name,
          showColorbar: false,
        });
        showToast(`«${asset.name}» داخل پنل قرار گرفت`);
      }
    },
    [handleUpdatePanel, project.panels, selectedPanelId, showToast]
  );

  const handleAddTimedMedia = useCallback(
    async (asset: MediaAsset, targetId = selectedPanelId || project.panels[0]?.id) => {
      if (!asset.url) return;
      const start = currentTime;
      if (asset.kind === 'audio') {
        const duration = asset.duration || 15;
        commitProject((prev) => {
          const audioTrack = prev.tracks.find((t) => t.type === 'voiceover' || t.type === 'audio') || prev.tracks[0];
          const clip: ClipItem = {
            id: makeId('clip'),
            trackId: audioTrack.id,
            name: asset.name,
            startTime: start,
            duration,
            trimStart: 0,
            mediaAssetId: asset.id,
            srcUrl: asset.url,
            color: '#08764e',
            locked: false,
            opacity: 1,
            scale: 1,
            positionX: 0,
            positionY: 0,
            rotation: 0,
            flipX: false,
            flipY: false,
            reverse: false,
            freezeFrame: false,
            speed: 1,
            blendMode: 'source-over',
            chromaKeyEnabled: false,
            chromaKeyColor: '#00ff00',
            transitionIn: 'none',
            transitionOut: 'none',
            transitionDuration: 0,
            effect: 'none',
            effectIntensity: 0,
            audio: { ...DEFAULT_AUDIO_EFFECTS },
            waveformSeed: Math.floor(Math.random() * 500),
            keyframes: {},
          };
          return { ...prev, duration: Math.max(prev.duration, start + duration), clips: [...prev.clips, clip] };
        });
        showToast(`صوت «${asset.name}» به تایم‌لاین اضافه شد.`);
        return;
      }

      if (!targetId || !['map', 'image', 'gif', 'video'].includes(asset.kind)) return;
      let duration = 5;
      let withSound = false;
      if (asset.kind === 'video') {
        try {
          const video = document.createElement('video');
          video.preload = 'metadata';
          duration = await new Promise<number>((resolve, reject) => {
            const timer = window.setTimeout(() => done(), 5000);
            function done(d?: number) {
              window.clearTimeout(timer);
              video.onloadedmetadata = null;
              video.onerror = null;
              video.removeAttribute('src');
              video.load();
              if (d && Number.isFinite(d) && d > 0) resolve(d);
              else reject(new Error('خواندن مدت ویدئو ممکن نشد.'));
            }
            video.onloadedmetadata = () => done(video.duration);
            video.onerror = () => done();
            video.src = asset.url;
          });
          withSound = !!(await probeLocalVideoSound(asset.url).catch(() => null));
        } catch (error) {
          showToast(error instanceof Error ? error.message : 'ویدئو خوانده نشد.');
          return;
        }
      }
      const type = visualTrackType(asset);
      const id = makeId('clip');
      const trackId = makeId('tr');
      commitProject((prev) => {
        if (!prev.panels.some((p) => p.id === targetId) || !prev.mediaAssets.some((a) => a.id === asset.id && a.url === asset.url)) {
          return prev;
        }
        const track =
          prev.tracks.find((t) => t.type === type && !t.locked && !t.hidden) ?? {
            id: trackId,
            name: type === 'motion' ? 'موشن هواشناسی' : 'رسانهٔ زمان‌دار پنل',
            type,
            height: 38,
            muted: false,
            solo: false,
            hidden: false,
            locked: false,
            color: '#0e697b',
            order: prev.tracks.length,
          };
        const clip: ClipItem = {
          id,
          trackId: track.id,
          name: asset.name,
          startTime: start,
          duration,
          trimStart: 0,
          targetPanelId: targetId,
          mediaAssetId: asset.id,
          srcUrl: asset.url,
          color: track.color,
          locked: false,
          opacity: 1,
          scale: 1,
          positionX: 0,
          positionY: 0,
          rotation: 0,
          flipX: false,
          flipY: false,
          reverse: false,
          freezeFrame: false,
          speed: 1,
          blendMode: 'source-over',
          chromaKeyEnabled: false,
          chromaKeyColor: '#00ff00',
          transitionIn: 'none',
          transitionOut: 'none',
          transitionDuration: 0,
          effect: 'none',
          effectIntensity: 0,
          keyframes: {},
          ...(withSound ? { audio: { ...DEFAULT_AUDIO_EFFECTS } } : {}),
        };
        return {
          ...prev,
          tracks: track.id === trackId ? [...prev.tracks, track] : prev.tracks,
          clips: [...prev.clips, clip],
          duration: Math.max(prev.duration, start + duration),
        };
      });
      showToast('رسانه در موقعیت فعلی تایم‌لاین پنل قرار گرفت.');
    },
    [selectedPanelId, project.panels, currentTime, commitProject, showToast]
  );

  const handleAddVideoSound = useCallback(
    async (asset: MediaAsset) => {
      if (asset.kind !== 'video' || !asset.url) return;
      const duration = await probeLocalVideoSound(asset.url).catch(() => null);
      if (!duration) {
        showToast('صدای قابل‌خواندن در این ویدئو پیدا نشد.');
        return;
      }
      const clipId = makeId('clip');
      const newTrackId = makeId('tr');
      commitProject((prev) => {
        if (!prev.mediaAssets.some((a) => a.id === asset.id && a.url === asset.url)) return prev;
        const start = Math.max(0, currentTime);
        const track =
          prev.tracks.find((t) => t.type === 'audio' && !t.locked) ?? {
            id: newTrackId,
            name: 'صدای ویدئو',
            type: 'audio' as const,
            height: 38,
            muted: false,
            solo: false,
            hidden: false,
            locked: false,
            color: '#08764e',
            order: prev.tracks.length,
          };
        const clip: ClipItem = {
          id: clipId,
          trackId: track.id,
          name: `صدای ${asset.name}`,
          startTime: start,
          trimStart: 0,
          duration,
          mediaAssetId: asset.id,
          srcUrl: asset.url,
          color: '#08764e',
          locked: false,
          opacity: 1,
          scale: 1,
          positionX: 0,
          positionY: 0,
          rotation: 0,
          flipX: false,
          flipY: false,
          reverse: false,
          freezeFrame: false,
          speed: 1,
          blendMode: 'source-over',
          chromaKeyEnabled: false,
          chromaKeyColor: '#00ff00',
          transitionIn: 'none',
          transitionOut: 'none',
          transitionDuration: 0,
          effect: 'none',
          effectIntensity: 0,
          audio: { ...DEFAULT_AUDIO_EFFECTS },
          keyframes: {},
        };
        return {
          ...prev,
          tracks: track.id === newTrackId ? [...prev.tracks, track] : prev.tracks,
          duration: Math.max(prev.duration, start + duration),
          clips: [...prev.clips, clip],
        };
      });
      showToast('صدای ویدئو به تایم‌لاین اضافه شد.');
    },
    [commitProject, currentTime, showToast]
  );

  const readyMotion = motionFile
    ? project.mediaAssets.find((asset) => asset.kind === 'video' && asset.name === motionFile.name)
    : undefined;

  const handleSetVerifiedMap = useCallback(() => {
    const target = selectedPanelId || project.panels[0]?.id;
    if (!target) return;
    commitProject((prev) => ({
      ...prev,
      panels: prev.panels.map((p) =>
        p.id !== target
          ? p
          : {
              ...p,
              calibratedMap: 'fars-archive-20261205',
              mapKey: undefined,
              srcUrl: FARS_CALIBRATED_RASTER,
              contentType: 'image',
              labelTitle: 'فارس · نمونهٔ آرشیوی کالیبره',
              modelName: 'ECMWF IFS 9 km',
              runTime: '2026-12-05 06Z',
              validTime: '2026-12-11 06Z',
              showColorbar: false,
              showGisOverlay: true,
              scientificGuard: true,
            }
      ),
      layoutScenes: prev.layoutScenes.map((scene) => {
        const keys = { ...scene.panelMapKeys };
        const labels = { ...scene.panelLabels };
        delete keys[target];
        delete labels[target];
        return { ...scene, panelMapKeys: keys, panelLabels: labels };
      }),
      gisLayers: prev.gisLayers.map((layer) =>
        layer.key === 'fars_border'
          ? { ...layer, enabled: true, animated: true, startTime: currentTime, duration: 2.5, color: '#653bab' }
          : layer
      ),
    }));
    showToast('نقشهٔ آرشیوی فارس و مرز واقعی با قفل پالت علمی به پنل وصل شد.');
  }, [commitProject, currentTime, project.panels, selectedPanelId, showToast]);

  const handleApplyTemplate = useCallback(
    (tpl: BulletinTemplate) => {
      const asp = ASPECT_PRESETS[tpl.aspect === 'custom' ? '9:16' : tpl.aspect];
      commitProject((prev) => {
        const panels = tpl.maps.map((mk, i) =>
          createDefaultPanel(`panel-${i + 1}`, `پنل ${i + 1} · ${MAP_ASSET_PATHS[mk || 'synoptic_500'].label}`, mk || 'synoptic_500', i + 1, {
            x: 0,
            y: 0,
            width: 1,
            height: 1,
          })
        );
        const rects = getLayoutRects(tpl.preset, panels.map((p) => p.id));
        return {
          ...prev,
          name: tpl.title,
          skillFrame: undefined,
          canvas: { ...prev.canvas, aspectRatio: tpl.aspect, width: asp.w, height: asp.h },
          panels,
          layoutScenes: [
            {
              id: makeId('scene'),
              name: tpl.title,
              startTime: 0,
              endTime: prev.duration,
              preset: tpl.preset,
              transitionType: 'dissolve',
              transitionDuration: 1,
              panelRects: rects,
            },
          ],
        };
      });
      setSelectedPanelId('panel-1');
      showToast(`قالب «${tpl.title}» بارگذاری شد`);
    },
    [commitProject, showToast]
  );

  const handleAddTextClip = useCallback(
    (text = 'هشدار هواشناسی · افزایش ابر و بارش') => {
      commitProject((prev) => {
        const textTrack = prev.tracks.find((t) => t.type === 'text') || prev.tracks[0];
        const clip: ClipItem = {
          id: makeId('txt'),
          trackId: textTrack.id,
          name: 'تیتر جدید',
          startTime: currentTime,
          duration: 8,
          trimStart: 0,
          color: '#875000',
          locked: false,
          opacity: 1,
          scale: 1,
          positionX: 0.5,
          positionY: 0.14,
          rotation: 0,
          flipX: false,
          flipY: false,
          reverse: false,
          freezeFrame: false,
          speed: 1,
          blendMode: 'source-over',
          chromaKeyEnabled: false,
          chromaKeyColor: '#00ff00',
          transitionIn: 'fade',
          transitionOut: 'fade',
          transitionDuration: 0.5,
          effect: 'none',
          effectIntensity: 0,
          textContent: text,
          fontSize: 38,
          fontWeight: 700,
          textColor: '#f8fafc',
          textBg: 'rgba(11,13,18,0.86)',
          textStroke: '#38bdf8',
          textAnimation: 'fade-up',
          keyframes: {},
        };
        setSelectedClipId(clip.id);
        return { ...prev, clips: [...prev.clips, clip] };
      });
    },
    [commitProject, currentTime]
  );

  const handleVoiceoverRecorded = useCallback(
    (blob: Blob, duration: number) => {
      const url = URL.createObjectURL(blob);
      objectUrlsRef.current.add(url);
      void decodeWaveformBars(url, 64).then(() => setCacheVersion((v) => v + 1));
      const asset: MediaAsset = {
        id: makeId('vo-asset'),
        name: `گویندگی ضبط‌شده (${Math.round(duration)}s)`,
        kind: 'audio',
        mimeType: blob.type || 'audio/webm',
        sizeBytes: blob.size,
        duration,
        url,
        folder: 'ضبط‌شده',
        hashKey: `vo-${Date.now()}`,
        createdAt: Date.now(),
      };
      commitProject((prev) => {
        const voTrack = prev.tracks.find((t) => t.type === 'voiceover') || prev.tracks[0];
        return {
          ...prev,
          duration: Math.max(prev.duration, currentTime + duration),
          mediaAssets: [asset, ...prev.mediaAssets],
          clips: [
            ...prev.clips,
            {
              id: makeId('vo'),
              trackId: voTrack.id,
              name: asset.name,
              startTime: currentTime,
              duration,
              trimStart: 0,
              mediaAssetId: asset.id,
              srcUrl: url,
              color: '#08764e',
              locked: false,
              opacity: 1,
              scale: 1,
              positionX: 0,
              positionY: 0,
              rotation: 0,
              flipX: false,
              flipY: false,
              reverse: false,
              freezeFrame: false,
              speed: 1,
              blendMode: 'source-over',
              chromaKeyEnabled: false,
              chromaKeyColor: '#00ff00',
              transitionIn: 'none',
              transitionOut: 'none',
              transitionDuration: 0,
              effect: 'none',
              effectIntensity: 0,
              audio: { ...DEFAULT_AUDIO_EFFECTS },
              waveformSeed: Math.floor(Math.random() * 900),
              keyframes: {},
            },
          ],
        };
      });
      showToast(`گویندگی جدید (${Math.round(duration)} ثانیه) روی تایم‌لاین قرار گرفت`);
    },
    [commitProject, currentTime, showToast]
  );

  const handleStartVoiceover = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      const startedAt = Date.now();
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const dur = Math.max(1, (Date.now() - startedAt) / 1000);
        handleVoiceoverRecorded(blob, dur);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      showToast('ضبط گویندگی محلی شروع شد.');
    } catch {
      showToast('دسترسی به میکروفون در دسترس نیست یا رد شد.');
    }
  }, [handleVoiceoverRecorded, showToast]);

  const handleStopVoiceover = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }, []);

  // Local command execution
  const handleApplyAiAction = useCallback(
    (action: AIActionPayload) => {
      switch (action.type) {
        case 'set_layout':
          if (action.layoutPreset) handleApplyLayoutPreset(action.layoutPreset, false);
          break;
        case 'zoom_panel': {
          const idx = action.panelIndex ?? 0;
          const targetPanel = project.panels[idx] || project.panels[0];
          if (targetPanel) {
            const z = clamp(action.zoom ?? 2.2, 1, 5);
            const px = clamp(action.panX ?? 0.04, -1, 1);
            const py = clamp(action.panY ?? -0.32, -1, 1);
            handleUpdatePanel(targetPanel.id, { zoom: z, panX: px, panY: py });
            if (action.addKeyframe) {
              handleAddPanelKeyframe(targetPanel.id, 'zoom', z, 'ease-in-out');
              handleAddPanelKeyframe(targetPanel.id, 'panX', px, 'ease-in-out');
              handleAddPanelKeyframe(targetPanel.id, 'panY', py, 'ease-in-out');
            }
            setSelectedPanelId(targetPanel.id);
          }
          break;
        }
        case 'toggle_linked_view':
          commitProject((prev) => ({
            ...prev,
            panels: prev.panels.map((p, i) => (i < 2 ? { ...p, linkedGroupId: action.enabled ? 'group-A' : null } : p)),
          }));
          break;
        case 'enable_gis_layer':
          if (action.layerKey) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) =>
                l.key === action.layerKey ? { ...l, enabled: action.enabled ?? true, animated: action.animated ?? l.animated, startTime: currentTime } : l
              ),
            }));
          }
          break;
        case 'highlight_city':
          if (action.cityName && FARS_CITIES.some((c) => c.name === action.cityName)) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) => (l.key === 'cities_fars' ? { ...l, enabled: true, highlightCity: action.cityName } : l)),
            }));
          }
          break;
        case 'set_aspect_ratio':
          if (action.aspectRatio && action.aspectRatio !== 'custom') {
            const asp = ASPECT_PRESETS[action.aspectRatio];
            commitProject((prev) => ({
              ...prev,
              canvas: { ...prev.canvas, aspectRatio: action.aspectRatio!, width: asp.w, height: asp.h },
            }));
          }
          break;
        case 'audio_ducking':
          commitProject((prev) => ({
            ...prev,
            clips: prev.clips.map((c) =>
              c.audio && prev.tracks.find((t) => t.id === c.trackId)?.type === 'music'
                ? {
                    ...c,
                    audio: { ...c.audio, duckingEnabled: true, duckingAmountDb: clamp(action.duckDb ?? -12, -24, -2) },
                  }
                : c
            ),
          }));
          break;
        case 'add_subtitle':
          if (action.text) {
            const start = action.startSec ?? currentTime;
            const dur = action.durationSec ?? 4;
            const cue: SubtitleCue = {
              id: makeId('sub'),
              startTime: start,
              endTime: start + dur,
              text: action.text,
              panelId: null,
              alignmentSource: 'manual',
              timingEstimated: true,
              words: buildWordsForCue(action.text, start, start + dur, true),
            };
            commitProject((prev) => ({
              ...prev,
              subtitles: [...prev.subtitles, cue].sort((a, b) => a.startTime - b.startTime),
            }));
          }
          break;
        case 'add_marker':
          commitProject((prev) => ({
            ...prev,
            markers: [
              ...prev.markers,
              { id: makeId('mk'), time: action.timeSec ?? currentTime, label: action.label, color: '#875000' },
            ],
          }));
          break;
        case 'switch_panel_map':
          if (action.mapKey && MAP_ASSET_PATHS[action.mapKey]) {
            const panel = project.panels[action.panelIndex ?? 0];
            const meta = MAP_ASSET_PATHS[action.mapKey];
            if (panel) {
              handleUpdatePanel(panel.id, {
                contentType: 'map',
                mapKey: action.mapKey,
                srcUrl: meta.url,
                labelTitle: meta.label,
                modelName: meta.model,
                runTime: meta.runTime,
                validTime: meta.validTime,
                colorbarPreset: meta.colorbar,
                colorbarUnit: meta.unit,
              });
            }
          }
          break;
      }
      showToast(`اکشن اعمال شد: ${action.label}`);
    },
    [commitProject, currentTime, handleAddPanelKeyframe, handleApplyLayoutPreset, handleUpdatePanel, project.panels, showToast]
  );

  // Desktop Keyboard Shortcuts (ignoring Space on inputs & buttons)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveProjectToDb(project);
        showToast('تنظیمات پروژه به‌صورت محلی ذخیره شد');
      } else if (e.key.toLowerCase() === 'b' || e.key.toLowerCase() === 's') {
        handleSplitAtPlayhead();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelectedClip();
      } else if (e.key === 'ArrowRight') {
        setCurrentTime((t) => clamp(t + 1 / project.canvas.fps, 0, project.duration));
      } else if (e.key === 'ArrowLeft') {
        setCurrentTime((t) => clamp(t - 1 / project.canvas.fps, 0, project.duration));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteSelectedClip, handleRedo, handleSplitAtPlayhead, handleUndo, project, showToast]);

  const handleSaveManual = async () => {
    await saveProjectToDb(project);
    const snap = await saveSnapshotToDb(project, `ذخیره دستی ${new Date().toLocaleTimeString('fa-IR')}`);
    setSnapshots((prev) => [snap, ...prev].slice(0, 20));
    showToast('پروژه و نسخه پشتیبان (فقط تنظیمات) در مرورگر ذخیره شد');
  };

  const handleExportFramePng = () => {
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderFrameToCanvas(ctx, project, currentTime, imageCacheRef.current, {
      showOverlays: false,
      scaleFactor: 1,
    });
    off.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `ava-frame-${Math.round(currentTime)}s.png`, 'image/png');
    }, 'image/png');
    showToast('فریم با کیفیت اصلی ذخیره شد');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#f8f9fd] text-[#183b53] overflow-hidden" dir="rtl">
      {/* MetStat White Top Bar with All Original + New Controls */}
      <header className="h-12 shrink-0 px-3 border-b border-[#c2dfed] bg-white flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <img src="/icon.svg" alt="آوا استودیو" className="w-7 h-7 rounded-lg border border-[#c2dfed]" />
          <div className="leading-tight">
            <div className="text-[13px] font-bold text-[#183b53] whitespace-nowrap">آوا استودیو</div>
            <div className="text-[10px] text-[#50677b] whitespace-nowrap font-mono-num">wtafkik.ir · محلی</div>
          </div>
          <span className="text-[#c2dfed]">/</span>
          <input
            value={project.name}
            onChange={(e) => commitProject((p) => ({ ...p, name: e.target.value }), false)}
            className="bg-[#f8f9fd] hover:bg-[#eaf3f9]/60 focus:bg-white border border-[#d9ebf4] focus:border-[#12618e] rounded-lg px-2 py-1 text-xs font-semibold text-[#183b53] outline-none w-52 truncate"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="واگردانی (Ctrl+Z)"
            className="p-1.5 rounded border border-[#c2dfed] bg-white text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="ازنو (Ctrl+Shift+Z)"
            className="p-1.5 rounded border border-[#c2dfed] bg-white text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="h-4 w-px bg-[#c2dfed] mx-0.5" />
          <button
            onClick={() => setLeftOpen((v) => !v)}
            title="نمایش / بستن پنل ابزارها"
            className="p-1.5 rounded border border-[#c2dfed] bg-white text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            {leftOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setRightOpen((v) => !v)}
            title="نمایش / بستن تنظیمات"
            className="p-1.5 rounded border border-[#c2dfed] bg-white text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]"
          >
            {rightOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          {!isInstalled && isInstallable && (
            <button
              onClick={() => void install()}
              title="نصب آوا استودیو به‌صورت اپلیکیشن مستقل روی دستگاه"
              className="px-2.5 py-1.5 rounded-lg bg-[#eaf8f1] hover:bg-[#d7f0e3] border border-[#b4ddcb] text-[#08764e] text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>نصب اپ</span>
            </button>
          )}

          <button
            onClick={() => {
              setProject(createEmptyProject());
              setCurrentTime(0);
              setSelectedClipId(null);
              showToast('پروژه جدید خالی ایجاد شد.');
            }}
            className="px-2 py-1.5 rounded-lg bg-white hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
            title="پروژه جدید خالی"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>جدید</span>
          </button>
          <button
            onClick={() => {
              setProject(createDefaultProject());
              setCurrentTime(0);
              setSelectedClipId(null);
              showToast('پروژه نمونه آموزشی بارگذاری شد.');
            }}
            className="px-2 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
            title="بارگذاری نمونه آموزشی"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#653bab]" />
            <span>نمونه</span>
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setMotionOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs font-medium whitespace-nowrap"
          >
            موشن هواشناسی
          </button>
          <button
            onClick={() => void handleSaveManual()}
            title="ذخیره پروژه و ثبت نسخه (Ctrl+S)"
            className="px-2.5 py-1.5 rounded-lg bg-[#eaf3f9] hover:bg-[#dcebf5] border border-[#c2dfed] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#08764e]" />
            <span>ذخیره</span>
          </button>
          <button
            onClick={() => setExportOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {leftOpen && (
          <div className="w-[308px] shrink-0 h-full overflow-hidden">
            <LeftDock
              project={project}
              currentTime={currentTime}
              selectedPanelId={selectedPanelId}
              activeTab={leftTab}
              recording={recording}
              onChangeTab={setLeftTab}
              onSelectPanel={setSelectedPanelId}
              onAddPanel={handleAddPanel}
              onDuplicatePanel={handleDuplicatePanel}
              onDeletePanel={handleDeletePanel}
              onUpdatePanel={handleUpdatePanel}
              onApplyLayoutPreset={handleApplyLayoutPreset}
              onToggleLinkedPanels={(enabled) => {
                commitProject((prev) => ({
                  ...prev,
                  panels: prev.panels.map((p, i) => (i < 2 ? { ...p, linkedGroupId: enabled ? 'group-A' : null } : p)),
                }));
                showToast(enabled ? 'دوربین دو پنل اول همگام شد.' : 'همگام‌سازی پنل‌ها غیرفعال شد.');
              }}
              onToggleGisLayer={(id: string, patch: Partial<GisLayerConfig>) =>
                commitProject((prev) => ({
                  ...prev,
                  gisLayers: prev.gisLayers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                }))
              }
              onImportGeoJson={(raw) => {
                try {
                  const feats = parseGeoJsonToFeatures(raw);
                  commitProject((prev) => ({ ...prev, customGeoJson: [...prev.customGeoJson, ...feats] }));
                  showToast(`${feats.length} عارضه GeoJSON اضافه شد.`);
                } catch {
                  showToast('ساختار GeoJSON معتبر نیست.');
                }
              }}
              onImportFiles={(fl) => void handleImportFiles(fl)}
              onRelinkAsset={(id, f) => void handleRelinkAsset(id, f)}
              onAssignAssetToPanel={handleAssignAssetToPanel}
              onAddTimedMedia={(asset) => void handleAddTimedMedia(asset)}
              onAddVideoSound={(asset) => void handleAddVideoSound(asset)}
              onAddTextClip={(text) => handleAddTextClip(text)}
              onSetVerifiedMap={handleSetVerifiedMap}
              onApplyTemplate={handleApplyTemplate}
              onApplySkillScenario={(patch) => {
                commitProject((prev) => ({ ...prev, ...patch }));
                setCurrentTime(0);
                showToast('سناریوی عمودی ۱۰۸۰×۱۹۲۰ اسکیل روی تایم‌لاین ساخته شد.');
              }}
              onAddSkillEvent={(ev: SkillTimelineEvent) => {
                commitProject((prev) => ({ ...prev, skillEvents: [...(prev.skillEvents || []), ev] }));
                showToast(`رویداد «${ev.label}» اضافه شد.`);
              }}
              onRemoveSkillEvent={(id) => {
                commitProject((prev) => ({
                  ...prev,
                  skillEvents: (prev.skillEvents || []).filter((e) => e.id !== id),
                }));
              }}
              onReplaceSubtitles={(cues) => {
                commitProject((prev) => ({ ...prev, subtitles: cues }));
                setRightTab('subtitles');
                showToast(`${cues.length} خط زیرنویس تخمینی جایگزین شد.`);
              }}
              onApplyAiAction={handleApplyAiAction}
              onApplyAllAiActions={(acts) => acts.forEach(handleApplyAiAction)}
              onSelectMapKey={(mk) => {
                const targetId = selectedPanelId || project.panels[0]?.id;
                if (!targetId) return;
                const meta = MAP_ASSET_PATHS[mk];
                handleUpdatePanel(targetId, {
                  contentType: 'map',
                  mapKey: mk,
                  srcUrl: meta.url,
                  labelTitle: meta.label,
                  modelName: meta.model,
                  runTime: meta.runTime,
                  validTime: meta.validTime,
                  colorbarPreset: meta.colorbar,
                  colorbarUnit: meta.unit,
                });
              }}
              onOpenWeatherMotion={() => {
                setIsPlaying(false);
                setMotionOpen(true);
              }}
              onStartVoiceover={() => void handleStartVoiceover()}
              onStopVoiceover={handleStopVoiceover}
            />
          </div>
        )}

        <main className="flex-1 min-w-0 h-full overflow-hidden">
          <CanvasStage
            project={project}
            currentTime={currentTime}
            isPlaying={isPlaying}
            loopEnabled={loopEnabled}
            playbackRate={playbackRate}
            selectedPanelId={selectedPanelId}
            imageCache={imageCacheRef.current}
            cacheVersion={cacheVersion}
            onTogglePlay={() => setIsPlaying((v) => !v)}
            onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
            onToggleLoop={() => setLoopEnabled((v) => !v)}
            onChangePlaybackRate={setPlaybackRate}
            onSelectPanel={setSelectedPanelId}
            onUpdatePanel={handleUpdatePanel}
            onPanZoomPanel={handlePanZoomPanel}
            onChangeAspect={(aspect: AspectRatioKey) => {
              if (aspect === 'custom') return;
              const asp = ASPECT_PRESETS[aspect];
              commitProject((prev) => ({
                ...prev,
                canvas: { ...prev.canvas, aspectRatio: aspect, width: asp.w, height: asp.h },
              }));
            }}
            onUpdateCanvas={(patch) =>
              commitProject((prev) => ({ ...prev, canvas: { ...prev.canvas, ...patch } }), false)
            }
            canvasRefExternal={canvasRef}
          />
        </main>

        {rightOpen && (
          <div className="w-[308px] shrink-0 h-full overflow-hidden">
            <RightInspector
              project={project}
              currentTime={currentTime}
              selectedPanelId={selectedPanelId}
              selectedClipId={selectedClipId}
              activeTab={rightTab}
              audioMeters={audioMeters}
              onChangeTab={setRightTab}
              onUpdatePanel={handleUpdatePanel}
              onAddPanelKeyframe={handleAddPanelKeyframe}
              onDeletePanelKeyframe={handleDeletePanelKeyframe}
              onUpdateClipAudio={(clipId, patch) =>
                commitProject(
                  (prev) => ({
                    ...prev,
                    clips: prev.clips.map((c) =>
                      c.id === clipId && c.audio ? { ...c, audio: { ...c.audio, ...patch } } : c
                    ),
                  }),
                  false
                )
              }
              onUpdateMasterDb={(db) => commitProject((prev) => ({ ...prev, audioMasterDb: db }), false)}
              onExportWav={() => {
                exportTimelineWavBlob(project.clips, project.tracks, project.duration, project.audioMasterDb)
                  .then((blob) => {
                    triggerFileDownload(blob, 'ava-studio-audio.wav', 'audio/wav');
                    showToast('فایل صوتی WAV آماده و دانلود شد');
                  })
                  .catch((e: Error) => showToast(e.message));
              }}
              onExportFramePng={handleExportFramePng}
              onVoiceoverRecorded={handleVoiceoverRecorded}
              onUpdateSubtitles={(cues: SubtitleCue[]) =>
                commitProject((prev) => ({ ...prev, subtitles: cues }), false)
              }
              onUpdateSubtitleStyle={(patch: Partial<SubtitleStyle>) =>
                commitProject((prev) => ({ ...prev, subtitleStyle: { ...prev.subtitleStyle, ...patch } }), false)
              }
              onImportSubtitleFile={(file) => {
                void file.text().then((text) => {
                  const cues = importSrtOrVtt(text);
                  if (cues.length > 0) {
                    commitProject((prev) => ({ ...prev, subtitles: cues }));
                    showToast(`${cues.length} زیرنویس وارد شد`);
                  }
                });
              }}
              onLinkSubtitleText={(clipId, text) => {
                if (text.length > 1_000_000) {
                  showToast('متن زیرنویس بیش از حد بزرگ است.');
                  return;
                }
                const cues = importSrtOrVtt(text);
                commitProject((prev) => {
                  const clip = prev.clips.find((c) => c.id === clipId && !!c.audio);
                  if (!clip) return prev;
                  const linked = bindSubtitleCues(cues, clip);
                  if (!linked.length) {
                    showToast('زیرنویس معتبری در بازهٔ این کلیپ پیدا نشد.');
                    return prev;
                  }
                  showToast(`${linked.length} زیرنویس به «${clip.name}» وصل شد`);
                  return {
                    ...prev,
                    subtitles: [...prev.subtitles.filter((c) => c.sourceClipId !== clipId), ...linked].sort(
                      (a, b) => a.startTime - b.startTime
                    ),
                  };
                });
              }}
              onExportSubtitle={(fmt) => {
                if (fmt === 'srt') triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt');
                else if (fmt === 'vtt') triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt');
                else triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass');
              }}
              onUpdateSkillFrame={(patch) =>
                commitProject((prev) => ({
                  ...prev,
                  skillFrame: {
                    enabled: true,
                    headerTitle: prev.skillFrame?.headerTitle || '',
                    headerChip: prev.skillFrame?.headerChip || '',
                    footerBrand: prev.skillFrame?.footerBrand || '',
                    showProgressBar: prev.skillFrame?.showProgressBar ?? true,
                    showLegendBand: prev.skillFrame?.showLegendBand ?? true,
                    ...patch,
                  },
                }))
              }
              onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
            />
          </div>
        )}
      </div>

      {/* Bottom Timeline Resize Bar */}
      <div
        onPointerDown={(e) => {
          const startY = e.clientY;
          const startH = timelineHeight;
          const move = (ev: PointerEvent) => {
            setTimelineHeight(clamp(startH + (startY - ev.clientY), 180, 440));
          };
          const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }}
        className="h-1.5 shrink-0 bg-[#eaf3f9] hover:bg-[#12618e]/45 cursor-ns-resize transition-colors border-t border-[#d9ebf4]"
        title="تغییر ارتفاع تایم‌لاین"
      />

      {/* Bottom Multi-Track Timeline */}
      <div style={{ height: timelineHeight }} className="shrink-0 overflow-hidden">
        <Timeline
          project={project}
          currentTime={currentTime}
          selectedClipId={selectedClipId}
          rippleMode={rippleMode}
          snapEnabled={snapEnabled}
          zoomPxPerSec={zoomPxPerSec}
          onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
          onSelectClip={(id) => {
            setSelectedClipId(id);
            const cl = project.clips.find((c) => c.id === id);
            if (cl?.audio) setRightTab('audio');
          }}
          onToggleRipple={() => setRippleMode((v) => !v)}
          onToggleSnap={() => setSnapEnabled((v) => !v)}
          onChangeZoom={setZoomPxPerSec}
          onSplitAtPlayhead={handleSplitAtPlayhead}
          onDeleteSelectedClip={handleDeleteSelectedClip}
          onDuplicateSelectedClip={handleDuplicateSelectedClip}
          onAddTrack={handleAddTrack}
          onDeleteTrack={(trackId) =>
            commitProject((prev) => ({
              ...prev,
              tracks: prev.tracks.filter((t) => t.id !== trackId),
              clips: prev.clips.filter((c) => c.trackId !== trackId),
              subtitles: prev.subtitles.filter(
                (c) => !prev.clips.some((clip) => clip.trackId === trackId && clip.id === c.sourceClipId)
              ),
            }))
          }
          onUpdateTrack={(trackId, patch) =>
            commitProject(
              (prev) => ({
                ...prev,
                tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
              }),
              false
            )
          }
          onAddTextClip={() => handleAddTextClip()}
          onAddMarker={() => {
            commitProject((prev) => ({
              ...prev,
              markers: [
                ...prev.markers,
                { id: makeId('mk'), time: currentTime, label: `نشانگر ${formatShortTime(currentTime)}`, color: '#875000' },
              ],
            }));
            showToast('نشانگر روی تایم‌لاین اضافه شد');
          }}
          onMoveClip={(clipId, newStart) =>
            commitProject((prev) => {
              const clip = prev.clips.find((c) => c.id === clipId);
              if (!clip || clip.locked) return prev;
              const next = { ...clip, startTime: newStart };
              return {
                ...prev,
                clips: prev.clips.map((c) => (c === clip ? next : c)),
                subtitles: remapLinkedCues(prev.subtitles, clip, [next]),
              };
            }, false)
          }
          onTrimClip={(clipId, newStart, newDuration, origin) =>
            commitProject((prev) => {
              const clip = prev.clips.find((c) => c.id === clipId);
              if (!clip || clip.locked) return prev;
              const base = origin?.clip || clip;
              const next = {
                ...clip,
                startTime: newStart,
                duration: newDuration,
                trimStart: Math.max(0, base.trimStart + (newStart - base.startTime) * (base.speed || 1)),
              };
              const captions = origin ? [...prev.subtitles.filter((c) => c.sourceClipId !== clipId), ...origin.cues] : prev.subtitles;
              return {
                ...prev,
                clips: prev.clips.map((c) => (c === clip ? next : c)),
                subtitles: remapLinkedCues(captions, base, [next]).sort((a, b) => a.startTime - b.startTime),
              };
            }, false)
          }
          onSelectSubtitleCue={() => setRightTab('subtitles')}
        />
      </div>

      {/* Sandboxed Weather Motion Modal */}
      {motionOpen && (
        <div className="fixed inset-0 z-50 bg-[#183b53]/65 flex flex-col p-4 gap-2" dir="rtl">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMotionOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#c2dfed] text-xs font-semibold text-[#183b53]"
            >
              بستن موشن هواشناسی
            </button>
            {motionFile && (
              <a
                className="px-3 py-1.5 rounded-lg bg-[#08764e] text-white text-xs font-semibold"
                href={motionFile.url}
                download={motionFile.name}
              >
                دانلود ویدئوی موشن
              </a>
            )}
            {readyMotion && (
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg bg-[#12618e] text-white text-xs font-semibold"
                onClick={() => {
                  handleAssignAssetToPanel(readyMotion);
                  setLeftTab('media');
                  setMotionOpen(false);
                }}
              >
                گذاشتن موشن در پنل انتخابی
              </button>
            )}
            {readyMotion && (
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg bg-[#e3f1f9] border border-[#78b3d6] text-[#12618e] text-xs font-semibold"
                onClick={() => {
                  void handleAddTimedMedia(readyMotion);
                  setMotionOpen(false);
                }}
              >
                گذاشتن موشن روی تایم‌لاین پنل
              </button>
            )}
          </div>
          <iframe
            ref={motionFrameRef}
            title="موشن هواشناسی"
            sandbox="allow-scripts"
            srcDoc={motionDoc}
            className="flex-1 w-full rounded-xl border border-[#c2dfed] bg-white"
          />
        </div>
      )}

      {/* Export & Version Manager Modal */}
      <ExportModal
        open={exportOpen}
        project={project}
        imageCache={imageCacheRef.current}
        snapshots={snapshots}
        onClose={() => setExportOpen(false)}
        onImportProjectJson={(imported) => {
          commitProject(() => imported);
          setSelectedPanelId(imported.panels[0]?.id || null);
          setExportOpen(false);
          showToast('پروژه وارد شد');
        }}
        onRestoreSnapshot={(snap) => {
          commitProject(() => snap.project);
          setSelectedPanelId(snap.project.panels[0]?.id || null);
          setExportOpen(false);
          showToast(`نسخه «${snap.label}» بازیابی شد`);
        }}
        onSaveSnapshot={(label) => {
          void saveSnapshotToDb(project, label).then((snap) => {
            setSnapshots((prev) => [snap, ...prev].slice(0, 20));
            showToast('نسخه جدید ثبت شد');
          });
        }}
      />

      {/* Quiet inline notification toast */}
      {toast && (
        <div className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-lg bg-[#183b53] border border-[#12618e] text-xs text-white font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
