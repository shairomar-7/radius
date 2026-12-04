// The demo world: Omar (the presenter), ~18 neighbors, 30 upcoming Williamsburg activities and a
// history of past ones with ratings. Everything is deterministic so every reset looks identical.
// Times are stored as *relative* specs and resolved against "today" in New York at reset time,
// so the demo never goes stale.

import { createHash } from "crypto";
import { PLACE_BY_KEY } from "./places";
import { TEMPLATE_BY_KEY, Category } from "./templates";

export const DEMO_EMAIL = "omar@radius.demo";
export const DEMO_PASSWORD = "radius-demo";
export const TZ = "America/New_York";

/** Omar's home: The Berkley, 223 N 8th St (between Roebling St & Driggs Ave). */
export const HOME = { address: "The Berkley · 223 N 8th St", lat: 40.7201, lng: -73.9546 };

/** When an activity happens, relative to reset day. */
export type When =
  | { weekday: number; week: number; h: number; m: number } // next <weekday> (+week weeks); week<0 = past
  | { day: number; h: number; m: number }; // N days from today

export interface SeedUser {
  id: string;
  key: string;
  email: string | null;
  displayName: string;
  bio: string;
  interests: string[];
  hue: number;
  isDemo: boolean;
  home: { address: string; lat: number; lng: number } | null;
}

export interface SeedActivity {
  id: string;
  key: string;
  hostId: string;
  template: string;
  title: string;
  description: string;
  category: Category;
  place: string;
  venueName: string;
  address: string;
  lat: number;
  lng: number;
  neighborhood: string;
  when: When;
  durationMin: number;
  capacity: number;
  joinMode: "open" | "request";
  recurrence: string | null;
  status: "open" | "completed";
}

export interface SeedAttendance {
  activityId: string;
  userId: string;
  status: "going" | "requested";
}

export interface SeedRating {
  activityId: string;
  raterId: string;
  rateeId: string;
  role: "host" | "attendee";
  stars: number;
  comment: string | null;
}

