import type { AIActionPayload, AIResponsePayload, LayoutPresetKey } from '../types/studio';

export const LOCAL_QUICK_COMMANDS = [
  'چیدمان را به ۲ پنل افقی تغییر بده و همگام کن',
  'چیدمان را به ۴ پنل تغییر بده',
  'چیدمان را به ۵ پنل تغییر بده',
  'نسبت تصویر را برای اینستاگرام عمودی کن',
  'مرز استان فارس را روشن کن',
  'پنل ۱ را ۲ برابر زوم کن',
  'شهر استهبان را برجسته کن',
  'یک نشانگر روی تایم‌لاین بگذار',
] as const;

function normalize(s: string) {
  return s
    .normalize('NFKC')
    .replace(/[\u200c\u200e\u200f]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) - (d < '۰' ? 0x660 : 0x6f0)))
    .replace(/[.!؟،]+$/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function localEditCommands(input: string, cursor: number): AIResponsePayload | null {
  const s = normalize(input);
  if (!s || s.length > 160) return null;
  const actions: AIActionPayload[] = [];

  const layout =
    /^چیدمان را به (1|2|3|4|5|یک|دو|سه|چهار|پنج) پنل(?: (افقی|عمودی))? تغییر بده( و همگام کن)?$/.exec(s);
  const ratio = /^نسبت تصویر را برای (اینستاگرام عمودی|یوتیوب افقی|پست مربع) کن$/.exec(s);
  const zoomMatch = /^پنل ([1-5]) را (\d+(?:\.\d+)?) برابر زوم کن$/.exec(s);
  const cityMatch = /^شهر (.+) را برجسته کن$/.exec(s);
  const subMatch = /^زیرنویس (.+)$/.exec(s);

  if (layout) {
    const count = ['یک', 'دو', 'سه', 'چهار', 'پنج'].indexOf(layout[1]) + 1 || Number(layout[1]);
    if ((layout[2] && count !== 2) || (layout[3] && count < 2)) return null;
    const layouts: LayoutPresetKey[] = [
      'single',
      layout[2] === 'عمودی' ? 'split_v' : 'split_h',
      'triple',
      'quad',
      'five_grid',
    ];
    actions.push({ type: 'set_layout', layoutPreset: layouts[count - 1], label: `چیدمان ${count} پنل` });
    if (layout[3]) actions.push({ type: 'toggle_linked_view', enabled: true, label: 'همگام‌سازی دوربین دو پنل اول' });
  } else if (ratio) {
    const ratios = { 'اینستاگرام عمودی': '9:16', 'یوتیوب افقی': '16:9', 'پست مربع': '1:1' } as const;
    actions.push({
      type: 'set_aspect_ratio',
      aspectRatio: ratios[ratio[1] as keyof typeof ratios],
      label: ratio[1],
    });
  } else if (s === 'مرز استان فارس را روشن کن' || s === 'مرز فارس را روشن کن') {
    actions.push({ type: 'enable_gis_layer', layerKey: 'fars_border', enabled: true, animated: true, label: 'فعال‌سازی مرز استان فارس' });
  } else if (s === 'مرز استان فارس را خاموش کن' || s === 'مرز فارس را خاموش کن') {
    actions.push({ type: 'enable_gis_layer', layerKey: 'fars_border', enabled: false, animated: false, label: 'مخفی‌کردن مرز استان فارس' });
  } else if (zoomMatch) {
    const panelIndex = Number(zoomMatch[1]) - 1;
    const zoom = Math.min(6, Math.max(1, Number(zoomMatch[2])));
    actions.push({ type: 'zoom_panel', panelIndex, zoom, addKeyframe: true, targetTime: cursor, label: `زوم ×${zoom} پنل ${panelIndex + 1}` });
  } else if (cityMatch) {
    const cityName = cityMatch[1].trim();
    actions.push({ type: 'highlight_city', cityName, label: `برجسته‌سازی ${cityName}` });
  } else if (subMatch && subMatch[1].trim().length >= 2) {
    actions.push({ type: 'add_subtitle', text: subMatch[1].trim(), startSec: cursor, durationSec: 4, label: 'افزودن زیرنویس در مکان‌نما' });
  } else if (s === 'یک نشانگر روی تایم لاین بگذار' && Number.isFinite(cursor) && cursor >= 0) {
    actions.push({ type: 'add_marker', label: 'نشانگر تدوین', timeSec: cursor });
  } else {
    return null;
  }

  return {
    summary: 'دستور محلی آمادهٔ اعمال است (پردازش کاملاً داخل مرورگر، بدون ارسال داده به بیرون).',
    actions,
  };
}
