import {
  DEFAULT_ADJUSTMENTS,
  LayoutScene,
  SkillTimelineEvent,
  SkillVerticalFrame,
  StudioProject,
  SubtitleCue,
  ViewportPanel,
} from '../types/studio';
import { FARS_CALIBRATED_RASTER } from '../data/verifiedFars';
import { SilenceInterval } from './audioSilence';
import { makeId } from './formatters';
import { buildWordsForCue } from './subtitles';

/**
 * Vertical 1080×1920 layout zones adapted from the weather-motion-video skill specification.
 * Footer brand is intentionally customizable and not hardcoded to any third-party brand.
 */
export const SKILL_VERTICAL_ZONES = {
  width: 1080,
  height: 1920,
  headerTop: 0,
  headerBottom: 232,
  headerTitleY: 92,
  headerChipY: 172,
  mapRectPx: { x: 40, y: 250, w: 1000, h: 1000 },
  mapRectNorm: { x: 40 / 1080, y: 250 / 1920, width: 1000 / 1080, height: 1000 / 1920 },
  legendBandPx: { x: 35, y: 1256, w: 1010, h: 105 },
  subtitleCenterY: 1565 / 1920,
  footerBrandY: 1815 / 1920,
  progressBarY: 1888 / 1920,
} as const;

/**
 * Reference-only pixel coordinates from the skill's project_template.py (1652-px-wide map render,
 * inner plot offset 48,48, span 1556×1554). NEVER use these coordinates on arbitrary maps or the
 * 760×760 Fars archive raster — use WGS84 projectFarsPoint() for calibrated Fars maps.
 */
export const SKILL_REF_FARS_PIXELS_1652: Readonly<Record<string, { label: string; px: [number, number] }>> = {
  abadeh: { label: 'آباده', px: [672, 290] },
  eghlid: { label: 'اقلید', px: [683, 371] },
  sepidan: { label: 'سپیدان', px: [472, 558] },
  safashahr: { label: 'صفاشهر', px: [835, 455] },
  bavanat: { label: 'بوانات', px: [962, 492] },
  pasargad: { label: 'پاسارگاد', px: [880, 560] },
  marvdasht: { label: 'مرودشت', px: [717, 675] },
  bayza: { label: 'بیضا', px: [584, 633] },
  arzhan: { label: 'دشت ارژن', px: [520, 790] },
  qalat: { label: 'قلات', px: [569, 703] },
  sadra: { label: 'صدرا', px: [610, 740] },
  golestan: { label: 'شهرک گلستان', px: [585, 768] },
  shiraz: { label: 'شیراز', px: [637, 755] },
  estahban: { label: 'استهبان', px: [1087, 897] },
  neyriz: { label: 'نی‌ریز', px: [1172, 877] },
  fasa: { label: 'فسا', px: [968, 953] },
  kherameh: { label: 'خرامه', px: [868, 787] },
  bakhtegan: { label: 'بختگان', px: [1030, 815] },
  zarghan: { label: 'زرقان', px: [690, 705] },
  sarvestan: { label: 'سروستان', px: [840, 853] },
  kavar: { label: 'کوار', px: [683, 874] },
  arsanjan: { label: 'ارسنجان', px: [868, 662] },
  darab: { label: 'داراب', px: [1238, 1010] },
};

/** Checks if a title contains Latin/Persian/Arabic digits (Sarbaz font lacks Persian digits). */
export function titleContainsDigits(title: string): boolean {
  return /[0-9۰-۹٠-٩]/.test(title);
}

