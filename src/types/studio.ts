export type AspectRatioKey = '9:16' | '16:9' | '1:1' | '4:5' | '4:3' | 'custom';

export type TrackType =
  | 'panel'
  | 'map'
  | 'video'
  | 'image'
  | 'gif'
  | 'motion'
  | 'overlay'
  | 'text'
  | 'subtitle'
  | 'shape'
  | 'effects'
  | 'adjustment'
  | 'audio'
  | 'voiceover'
  | 'music';

export type EasingType =
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'hold'
  | 'bezier';

export interface BezierControlPoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Keyframe {
  id: string;
  time: number; // seconds
  value: number;
  easing: EasingType;
  bezier?: BezierControlPoints;
  loopMode?: 'none' | 'loop' | 'ping-pong';
}

export type AnimatableProp =
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'zoom'
  | 'panX'
  | 'panY'
  | 'rotation'
  | 'opacity'
  | 'borderRadius'
  | 'blur'
  | 'volumeDb'
  | 'pan';

export interface ColorAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  exposure: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  saturation: number; // -100..100
  vibrance: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100
  gamma: number; // 0.5..2.5
  sharpen: number; // 0..100
  blur: number; // 0..30
  vignette: number; // 0..100
  noiseReduction: number; // 0..100
  dehaze: number; // 0..100
}

export type BlendModeType =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'hard-light'
  | 'soft-light'
  | 'difference';

export type EffectType =
  | 'none'
  | 'glow'
  | 'bloom'
  | 'gaussian-blur'
  | 'directional-blur'
  | 'sharpen'
  | 'film-grain'
  | 'rgb-split'
  | 'camera-shake'
  | 'vignette'
  | 'outline'
  | 'pixelate'
  | 'chroma-key';

export type TransitionType =
  | 'none'
  | 'dissolve'
  | 'fade'
  | 'slide'
  | 'push'
  | 'wipe'
  | 'zoom'
  | 'blur'
  | 'spin'
  | 'light-sweep';

export type LayoutPresetKey =
  | 'single'
  | 'split_h'
  | 'split_v'
  | 'triple'
  | 'quad'
  | 'pip'
  | 'asymmetric'
  | 'five_grid';

export type MapAssetKey =
  | 'synoptic_500'
  | 'ecmwf'
  | 'gfs'
  | 'satellite'
  | 'radar';

export interface PanelTransform {
  x: number; // 0..1 normalized canvas coordinates
  y: number;
  width: number; // 0..1
  height: number; // 0..1
}

export interface ViewportPanel {
  id: string;
  name: string;
  visible: boolean;
  lockedPosition: boolean;
  lockedSize: boolean;
  zIndex: number;
  // Frame geometry on main canvas (0..1 normalized)
  rect: PanelTransform;
  // Independent content camera (NEVER spills outside clipping rect)
  zoom: number; // 1..6
  panX: number; // -1..1
  panY: number; // -1..1
  rotation: number; // degrees
  cropTop: number; // 0..0.45
  cropRight: number;
  cropBottom: number;
  cropLeft: number;
  // Visual frame styling
  opacity: number; // 0..1
  borderRadius: number; // px relative to 1080p
  borderWidth: number;
  borderColor: string;
  shadowBlur: number;
  backgroundColor: string;
  // Content assignment
  contentType: 'map' | 'image' | 'video' | 'gif' | 'text' | 'chart';
  mapKey?: MapAssetKey;
  mediaAssetId?: string;
  srcUrl?: string;
  labelTitle: string;
  modelName?: string;
  runTime?: string;
  validTime?: string;
  showColorbar: boolean;
  colorbarPreset?: 'precip' | 'height500' | 'ir_temp' | 'radar_dbz';
  colorbarUnit?: string;
  // Independent overlay caption / bulletin text inside panel
  panelText?: string;
  panelSubtitle?: string;
  // Linked camera synchronization group (null = completely independent)
  linkedGroupId: string | null;
  // Independent scientific / color adjustments (scientificGuard prevents accidental hue shifts)
  scientificGuard: boolean;
  adjustments: ColorAdjustments;
  effect: EffectType;
  effectIntensity: number; // 0..100
  // Per-panel local keyframes (time in project seconds)
  keyframes: Partial<Record<AnimatableProp, Keyframe[]>>;
  // Per-panel GIS layer visibility overrides
  showGisOverlay: boolean;
}

