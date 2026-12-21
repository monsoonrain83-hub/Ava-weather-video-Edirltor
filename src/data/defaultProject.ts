import {
  DEFAULT_ADJUSTMENTS,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  PanelTransform,
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { buildWordsForCue } from '../utils/subtitles';

export function getLayoutRects(
  preset: LayoutPresetKey,
  panelIds: string[]
): Record<string, PanelTransform & { visible: boolean }> {
  const result: Record<string, PanelTransform & { visible: boolean }> = {};
  const pad = 0.024;
  const gap = 0.018;

  panelIds.forEach((id) => {
    result[id] = { x: 0, y: 0, width: 1, height: 1, visible: false };
  });

  const set = (idx: number, x: number, y: number, w: number, h: number) => {
    const id = panelIds[idx];
    if (id) result[id] = { x, y, width: w, height: h, visible: true };
  };

  switch (preset) {
    case 'single':
      set(0, 0, 0, 1, 1);
      break;
    case 'split_h':
      set(0, pad, pad, 1 - pad * 2, (1 - pad * 2 - gap) / 2);
      set(1, pad, pad + (1 - pad * 2 - gap) / 2 + gap, 1 - pad * 2, (1 - pad * 2 - gap) / 2);
      break;
    case 'split_v':
      set(0, pad, pad, (1 - pad * 2 - gap) / 2, 1 - pad * 2);
      set(1, pad + (1 - pad * 2 - gap) / 2 + gap, pad, (1 - pad * 2 - gap) / 2, 1 - pad * 2);
      break;
    case 'triple':
      set(0, pad, pad, 1 - pad * 2, 0.44);
      set(1, pad, pad + 0.44 + gap, (1 - pad * 2 - gap) / 2, 1 - pad * 2 - 0.44 - gap);
      set(2, pad + (1 - pad * 2 - gap) / 2 + gap, pad + 0.44 + gap, (1 - pad * 2 - gap) / 2, 1 - pad * 2 - 0.44 - gap);
      break;
    case 'quad': {
      const cw = (1 - pad * 2 - gap) / 2;
      const ch = (1 - pad * 2 - gap) / 2;
      set(0, pad, pad, cw, ch);
      set(1, pad + cw + gap, pad, cw, ch);
      set(2, pad, pad + ch + gap, cw, ch);
      set(3, pad + cw + gap, pad + ch + gap, cw, ch);
      break;
    }
    case 'pip':
      set(0, 0, 0, 1, 1);
      set(1, 0.56, 0.08, 0.39, 0.28);
      break;
    case 'asymmetric':
      set(0, pad, pad, 0.62, 0.58);
      set(1, pad + 0.62 + gap, pad, 1 - pad * 2 - 0.62 - gap, 0.58);
      set(2, pad, pad + 0.58 + gap, 1 - pad * 2, 1 - pad * 2 - 0.58 - gap);
      break;
    case 'five_grid': {
      const cw = (1 - pad * 2 - gap) / 2;
      set(0, pad, pad, 1 - pad * 2, 0.31);
      set(1, pad, pad + 0.31 + gap, cw, 0.29);
      set(2, pad + cw + gap, pad + 0.31 + gap, cw, 0.29);
      set(3, pad, pad + 0.6 + gap * 2, cw, 0.32);
      set(4, pad + cw + gap, pad + 0.6 + gap * 2, cw, 0.32);
      break;
    }
  }

  return result;
}

export function createDefaultPanel(
  id: string,
  name: string,
  mapKey: ViewportPanel['mapKey'],
  zIndex: number,
  rect: PanelTransform
): ViewportPanel {
  const meta = mapKey ? MAP_ASSET_PATHS[mapKey] : MAP_ASSET_PATHS.synoptic_500;
  return {
    id,
    name,
    visible: true,
    lockedPosition: false,
    lockedSize: false,
    zIndex,
    rect,
    zoom: 1,
    panX: 0,
    panY: 0,
    rotation: 0,
    cropTop: 0,
    cropRight: 0,
    cropBottom: 0,
    cropLeft: 0,
    opacity: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#38bdf8',
    shadowBlur: 18,
    backgroundColor: '#0e131d',
    contentType: 'map',
    mapKey,
    srcUrl: meta.url,
    labelTitle: meta.label,
    modelName: meta.model,
    runTime: meta.runTime,
    validTime: meta.validTime,
    showColorbar: true,
    colorbarPreset: meta.colorbar,
    colorbarUnit: meta.unit,
    linkedGroupId: null,
    scientificGuard: true,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    effect: 'none',
    effectIntensity: 35,
    keyframes: {},
    showGisOverlay: true,
  };
}

export function createEmptyProject(): StudioProject {
  const panels: ViewportPanel[] = [
    createDefaultPanel('panel-1', 'پنل ۱ · نقشه اصلی', 'synoptic_500', 1, {
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    }),
    {
      ...createDefaultPanel('panel-2', 'پنل ۲ · مقایسه', 'gfs', 2, {
        x: 0.024,
        y: 0.51,
        width: 0.952,
        height: 0.466,
      }),
      borderColor: '#f59e0b',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-3', 'پنل ۳ · ماهواره', 'satellite', 3, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#10b981',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-4', 'پنل ۴ · رادار', 'radar', 4, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#ef4444',
      visible: false,
    },
  ];

  return {
    id: `proj-ava-${Date.now().toString(36)}`,
    name: 'پروژه جدید آوا استودیو',
    description: 'محیط تدوین محلی ویدئو و موشن‌گرافیک هواشناسی (پردازش ۱۰۰٪ در مرورگر)',
    templateCategory: 'هواشناسی',
    updatedAt: Date.now(),
    duration: 60,
    canvas: {
      aspectRatio: '9:16',
      width: 1080,
      height: 1920,
      fps: 30,
      backgroundColor: '#070a10',
      showGrid: false,
      showGuides: false,
      showRulers: true,
      showSafeArea: true,
      snapToGrid: true,
      snapToObject: true,
      previewQuality: 'full',
      beforeAfterCompare: false,
      soloPanelId: null,
    },
    panels,
    layoutScenes: [],
    tracks: [
      { id: 'tr-panel', name: 'ترکیب‌بندی پنل‌ها', type: 'panel', height: 40, muted: false, solo: false, hidden: false, locked: false, color: '#12618e', order: 0 },
      { id: 'tr-gis', name: 'موشن‌گرافیک و GIS', type: 'motion', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#08764e', order: 1 },
      { id: 'tr-text', name: 'تیتر و Lower Third', type: 'text', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#875000', order: 2 },
      { id: 'tr-sub', name: 'زیرنویس فارسی', type: 'subtitle', height: 36, muted: false, solo: false, hidden: false, locked: false, color: '#0e697b', order: 3 },
      { id: 'tr-vo', name: 'گویندگی اصلی', type: 'voiceover', height: 44, muted: false, solo: false, hidden: false, locked: false, color: '#08764e', order: 4 },
      { id: 'tr-music', name: 'موسیقی پس‌زمینه', type: 'music', height: 40, muted: false, solo: false, hidden: false, locked: false, color: '#50677b', order: 5 },
    ],
    clips: [],
    gisLayers: [
      { id: 'gl-iran', key: 'iran_border', label: 'مرز ایران', enabled: false, animated: false, startTime: 0, duration: 6, color: '#94a3b8', lineWidth: 2, opacity: 0.75 },
      { id: 'gl-fars', key: 'fars_border', label: 'مرز استان فارس (ترسیم تدریجی)', enabled: true, animated: true, startTime: 2, duration: 6, color: '#38bdf8', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-cities', key: 'cities_fars', label: 'شهرها و ایستگاه‌های فارس', enabled: true, animated: false, startTime: 0, duration: 4, color: '#f8fafc', lineWidth: 2, opacity: 1, highlightCity: 'شیراز' },
      { id: 'gl-storm', key: 'storm_track', label: 'مسیر حرکت سامانه', enabled: false, animated: true, startTime: 4, duration: 10, color: '#f59e0b', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-hl', key: 'h_l_centers', label: 'مراکز پرفشار و کم‌فشار (H / L)', enabled: false, animated: false, startTime: 0, duration: 5, color: '#e2e8f0', lineWidth: 2, opacity: 0.9 },
      { id: 'gl-snow', key: 'snow_zone', label: 'محدوده بارش برف', enabled: false, animated: true, startTime: 2, duration: 6, color: '#a5f3fc', lineWidth: 2, opacity: 0.45 },
      { id: 'gl-warn-y', key: 'warning_yellow', label: 'پهنه هشدار زرد', enabled: false, animated: false, startTime: 0, duration: 4, color: '#facc15', lineWidth: 2, opacity: 0.35 },
      { id: 'gl-warn-o', key: 'warning_orange', label: 'پهنه هشدار نارنجی', enabled: false, animated: true, startTime: 10, duration: 8, color: '#f97316', lineWidth: 2.5, opacity: 0.38 },
      { id: 'gl-warn-r', key: 'warning_red', label: 'پهنه هشدار قرمز', enabled: false, animated: false, startTime: 0, duration: 4, color: '#ef4444', lineWidth: 3, opacity: 0.4 },
      { id: 'gl-cold', key: 'cold_advection', label: 'جریان ریزش هوای سرد', enabled: false, animated: true, startTime: 0, duration: 8, color: '#60a5fa', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-moist', key: 'moisture_transport', label: 'کریدور انتقال رطوبت', enabled: false, animated: true, startTime: 10, duration: 8, color: '#22d3ee', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-jet', key: 'jet_stream', label: 'مسیر جت‌استریم', enabled: false, animated: true, startTime: 0, duration: 8, color: '#e879f9', lineWidth: 3, opacity: 0.8 },
    ],
    customGeoJson: [],
    subtitles: [],
    subtitleStyle: {
      fontFamily: 'Vazirmatn',
      fontSize: 40,
      fontWeight: 600,
      color: '#f8fafc',
      highlightColor: '#38bdf8',
      strokeColor: '#020617',
      strokeWidth: 4,
      backgroundColor: '#0b0d12',
      backgroundOpacity: 0.78,
      shadowBlur: 10,
      positionY: 0.84,
      lineHeight: 1.45,
      letterSpacing: 0,
      karaokeMode: true,
      showBilingual: false,
      safeAreaMargin: 56,
      animation: 'fade',
      persianDigits: true,
    },
    markers: [],
    skillEvents: [],
    mediaAssets: (Object.keys(MAP_ASSET_PATHS) as Array<keyof typeof MAP_ASSET_PATHS>).map((key, idx) => {
      const m = MAP_ASSET_PATHS[key];
      return {
        id: `asset-map-${key}`,
        name: m.label,
        kind: 'map',
        mimeType: 'image/jpeg',
        sizeBytes: 420000 + idx * 35000,
        width: 1920,
        height: 1080,
        url: m.url,
        folder: 'نقشه‌های نمونه نمایشی',
        sourceMeta: `${m.source} · دادهٔ واقعی نیست`,
        validTime: m.validTime,
        hashKey: `map-${key}`,
        createdAt: Date.now() - idx * 10000,
        proxyReady: true,
      };
    }),
    globalAdjustments: { ...DEFAULT_ADJUSTMENTS },
    globalEffect: 'none',
    globalEffectIntensity: 25,
    audioMasterDb: 0,
    notes: 'پروژه جدید. فایل‌های صوتی، ویدئویی، GIF و نقشهٔ واقعی خودتان را از ستون «رسانه» وارد کنید.',
  };
}

export function createDefaultProject(): StudioProject {
  const base = createEmptyProject();
  const panelIds = base.panels.map((p) => p.id);

  const subData: Array<[number, number, string, string]> = [
    [0.5, 9, 'نمونهٔ آموزشی: نمای اول تمام‌صفحه روی نقشهٔ نمایشی ۵۰۰ هکتوپاسکال', 'Sample demo: single fullscreen map view'],
    [9.5, 22, 'مقایسهٔ دو پنلی با قابلیت نمایش همگام (Linked View)', 'Two-panel comparison with Linked View'],
    [22.5, 42, 'نمای سه‌پنلی و چهارپنلی با زوم مستقل هر پنل بدون تداخل', 'Multi-panel layout with independent camera zoom'],
    [42.5, 60, 'برای شروع پروژه واقعی، فایل‌های صوتی، ویدئویی، GIF یا نقشه را وارد کنید', 'Import your own media to build a real bulletin'],
  ];

  const subtitles = subData.map(([startTime, endTime, text, translation], i) => ({
    id: `sub-${i + 1}`,
    startTime,
    endTime,
    text,
    translation,
    speaker: 'نمونه',
    panelId: null,
    alignmentSource: 'manual' as const,
    timingEstimated: true,
    words: buildWordsForCue(text, startTime, endTime, true),
  }));

  return {
    ...base,
    id: 'proj-ava-sample-demo',
    name: 'نمونهٔ آموزشی آوا استودیو (۱ دقیقه)',
    description: 'پروژه نمایشی برای بررسی چیدمان‌های ۱، ۲، ۳ و ۴ پنلی با زوم ایزوله و خروجی ۱۰۸۰×۱۹۲۰',
    duration: 60,
    layoutScenes: [
      {
        id: 'scene-1',
        name: '۱ پنل تمام‌صفحه (نمونه)',
        startTime: 0,
        endTime: 10,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 0.8,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'synoptic_500' },
        panelLabels: { 'panel-1': 'نمای تکی · نمونه نمایشی' },
      },
      {
        id: 'scene-2',
        name: '۲ پنل مقایسه‌ای (نمونه)',
        startTime: 10,
        endTime: 24,
        preset: 'split_h',
        transitionType: 'slide',
        transitionDuration: 0.9,
        panelRects: getLayoutRects('split_h', panelIds),
        panelMapKeys: { 'panel-1': 'ecmwf', 'panel-2': 'gfs' },
        panelLabels: { 'panel-1': 'پنل ۱ · نمونه', 'panel-2': 'پنل ۲ · نمونه' },
      },
      {
        id: 'scene-3',
        name: '۴ پنل مستقل (نمونه)',
        startTime: 24,
        endTime: 46,
        preset: 'quad',
        transitionType: 'zoom',
        transitionDuration: 0.9,
        panelRects: getLayoutRects('quad', panelIds),
        panelMapKeys: { 'panel-1': 'ecmwf', 'panel-2': 'gfs', 'panel-3': 'satellite', 'panel-4': 'radar' },
        panelLabels: {
          'panel-1': 'پنل ۱ · زوم مستقل',
          'panel-2': 'پنل ۲ · ثابت',
          'panel-3': 'پنل ۳ · ثابت',
          'panel-4': 'پنل ۴ · ثابت',
        },
      },
      {
        id: 'scene-4',
        name: 'بازگشت به ۱ پنل',
        startTime: 46,
        endTime: 60,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 0.8,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'radar' },
        panelLabels: { 'panel-1': 'جمع‌بندی نمایشی' },
      },
    ],
    clips: [
      {
        id: 'cl-scene-1',
        trackId: 'tr-panel',
        name: '۱ پنل: شروع',
        startTime: 0,
        duration: 10,
        trimStart: 0,
        color: '#12618e',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'dissolve', transitionDuration: 0.8,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-2',
        trackId: 'tr-panel',
        name: '۲ پنل: مقایسه',
        startTime: 10,
        duration: 14,
        trimStart: 0,
        color: '#0e697b',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'slide', transitionOut: 'dissolve', transitionDuration: 0.9,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-3',
        trackId: 'tr-panel',
        name: '۴ پنل: مستقل',
        startTime: 24,
        duration: 22,
        trimStart: 0,
        color: '#653bab',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'zoom', transitionOut: 'dissolve', transitionDuration: 0.9,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-4',
        trackId: 'tr-panel',
        name: '۱ پنل: پایان',
        startTime: 46,
        duration: 14,
        trimStart: 0,
        color: '#08764e',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'fade', transitionDuration: 0.8,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
    ],
    subtitles,
    markers: [
      { id: 'mk-1', time: 0, label: 'شروع نمونه', color: '#12618e', isChapter: true },
      { id: 'mk-2', time: 10, label: '۲ پنل مقایسه‌ای', color: '#875000', isChapter: true },
      { id: 'mk-3', time: 24, label: '۴ پنل مستقل', color: '#653bab', isChapter: true },
      { id: 'mk-4', time: 46, label: 'جمع‌بندی', color: '#08764e', isChapter: true },
    ],
    notes: 'پروژهٔ آموزشی با نقشه‌های نمونهٔ نمایشی. داده‌های جوی واقعی نیستند.',
  };
}

export interface BulletinTemplate {
  id: string;
  title: string;
  category: string;
  aspect: StudioProject['canvas']['aspectRatio'];
  preset: LayoutPresetKey;
  description: string;
  maps: Array<ViewportPanel['mapKey']>;
}

export const BULLETIN_TEMPLATES: BulletinTemplate[] = [
  {
    id: 'tpl-daily',
    title: 'بولتن روزانه هواشناسی',
    category: 'هواشناسی',
    aspect: '9:16',
    preset: 'single',
    description: '۱ پنل تمام‌صفحه ۵۰۰ هکتوپاسکال با تیتر و زیرنویس فارسی',
    maps: ['synoptic_500'],
  },
  {
    id: 'tpl-dual-model',
    title: 'مقایسه دو مدل (ECMWF و GFS)',
    category: 'تحلیل مدل‌ها',
    aspect: '9:16',
    preset: 'split_h',
    description: 'دو پنل افقی با نمایش همگام (Linked View) و کالربار مستقل',
    maps: ['ecmwf', 'gfs'],
  },
  {
    id: 'tpl-triple-sat',
    title: 'گزارش سه‌گانه بارش، ماهواره و رادار',
    category: 'ماهواره و رادار',
    aspect: '9:16',
    preset: 'triple',
    description: '۳ پنل هم‌زمان برای پوشش کامل وضعیت بارش و همرفت',
    maps: ['ecmwf', 'satellite', 'radar'],
  },
  {
    id: 'tpl-quad-analysis',
    title: 'داشبورد تحلیلی ۴ پنل یوتیوب',
    category: 'یوتیوب',
    aspect: '16:9',
    preset: 'quad',
    description: 'نمای عریض ۱۶:۹ با ۴ مدل مستقل و زوم اختصاصی',
    maps: ['synoptic_500', 'ecmwf', 'gfs', 'satellite'],
  },
  {
    id: 'tpl-warning',
    title: 'هشدار فوری هواشناسی (Reels)',
    category: 'هشدار',
    aspect: '9:16',
    preset: 'pip',
    description: 'تصویر در تصویر نقشه بارش و رادار دوپلر',
    maps: ['ecmwf', 'radar'],
  },
  {
    id: 'tpl-square-post',
    title: 'پست مقایسه‌ای اینستاگرام (۱:۱)',
    category: 'اینستاگرام',
    aspect: '1:1',
    preset: 'split_v',
    description: 'دو پنل عمودی کنار هم با کیفیت خروجی ۱۰۸۰×۱۰۸۰',
    maps: ['ecmwf', 'gfs'],
  },
];