/** Normalizes Persian text exactly like project_template.py clean(). */
export function cleanSkillText(raw: string): string {
  const digitMap: Record<string, string> = {
    '٠': '۰', '١': '۱', '٢': '۲', '٣': '۳', '٤': '۴',
    '٥': '۵', '٦': '۶', '٧': '۷', '٨': '۸', '٩': '۹',
    '0': '۰', '1': '۱', '2': '۲', '3': '۳', '4': '۴',
    '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹',
  };
  return raw
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replaceAll('استح بان', 'استهبان')
    .replaceAll('نی ریز', 'نی‌ریز')
    .replace(/[٠-٩0-9]/g, (d) => digitMap[d] ?? d)
    .replace(/\.{2,}/g, '')
    .replace(/\u200c /g, ' ')
    .replace(/^[\u200c\s]+|[\u200c\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Syllable weight estimator ported from project_template.py syl(). */
export function countPersianSyllables(word: string): number {
  if (/^[۰-۹]+$/.test(word)) return 2 * word.length;
  const persianLetters = word.replace(/[^\u0600-\u06FF]/g, '');
  return Math.max(1, Math.round(persianLetters.length / 2.6));
}

/** Timestamp remap when cutting out a mispronounced segment [cutStart, cutEnd] with 20ms crossfade. */
export function remapTimeAfterCut(t: number, cutStart: number, cutEnd: number, crossfadeSec = 0.02): number {
  if (t <= cutStart) return t;
  if (t < cutEnd) return cutStart;
  return Math.max(cutStart, t - (cutEnd - cutStart) - crossfadeSec);
}

/**
 * Extracts raw spoken lines from an SRT file, ignoring unreliable source timestamps.
 */
export function extractLinesFromSrtText(raw: string): string[] {
  const blocks = raw.replace(/^\uFEFF/, '').replace(/\r/g, '').trim().split(/\n{2,}/);
  const lines: string[] = [];
  for (const block of blocks) {
    const parts = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!parts.length) continue;
    const arrowIdx = parts.findIndex((l) => l.includes('-->'));
    const textLines = arrowIdx >= 0 ? parts.slice(arrowIdx + 1) : parts;
    const cleaned = cleanSkillText(textLines.join(' '));
    if (cleaned) lines.push(cleaned);
  }
  return lines;
}

/**
 * Audio-driven syllable-weighted DP pause-snapping alignment ported from project_template.py.
 * Results are ALWAYS explicitly labeled alignmentSource: 'estimated', timingEstimated: true.
 */
export function alignLinesToSilencesEstimated(
  rawLines: string[],
  audioDurationSec: number,
  silences: SilenceInterval[]
): SubtitleCue[] {
  const lines = rawLines.map(cleanSkillText).filter(Boolean);
  const aud = Math.max(0.5, Number.isFinite(audioDurationSec) ? audioDurationSec : 0);
  if (lines.length === 0) return [];

  const weights = lines.map((line) =>
    Math.max(1, line.split(/\s+/).filter(Boolean).reduce((sum, w) => sum + countPersianSyllables(w), 0))
  );
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  // Build cumulative active speech time at 10ms resolution (up to 30 min safely)
  const step = 0.01;
  const maxSteps = Math.min(180000, Math.floor(aud / step) + 1);
  const sortedSil = [...silences]
    .filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start)
    .sort((a, b) => a.start - b.start);

  const ca = new Float64Array(maxSteps);
  let silIdx = 0;
  let activeAcc = 0;
  for (let i = 0; i < maxSteps; i++) {
    const t = i * step;
    while (silIdx < sortedSil.length && sortedSil[silIdx].end <= t) silIdx++;
    const inSilence = silIdx < sortedSil.length && sortedSil[silIdx].start <= t && t < sortedSil[silIdx].end;
    if (!inSilence) activeAcc += step;
    ca[i] = activeAcc;
  }

  const totalActive = ca[maxSteps - 1] || aud;
  const inv = (targetActive: number): number => {
    let lo = 0;
    let hi = maxSteps - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (ca[mid] < targetActive) lo = mid + 1;
      else hi = mid;
    }
    return lo * step;
  };

  const te: number[] = [];
  let cw = 0;
  for (const w of weights) {
    cw += w;
    te.push(inv((cw / totalWeight) * totalActive));
  }

  const n = lines.length;
  const pauses = sortedSil.map((s) => ({ mid: (s.start + s.end) / 2, start: s.start, end: s.end }));

  // DP snapping of line boundaries to nearest real silence pause
  type State = { cost: number; path: Array<number | null> };
  let best = new Map<string, State>();
  best.set(`0:-1`, { cost: 0, path: [] });

  for (let i = 0; i < n - 1; i++) {
    const next = new Map<string, State>();
    for (const [key, state] of best.entries()) {
      const prevPauseIdx = Number(key.split(':')[1]);
      // Option 1: do not snap to pause (penalty 0.7)
      const skipKey = `${i + 1}:${prevPauseIdx}`;
      const skipCost = state.cost + 0.7;
      const curSkip = next.get(skipKey);
      if (!curSkip || skipCost < curSkip.cost) {
        next.set(skipKey, { cost: skipCost, path: [...state.path, null] });
      }
      // Option 2: snap to an upcoming pause within 1.6s
      for (let q = prevPauseIdx + 1; q < pauses.length; q++) {
        const d = Math.abs(pauses[q].mid - te[i]);
        if (d < 1.6) {
          const snapKey = `${i + 1}:${q}`;
          const snapCost = state.cost + d;
          const curSnap = next.get(snapKey);
          if (!curSnap || snapCost < curSnap.cost) {
            next.set(snapKey, { cost: snapCost, path: [...state.path, q] });
          }
        }
      }
    }
    // Keep DP state table bounded on very long scripts
    if (next.size > 400) {
      const trimmed = [...next.entries()].sort((a, b) => a[1].cost - b[1].cost).slice(0, 200);
      best = new Map(trimmed);
    } else {
      best = next;
    }
  }

  let bestState: State = { cost: Infinity, path: new Array(Math.max(0, n - 1)).fill(null) };
  for (const state of best.values()) {
    if (state.cost < bestState.cost) bestState = state;
  }

  const ls: number[] = [0];
  const le: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const pIdx = bestState.path[i];
    if (pIdx === null || pIdx === undefined) {
      le.push(te[i]);
      ls.push(te[i]);
    } else {
      le.push(pauses[pIdx].start);
      ls.push(pauses[pIdx].end);
    }
  }
  le.push(aud);

  for (let i = 1; i < n; i++) {
    if (ls[i] < le[i - 1] + 0.15) ls[i] = le[i - 1] + 0.15;
    if (le[i] < ls[i] + 0.4) le[i] = ls[i] + 0.4;
  }

  return lines.map((text, i) => {
    const startTime = Number(Math.min(aud, Math.max(0, ls[i])).toFixed(2));
    const endTime = Number(Math.min(aud + 0.5, Math.max(startTime + 0.35, le[i])).toFixed(2));
    return {
      id: makeId('sub-est'),
      startTime,
      endTime,
      text,
      panelId: null,
      alignmentSource: 'estimated',
      timingEstimated: true,
      words: buildWordsForCue(text, startTime, endTime, true),
    };
  });
}

