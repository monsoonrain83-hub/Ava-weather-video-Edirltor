import { CustomGeoJsonFeature } from '../types/studio';

// Normalized [x, y] coordinates aligned to the generated Iran synoptic/precip maps
export const IRAN_BORDER_POLY: Array<[number, number]> = [
  [0.16, 0.08], [0.22, 0.14], [0.28, 0.12], [0.35, 0.18], [0.43, 0.24],
  [0.54, 0.21], [0.64, 0.15], [0.76, 0.17], [0.80, 0.29], [0.78, 0.45],
  [0.82, 0.62], [0.79, 0.80], [0.69, 0.88], [0.57, 0.82], [0.47, 0.81],
  [0.37, 0.72], [0.29, 0.62], [0.26, 0.50], [0.21, 0.36], [0.18, 0.21],
];

// Fars Province polygon (normalized coordinates relative to Iran map viewport)
export const FARS_BORDER_POLY: Array<[number, number]> = [
  [0.415, 0.605],
  [0.455, 0.585],
  [0.505, 0.602],
  [0.542, 0.642],
  [0.556, 0.698],
  [0.535, 0.742],
  [0.492, 0.762],
  [0.448, 0.752],
  [0.418, 0.715],
  [0.402, 0.662],
  [0.406, 0.626],
];

export interface GeoCity {
  name: string;
  en: string;
  lat: number;
  lon: number;
  x: number; // normalized map coordinate
  y: number;
  isCapital?: boolean;
}

export const FARS_CITIES: GeoCity[] = [
  { name: 'شیراز', en: 'Shiraz', lat: 29.5918, lon: 52.5837, x: 0.468, y: 0.668, isCapital: true },
  { name: 'استهبان', en: 'Estahban', lat: 29.1265, lon: 54.0419, x: 0.514, y: 0.678 },
  { name: 'فسا', en: 'Fasa', lat: 28.9383, lon: 53.6482, x: 0.496, y: 0.694 },
  { name: 'جهرم', en: 'Jahrom', lat: 28.5000, lon: 53.5605, x: 0.486, y: 0.716 },
  { name: 'مرودشت', en: 'Marvdasht', lat: 29.8742, lon: 52.8025, x: 0.476, y: 0.646 },
  { name: 'کازرون', en: 'Kazerun', lat: 29.6195, lon: 51.6541, x: 0.432, y: 0.672 },
  { name: 'آباده', en: 'Abadeh', lat: 31.1608, lon: 52.6506, x: 0.468, y: 0.606 },
  { name: 'لار', en: 'Lar', lat: 27.6834, lon: 54.3413, x: 0.514, y: 0.742 },
  { name: 'داراب', en: 'Darab', lat: 28.7519, lon: 54.5444, x: 0.528, y: 0.706 },
];

// Active Mediterranean/Sudanese storm track arrow path
export const STORM_TRACK_PATH: Array<[number, number]> = [
  [0.22, 0.58],
  [0.31, 0.56],
  [0.40, 0.59],
  [0.48, 0.64],
  [0.57, 0.56],
  [0.68, 0.46],
];

// Moisture transport corridor from Arabian Sea / Persian Gulf
export const MOISTURE_PATH: Array<[number, number]> = [
  [0.58, 0.88],
  [0.52, 0.79],
  [0.47, 0.71],
  [0.43, 0.62],
  [0.37, 0.50],
];

// Cold air advection path from northwest
export const COLD_AIR_PATH: Array<[number, number]> = [
  [0.24, 0.14],
  [0.30, 0.28],
  [0.36, 0.42],
  [0.44, 0.54],
];

// Jet stream upper corridor
export const JET_STREAM_PATH: Array<[number, number]> = [
  [0.10, 0.46],
  [0.25, 0.52],
  [0.38, 0.62],
  [0.52, 0.58],
  [0.68, 0.42],
  [0.88, 0.34],
];

