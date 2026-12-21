import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_AUDIO_EFFECTS,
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
      set(3, pad, pad + 0.60 + gap * 2, cw, 0.32);
      set(4, pad + cw + gap, pad + 0.60 + gap * 2, cw, 0.32);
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

export function createDefaultProject(): StudioProject {
  const panels: ViewportPanel[] = [
    {
      ...createDefaultPanel('panel-1', 'پنل ۱ · نقشه اصلی / ECMWF', 'synoptic_500', 1, {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      }),
      keyframes: {
        zoom: [
          { id: 'kf-z1', time: 92, value: 1.0, easing: 'ease-in-out' },
          { id: 'kf-z2', time: 108, value: 2.35, easing: 'ease-in-out' },
          { id: 'kf-z3', time: 128, value: 2.35, easing: 'ease-in-out' },
          { id: 'kf-z4', time: 142, value: 1.15, easing: 'ease-out' },
        ],
        panX: [
          { id: 'kf-px1', time: 92, value: 0, easing: 'ease-in-out' },
          { id: 'kf-px2', time: 108, value: 0.06, easing: 'ease-in-out' },
          { id: 'kf-px3', time: 128, value: -0.04, easing: 'ease-in-out' },
          { id: 'kf-px4', time: 142, value: 0, easing: 'ease-out' },
        ],
        panY: [
          { id: 'kf-py1', time: 92, value: 0, easing: 'ease-in-out' },
          { id: 'kf-py2', time: 108, value: -0.34, easing: 'ease-in-out' },
          { id: 'kf-py3', time: 128, value: -0.36, easing: 'ease-in-out' },
          { id: 'kf-py4', time: 142, value: 0, easing: 'ease-out' },
        ],
      },
    },
    {
      ...createDefaultPanel('panel-2', 'پنل ۲ · مدل GFS', 'gfs', 2, {
        x: 0.024,
        y: 0.51,
        width: 0.952,
        height: 0.466,
      }),
      borderColor: '#f59e0b',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-3', 'پنل ۳ · ماهواره IR', 'satellite', 3, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#10b981',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-4', 'پنل ۴ · رادار دوپلر', 'radar', 4, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#ef4444',
      visible: false,
    },
  ];

  const panelIds = panels.map((p) => p.id);

  const subData: Array<[number, number, string, string]> = [
    [0.5, 9, 'ورود سامانه بارشی قدرتمند و تشکیل سلول بسته در تراز ۵۰۰ هکتوپاسکال', 'Strong storm system and 500hPa cut-off low approaching Iran'],
    [9.5, 19, 'در الگوی سینوپتیک، ریزش هوای سرد و انتقال رطوبت جنوب تقویت می‌شود', 'Cold advection and southern moisture transport intensify'],
    [19.5, 34, 'مقایسه هم‌زمان مدل ECMWF و GFS نشان‌دهنده همگرایی هسته بارش است', 'Dual-model comparison (ECMWF vs GFS) shows precipitation core convergence'],
    [34.5, 48, 'با فعال‌سازی نمایش همگام، هر دو مدل دقیقاً روی یک منطقه زوم می‌شوند', 'With Linked View enabled, both models zoom synchronously'],
    [48.5, 72, 'تصاویر ماهواره مادون‌قرمز ابرهای همرفتی عمیق را روی زاگرس جنوبی نشان می‌دهد', 'IR satellite confirms deep convective clouds over southern Zagros'],
    [72.5, 92, 'بارش‌های سنگین در ارتفاعات به‌صورت برف و در دشت‌ها به‌صورت باران رخ می‌دهد', 'Heavy mountain snowfall and valley rainfall expected'],
    [92.5, 118, 'زوم مستقل پنل اول روی استان فارس و شهرهای شیراز، استهبان و فسا بدون تغییر سایر پنل‌ها', 'Independent Panel 1 zoom on Fars, Shiraz, Estahban & Fasa'],
    [118.5, 145, 'مرز استان فارس به‌صورت انیمیشنی ترسیم شده و مناطق هشدار نارنجی مشخص است', 'Animated Fars boundary and orange warning zones highlighted'],
    [145.5, 166, 'رادار دوپلر هسته‌های تندری فعال در شرق و جنوب استان را رصد می‌کند', 'Doppler radar tracks active storm cells moving northeast'],
    [166.5, 179.5, 'برای اطلاعات تکمیلی و هشدارهای لحظه‌ای، بولتن‌های بعدی آوا استودیو را دنبال کنید', 'Follow upcoming Ava Studio bulletins for live alerts'],
  ];

  const subtitles = subData.map(([startTime, endTime, text, translation], i) => ({
    id: `sub-${i + 1}`,
    startTime,
    endTime,
    text,
    translation,
    speaker: 'گوینده خبر',
    panelId: null,
    words: buildWordsForCue(text, startTime, endTime),
  }));

  return {
    id: 'proj-fars-bulletin-3min',
    name: 'بولتن تخصصی سامانه بارشی فارس (۳ دقیقه)',
    description: 'پروژه مرجع ۳ دقیقه‌ای شامل سناریوهای ۱، ۲، ۳ و ۴ پنلی با زوم مستقل پنل اول روی استهبان و فارس',
    templateCategory: 'بولتن روزانه هواشناسی',
    updatedAt: Date.now(),
    duration: 180,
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
    layoutScenes: [
      {
        id: 'scene-1',
        name: '۱ پنل تمام‌صفحه (۵۰۰ هکتوپاسکال)',
        startTime: 0,
        endTime: 18,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 1.0,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'synoptic_500' },
        panelLabels: { 'panel-1': 'تراز ۵۰۰ هکتوپاسکال · سلول بسته' },
      },
      {
        id: 'scene-2',
        name: '۲ پنل مقایسه‌ای (ECMWF / GFS)',
        startTime: 18,
        endTime: 48,
        preset: 'split_h',
        transitionType: 'slide',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('split_h', panelIds),
        panelMapKeys: { 'panel-1': 'ecmwf', 'panel-2': 'gfs' },
        panelLabels: {
          'panel-1': 'بارش تجمعی · مدل ECMWF',
          'panel-2': 'بارش و برف · مدل GFS',
        },
      },
      {
        id: 'scene-3',
        name: '۳ پنل (بارش، ماهواره، رادار)',
        startTime: 48,
        endTime: 90,
        preset: 'triple',
        transitionType: 'dissolve',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('triple', panelIds),
        panelMapKeys: {
          'panel-1': 'ecmwf',
          'panel-2': 'satellite',
          'panel-3': 'radar',
        },
        panelLabels: {
          'panel-1': 'هسته بارش زاگرس · ECMWF',
          'panel-2': 'ماهواره مادون‌قرمز IR',
          'panel-3': 'رادار دوپلر جنوب',
        },
      },
      {
        id: 'scene-4',
        name: '۴ پنل (زوم مستقل پنل ۱ روی فارس)',
        startTime: 90,
        endTime: 145,
        preset: 'quad',
        transitionType: 'zoom',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('quad', panelIds),
        panelMapKeys: {
          'panel-1': 'ecmwf',
          'panel-2': 'gfs',
          'panel-3': 'satellite',
          'panel-4': 'radar',
        },
        panelLabels: {
          'panel-1': 'ECMWF · زوم مستقل استان فارس',
          'panel-2': 'GFS · ثابت بدون تغییر',
          'panel-3': 'ماهواره IR · ثابت',
          'panel-4': 'رادار دوپلر · ثابت',
        },
      },
      {
        id: 'scene-5',
        name: 'بازگشت به ۱ پنل (جمع‌بندی رادار)',
        startTime: 145,
        endTime: 180,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'radar' },
        panelLabels: { 'panel-1': 'جمع‌بندی و مسیر خروج سامانه' },
      },
    ],
    tracks: [
      { id: 'tr-panel', name: 'ترکیب‌بندی پنل‌ها', type: 'panel', height: 42, muted: false, solo: false, hidden: false, locked: false, color: '#0ea5e9', order: 0 },
      { id: 'tr-gis', name: 'موشن‌گرافیک و GIS', type: 'motion', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#10b981', order: 1 },
      { id: 'tr-text', name: 'تیتر و Lower Third', type: 'text', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#f59e0b', order: 2 },
      { id: 'tr-sub', name: 'زیرنویس فارسی', type: 'subtitle', height: 36, muted: false, solo: false, hidden: false, locked: false, color: '#38bdf8', order: 3 },
      { id: 'tr-vo', name: 'گویندگی اصلی', type: 'voiceover', height: 44, muted: false, solo: false, hidden: false, locked: false, color: '#22c55e', order: 4 },
      { id: 'tr-music', name: 'موسیقی پس‌زمینه', type: 'music', height: 40, muted: false, solo: false, hidden: false, locked: false, color: '#64748b', order: 5 },
    ],
    clips: [
      {
        id: 'cl-scene-1',
        trackId: 'tr-panel',
        name: '۱ پنل: تراز ۵۰۰ هکتوپاسکال',
        startTime: 0,
        duration: 18,
        trimStart: 0,
        color: '#0284c7',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'dissolve', transitionDuration: 1,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-2',
        trackId: 'tr-panel',
        name: '۲ پنل: مقایسه ECMWF و GFS',
        startTime: 18,
        duration: 30,
        trimStart: 0,
        color: '#0369a1',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'slide', transitionOut: 'dissolve', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-3',
        trackId: 'tr-panel',
        name: '۳ پنل: بارش + ماهواره + رادار',
        startTime: 48,
        duration: 42,
        trimStart: 0,
        color: '#0e7490',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'zoom', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-4',
        trackId: 'tr-panel',
        name: '۴ پنل: زوم مستقل پنل ۱',
        startTime: 90,
        duration: 55,
        trimStart: 0,
        color: '#1d4ed8',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'zoom', transitionOut: 'dissolve', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-5',
        trackId: 'tr-panel',
        name: '۱ پنل: جمع‌بندی رادار',
        startTime: 145,
        duration: 35,
        trimStart: 0,
        color: '#0f766e',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'fade', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-gis-fars',
        trackId: 'tr-gis',
        name: 'ترسیم انیمیشنی مرز استان فارس + استهبان',
        startTime: 8,
        duration: 155,
        trimStart: 0,
        color: '#059669',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'fade', transitionDuration: 0.8,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-title-intro',
        trackId: 'tr-text',
        name: 'تیتر اصلی: بولتن تخصصی سامانه بارشی',
        startTime: 0.5,
        duration: 14,
        trimStart: 0,
        color: '#d97706',
        locked: false,
        opacity: 1, scale: 1, positionX: 0.5, positionY: 0.14, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.7,
        effect: 'none', effectIntensity: 0,
        textContent: 'بولتن تخصصی هواشناسی · سامانه بارشی جنوب',
        fontSize: 46,
        fontWeight: 700,
        textColor: '#f8fafc',
        textBg: 'rgba(11,13,18,0.82)',
        textStroke: '#38bdf8',
        textAnimation: 'lower-third',
        keyframes: {},
      },
      {
        id: 'cl-title-mid',
        trackId: 'tr-text',
        name: 'کپشن گرافیکی: هشدار بارش سنگین زاگرس',
        startTime: 92,
        duration: 38,
        trimStart: 0,
        color: '#b45309',
        locked: false,
        opacity: 1, scale: 1, positionX: 0.5, positionY: 0.06, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.5,
        effect: 'none', effectIntensity: 0,
        textContent: 'هشدار نارنجی · تمرکز بارش در ارتفاعات فارس',
        fontSize: 34,
        fontWeight: 700,
        textColor: '#fef3c7',
        textBg: 'rgba(180,83,9,0.88)',
        textStroke: '#f59e0b',
        textAnimation: 'fade-up',
        keyframes: {},
      },
      {
        id: 'cl-vo-1',
        trackId: 'tr-vo',
        name: 'گویندگی بخش ۱ (سینوپتیک و مدل‌ها)',
        startTime: 0.5,
        duration: 88,
        trimStart: 0,
        color: '#16a34a',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: { ...DEFAULT_AUDIO_EFFECTS, volumeDb: -1, compressorEnabled: true, normalizeLufsTarget: -14 },
        waveformSeed: 42,
        keyframes: {},
      },
      {
        id: 'cl-vo-2',
        trackId: 'tr-vo',
        name: 'گویندگی بخش ۲ (استان فارس و رادار)',
        startTime: 92,
        duration: 86,
        trimStart: 0,
        color: '#15803d',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: { ...DEFAULT_AUDIO_EFFECTS, volumeDb: -1, compressorEnabled: true, normalizeLufsTarget: -14 },
        waveformSeed: 109,
        keyframes: {},
      },
      {
        id: 'cl-music-1',
        trackId: 'tr-music',
        name: 'موسیقی خبری پس‌زمینه (Auto-Ducking فعال)',
        startTime: 0,
        duration: 180,
        trimStart: 0,
        color: '#475569',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: {
          ...DEFAULT_AUDIO_EFFECTS,
          volumeDb: -11,
          fadeIn: 2.0,
          fadeOut: 3.5,
          duckingEnabled: true,
          duckingAmountDb: -10,
        },
        waveformSeed: 77,
        keyframes: {},
      },
    ],
    gisLayers: [
      { id: 'gl-iran', key: 'iran_border', label: 'مرز ایران', enabled: true, animated: false, startTime: 0, duration: 6, color: '#94a3b8', lineWidth: 2, opacity: 0.75 },
      { id: 'gl-fars', key: 'fars_border', label: 'مرز استان فارس (ترسیم تدریجی)', enabled: true, animated: true, startTime: 5, duration: 8, color: '#38bdf8', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-cities', key: 'cities_fars', label: 'شهرها و ایستگاه‌های فارس', enabled: true, animated: false, startTime: 0, duration: 4, color: '#f8fafc', lineWidth: 2, opacity: 1, highlightCity: 'استهبان' },
      { id: 'gl-storm', key: 'storm_track', label: 'مسیر حرکت سامانه (فلش متحرک)', enabled: true, animated: true, startTime: 4, duration: 10, color: '#f59e0b', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-hl', key: 'h_l_centers', label: 'مراکز پرفشار و کم‌فشار (H / L)', enabled: true, animated: false, startTime: 0, duration: 5, color: '#e2e8f0', lineWidth: 2, opacity: 0.9 },
      { id: 'gl-snow', key: 'snow_zone', label: 'محدوده بارش برف', enabled: false, animated: true, startTime: 2, duration: 6, color: '#a5f3fc', lineWidth: 2, opacity: 0.45 },
      { id: 'gl-warn-y', key: 'warning_yellow', label: 'پهنه هشدار زرد', enabled: false, animated: false, startTime: 0, duration: 4, color: '#facc15', lineWidth: 2, opacity: 0.35 },
      { id: 'gl-warn-o', key: 'warning_orange', label: 'پهنه هشدار نارنجی', enabled: true, animated: true, startTime: 90, duration: 8, color: '#f97316', lineWidth: 2.5, opacity: 0.38 },
      { id: 'gl-warn-r', key: 'warning_red', label: 'پهنه هشدار قرمز', enabled: false, animated: false, startTime: 0, duration: 4, color: '#ef4444', lineWidth: 3, opacity: 0.4 },
      { id: 'gl-cold', key: 'cold_advection', label: 'جریان ریزش هوای سرد', enabled: false, animated: true, startTime: 0, duration: 8, color: '#60a5fa', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-moist', key: 'moisture_transport', label: 'کریدور انتقال رطوبت', enabled: true, animated: true, startTime: 10, duration: 8, color: '#22d3ee', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-jet', key: 'jet_stream', label: 'مسیر جت‌استریم', enabled: false, animated: true, startTime: 0, duration: 8, color: '#e879f9', lineWidth: 3, opacity: 0.8 },
    ],
    customGeoJson: [],
    subtitles,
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
      positionY: 0.86,
      lineHeight: 1.45,
      letterSpacing: 0,
      karaokeMode: true,
      showBilingual: false,
      safeAreaMargin: 56,
      animation: 'fade',
      persianDigits: true,
    },
    markers: [
      { id: 'mk-1', time: 0, label: 'شروع: ۵۰۰ هکتوپاسکال', color: '#38bdf8', isChapter: true },
      { id: 'mk-2', time: 18, label: 'مقایسه ECMWF/GFS', color: '#f59e0b', isChapter: true },
      { id: 'mk-3', time: 48, label: '۳ پنل ماهواره/رادار', color: '#10b981', isChapter: true },
      { id: 'mk-4', time: 92, label: '۴ پنل + زوم مستقل فارس', color: '#ef4444', isChapter: true },
      { id: 'mk-5', time: 145, label: 'جمع‌بندی', color: '#94a3b8', isChapter: true },
    ],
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
        folder: 'نقشه‌های هواشناسی سایت',
        sourceMeta: `${m.source} · ${m.model}`,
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
    notes: 'پروژه آزمایشی ۳ دقیقه‌ای برای بررسی پنل‌های مستقل، زوم ایزوله، Ripple Edit و خروجی 1080×1920.',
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
    description: 'تصویر در تصویر نقشه بارش و رادار دوپلر با پهنه هشدار نارنجی',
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