export interface BuildSkillScenarioOptions {
  headerTitle: string;
  headerChip: string;
  footerBrand: string;
  totalDurationSec: number;
  useCalibratedFars: boolean;
}

/**
 * Applies the vertical 1080×1920 weather-motion skill zones as editable timeline scenes,
 * camera keyframes, GIS border reveal, and non-destructive weather overlay events.
 */
export function buildSkillScenarioUpdate(
  project: StudioProject,
  opts: BuildSkillScenarioOptions
): Partial<StudioProject> {
  const dur = Math.max(12, Math.min(900, Math.round(opts.totalDurationSec)));
  const mapRect = SKILL_VERTICAL_ZONES.mapRectNorm;

  const basePanel: ViewportPanel = {
    ...(project.panels[0] || {
      id: 'panel-1',
      name: 'پنل اصلی نقشه',
      visible: true,
      lockedPosition: false,
      lockedSize: false,
      zIndex: 1,
      rect: mapRect,
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: 0,
      cropTop: 0,
      cropRight: 0,
      cropBottom: 0,
      cropLeft: 0,
      opacity: 1,
      borderRadius: 26,
      borderWidth: 3,
      borderColor: '#29c4ff',
      shadowBlur: 18,
      backgroundColor: '#071428',
      contentType: 'map',
      labelTitle: 'نقشه هواشناسی',
      showColorbar: false,
      linkedGroupId: null,
      scientificGuard: true,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      effect: 'none',
      effectIntensity: 0,
      keyframes: {},
      showGisOverlay: true,
    }),
    rect: mapRect,
    visible: true,
    scientificGuard: true,
    showGisOverlay: true,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: '#29c4ff',
    ...(opts.useCalibratedFars
      ? {
          calibratedMap: 'fars-archive-20261205' as const,
          contentType: 'map' as const,
          mapKey: undefined,
          srcUrl: FARS_CALIBRATED_RASTER,
          labelTitle: 'آرشیو کالیبره‌شده فارس (۱۴۰۴/۰۹/۱۴)',
          modelName: 'Archive PNG · WGS84 ADM1',
          validTime: 'دادهٔ آرشیوی (پیش‌بینی جاری نیست)',
          showColorbar: false,
        }
      : {}),
    keyframes: {
      zoom: [
        { id: makeId('kf'), time: 0, value: 1.0, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur * 0.28, value: 1.25, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur * 0.55, value: 1.55, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur * 0.85, value: 1.15, easing: 'ease-out' },
        { id: makeId('kf'), time: dur, value: 1.0, easing: 'ease-out' },
      ],
      panX: [
        { id: makeId('kf'), time: 0, value: 0, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur * 0.55, value: -0.04, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur, value: 0, easing: 'ease-out' },
      ],
      panY: [
        { id: makeId('kf'), time: 0, value: 0, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur * 0.55, value: 0.06, easing: 'ease-in-out' },
        { id: makeId('kf'), time: dur, value: 0, easing: 'ease-out' },
      ],
    },
  };

  const otherPanels = project.panels.slice(1).map((p) => ({ ...p, visible: false }));
  const panels = [basePanel, ...otherPanels];
  const panelRects: LayoutScene['panelRects'] = {};
  panels.forEach((p, idx) => {
    panelRects[p.id] = { ...mapRect, visible: idx === 0 };
  });

  const t1 = Math.round(dur * 0.25);
  const t2 = Math.round(dur * 0.6);
  const t3 = Math.round(dur * 0.82);

  const layoutScenes: LayoutScene[] = [
    {
      id: makeId('sc'),
      name: 'نمای آغازین',
      startTime: 0,
      endTime: t1,
      preset: 'single',
      transitionType: 'dissolve',
      transitionDuration: 0.35,
      panelRects,
      sceneTitle: opts.headerTitle,
      sceneChip: opts.headerChip,
    },
    {
      id: makeId('sc'),
      name: 'تمرکز بر استان فارس',
      startTime: t1,
      endTime: t2,
      preset: 'single',
      transitionType: 'dissolve',
      transitionDuration: 0.35,
      panelRects,
      sceneTitle: 'تمرکز بر استان فارس',
      sceneChip: 'مرز کالیبره‌شده WGS84 · لایهٔ قابل ویرایش',
    },
    {
      id: makeId('sc'),
      name: 'هشدار و یخبندان',
      startTime: t2,
      endTime: t3,
      preset: 'single',
      transitionType: 'dissolve',
      transitionDuration: 0.35,
      panelRects,
      sceneTitle: 'پایش دما و یخبندان',
      sceneChip: 'روکش گرافیکی غیرمخرب روی نقشه',
    },
    {
      id: makeId('sc'),
      name: 'جمع‌بندی',
      startTime: t3,
      endTime: dur,
      preset: 'single',
      transitionType: 'dissolve',
      transitionDuration: 0.35,
      panelRects,
      sceneTitle: opts.headerTitle,
      sceneChip: opts.headerChip,
    },
  ];

  const skillEvents: SkillTimelineEvent[] = [
    {
      id: makeId('ev'),
      kind: 'badge',
      startTime: 0.4,
      endTime: Math.max(3, t1 - 0.5),
      label: opts.headerChip || 'نقشه قابل ویرایش',
      color: '#ffb020',
      panelId: basePanel.id,
    },
    {
      id: makeId('ev'),
      kind: 'city',
      startTime: t1 + 0.5,
      endTime: Math.min(dur, t1 + 4.5),
      label: 'شیراز',
      cityName: 'شیراز',
      color: '#ffb020',
      panelId: basePanel.id,
    },
    {
      id: makeId('ev'),
      kind: 'city',
      startTime: Math.min(dur, t1 + 4.2),
      endTime: Math.min(dur, t1 + 8.2),
      label: 'استهبان',
      cityName: 'استهبان',
      color: '#ffb020',
      panelId: basePanel.id,
    },
    {
      id: makeId('ev'),
      kind: 'arrow',
      startTime: Math.max(0, t1 + 1),
      endTime: Math.min(dur, t2 - 0.5),
      label: 'مسیر حرکت سامانه',
      x: 0.52,
      y: 0.48,
      color: '#78e1ff',
      panelId: basePanel.id,
    },
    {
      id: makeId('ev'),
      kind: 'frost',
      startTime: t2,
      endTime: t3,
      label: 'جلوهٔ یخبندان',
      color: '#aae1ff',
      panelId: basePanel.id,
    },
  ];

  const skillFrame: SkillVerticalFrame = {
    enabled: true,
    headerTitle: opts.headerTitle,
    headerChip: opts.headerChip,
    footerBrand: opts.footerBrand,
    showProgressBar: true,
    showLegendBand: true,
  };

  const gisLayers = project.gisLayers.map((l) =>
    l.key === 'fars_border'
      ? { ...l, enabled: true, animated: true, startTime: t1, duration: 3.5, color: '#ffb020' }
      : l
  );

  return {
    duration: dur,
    canvas: {
      ...project.canvas,
      aspectRatio: '9:16',
      width: SKILL_VERTICAL_ZONES.width,
      height: SKILL_VERTICAL_ZONES.height,
      backgroundColor: '#061428',
    },
    panels,
    layoutScenes,
    gisLayers,
    skillEvents,
    skillFrame,
    subtitleStyle: {
      ...project.subtitleStyle,
      positionY: SKILL_VERTICAL_ZONES.subtitleCenterY,
      safeAreaMargin: 56,
    },
    markers: [
      { id: makeId('mk'), time: 0, label: 'شروع سناریو عمودی', color: '#12618e', isChapter: true },
      { id: makeId('mk'), time: t1, label: 'مرز و شهرهای فارس', color: '#875000', isChapter: true },
      { id: makeId('mk'), time: t2, label: 'لایهٔ یخبندان', color: '#0e697b', isChapter: true },
      { id: makeId('mk'), time: t3, label: 'جمع‌بندی', color: '#08764e', isChapter: true },
    ],
  };
}
