// Distances and the discovery radius. Pure functions (unit-tested).

export const RADIUS_MIN = 0.1;
export const RADIUS_MAX = 10;
export const RADIUS_DEFAULT = 2;
/** The slider is logarithmic: positions 0..SLIDER_STEPS map to RADIUS_MIN..RADIUS_MAX. */
export const SLIDER_STEPS = 1000;

export interface LatLng {
  lat: number;
  lng: number;
}

/** Great-circle distance in miles. */
export function distanceMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Snap (0.1 mi steps under 1 mi, 0.5 mi steps above) and keep within 0.1–10 mi. Bad input → default. */
export function clampRadius(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  if (!Number.isFinite(n)) return RADIUS_DEFAULT;
  const c = Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, n));
  const snapped = c < 1 ? Math.round(c * 10) / 10 : Math.round(c * 2) / 2;
  return Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, snapped));
}

const LOG_SPAN = Math.log(RADIUS_MAX / RADIUS_MIN);

/** Slider position (0..SLIDER_STEPS) → snapped miles. */
export function sliderToMiles(pos: number): number {
  const t = Math.min(1, Math.max(0, pos / SLIDER_STEPS));
  return clampRadius(RADIUS_MIN * Math.exp(t * LOG_SPAN));
}

/** Miles → slider position (0..SLIDER_STEPS). */
export function milesToSlider(mi: number): number {
  return Math.round((Math.log(clampRadius(mi) / RADIUS_MIN) / LOG_SPAN) * SLIDER_STEPS);
}

/** "0.3 mi" / "2 mi" / "2.5 mi" */
export const fmtRadius = (mi: number) => `${Number.isInteger(mi) ? mi : mi.toFixed(1)} mi`;

export const milesToMeters = (mi: number) => mi * 1609.344;

/** "0.4 mi" / "2.3 mi" / "12 mi" */
export function fmtMiles(mi: number | null | undefined): string {
  if (mi === null || mi === undefined || !Number.isFinite(mi)) return "";
  if (mi < 0.1) return "< 0.1 mi";
  return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`;
}