export interface LayoutScene {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  preset: LayoutPresetKey;
  transitionType: TransitionType;
  transitionDuration: number; // seconds
  // Overrides per panel ID during this scene for animated multi-panel morphing
  panelRects: Record<string, PanelTransform & { visible: boolean }>;
  panelMapKeys?: Record<string, MapAssetKey>;
  panelLabels?: Record<string, string>;
}

export interface GisLayerConfig {
  id: string;
  key:
    | 'iran_border'
    | 'fars_border'
    | 'cities_fars'
    | 'storm_track'
    | 'h_l_centers'
    | 'contour_draw'
    | 'snow_zone'
    | 'warning_yellow'
    | 'warning_orange'
    | 'warning_red'
    | 'cold_advection'
    | 'moisture_transport'
    | 'jet_stream'
    | 'custom_geojson';
  label: string;
  enabled: boolean;
  animated: boolean;
  startTime: number;
  duration: number;
  color: string;
  lineWidth: number;
  opacity: number;
  highlightCity?: string;
}

export interface CustomGeoJsonFeature {
  id: string;
  name: string;
  type: 'Polygon' | 'LineString' | 'Point';
  // Normalized coordinates (0..1) inside map viewport
  coordinates: Array<[number, number]>;
  color: string;
}

export interface AudioEffects {
  volumeDb: number; // -40..+12
  pan: number; // -1..1
  muted: boolean;
  fadeIn: number; // seconds
  fadeOut: number;
  speed: number; // 0.5..2
  preservePitch: boolean;
  pitchSemitones: number; // -12..12
  eqLowDb: number; // -12..12
  eqMidDb: number;
  eqHighDb: number;
  compressorEnabled: boolean;
  noiseGateEnabled: boolean;
  voiceFilter: 'none' | 'radio' | 'telephone' | 'warm' | 'deep';
  echoEnabled: boolean;
  reverbEnabled: boolean;
  duckingEnabled: boolean;
  duckingAmountDb: number; // -24..0
  normalizeLufsTarget: number; // -24..-10
}

export interface ClipItem {
  id: string;
  trackId: string;
  name: string;
  startTime: number; // seconds
  duration: number; // seconds
  trimStart: number; // seconds within source
  mediaAssetId?: string;
  srcUrl?: string;
  color: string;
  locked: boolean;
  linkedClipId?: string;
  // Video/Image/Overlay properties
  opacity: number;
  scale: number;
  positionX: number;
  positionY: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  reverse: boolean;
  freezeFrame: boolean;
  speed: number;
  blendMode: BlendModeType;
  chromaKeyEnabled: boolean;
  chromaKeyColor: string;
  transitionIn: TransitionType;
  transitionOut: TransitionType;
  transitionDuration: number;
  effect: EffectType;
  effectIntensity: number;
  // Text / Motion properties
  textContent?: string;
  fontSize?: number;
  fontWeight?: number;
  textColor?: string;
  textBg?: string;
  textStroke?: string;
  textAnimation?: 'none' | 'typewriter' | 'fade-up' | 'lower-third' | 'counter';
  shapeType?: 'rect' | 'circle' | 'arrow' | 'curved-arrow' | 'line' | 'badge';
  // Audio properties
  audio?: AudioEffects;
  waveformSeed?: number;
  // Target panel ID (null = main canvas global overlay)
  targetPanelId?: string | null;
  keyframes: Partial<Record<AnimatableProp, Keyframe[]>>;
}

