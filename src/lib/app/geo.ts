// Distances and the discovery radius. Pure functions (unit-tested).

export const RADIUS_MIN = 1;
export const RADIUS_MAX = 10;
export const RADIUS_DEFAULT = 2;
export const RADIUS_STEP = 0.5;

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

/** Snap to the slider's step and keep within 1–10 mi. Bad input → default. */
export function clampRadius(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  if (!Number.isFinite(n)) return RADIUS_DEFAULT;
  const snapped = Math.round(n / RADIUS_STEP) * RADIUS_STEP;
  return Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, snapped));
}

export const milesToMeters = (mi: number) => mi * 1609.344;

/** "0.4 mi" / "2.3 mi" / "12 mi" */
export function fmtMiles(mi: number | null | undefined): string {
  if (mi === null || mi === undefined || !Number.isFinite(mi)) return "";
  if (mi < 0.1) return "< 0.1 mi";
  return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`;
}
