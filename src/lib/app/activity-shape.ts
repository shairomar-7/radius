// Pure logic for activity lists and detail (no I/O, unit-tested).
import { distanceMiles, LatLng } from "./geo";

export type MyStatus = "host" | "going" | "requested" | "declined" | null;

export interface RawListActivity {
  id: string;
  title: string;
  description: string;
  category: string;
  starts_at: string;
  ends_at: string;
  venue_name: string;
  address: string;
  lat: number;
  lng: number;
  neighborhood?: string;
  capacity: number;
  join_mode: "open" | "request";
  recurrence: string | null;
  status: string;
  host_id: string;
  created_at?: string;
  host: { id: string; display_name: string; avatar_hue: number } | null;
  attendances: { user_id: string; status: string }[];
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  address: string;
  lat: number;
  lng: number;
  neighborhood: string;
  distanceMi: number | null; // from the viewer's home, if known
  capacity: number;
  going: number; // confirmed attendees, not counting the host
  spotsLeft: number;
  requests: number;
  joinMode: "open" | "request";
  recurrence: string | null;
  createdAt: string;
  host: { id: string; name: string; hue: number; rating: number | null; reviews: number };
  myStatus: MyStatus;
}

export interface HostRating {
  rating: number | null;
  reviews: number;
}

export function shapeActivity(a: RawListActivity, userId: string, hostRatings: Map<string, HostRating> = new Map(), home: LatLng | null = null): ActivityItem {
  const going = a.attendances.filter((t) => t.status === "going").length;
  const requests = a.attendances.filter((t) => t.status === "requested").length;
  const mine = a.attendances.find((t) => t.user_id === userId);
  let myStatus: MyStatus = null;
  if (a.host_id === userId) myStatus = "host";
  else if (mine && (mine.status === "going" || mine.status === "requested" || mine.status === "declined")) myStatus = mine.status;
  const hr = hostRatings.get(a.host_id) ?? { rating: null, reviews: 0 };
  return {
    id: a.id,
    title: a.title,
    description: a.description,
    category: a.category,
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    venue: a.venue_name,
    address: a.address,
    lat: a.lat,
    lng: a.lng,
    neighborhood: a.neighborhood ?? "Williamsburg",
    distanceMi: home ? Math.round(distanceMiles(home, a) * 100) / 100 : null,
    capacity: a.capacity,
    going,
    spotsLeft: Math.max(0, a.capacity - going),
    requests,
    joinMode: a.join_mode,
    recurrence: a.recurrence,
    createdAt: a.created_at ?? a.starts_at,
    host: { id: a.host_id, name: a.host?.display_name ?? "Host", hue: a.host?.avatar_hue ?? 150, rating: hr.rating, reviews: hr.reviews },
    myStatus,
  };
}

/** Average host rating per host id from raw rating rows. */
export function hostRatingMap(rows: { ratee_id: string; stars: number }[]): Map<string, HostRating> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    const x = acc.get(r.ratee_id) ?? { sum: 0, n: 0 };
    x.sum += r.stars;
    x.n += 1;
    acc.set(r.ratee_id, x);
  }
  const out = new Map<string, HostRating>();
  for (const [k, { sum, n }] of acc) out.set(k, { rating: Math.round((sum / n) * 10) / 10, reviews: n });
  return out;
}

export type WhenFilter = "all" | "today" | "week" | "weekend";

export interface Filters {
  category: string; // "All" or a category
  query: string;
  when: WhenFilter;
  maxMiles?: number; // radius from home; activities with unknown distance always pass
}

const NY = "America/New_York";
/** Calendar date (YYYY-MM-DD) and weekday (0=Sun) of an instant, in New York. */
export function nyDate(d: Date): { ymd: string; dow: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: NY, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { ymd: `${get("year")}-${get("month")}-${get("day")}`, dow };
}

function daysBetween(aYmd: string, bYmd: string) {
  return Math.round((Date.parse(bYmd + "T00:00:00Z") - Date.parse(aYmd + "T00:00:00Z")) / 86400000);
}

export function matchesWhen(startsAt: string, when: WhenFilter, now: Date): boolean {
  if (when === "all") return true;
  const today = nyDate(now);
  const day = nyDate(new Date(startsAt));
  const diff = daysBetween(today.ymd, day.ymd);
  if (when === "today") return diff === 0;
  if (when === "week") return diff >= 0 && diff < 7;
  // weekend: the coming Sat/Sun (or this one, if today is Sat/Sun)
  const toSat = (6 - today.dow + 7) % 7;
  const satDiff = today.dow === 0 ? -1 : toSat;
  return diff === satDiff || diff === satDiff + 1;
}