export interface TrackItem {
  id: string;
  name: string;
  type: TrackType;
  height: number; // px
  muted: boolean;
  solo: boolean;
  hidden: boolean;
  locked: boolean;
  color: string;
  order: number;
  collapsed?: boolean;
  groupId?: string | null;
}

export interface SubtitleWord {
  word: string;
  start: number;
  end: number;
}

export interface SubtitleCue {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  translation?: string;
  speaker?: string;
  panelId: string | null; // null = global subtitle on main canvas
  words?: SubtitleWord[];
}

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  highlightColor: string;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor: string;
  backgroundOpacity: number;
  shadowBlur: number;
  positionY: number; // 0.05..0.95
  lineHeight: number;
  letterSpacing: number;
  karaokeMode: boolean;
  showBilingual: boolean;
  safeAreaMargin: number;
  animation: 'none' | 'fade' | 'pop' | 'slide';
  persianDigits: boolean;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'video' | 'image' | 'gif' | 'audio' | 'subtitle' | 'geojson' | 'map';
  mimeType: string;
  sizeBytes: number;
  duration?: number;
  width?: number;
  height?: number;
  url: string; // blob URL, data URL, or static asset path
  folder: string;
  sourceMeta?: string;
  validTime?: string;
  hashKey: string;
  createdAt: number;
  proxyReady?: boolean;
}

export interface TimelineMarker {
  id: string;
  time: number;
  label: string;
  color: string;
  isChapter?: boolean;
}

export interface CanvasConfig {
  aspectRatio: AspectRatioKey;
  width: number;
  height: number;
  fps: 24 | 25 | 30 | 50 | 60;
  backgroundColor: string;
  showGrid: boolean;
  showGuides: boolean;
  showRulers: boolean;
  showSafeArea: boolean;
  snapToGrid: boolean;
  snapToObject: boolean;
  previewQuality: 'full' | 'half' | 'quarter';
  beforeAfterCompare: boolean;
  soloPanelId: string | null;
}

export interface StudioProject {
  id: string;
  name: string;
  description: string;
  templateCategory: string;
  updatedAt: number;
  duration: number; // seconds
  canvas: CanvasConfig;
  panels: ViewportPanel[];
  layoutScenes: LayoutScene[];
  tracks: TrackItem[];
  clips: ClipItem[];
  gisLayers: GisLayerConfig[];
  customGeoJson: CustomGeoJsonFeature[];
  subtitles: SubtitleCue[];
  subtitleStyle: SubtitleStyle;
  markers: TimelineMarker[];
  mediaAssets: MediaAsset[];
  globalAdjustments: ColorAdjustments;
  globalEffect: EffectType;
  globalEffectIntensity: number;
  audioMasterDb: number;
  notes?: string;
}

export interface AIActionPayload {
  type:
    | 'set_layout'
    | 'zoom_panel'
    | 'toggle_linked_view'
    | 'enable_gis_layer'
    | 'highlight_city'
    | 'set_aspect_ratio'
    | 'audio_ducking'
    | 'add_subtitle'
    | 'add_marker'
    | 'switch_panel_map'
    | 'apply_transition';
  label: string;
  layoutPreset?: LayoutPresetKey;
  panelIndex?: number;
  zoom?: number;
  panX?: number;
  panY?: number;
  addKeyframe?: boolean;
  targetTime?: number;
  enabled?: boolean;
  layerKey?: GisLayerConfig['key'];
  animated?: boolean;
  cityName?: string;
  aspectRatio?: AspectRatioKey;
  duckDb?: number;
  text?: string;
  startSec?: number;
  durationSec?: number;
  timeSec?: number;
  mapKey?: MapAssetKey;
  transition?: TransitionType;
}

export interface AIResponsePayload {
  summary: string;
  actions: AIActionPayload[];
  warnings?: string[];
}

