// Pure logic for creating an activity: NY-time conversion, defaults, place suggestions, validation.

import { CATEGORIES, TEMPLATES, type Category } from "../seed/templates";
import { NEARBY_PLACES, PLACES, PLACE_BY_KEY, type Place } from "../seed/places";
import { distanceMiles, type LatLng } from "./geo";

const NY = "America/New_York";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Offset of New York from UTC (minutes, e.g. -300 in winter, -240 in summer) at a given instant. */
function nyOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: NY, timeZoneName: "longOffset" }).formatToParts(at);
  const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-05:00"; // "GMT-05:00"
  const m = tz.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return -300;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** "2026-12-05" + "10:30" (New York wall clock) → the UTC instant. Handles DST. Null if invalid. */
export function nyLocalToDate(date: string, time: string): Date | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? "");
  const tm = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  if (!dm || !tm) return null;
  const [y, mo, d, h, mi] = [+dm[1], +dm[2], +dm[3], +tm[1], +tm[2]];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  const check = new Date(asUtc);
  if (check.getUTCDate() !== d || check.getUTCMonth() !== mo - 1) return null; // e.g. Feb 31
  // Two passes so the offset is the one in effect at the resulting instant (DST edges).
  let t = asUtc - nyOffsetMinutes(new Date(asUtc)) * 60000;
  t = asUtc - nyOffsetMinutes(new Date(t)) * 60000;
  return new Date(t);
}

/** New York calendar date (YYYY-MM-DD) and weekday of an instant. */
export function nyYmd(at: Date): { ymd: string; dow: number } {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: NY, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(at);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { ymd: `${g("year")}-${g("month")}-${g("day")}`, dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")) };
}

/** Form defaults: the coming Saturday (never today) at 10:00, 90 min, 8 people, open. */
export function defaultForm(now = new Date()) {
  const { ymd, dow } = nyYmd(now);
  const add = ((6 - dow + 7) % 7) || 7;
  const d = new Date(Date.parse(ymd + "T12:00:00Z") + add * 86400000);
  return { date: d.toISOString().slice(0, 10), time: "10:00", durationMin: 90, capacity: 8, joinMode: "open" as const, weekly: false };
}

/**
 * Places that suit a category (from the templates' allowed place kinds). Best fit first — a kind
 * listed earlier by a template is a better fit (dog run before lawn for Pets), then kinds that suit
 * more of the category's activities (fields before the bowling alley for Sports) — then nearest.
 */
export function suggestPlaces(category: string, home: LatLng | null): Place[] {
  const rank = new Map<string, number>(); // best position a template lists this kind at (0 = primary)
  const uses = new Map<string, number>(); // how many of the category's activities suit this kind
  for (const t of TEMPLATES.filter((x) => x.category === category))
    t.kinds.forEach((k, i) => {
      rank.set(k, Math.min(rank.get(k) ?? 99, i));
      uses.set(k, (uses.get(k) ?? 0) + 1);
    });
  const fit = [...PLACES, ...NEARBY_PLACES].filter((p) => rank.has(p.kind));
  const dist = (p: Place) => (home ? distanceMiles(home, p) : 0);
  return fit.sort((a, b) => rank.get(a.kind)! - rank.get(b.kind)! || uses.get(b.kind)! - uses.get(a.kind)! || dist(a) - dist(b));
}

export const DURATIONS = [30, 45, 60, 90, 120, 150, 180];

export interface NewActivityInput {
  title: string;
  category: string;
  description: string;
  date: string;
  time: string;
  durationMin: number | string;
  capacity: number | string;
  joinMode: string;
  weekly: boolean | string;
  placeKey: string; // a known place key, or "custom"
  customName?: string;
  customAddress?: string;
  customLat?: number | string;
  customLng?: number | string;
}

export interface NewActivity {
  title: string;
  category: Category;
  description: string;
  starts_at: string;
  ends_at: string;
  venue_name: string;
  address: string;
  lat: number;
  lng: number;
  neighborhood: string;
  capacity: number;
  join_mode: "open" | "request";
  recurrence: string | null;
}

export type FieldErrors = Partial<Record<"title" | "category" | "description" | "date" | "time" | "duration" | "capacity" | "place", string>>;

const NYC = { south: 40.47, north: 40.93, west: -74.27, east: -73.68 };

/** Validate and normalise the form. Returns the row to insert, or per-field errors. */
export function validateNewActivity(input: NewActivityInput, now = new Date()): { ok: true; value: NewActivity } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const title = String(input.title ?? "").trim().replace(/\s+/g, " ");
  if (title.length < 3) errors.title = "Give it a name (at least 3 characters).";
  else if (title.length > 80) errors.title = "Keep the name under 80 characters.";

  const category = String(input.category ?? "") as Category;
  if (!CATEGORIES.includes(category)) errors.category = "Pick a category.";

  const description = String(input.description ?? "").trim();
  if (description.length > 1000) errors.description = "Keep the description under 1,000 characters.";

  const start = nyLocalToDate(String(input.date), String(input.time));
  if (!start) errors.date = "Pick a valid date and time.";
  else if (start.getTime() < now.getTime() + 15 * 60000) errors.date = "Pick a time at least 15 minutes from now.";
  else if (start.getTime() > now.getTime() + 180 * 86400000) errors.date = "Pick a date within the next 6 months.";

  const duration = Number(input.durationMin);
  if (!Number.isInteger(duration) || duration < 15 || duration > 600) errors.duration = "Length must be between 15 minutes and 10 hours.";

  const capacity = Number(input.capacity);
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) errors.capacity = "Group size must be between 2 and 50.";

  const joinMode = input.joinMode === "request" ? "request" : "open";
  const weekly = input.weekly === true || input.weekly === "true" || input.weekly === "on";

  let place: { name: string; address: string; lat: number; lng: number; neighborhood: string } | null = null;
  if (input.placeKey === "custom") {
    const name = String(input.customName ?? "").trim();
    const lat = Number(input.customLat);
    const lng = Number(input.customLng);
    if (name.length < 2) errors.place = "Name the meeting place.";
    else if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < NYC.south || lat > NYC.north || lng < NYC.west || lng > NYC.east)
      errors.place = "Tap the map to drop a pin in New York City.";
    else place = { name: name.slice(0, 120), address: String(input.customAddress ?? "").trim().slice(0, 160), lat, lng, neighborhood: "Williamsburg" };
  } else {
    const p = PLACE_BY_KEY.get(String(input.placeKey ?? ""));
    if (!p) errors.place = "Choose where you’ll meet.";
    else place = { name: p.name, address: p.address, lat: p.lat, lng: p.lng, neighborhood: p.neighborhood ?? "Williamsburg" };
  }

  if (Object.keys(errors).length || !start || !place) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      category,
      description,
      starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + duration * 60000).toISOString(),
      venue_name: place.name,
      address: place.address,
      lat: place.lat,
      lng: place.lng,
      neighborhood: place.neighborhood,
      capacity,
      join_mode: joinMode,
      recurrence: weekly ? `Every ${DAYS[nyYmd(start).dow]}` : null,
    },
  };
}