export const SNOW_ZONE_POLY: Array<[number, number]> = [
  [0.32, 0.34], [0.38, 0.39], [0.43, 0.48], [0.47, 0.57],
  [0.45, 0.61], [0.39, 0.54], [0.34, 0.44], [0.29, 0.38],
];

export const WARNING_YELLOW_POLY: Array<[number, number]> = [
  [0.35, 0.46], [0.46, 0.52], [0.56, 0.60], [0.59, 0.72],
  [0.50, 0.78], [0.40, 0.74], [0.33, 0.60],
];

export const WARNING_ORANGE_POLY: Array<[number, number]> = [
  [0.39, 0.53], [0.47, 0.58], [0.53, 0.64], [0.54, 0.71],
  [0.47, 0.74], [0.41, 0.68], [0.38, 0.60],
];

export const WARNING_RED_POLY: Array<[number, number]> = [
  [0.42, 0.59], [0.48, 0.62], [0.50, 0.67], [0.46, 0.70], [0.41, 0.65],
];

export const PRESSURE_CENTERS = [
  { type: 'L' as const, label: '548 dam', x: 0.52, y: 0.49 },
  { type: 'H' as const, label: '582 dam', x: 0.24, y: 0.76 },
  { type: 'H' as const, label: '576 dam', x: 0.78, y: 0.26 },
];

export const METEOROLOGY_GLOSSARY: Array<[string, string]> = [
  ['اکمو', 'ECMWF'],
  ['جی اف اس', 'GFS'],
  ['ای سی ام دابلیو اف', 'ECMWF'],
  ['هکتو پاسکال', 'هکتوپاسکال'],
  ['سلول بسته', 'سلول بسته (Cut-off Low)'],
  ['جت استریم', 'جت‌استریم'],
  ['فارس', 'استان فارس'],
  ['مادون قرمز', 'مادون‌قرمز'],
  ['مه گرفتگی', 'مه‌گرفتگی'],
  ['گرد و غبار', 'گردوغبار'],
];

/**
 * Parses uploaded GeoJSON text into normalized features bound to the map coordinate frame.
 * Defaults assume Iran bounding box (lon 44..64, lat 25..40) when raw lon/lat coordinates are detected.
 */
export function parseGeoJsonToFeatures(rawJson: string, fallbackColor = '#38bdf8'): CustomGeoJsonFeature[] {
  const parsed = JSON.parse(rawJson) as {
    type?: string;
    features?: Array<{
      properties?: { name?: string; title?: string; color?: string };
      geometry?: { type?: string; coordinates?: unknown };
    }>;
  };

  const features = Array.isArray(parsed.features) ? parsed.features : [];
  const results: CustomGeoJsonFeature[] = [];

  const normLonLat = (lon: number, lat: number): [number, number] => {
    if (lon >= 0 && lon <= 1 && lat >= 0 && lat <= 1) return [lon, lat];
    const x = Math.min(0.95, Math.max(0.05, (lon - 40) / 28));
    const y = Math.min(0.95, Math.max(0.05, 1 - (lat - 22) / 20));
    return [x, y];
  };

  features.forEach((f, idx) => {
    const geom = f.geometry;
    if (!geom || !geom.coordinates) return;
    const name = f.properties?.name || f.properties?.title || `عوارض GIS ${idx + 1}`;
    const color = f.properties?.color || fallbackColor;

    if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const [lon, lat] = geom.coordinates as [number, number];
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'Point', coordinates: [normLonLat(lon, lat)], color });
    } else if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      const coords = (geom.coordinates as Array<[number, number]>).map(([lo, la]) => normLonLat(lo, la));
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'LineString', coordinates: coords, color });
    } else if (geom.type === 'Polygon' && Array.isArray(geom.coordinates) && Array.isArray(geom.coordinates[0])) {
      const ring = (geom.coordinates[0] as Array<[number, number]>).map(([lo, la]) => normLonLat(lo, la));
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'Polygon', coordinates: ring, color });
    }
  });

  return results;
}