export const DEFAULT_ADJUSTMENTS: ColorAdjustments = {
  brightness: 0,
  contrast: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  vibrance: 0,
  temperature: 0,
  tint: 0,
  gamma: 1,
  sharpen: 0,
  blur: 0,
  vignette: 0,
  noiseReduction: 0,
  dehaze: 0,
};

export const DEFAULT_AUDIO_EFFECTS: AudioEffects = {
  volumeDb: 0,
  pan: 0,
  muted: false,
  fadeIn: 0.4,
  fadeOut: 0.6,
  speed: 1,
  preservePitch: true,
  pitchSemitones: 0,
  eqLowDb: 0,
  eqMidDb: 0,
  eqHighDb: 0,
  compressorEnabled: true,
  noiseGateEnabled: false,
  voiceFilter: 'none',
  echoEnabled: false,
  reverbEnabled: false,
  duckingEnabled: false,
  duckingAmountDb: -12,
  normalizeLufsTarget: -14,
};

export const ASPECT_PRESETS: Record<Exclude<AspectRatioKey, 'custom'>, { label: string; w: number; h: number }> = {
  '9:16': { label: '۹:۱۶ (Reels)', w: 1080, h: 1920 },
  '16:9': { label: '۱۶:۹ (YouTube)', w: 1920, h: 1080 },
  '1:1': { label: '۱:۱ (مربع)', w: 1080, h: 1080 },
  '4:5': { label: '۴:۵ (پست)', w: 1080, h: 1350 },
  '4:3': { label: '۴:۳ (کلاسیک)', w: 1440, h: 1080 },
};

export const MAP_ASSET_PATHS: Record<
  MapAssetKey,
  { url: string; label: string; source: string; model: string; runTime: string; validTime: string; colorbar: ViewportPanel['colorbarPreset']; unit: string }
> = {
  synoptic_500: {
    url: '/src/assets/images/synoptic_500hpa_map_1797821056639.jpg',
    label: 'تراز ۵۰۰ هکتوپاسکال',
    source: 'تحلیل سینوپتیک ECMWF',
    model: 'ECMWF HRES 500hPa',
    runTime: '2026-12-20 00Z',
    validTime: '+36h · 1405/09/30 15:30',
    colorbar: 'height500',
    unit: 'dam',
  },
  ecmwf: {
    url: '/src/assets/images/ecmwf_precip_map_1797821057479.jpg',
    label: 'بارش تجمعی ECMWF',
    source: 'مدل اروپایی ECMWF',
    model: 'ECMWF IFS 9km',
    runTime: '2026-12-20 00Z',
    validTime: '+48h · 1405/10/01 03:30',
    colorbar: 'precip',
    unit: 'mm',
  },
  gfs: {
    url: '/src/assets/images/gfs_precip_map_1797821057770.jpg',
    label: 'بارش و برف GFS',
    source: 'مدل آمریکایی GFS',
    model: 'GFS 0.25°',
    runTime: '2026-12-20 00Z',
    validTime: '+48h · 1405/10/01 03:30',
    colorbar: 'precip',
    unit: 'mm',
  },
  satellite: {
    url: '/src/assets/images/ir_satellite_map_1797821058189.jpg',
    label: 'ماهواره مادون‌قرمز IR',
    source: 'تصویر ماهواره MSG/IR',
    model: 'EUMETSAT IR 10.8μm',
    runTime: '2026-12-20 18Z',
    validTime: 'زنده · 1405/09/29 21:30',
    colorbar: 'ir_temp',
    unit: '°C',
  },
  radar: {
    url: '/src/assets/images/radar_reflectivity_map_1797821058986.jpg',
    label: 'رادار دوپلر جنوب',
    source: 'شبکه رادار هواشناسی',
    model: 'Doppler dBZ Composite',
    runTime: '2026-12-20 18:15Z',
    validTime: 'زنده · 1405/09/29 21:45',
    colorbar: 'radar_dbz',
    unit: 'dBZ',
  },
};
