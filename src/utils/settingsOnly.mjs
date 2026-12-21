const bundled =
  /^\/src\/assets\/images\/(?:ecmwf_precip_map_1797821057479|gfs_precip_map_1797821057770|ir_satellite_map_1797821058189|radar_reflectivity_map_1797821058986|synoptic_500hpa_map_1797821056639)\.jpg$/;
const embedded = /^\s*(?:blob:|data:)/i;

export function settingsOnly(project) {
  const assets = Array.isArray(project?.mediaAssets) ? project.mediaAssets : [];
  return JSON.parse(
    JSON.stringify(
      {
        ...project,
        mediaAssets: assets.map((a) => ({
          ...a,
          url: typeof a.url === 'string' && bundled.test(a.url) ? a.url : '',
        })),
      },
      (_key, value) => {
        if (typeof value === 'string' && embedded.test(value)) return '';
        if (typeof Blob !== 'undefined' && value instanceof Blob) return undefined;
        return value;
      }
    )
  );
}