export function filterActivities(items: ActivityItem[], f: Filters, now = new Date()): ActivityItem[] {
  const q = f.query.trim().toLowerCase();
  return items.filter(
    (a) =>
      (f.category === "All" || a.category === f.category) &&
      (!q || `${a.title} ${a.category} ${a.venue} ${a.neighborhood} ${a.host.name} ${a.description}`.toLowerCase().includes(q)) &&
      matchesWhen(a.startsAt, f.when, now) &&
      (f.maxMiles === undefined || a.distanceMi === null || a.distanceMi <= f.maxMiles)
  );
}

/** Section label for grouping the feed: "Today", "Tomorrow", or "Saturday, Dec 5". */
export function dayLabel(iso: string, now = new Date()): string {
  const diff = daysBetween(nyDate(now).ymd, nyDate(new Date(iso)).ymd);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return new Intl.DateTimeFormat("en-US", { timeZone: NY, weekday: "long", month: "short", day: "numeric" }).format(new Date(iso));
}

export function groupByDay(items: ActivityItem[], now = new Date()): { label: string; items: ActivityItem[] }[] {
  const groups: { label: string; items: ActivityItem[] }[] = [];
  for (const a of [...items].sort((x, y) => x.startsAt.localeCompare(y.startsAt))) {
    const label = dayLabel(a.startsAt, now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(a);
    else groups.push({ label, items: [a] });
  }
  return groups;
}

export type Tone = "sage" | "peach" | "cream";

/** The one badge a card shows, most important first. */
export function cardBadge(a: ActivityItem): { text: string; tone: Tone } {
  if (a.myStatus === "host") return { text: "You're hosting", tone: "sage" };
  if (a.myStatus === "going") return { text: "You're going", tone: "sage" };
  if (a.myStatus === "requested") return { text: "Request pending", tone: "peach" };
  if (a.spotsLeft === 0) return { text: "Full", tone: "cream" };
  if (a.spotsLeft <= 2) return { text: `${a.spotsLeft} spot${a.spotsLeft === 1 ? "" : "s"} left`, tone: "peach" };
  if (a.joinMode === "request") return { text: "Host approval", tone: "cream" };
  return { text: "Open to all", tone: "sage" };
}

/** What the main button on the detail screen should offer. */
export type PrimaryAction = "rsvp" | "request" | "cancel_rsvp" | "cancel_request" | "manage" | "full" | "declined" | "past";

export function primaryAction(a: ActivityItem, now = new Date()): PrimaryAction {
  if (a.myStatus === "host") return "manage";
  if (new Date(a.startsAt) <= now) return "past";
  if (a.myStatus === "going") return "cancel_rsvp";
  if (a.myStatus === "requested") return "cancel_request";
  if (a.myStatus === "declined") return "declined";
  if (a.spotsLeft === 0) return "full";
  return a.joinMode === "open" ? "rsvp" : "request";
}

export type SortKey = "soonest" | "closest" | "rating" | "popular" | "spots" | "newest";

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "soonest", label: "Soonest" },
  { key: "closest", label: "Closest to home" },
  { key: "rating", label: "Top-rated host" },
  { key: "popular", label: "Most people going" },
  { key: "spots", label: "Most spots open" },
  { key: "newest", label: "Newly added" },
];

/** Sort a copy of the list. Ties (and missing values, which go last) fall back to soonest first. */
export function sortActivities(items: ActivityItem[], key: SortKey): ActivityItem[] {
  const bySoonest = (a: ActivityItem, b: ActivityItem) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id);
  const nullsLast = (x: number | null, y: number | null, desc: boolean) => {
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return desc ? y - x : x - y;
  };
  const cmp: Record<SortKey, (a: ActivityItem, b: ActivityItem) => number> = {
    soonest: () => 0,
    closest: (a, b) => nullsLast(a.distanceMi, b.distanceMi, false),
    rating: (a, b) => nullsLast(a.host.rating, b.host.rating, true) || b.host.reviews - a.host.reviews,
    popular: (a, b) => b.going - a.going,
    spots: (a, b) => b.spotsLeft - a.spotsLeft,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  return [...items].sort((a, b) => cmp[key](a, b) || bySoonest(a, b));
}

export interface MyActivities {
  toReview: ActivityItem[]; // hosting, with pending requests
  hosting: ActivityItem[];
  going: ActivityItem[];
  requested: ActivityItem[];
  declined: ActivityItem[];
  pendingRequests: number; // total across hosted activities
}

/** Split the viewer's upcoming activities into My Activities sections (each soonest first). */
export function groupMine(items: ActivityItem[]): MyActivities {
  const s = sortActivities(items, "soonest");
  const hosting = s.filter((a) => a.myStatus === "host");
  return {
    toReview: hosting.filter((a) => a.requests > 0),
    hosting,
    going: s.filter((a) => a.myStatus === "going"),
    requested: s.filter((a) => a.myStatus === "requested"),
    declined: s.filter((a) => a.myStatus === "declined"),
    pendingRequests: hosting.reduce((n, a) => n + a.requests, 0),
  };
}
