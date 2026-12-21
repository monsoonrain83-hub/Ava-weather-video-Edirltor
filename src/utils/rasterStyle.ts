/** Calibrated scientific rasters keep their original palette in preview and export. */
export function rasterStyle(
  verifiedCalibration: boolean,
  scientificGuard: boolean,
  beforeAfter: boolean,
  effect: string
) {
  const protectedPalette = verifiedCalibration || scientificGuard;
  return {
    applyFilter: !protectedPalette && !beforeAfter,
    drawVignette: !protectedPalette && !beforeAfter && effect === 'vignette',
  };
}