export interface Seed {
  users: SeedUser[];
  activities: SeedActivity[];
  attendances: SeedAttendance[];
  ratings: SeedRating[];
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Stable UUID from a string (UUID-v5-shaped, sha1-based). */
export function stableId(name: string): string {
  const h = createHash("sha1").update(`radius-demo:${name}`).digest("hex");
  const v = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- people ----------
const PEOPLE: Omit<SeedUser, "id" | "email" | "isDemo" | "home">[] = [
  { key: "omar", displayName: "Omar Shair", bio: "Cornell Tech grad student, new-ish to Williamsburg. I host the Sunday run club and never miss chess night.", interests: ["Running", "Chess", "Photography", "Coffee", "Board games"], hue: 150 },
  { key: "maya", displayName: "Maya Reyes", bio: "Pottery, plants, and long walks with my dog Pico.", interests: ["Pottery", "Dogs", "Walking"], hue: 20 },
  { key: "jordan", displayName: "Jordan Kim", bio: "Soccer every Saturday, trivia every Tuesday.", interests: ["Soccer", "Trivia"], hue: 210 },
  { key: "priya", displayName: "Priya Mehta", bio: "Product designer. Learning Spanish, badly.", interests: ["Languages", "Sketching", "Coffee"], hue: 300 },
  { key: "diego", displayName: "Diego Torres", bio: "Cook, climber, recovering night owl.", interests: ["Cooking", "Climbing"], hue: 35 },
  { key: "aisha", displayName: "Aisha Okafor", bio: "Morning yoga, evening books.", interests: ["Yoga", "Books"], hue: 340 },
  { key: "theo", displayName: "Theo Brooks", bio: "Moved from Chicago in August. Board games are my love language.", interests: ["Board games", "Bowling"], hue: 260 },
  { key: "lena", displayName: "Lena Park", bio: "Film photographer and coffee snob.", interests: ["Photography", "Coffee"], hue: 190 },
  { key: "marcus", displayName: "Marcus Wright", bio: "Ultimate frisbee captain. Friendly, I promise.", interests: ["Ultimate", "Running"], hue: 120 },
  { key: "yuki", displayName: "Yuki Nakamura", bio: "Writer. Quiet hours and loud dumplings.", interests: ["Writing", "Cooking"], hue: 0 },
  { key: "nadia", displayName: "Nadia Chen", bio: "Runner, reader, waterfront regular.", interests: ["Running", "Books"], hue: 170 },
  { key: "kofi", displayName: "Kofi Adeyemi", bio: "Chess, jazz, and the occasional bridge run.", interests: ["Chess", "Running"], hue: 45 },
  { key: "ines", displayName: "Inés Diaz", bio: "Spanish teacher by day, supper club host by night.", interests: ["Cooking", "Languages"], hue: 10 },
  { key: "sam", displayName: "Sam Lopez", bio: "Dog dad to two corgis.", interests: ["Dogs", "Walking"], hue: 80 },
  { key: "hana", displayName: "Hana Shah", bio: "Bouldering and sketchbooks.", interests: ["Climbing", "Sketching"], hue: 280 },
  { key: "ben", displayName: "Ben Wright", bio: "Trivia nerd. Music round specialist.", interests: ["Trivia", "Music"], hue: 230 },
  { key: "alma", displayName: "Alma Ruiz", bio: "New to NYC, saying yes to everything.", interests: ["Yoga", "Walking", "Coffee"], hue: 320 },
  { key: "dev", displayName: "Dev Patel", bio: "Engineer, amateur potter, pro snacker.", interests: ["Pottery", "Board games"], hue: 100 },
  { key: "owen", displayName: "Owen Miller", bio: "Bowling league treasurer (self-appointed).", interests: ["Bowling", "Soccer"], hue: 60 },
];

// ---------- upcoming activities (30) ----------
type Spec = { key: string; t: string; p: string; host: string; when: When; cap: number; mode?: "open" | "request"; rec?: boolean; title?: string; desc?: string };

const UPCOMING: Spec[] = [
  // Omar hosts (3)
  { key: "omar-run", t: "run-club", p: "mccarren-track", host: "omar", when: { weekday: 0, week: 0, h: 9, m: 0 }, cap: 12, rec: true },
  { key: "omar-chess", t: "chess", p: "leonard-library", host: "omar", when: { weekday: 4, week: 0, h: 18, m: 30 }, cap: 8, mode: "request", rec: true },
  { key: "omar-photo", t: "photo-walk", p: "domino-park", host: "omar", when: { weekday: 6, week: 1, h: 16, m: 0 }, cap: 10, rec: false },
  // Demo targets
  // Demo targets are tomorrow evening / in 3 days, so they're still upcoming whenever the demo is
  // reset (even the night before) and presented (any time the next day before 5:30 pm).
  { key: "demo-rsvp", t: "dog-walk", p: "mccarren-dogrun", host: "sam", when: { day: 1, h: 17, m: 30 }, cap: 10 },
  { key: "demo-request", t: "supper-club", p: "kitchen-havemeyer", host: "ines", when: { day: 3, h: 19, m: 30 }, cap: 10, mode: "request" },
  // Everyone else
  { key: "soccer-sat", t: "pickup-soccer", p: "mccarren-field", host: "jordan", when: { weekday: 6, week: 0, h: 10, m: 0 }, cap: 16, rec: true },
  { key: "ultimate", t: "ultimate", p: "bushwick-inlet", host: "marcus", when: { weekday: 3, week: 0, h: 18, m: 0 }, cap: 14, rec: true },
  { key: "kickball", t: "kickball", p: "bushwick-inlet", host: "owen", when: { weekday: 6, week: 1, h: 13, m: 0 }, cap: 18 },
  { key: "bowling", t: "bowling", p: "bowling-wythe", host: "owen", when: { weekday: 1, week: 0, h: 19, m: 30 }, cap: 12, rec: true },
  { key: "sunset-run", t: "sunset-run", p: "mpj-park", host: "nadia", when: { weekday: 2, week: 0, h: 16, m: 15 }, cap: 12, rec: true },
  { key: "bridge-run", t: "bridge-run", p: "wburg-bridge", host: "kofi", when: { weekday: 5, week: 0, h: 7, m: 0 }, cap: 10, rec: true },
  { key: "intervals", t: "intervals", p: "mccarren-track", host: "marcus", when: { weekday: 2, week: 0, h: 19, m: 0 }, cap: 15, rec: true },
  { key: "park-yoga", t: "park-yoga", p: "mccarren-lawn", host: "aisha", when: { weekday: 6, week: 0, h: 8, m: 30 }, cap: 15, rec: true },
  { key: "waterfront-yoga", t: "park-yoga", p: "grand-ferry", host: "alma", when: { weekday: 0, week: 1, h: 8, m: 0 }, cap: 12 },
  { key: "studio-yoga", t: "studio-yoga", p: "yoga-driggs", host: "aisha", when: { weekday: 3, week: 0, h: 19, m: 0 }, cap: 10, mode: "request", rec: true },
  { key: "bouldering", t: "bouldering", p: "climb-metro", host: "hana", when: { weekday: 1, week: 1, h: 18, m: 30 }, cap: 8, rec: true },
  { key: "cooper-walk", t: "park-walk", p: "cooper-park", host: "alma", when: { weekday: 0, week: 0, h: 11, m: 0 }, cap: 12 },
  { key: "sternberg-walk", t: "park-walk", p: "sternberg-park", host: "maya", when: { weekday: 3, week: 1, h: 17, m: 30 }, cap: 10, title: "Walk in the Park (stroller-friendly)" },
  { key: "picnic", t: "picnic", p: "mccarren-lawn", host: "lena", when: { weekday: 0, week: 1, h: 13, m: 0 }, cap: 14 },
  { key: "puppy", t: "puppy-social", p: "cooper-dogrun", host: "maya", when: { weekday: 6, week: 1, h: 9, m: 30 }, cap: 10 },
  { key: "board-games", t: "board-games", p: "games-grand", host: "theo", when: { weekday: 4, week: 0, h: 19, m: 30 }, cap: 10, rec: true },
  { key: "trivia", t: "trivia", p: "bar-berry", host: "ben", when: { weekday: 2, week: 1, h: 20, m: 0 }, cap: 6, mode: "request", rec: true },
  { key: "trivia-2", t: "trivia", p: "bar-bedford", host: "jordan", when: { weekday: 2, week: 0, h: 20, m: 0 }, cap: 6, rec: true, title: "Tuesday Trivia Squad" },
  { key: "dumplings", t: "dumplings", p: "kitchen-havemeyer", host: "yuki", when: { weekday: 0, week: 1, h: 17, m: 0 }, cap: 10, mode: "request" },
  { key: "coffee-crawl", t: "coffee-crawl", p: "cafe-bedford", host: "lena", when: { weekday: 6, week: 0, h: 10, m: 30 }, cap: 8 },
  { key: "pottery", t: "pottery", p: "ceramics-n10", host: "maya", when: { weekday: 3, week: 0, h: 19, m: 0 }, cap: 8, mode: "request", rec: true },
  { key: "sketch", t: "sketch", p: "cafe-wythe", host: "hana", when: { weekday: 0, week: 0, h: 15, m: 0 }, cap: 10 },
  { key: "book-club", t: "book-club", p: "books-bedford", host: "aisha", when: { weekday: 1, week: 1, h: 19, m: 0 }, cap: 10, rec: true },
  { key: "language", t: "language", p: "cafe-grand", host: "priya", when: { weekday: 4, week: 1, h: 18, m: 30 }, cap: 10, rec: true },
  { key: "writing", t: "writing", p: "wburg-library", host: "yuki", when: { weekday: 5, week: 1, h: 10, m: 0 }, cap: 12 },
];

// ---------- farther out (2–10 mi from home): revealed by widening the radius ----------
const NEARBY: Spec[] = [
  { key: "n-fortgreene-yoga", t: "park-yoga", p: "fort-greene", host: "alma", when: { weekday: 0, week: 0, h: 9, m: 30 }, cap: 15 },
  { key: "n-wsp-chess", t: "chess", p: "wsp-chess", host: "kofi", when: { weekday: 6, week: 0, h: 13, m: 0 }, cap: 12, rec: true, title: "Chess at Washington Square",
    desc: "Blitz and casual games at the famous stone tables. Bring a clock if you have one; boards provided." },
  { key: "n-pier2-photo", t: "photo-walk", p: "bbp-pier2", host: "lena", when: { weekday: 5, week: 0, h: 16, m: 0 }, cap: 10 },
  { key: "n-irving-soccer", t: "pickup-soccer", p: "irving-square", host: "owen", when: { weekday: 0, week: 0, h: 11, m: 0 }, cap: 14, rec: true },
  { key: "n-longmeadow-ultimate", t: "ultimate", p: "long-meadow", host: "marcus", when: { weekday: 0, week: 1, h: 11, m: 0 }, cap: 16 },
  { key: "n-greatlawn-picnic", t: "picnic", p: "great-lawn", host: "priya", when: { weekday: 6, week: 1, h: 12, m: 0 }, cap: 14 },
  { key: "n-astoria-intervals", t: "intervals", p: "astoria-track", host: "nadia", when: { weekday: 4, week: 0, h: 19, m: 0 }, cap: 15, rec: true },
  { key: "n-flushing-soccer", t: "pickup-soccer", p: "flushing-meadows", host: "jordan", when: { weekday: 0, week: 1, h: 10, m: 0 }, cap: 18 },
];

// ---------- history (completed) ----------
// Omar hosted 8, attended 10.
const PAST_HOSTED: Spec[] = [
  { key: "p-omar-run-1", t: "run-club", p: "mccarren-track", host: "omar", when: { weekday: 0, week: -1, h: 9, m: 0 }, cap: 12, rec: true },
  { key: "p-omar-run-2", t: "run-club", p: "mccarren-track", host: "omar", when: { weekday: 0, week: -2, h: 9, m: 0 }, cap: 12, rec: true },
  { key: "p-omar-run-3", t: "run-club", p: "mccarren-track", host: "omar", when: { weekday: 0, week: -3, h: 9, m: 0 }, cap: 12, rec: true },
  { key: "p-omar-run-4", t: "run-club", p: "domino-park", host: "omar", when: { weekday: 0, week: -5, h: 9, m: 0 }, cap: 12, rec: true },
  { key: "p-omar-chess-1", t: "chess", p: "leonard-library", host: "omar", when: { weekday: 4, week: -1, h: 18, m: 30 }, cap: 8, mode: "request", rec: true },
  { key: "p-omar-chess-2", t: "chess", p: "leonard-library", host: "omar", when: { weekday: 4, week: -2, h: 18, m: 30 }, cap: 8, mode: "request", rec: true },
  { key: "p-omar-photo-1", t: "photo-walk", p: "domino-park", host: "omar", when: { weekday: 6, week: -2, h: 16, m: 0 }, cap: 10 },
  { key: "p-omar-photo-2", t: "photo-walk", p: "wburg-bridge", host: "omar", when: { weekday: 6, week: -4, h: 16, m: 0 }, cap: 10 },
];
const PAST_ATTENDED: Spec[] = [
  { key: "p-soccer-1", t: "pickup-soccer", p: "mccarren-field", host: "jordan", when: { weekday: 6, week: -1, h: 10, m: 0 }, cap: 16, rec: true },
  { key: "p-soccer-2", t: "pickup-soccer", p: "mccarren-field", host: "jordan", when: { weekday: 6, week: -3, h: 10, m: 0 }, cap: 16, rec: true },
  { key: "p-board-1", t: "board-games", p: "games-grand", host: "theo", when: { weekday: 4, week: -3, h: 19, m: 30 }, cap: 10, rec: true },
  { key: "p-board-2", t: "board-games", p: "games-grand", host: "theo", when: { weekday: 4, week: -4, h: 19, m: 30 }, cap: 10, rec: true },
  { key: "p-pottery", t: "pottery", p: "ceramics-n10", host: "maya", when: { weekday: 3, week: -2, h: 19, m: 0 }, cap: 8, mode: "request", rec: true },
  { key: "p-supper", t: "supper-club", p: "kitchen-havemeyer", host: "ines", when: { weekday: 5, week: -3, h: 19, m: 30 }, cap: 10, mode: "request" },
  { key: "p-bouldering", t: "bouldering", p: "climb-metro", host: "hana", when: { weekday: 1, week: -2, h: 18, m: 30 }, cap: 8, rec: true },
  { key: "p-language", t: "language", p: "cafe-grand", host: "priya", when: { weekday: 4, week: -5, h: 18, m: 30 }, cap: 10, rec: true },
  { key: "p-bridge", t: "bridge-run", p: "wburg-bridge", host: "kofi", when: { weekday: 5, week: -1, h: 7, m: 0 }, cap: 10, rec: true },
  { key: "p-trivia", t: "trivia", p: "bar-berry", host: "ben", when: { weekday: 2, week: -2, h: 20, m: 0 }, cap: 6, mode: "request", rec: true },
];

const HOST_COMMENTS_5 = [
  "Omar remembers everyone's name by week two. Best run club in the neighborhood.",
  "Super welcoming host. I came alone and left with three new running buddies.",
  "Perfect pace, great route, and he waits for everyone at the end.",
  "Chess night is the highlight of my week. Omar pairs people really thoughtfully.",
  "Organized, friendly, on time. Will be back.",
  null,
  null,
];
const HOST_COMMENTS_4 = ["Great time! Started a few minutes late but worth it.", "Loved it. Wish it were a bit longer.", null];
const ATTENDEE_COMMENTS = [
  "Omar is always on time and great to have in the group.",
  "Brought snacks for everyone. A regular we'd love to keep!",
  "Friendly, easygoing, made the new folks feel welcome.",
  "Reliable and fun. Always shows up.",
  null,
  null,
];
const OMAR_RATES_HOST = ["Such a fun group. Already signed up for next week.", "Great host, very welcoming.", null, null];

function recurrenceLabel(when: When, rec?: boolean): string | null {
  if (!rec || !("weekday" in when)) return null;
  return `Every ${DAYS[when.weekday]}`;
}

function makeActivity(s: Spec, ids: Map<string, string>, status: "open" | "completed"): SeedActivity {
  const t = TEMPLATE_BY_KEY.get(s.t);
  const p = PLACE_BY_KEY.get(s.p);
  if (!t) throw new Error(`unknown template ${s.t}`);
  if (!p) throw new Error(`unknown place ${s.p}`);
  const hostId = ids.get(s.host);
  if (!hostId) throw new Error(`unknown host ${s.host}`);
  return {
    id: stableId(`activity:${s.key}`),
    key: s.key,
    hostId,
    template: t.key,
    title: s.title ?? t.title,
    description: s.desc ?? t.description,
    category: t.category,
    place: p.key,
    venueName: p.name,
    address: p.address,
    lat: p.lat,
    lng: p.lng,
    neighborhood: p.neighborhood ?? "Williamsburg",
    when: s.when,
    durationMin: t.durationMin,
    capacity: s.cap,
    joinMode: s.mode ?? "open",
    recurrence: recurrenceLabel(s.when, s.rec),
    status,
  };
}

export function buildSeed(): Seed {
  const users: SeedUser[] = PEOPLE.map((p) => ({
    ...p,
    id: stableId(`user:${p.key}`),
    email: p.key === "omar" ? DEMO_EMAIL : `${p.key}@radius.demo`,
    isDemo: p.key === "omar",
    home: p.key === "omar" ? { ...HOME } : null,
  }));
  const ids = new Map(users.map((u) => [u.key, u.id]));
  const omar = ids.get("omar")!;
  const others = users.filter((u) => u.key !== "omar");

  const upcoming = [...UPCOMING, ...NEARBY].map((s) => makeActivity(s, ids, "open"));
  const pastHosted = PAST_HOSTED.map((s) => makeActivity(s, ids, "completed"));
  const pastAttended = PAST_ATTENDED.map((s) => makeActivity(s, ids, "completed"));
  const activities = [...upcoming, ...pastHosted, ...pastAttended];

  const attendances: SeedAttendance[] = [];
  const ratings: SeedRating[] = [];
  const r = rng(116);
  const pick = <T,>(arr: T[], n: number, exclude: Set<string>, idOf: (x: T) => string) => {
    const pool = arr.filter((x) => !exclude.has(idOf(x)));
    const out: T[] = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  };

  // Upcoming: fill each to 35–80% (always leaving at least 2 spots), plus requests on request-mode ones.
  for (const a of upcoming) {
    const exclude = new Set([a.hostId, omar]);
    let going = Math.floor(a.capacity * (0.35 + r() * 0.45));
    going = Math.max(2, Math.min(a.capacity - 2, going));
    if (a.key === "demo-rsvp") going = 5; // "5 of 10" — clear for the demo
    if (a.key === "demo-request") going = 6;
    const goers = pick(others, going, exclude, (u) => u.id);
    for (const u of goers) attendances.push({ activityId: a.id, userId: u.id, status: "going" });
    goers.forEach((u) => exclude.add(u.id));
    if (a.joinMode === "request") {
      const nReq = a.key === "omar-chess" ? 3 : 1 + Math.floor(r() * 2);
      for (const u of pick(others, nReq, exclude, (x) => x.id)) attendances.push({ activityId: a.id, userId: u.id, status: "requested" });
    }
  }
  // Omar is already going to two upcoming events hosted by others.
  for (const key of ["soccer-sat", "board-games"]) {
    const a = upcoming.find((x) => x.key === key)!;
    attendances.push({ activityId: a.id, userId: omar, status: "going" });
  }

  // Past hosted by Omar: attendees rate Omar as host; Omar rates some attendees.
  let hc = 0;
  for (const a of pastHosted) {
    const goers = pick(others, 4 + Math.floor(r() * 4), new Set([omar]), (u) => u.id);
    for (const u of goers) {
      attendances.push({ activityId: a.id, userId: u.id, status: "going" });
      if (r() < 0.7) {
        const stars = r() < 0.85 ? 5 : 4;
        const comment = stars === 5 ? HOST_COMMENTS_5[hc++ % HOST_COMMENTS_5.length] : HOST_COMMENTS_4[hc++ % HOST_COMMENTS_4.length];
        ratings.push({ activityId: a.id, raterId: u.id, rateeId: omar, role: "host", stars, comment });
      }
      if (r() < 0.5) ratings.push({ activityId: a.id, raterId: omar, rateeId: u.id, role: "attendee", stars: r() < 0.8 ? 5 : 4, comment: null });
    }
  }

  // Past attended by Omar: host rates Omar as attendee; Omar rates host.
  let ac = 0;
  for (const a of pastAttended) {
    attendances.push({ activityId: a.id, userId: omar, status: "going" });
    for (const u of pick(others, 3 + Math.floor(r() * 3), new Set([a.hostId, omar]), (x) => x.id)) {
      attendances.push({ activityId: a.id, userId: u.id, status: "going" });
    }
    ratings.push({ activityId: a.id, raterId: a.hostId, rateeId: omar, role: "attendee", stars: ac % 7 === 3 ? 4 : 5, comment: ATTENDEE_COMMENTS[ac % ATTENDEE_COMMENTS.length] });
    ratings.push({ activityId: a.id, raterId: omar, rateeId: a.hostId, role: "host", stars: ac % 5 === 2 ? 4 : 5, comment: OMAR_RATES_HOST[ac % OMAR_RATES_HOST.length] });
    ac++;
  }

  return { users, activities, attendances, ratings };
}

/**
 * Day offset from today for a When. Weekday specs never land on today itself:
 * week >= 0 → the next <weekday> strictly after today (+week weeks);
 * week < 0  → the last <weekday> strictly before today (-(|week|-1) more weeks).
 * The SQL in seed-sql.ts implements exactly this; tests keep the two in sync.
 */
export function dayOffset(when: When, todayDow: number): number {
  if ("day" in when) return when.day;
  if (when.week >= 0) return ((when.weekday - todayDow + 6) % 7) + 1 + 7 * when.week;
  return -(((todayDow - when.weekday + 6) % 7) + 1) + 7 * (when.week + 1);
}

/** Resolve a When against a local "today" (any time that day) → local start Date. */
export function resolveStart(when: When, today: Date): Date {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  d.setDate(d.getDate() + dayOffset(when, today.getDay()));
  d.setHours(when.h, when.m, 0, 0);
  return d;
}
