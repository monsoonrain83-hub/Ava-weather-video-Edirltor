import weatherMotionHtml from './weather-motion.html?raw';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Save,
  Smartphone,
  Undo2,
} from 'lucide-react';
import { usePWAInstall } from './hooks/usePWAInstall';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { LeftDock, LeftTab } from './components/LeftDock';
import { RightInspector, RightTab } from './components/RightInspector';
import { Timeline } from './components/Timeline';
import {
  BulletinTemplate,
  createDefaultPanel,
  createDefaultProject,
  getLayoutRects,
} from './data/defaultProject';
import { FARS_CITIES, parseGeoJsonToFeatures } from './data/gisData';
import {
  AIActionPayload,
  AnimatableProp,
  ASPECT_PRESETS,
  AspectRatioKey,
  ClipItem,
  DEFAULT_AUDIO_EFFECTS,
  EasingType,
  GisLayerConfig,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  MapAssetKey,
  MediaAsset,
  StudioProject,
  SubtitleCue,
  SubtitleStyle,
  TrackType,
  ViewportPanel,
} from './types/studio';
import { computeAudioMeters, exportTimelineWavBlob, scheduleTimelineAudio } from './utils/audioEngine';
import { renderFrameToCanvas } from './utils/canvasRenderer';
import { clamp, makeId } from './utils/formatters';
import {
  loadAllProjectsFromDb,
  loadSnapshotsForProject,
  ProjectSnapshot,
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

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => {
    const base = createDefaultProject();
    return {...base, id: 'metstat-ava-workspace-v1', name: 'پروژهٔ جدید آوا استودیو', description: '', duration: 30,
      panels: base.panels.map(panel => ({...panel, title: '', mapKey: undefined})), layoutScenes: [],
      clips: [], subtitles: [], markers: [], mediaAssets: [], customGeoJson: [],
      gisLayers: base.gisLayers.map(layer => ({...layer, enabled: false}))};
  });
  const [historyPast, setHistoryPast] = useState<StudioProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioProject[]>([]);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>('panel-1');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>('layouts');
  const [rightTab, setRightTab] = useState<RightTab>('panel');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [timelineHeight, setTimelineHeight] = useState(268);

  const [rippleMode, setRippleMode] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [zoomPxPerSec, setZoomPxPerSec] = useState(11);
  const [exportOpen, setExportOpen] = useState(false);
  const [motionOpen, setMotionOpen] = useState(false);
  const [motionFile, setMotionFile] = useState<{ name: string; url: string } | null>(null);
  const motionDoc = useMemo(() => weatherMotionHtml.replace('__AVA_PARENT_ORIGIN__', window.location.origin), []);
  useEffect(() => () => { if (motionFile) URL.revokeObjectURL(motionFile.url); }, [motionFile]);
  const motionFrameRef = useRef<HTMLIFrameElement>(null);
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [cacheVersion, setCacheVersion] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Helper to commit reversible project changes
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

  // Load saved project & snapshots from IndexedDB on mount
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

  // Preload meteorological map & uploaded image assets into imageCache
  useEffect(() => {
    const urls = new Set<string>();
    (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).forEach((k) => urls.add(MAP_ASSET_PATHS[k].url));
    project.panels.forEach((p) => {
      if (p.srcUrl) urls.add(p.srcUrl);
    });
    project.mediaAssets.forEach((a) => {
      if (a.url && (a.kind === 'image' || a.kind === 'gif' || a.kind === 'map')) {
        urls.add(a.url);
      }
    });

    urls.forEach((url) => {
      if (imageCacheRef.current.has(url)) return;
      if (project.mediaAssets.some((a) => a.url === url && a.kind === 'video')) {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        v.onloadeddata = () => {
          // Expose the image-like fields the renderer reads
          Object.defineProperties(v, {
            naturalWidth: { get: () => v.videoWidth },
            naturalHeight: { get: () => v.videoHeight },
            complete: { get: () => v.readyState >= 2 },
          });
          imageCacheRef.current.set(url, v as unknown as HTMLImageElement);
          setCacheVersion((n) => n + 1);
        };
        v.onseeked = () => setCacheVersion((n) => n + 1);
        v.src = url;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(url, img);
        setCacheVersion((v) => v + 1);
      };
      img.src = url;
    });
  }, [project.panels, project.mediaAssets]);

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

  // Real audio playback during preview (restarts on play, rate or clip change)
  const timeRef = useRef(currentTime);
  timeRef.current = currentTime;
  useEffect(() => {
    if (!isPlaying) return;
    const ctx = new AudioContext();
    void scheduleTimelineAudio(ctx, ctx.destination, project.clips, project.tracks,
      timeRef.current, project.duration, project.audioMasterDb, playbackRate);
    return () => void ctx.close();
  }, [isPlaying, playbackRate, project.clips, project.tracks, project.audioMasterDb, project.duration]);

  // Autosave to IndexedDB debounced
  useEffect(() => {
    const t = setTimeout(() => {
      void saveProjectToDb(project);
    }, 1500);
    return () => clearTimeout(t);
  }, [project]);

  // Live audio meters
  const audioMeters = useMemo(
    () => computeAudioMeters(project.clips, project.tracks, currentTime, project.audioMasterDb, isPlaying),
    [project.clips, project.tracks, currentTime, project.audioMasterDb, isPlaying]
  );

  // Panel handlers
  const handleUpdatePanel = useCallback(
    (id: string, patch: Partial<ViewportPanel>) => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }), false);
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
          panels: prev.panels.map((p) => {
            if (p.id === panelId || (groupId && p.linkedGroupId === groupId)) {
              return { ...p, panX, panY, zoom };
            }
            return p;
          }),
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
      nextPanel.borderColor = ['#38bdf8', '#f59e0b', '#10b981', '#ef4444', '#a855f7'][idx % 5];
      const panels = [...prev.panels, nextPanel];
      // Make it visible in the active scene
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
    (preset: LayoutPresetKey, createScene = false) => {
      commitProject((prev) => {
        const needCount =
          preset === 'five_grid' ? 5 : preset === 'quad' ? 4 : preset === 'triple' || preset === 'asymmetric' ? 3 : preset === 'single' ? 1 : 2;
        const panels = [...prev.panels];
        const mapKeys: MapAssetKey[] = ['synoptic_500', 'ecmwf', 'gfs', 'satellite', 'radar'];
        while (panels.length < needCount) {
          const i = panels.length;
          const mk = mapKeys[i % mapKeys.length];
          panels.push(
            createDefaultPanel(`panel-${i + 1}`, `پنل ${i + 1} · ${MAP_ASSET_PATHS[mk].label}`, mk, i + 1, {
              x: 0,
              y: 0,
              width: 0.5,
              height: 0.5,
            })
          );
        }
        const rects = getLayoutRects(preset, panels.map((p) => p.id));

        if (createScene) {
          const end = Math.min(prev.duration, currentTime + 20);
          return {
            ...prev,
            panels,
            layoutScenes: [
              ...prev.layoutScenes,
              {
                id: makeId('scene'),
                name: `صحنه انیمیشنی (${preset})`,
                startTime: currentTime,
                endTime: end,
                preset,
                transitionType: 'slide' as const,
                transitionDuration: 1.0,
                panelRects: rects,
              },
            ].sort((a, b) => a.startTime - b.startTime),
          };
        }

        const activeIdx = prev.layoutScenes.findIndex((s) => currentTime >= s.startTime && currentTime < s.endTime);
        const layoutScenes =
          activeIdx >= 0
            ? prev.layoutScenes.map((s, idx) =>
                idx === activeIdx ? { ...s, preset, panelRects: rects } : s
              )
            : prev.layoutScenes;
        return { ...prev, panels, layoutScenes };
      });
      showToast(createScene ? 'صحنه انیمیشنی جدید درج شد' : 'چیدمان پنل‌ها به‌روزرسانی شد');
    },
    [commitProject, currentTime, showToast]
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
              [prop]: [...existing, { id: makeId('kf'), time: currentTime, value, easing }].sort(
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
        prev.clips.find((c) => c.id === selectedClipId && currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3) ||
        prev.clips.find((c) => currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3);
      if (!target) {
        showToast('کلیپی در موقعیت فعلی برای برش یافت نشد');
        return prev;
      }
      const leftDur = currentTime - target.startTime;
      const rightDur = target.duration - leftDur;
      const leftClip: ClipItem = { ...target, duration: leftDur };
      const rightClip: ClipItem = {
        ...JSON.parse(JSON.stringify(target)),
        id: makeId('clip'),
        name: `${target.name} (۲)`,
        startTime: currentTime,
        duration: rightDur,
        trimStart: target.trimStart + leftDur,
      };
      setSelectedClipId(rightClip.id);
      showToast('کلیپ در موقعیت Playhead برش خورد');
      return {
        ...prev,
        clips: prev.clips.flatMap((c) => (c.id === target.id ? [leftClip, rightClip] : [c])),
      };
    });
  }, [commitProject, currentTime, selectedClipId, showToast]);

  const handleDeleteSelectedClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const target = prev.clips.find((c) => c.id === selectedClipId);
      if (!target) return prev;
      const remaining = prev.clips.filter((c) => c.id !== selectedClipId);
      if (!rippleMode) {
        showToast('کلیپ حذف شد (فضای خالی حفظ شد)');
        return { ...prev, clips: remaining };
      }
      const shiftedClips = remaining.map((c) =>
        c.trackId === target.trackId && c.startTime >= target.startTime + target.duration
          ? { ...c, startTime: Math.max(0, c.startTime - target.duration) }
          : c
      );
      const isVoiceTrack = prev.tracks.find((t) => t.id === target.trackId)?.type === 'voiceover';
      const nextSubs = isVoiceTrack
        ? rippleShiftSubtitles(prev.subtitles, target.startTime, target.duration)
        : prev.subtitles;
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
        startTime: Math.min(prev.duration - src.duration, src.startTime + src.duration + 0.5),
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
            color: '#38bdf8',
            order: prev.tracks.length,
          },
        ],
      }));
      showToast(`ترک جدید (${type}) اضافه شد`);
    },
    [commitProject, showToast]
  );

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
        const kind: MediaAsset['kind'] = lower.endsWith('.gif')
          ? 'gif'
          : file.type.startsWith('image/')
            ? 'image'
            : file.type.startsWith('audio/')
              ? 'audio'
              : file.type.startsWith('video/')
                ? 'video'
                : 'image';

        const asset: MediaAsset = {
          id: makeId('asset'),
          name: file.name,
          kind,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          url,
          folder: kind === 'audio' ? 'فایل‌های صوتی' : 'واردشده از دستگاه',
          hashKey,
          createdAt: Date.now(),
        };

        commitProject((prev) => {
          if (prev.mediaAssets.some((a) => a.hashKey === hashKey)) {
            showToast(`فایل تکراری شناسایی شد: ${file.name}`);
            return prev;
          }
          return { ...prev, mediaAssets: [asset, ...prev.mediaAssets] };
        });

        if (kind === 'audio') {
          const audioSeconds = await new Promise<number>((resolve) => {
            const a = new Audio(url);
            a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : 20);
            a.onerror = () => resolve(20);
          });
          commitProject((prev) => {
            const audioTrack = prev.tracks.find((t) => t.type === 'voiceover' || t.type === 'audio') || prev.tracks[0];
            return {
              ...prev,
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
                  color: '#16a34a',
                  locked: false,
                  opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
                  reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                  chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                  transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
                  effect: 'none', effectIntensity: 0,
                  audio: { ...DEFAULT_AUDIO_EFFECTS },
                  waveformSeed: Math.floor(Math.random() * 500),
                  keyframes: {},
                },
              ],
            };
          });
        }
        showToast(`فایل «${file.name}» به کتابخانه اضافه شد`);
      }
    },
    [commitProject, currentTime, showToast]
  );

  // The weather motion studio hands its finished clip to the media library
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const file = e.data?.avaMotion;
      if (e.origin !== 'null' || e.source !== motionFrameRef.current?.contentWindow || !(file instanceof File) ||
          !file.size || file.size > 60_000_000 || !/^ava_weather_\d+\.(mp4|webm)$/.test(file.name) ||
          !['video/mp4', 'video/webm'].includes(file.type)) return;
      setMotionFile({ name: file.name, url: URL.createObjectURL(file) });
      setLeftTab('media');
      void handleImportFiles([file] as unknown as Parameters<typeof handleImportFiles>[0]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleImportFiles]);

  const handleAssignAssetToPanel = useCallback(
    (asset: MediaAsset) => {
      const targetId = selectedPanelId || project.panels[0]?.id;
      if (!targetId) return;
      if (asset.kind === 'map') {
        const mk = (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).find(
          (k) => MAP_ASSET_PATHS[k].url === asset.url
        );
        if (mk) {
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
          showToast(`نقشه «${meta.label}» روی پنل اعمال شد`);
        }
      } else if (asset.kind === 'image' || asset.kind === 'gif') {
        handleUpdatePanel(targetId, {
          contentType: asset.kind,
          srcUrl: asset.url,
          labelTitle: asset.name,
          showColorbar: false,
        });
        showToast(`تصویر «${asset.name}» داخل پنل قرار گرفت`);
      }
    },
    [handleUpdatePanel, project.panels, selectedPanelId, showToast]
  );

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

  // Execute structured editable AI action on timeline/panels/GIS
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
            panels: prev.panels.map((p, i) =>
              i < 2 ? { ...p, linkedGroupId: action.enabled ? 'group-A' : null } : p
            ),
          }));
          break;
        case 'enable_gis_layer':
          if (action.layerKey) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) =>
                l.key === action.layerKey
                  ? { ...l, enabled: true, animated: action.animated ?? l.animated, startTime: currentTime }
                  : l
              ),
            }));
          }
          break;
        case 'highlight_city':
          if (action.cityName && FARS_CITIES.some((c) => c.name === action.cityName)) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) =>
                l.key === 'cities_fars' ? { ...l, enabled: true, highlightCity: action.cityName } : l
              ),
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
                    audio: {
                      ...c.audio,
                      duckingEnabled: true,
                      duckingAmountDb: clamp(action.duckDb ?? -12, -24, -2),
                    },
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
              words: buildWordsForCue(action.text, start, start + dur),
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
              {
                id: makeId('mk'),
                time: action.timeSec ?? currentTime,
                label: action.label,
                color: '#f59e0b',
              },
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

  // Desktop Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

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
        showToast('پروژه به‌صورت محلی ذخیره شد');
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
    showToast('پروژه و نسخه پشتیبان در IndexedDB ذخیره شد');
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
    <div className="h-screen w-screen flex flex-col bg-[#0B0D12] text-[#E6E9EF] overflow-hidden">
      {/* Compact Desktop Studio Top Bar */}
      <header className="h-11 shrink-0 px-4 border-b border-[#1E2432] bg-[#0B0D12] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            آوا استودیو
          </span>
          <span className="text-[#252D3F]">/</span>
          <input
            value={project.name}
            onChange={(e) => commitProject((p) => ({ ...p, name: e.target.value }), false)}
            className="bg-transparent hover:bg-[#141925] focus:bg-[#141925] border border-transparent focus:border-[#2A354E] rounded px-2 py-0.5 text-xs text-[#CBD5E1] outline-none w-72 truncate"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="واگردانی (Ctrl+Z)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="ازنو (Ctrl+Shift+Z)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="h-4 w-px bg-[#1E2432] mx-1" />
          <button
            onClick={() => setLeftOpen((v) => !v)}
            title="نمایش / بستن پنل ابزارها"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29]"
          >
            {leftOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setRightOpen((v) => !v)}
            title="نمایش / بستن تنظیمات"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29]"
          >
            {rightOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
          {!isInstalled && isInstallable && (
            <button
              onClick={() => void install()}
              title="نصب آوا استودیو به‌صورت اپلیکیشن مستقل روی دستگاه"
              className="px-2.5 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>نصب اپ</span>
            </button>
          )}

          <button
            onClick={() => { setIsPlaying(false); setMotionOpen(true); }}
            className="px-2.5 py-1.5 rounded bg-[#161C29] hover:bg-[#1F293B] border border-[#252D3F] text-xs whitespace-nowrap"
          >
            موشن هواشناسی
          </button>
          <button
            onClick={() => void handleSaveManual()}
            title="ذخیره پروژه و ثبت نسخه (Ctrl+S)"
            className="px-2.5 py-1.5 rounded bg-[#161C29] hover:bg-[#1F293B] border border-[#252D3F] text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>ذخیره</span>
          </button>
          <button
            onClick={() => setExportOpen(true)}
            className="px-3.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {leftOpen && (
          <div className="w-[292px] shrink-0 h-full overflow-hidden">
            <LeftDock
              project={project}
              currentTime={currentTime}
              selectedPanelId={selectedPanelId}
              activeTab={leftTab}
              onChangeTab={setLeftTab}
              onSelectPanel={setSelectedPanelId}
              onAddPanel={handleAddPanel}
              onDuplicatePanel={handleDuplicatePanel}
              onDeletePanel={handleDeletePanel}
              onUpdatePanel={handleUpdatePanel}
              onApplyLayoutPreset={handleApplyLayoutPreset}
              onToggleGisLayer={(id: string, patch: Partial<GisLayerConfig>) =>
                commitProject((prev) => ({
                  ...prev,
                  gisLayers: prev.gisLayers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                }))
              }
              onImportFiles={(fl) => void handleImportFiles(fl)}
              onAssignAssetToPanel={handleAssignAssetToPanel}
              onApplyTemplate={handleApplyTemplate}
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
          <div className="w-[300px] shrink-0 h-full overflow-hidden">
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
                commitProject((prev) => ({
                  ...prev,
                  clips: prev.clips.map((c) =>
                    c.id === clipId && c.audio ? { ...c, audio: { ...c.audio, ...patch } } : c
                  ),
                }), false)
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
              onVoiceoverRecorded={(blob, duration) => {
                const url = URL.createObjectURL(blob);
                commitProject((prev) => {
                  const voTrack = prev.tracks.find((t) => t.type === 'voiceover') || prev.tracks[0];
                  return {
                    ...prev,
                    clips: [
                      ...prev.clips,
                      {
                        id: makeId('vo'),
                        trackId: voTrack.id,
                        name: `گویندگی ضبط‌شده (${Math.round(duration)}s)`,
                        startTime: currentTime,
                        duration,
                        trimStart: 0,
                        srcUrl: url,
                        color: '#22c55e',
                        locked: false,
                        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
                        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
                        effect: 'none', effectIntensity: 0,
                        audio: { ...DEFAULT_AUDIO_EFFECTS },
                        waveformSeed: Math.floor(Math.random() * 900),
                        keyframes: {},
                      },
                    ],
                  };
                });
                showToast(`گویندگی جدید (${Math.round(duration)} ثانیه) روی تایم‌لاین قرار گرفت`);
              }}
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
              onExportSubtitle={(fmt) => {
                if (fmt === 'srt') triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt');
                else if (fmt === 'vtt') triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt');
                else triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass');
              }}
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
        className="h-1 shrink-0 bg-[#141925] hover:bg-sky-500/60 cursor-ns-resize transition-colors"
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
          onSelectClip={setSelectedClipId}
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
            }))
          }
          onUpdateTrack={(trackId, patch) =>
            commitProject((prev) => ({
              ...prev,
              tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
            }), false)
          }
          onAddTextClip={() => {
            commitProject((prev) => {
              const textTrack = prev.tracks.find((t) => t.type === 'text') || prev.tracks[0];
              const clip: ClipItem = {
                id: makeId('txt'),
                trackId: textTrack.id,
                name: 'تیتر جدید',
                startTime: currentTime,
                duration: 8,
                trimStart: 0,
                color: '#f59e0b',
                locked: false,
                opacity: 1, scale: 1, positionX: 0.5, positionY: 0.14, rotation: 0, flipX: false, flipY: false,
                reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.5,
                effect: 'none', effectIntensity: 0,
                textContent: 'هشدار هواشناسی · افزایش ابر و بارش',
                fontSize: 38, fontWeight: 700, textColor: '#f8fafc', textBg: 'rgba(11,13,18,0.86)', textStroke: '#38bdf8',
                textAnimation: 'fade-up',
                keyframes: {},
              };
              setSelectedClipId(clip.id);
              return { ...prev, clips: [...prev.clips, clip] };
            });
          }}
          onAddMarker={() => {
            commitProject((prev) => ({
              ...prev,
              markers: [
                ...prev.markers,
                { id: makeId('mk'), time: currentTime, label: `نشانگر ${Math.round(currentTime)}s`, color: '#f59e0b' },
              ],
            }));
            showToast('نشانگر روی تایم‌لاین اضافه شد');
          }}
          onMoveClip={(clipId, newStart) =>
            commitProject((prev) => ({
              ...prev,
              clips: prev.clips.map((c) => (c.id === clipId ? { ...c, startTime: newStart } : c)),
            }), false)
          }
          onTrimClip={(clipId, newStart, newDuration) =>
            commitProject((prev) => ({
              ...prev,
              clips: prev.clips.map((c) =>
                c.id === clipId ? { ...c, startTime: newStart, duration: newDuration } : c
              ),
            }), false)
          }
        />
      </div>

      {/* Export & Version Manager Modal */}
      {motionOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col p-4 gap-2">
          <button onClick={() => setMotionOpen(false)} className="self-start px-3 py-1.5 rounded bg-[#161C29] border border-[#252D3F] text-xs">
            بستن موشن هواشناسی
          </button>
          {motionFile && <a className="self-start text-emerald-300 text-sm px-3 py-1.5" href={motionFile.url} download={motionFile.name}>دانلود ویدئوی موشن</a>}
          <iframe ref={motionFrameRef} title="موشن هواشناسی" sandbox="allow-scripts" srcDoc={motionDoc} className="flex-1 w-full rounded border-0" />
        </div>
      )}

      <ExportModal
        open={exportOpen}
        project={project}
        imageCache={imageCacheRef.current}
        snapshots={snapshots}
        onClose={() => setExportOpen(false)}
        onImportProjectJson={(imported) => {
          commitProject(() => imported);
          setExportOpen(false);
          showToast('پروژه وارد شد');
        }}
        onRestoreSnapshot={(snap) => {
          commitProject(() => snap.project);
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
        <div className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded bg-[#141925] border border-sky-500/40 text-xs text-sky-200 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
