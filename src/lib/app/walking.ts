// Walking distance along real streets (not straight-line), via the FOSSGIS OSRM foot router
// (OpenStreetMap data, free, no API key). Pure helpers + one fetch with timeout and fallback.

import { distanceMiles, LatLng } from "./geo";

export const DEFAULT_ROUTER_BASE = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
// Overridable for local testing against a mock router.
export const ROUTER_BASE = process.env.WALK_ROUTER_URL || DEFAULT_ROUTER_BASE;
const METERS_PER_MILE = 1609.344;

export interface Walk {
  meters: number;
  seconds: number;
}

/** OSRM wants lng,lat order. */
export function routeUrl(from: LatLng, to: LatLng): string {
  const f = (p: LatLng) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`;
  return `${ROUTER_BASE}/${f(from)};${f(to)}?overview=false&alternatives=false&steps=false`;
}

/** Parse an OSRM /route response. Returns null unless it's a valid walking route. */
export function parseRoute(body: unknown): Walk | null {
  const b = body as { code?: string; routes?: { distance?: number; duration?: number }[] } | null;
  const r = b?.code === "Ok" ? b.routes?.[0] : undefined;
  if (!r || typeof r.distance !== "number" || typeof r.duration !== "number" || !Number.isFinite(r.distance) || r.distance < 0) return null;
  return { meters: r.distance, seconds: r.duration };
}

/** "450 ft walk · 2 min" / "0.62 mi walk · 13 min" / "4.3 mi walk · 1 hr 25 min" */
export function fmtWalk(w: Walk): string {
  const mi = w.meters / METERS_PER_MILE;
  const dist = mi < 0.1 ? `${Math.max(10, Math.round((w.meters * 3.28084) / 10) * 10)} ft` : mi < 10 ? `${mi.toFixed(2)} mi` : `${mi.toFixed(1)} mi`;
  const mins = Math.max(1, Math.round(w.seconds / 60));
  const time = mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} hr${mins % 60 ? ` ${mins % 60} min` : ""}`;
  return `${dist} walk · ${time}`;
}

/** Fallback label when routing is unavailable — clearly marked as approximate straight-line. */
export function fmtApprox(from: LatLng, to: LatLng): string {
  const mi = distanceMiles(from, to);
  return `≈ ${mi < 0.1 ? "0.1" : mi.toFixed(1)} mi away (straight line)`;
}

/**
 * Walking route home → venue. Cached for a day on the server (Next data cache); 3 s timeout.
 * Returns null on any failure so the page never breaks because the router is slow or down.
 */
export async function walkingRoute(from: LatLng, to: LatLng, fetchImpl: typeof fetch = fetch): Promise<Walk | null> {
  try {
    const res = await fetchImpl(routeUrl(from, to), {
      signal: AbortSignal.timeout(3000),
      headers: { "User-Agent": "Radius (Cornell Tech Product Studio demo)" },
      next: { revalidate: 86400 },
    } as RequestInit);
    if (!res.ok) return null;
    return parseRoute(await res.json());
  } catch {
    return null;
  }
}
