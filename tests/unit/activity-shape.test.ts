import { describe, expect, it } from "vitest";
import {
  ActivityItem, cardBadge, dayLabel, filterActivities, groupByDay, hostRatingMap, matchesWhen, nyDate, primaryAction, RawListActivity, shapeActivity,
} from "@/lib/app/activity-shape";
import { hideNavOn } from "@/components/app/BottomNav";

const raw = (over: Partial<RawListActivity> = {}): RawListActivity => ({
  id: "a", title: "Pickup Soccer", description: "7v7", category: "Sports", starts_at: "2026-12-05T15:00:00Z", ends_at: "2026-12-05T16:30:00Z",
  venue_name: "McCarren Park Soccer Field", address: "Lorimer St", lat: 40.72, lng: -73.95, capacity: 10, join_mode: "open", recurrence: "Every Saturday",
  status: "open", host_id: "h", host: { id: "h", display_name: "Jordan Kim", avatar_hue: 210 },
  attendances: [
    { user_id: "u1", status: "going" }, { user_id: "u2", status: "going" }, { user_id: "u3", status: "requested" }, { user_id: "u4", status: "cancelled" },
  ],
  ...over,
});
const item = (over: Partial<ActivityItem> = {}): ActivityItem => ({ ...shapeActivity(raw(), "me"), ...over });

describe("shapeActivity", () => {
  it("counts only confirmed attendees and pending requests", () => {
    const a = shapeActivity(raw(), "me");
    expect(a).toMatchObject({ going: 2, requests: 1, spotsLeft: 8, myStatus: null });
    expect(a.host).toMatchObject({ name: "Jordan Kim", rating: null, reviews: 0 });
  });
  it("derives the viewer's status: host, going, requested, cancelled → none", () => {
    expect(shapeActivity(raw(), "h").myStatus).toBe("host");
    expect(shapeActivity(raw(), "u1").myStatus).toBe("going");
    expect(shapeActivity(raw(), "u3").myStatus).toBe("requested");
    expect(shapeActivity(raw(), "u4").myStatus).toBeNull();
  });
  it("never reports negative spots", () => {
    expect(shapeActivity(raw({ capacity: 2, attendances: [1, 2, 3].map((i) => ({ user_id: `x${i}`, status: "going" })) }), "me").spotsLeft).toBe(0);
  });
  it("attaches host ratings", () => {
    const m = hostRatingMap([{ ratee_id: "h", stars: 5 }, { ratee_id: "h", stars: 4 }, { ratee_id: "z", stars: 3 }]);
    expect(m.get("h")).toEqual({ rating: 4.5, reviews: 2 });
    expect(shapeActivity(raw(), "me", m).host.rating).toBe(4.5);
  });
});

describe("filters", () => {
  const now = new Date("2026-12-03T22:00:00Z"); // Thu Dec 3, 5pm NY
  const items = [
    item({ id: "1", title: "Pickup Soccer", category: "Sports", startsAt: "2026-12-03T23:30:00Z" }), // Thu (today) 6:30pm NY
    item({ id: "2", title: "Chess & Coffee", category: "Games", startsAt: "2026-12-05T15:00:00Z", venue: "Leonard Library" }), // Sat
    item({ id: "3", title: "Dog Walk & Coffee", category: "Pets", startsAt: "2026-12-06T14:00:00Z" }), // Sun
    item({ id: "4", title: "Pottery Night", category: "Arts & Crafts", startsAt: "2026-12-14T00:00:00Z" }), // Sun Dec 13 7pm NY
  ];
  it("filters by category and free-text (title, venue, host, description)", () => {
    expect(filterActivities(items, { category: "Games", query: "", when: "all" }, now).map((a) => a.id)).toEqual(["2"]);
    expect(filterActivities(items, { category: "All", query: "coffee", when: "all" }, now).map((a) => a.id)).toEqual(["2", "3"]);
    expect(filterActivities(items, { category: "All", query: "library", when: "all" }, now).map((a) => a.id)).toEqual(["2"]);
    expect(filterActivities(items, { category: "All", query: "jordan", when: "all" }, now)).toHaveLength(4);
  });
  it("filters by time in New York: today, this weekend, next 7 days", () => {
    expect(filterActivities(items, { category: "All", query: "", when: "today" }, now).map((a) => a.id)).toEqual(["1"]);
    expect(filterActivities(items, { category: "All", query: "", when: "weekend" }, now).map((a) => a.id)).toEqual(["2", "3"]);
    expect(filterActivities(items, { category: "All", query: "", when: "week" }, now).map((a) => a.id)).toEqual(["1", "2", "3"]);
  });
  it("treats 'this weekend' as today+tomorrow on a Saturday, and today on a Sunday", () => {
    const sat = new Date("2026-12-05T17:00:00Z");
    const sun = new Date("2026-12-06T17:00:00Z");
    expect(matchesWhen("2026-12-06T14:00:00Z", "weekend", sat)).toBe(true);
    expect(matchesWhen("2026-12-06T20:00:00Z", "weekend", sun)).toBe(true);
    expect(matchesWhen("2026-12-12T15:00:00Z", "weekend", sun)).toBe(false);
  });
  it("uses New York dates near midnight UTC", () => {
    expect(nyDate(new Date("2026-12-04T03:30:00Z"))).toEqual({ ymd: "2026-12-03", dow: 4 }); // still Thu in NY
  });
});

describe("grouping and labels", () => {
  const now = new Date("2026-12-03T22:00:00Z");
  it("labels Today / Tomorrow / weekday date", () => {
    expect(dayLabel("2026-12-04T02:00:00Z", now)).toBe("Today"); // 9pm Thu NY
    expect(dayLabel("2026-12-04T15:00:00Z", now)).toBe("Tomorrow");
    expect(dayLabel("2026-12-05T15:00:00Z", now)).toBe("Saturday, Dec 5");
  });
  it("groups consecutive days in time order", () => {
    const g = groupByDay([item({ id: "b", startsAt: "2026-12-05T15:00:00Z" }), item({ id: "a", startsAt: "2026-12-04T15:00:00Z" }), item({ id: "c", startsAt: "2026-12-05T18:00:00Z" })], now);
    expect(g.map((x) => [x.label, x.items.map((i) => i.id)])).toEqual([["Tomorrow", ["a"]], ["Saturday, Dec 5", ["b", "c"]]]);
  });
});

describe("badges and the main button", () => {
  const now = new Date("2026-12-03T22:00:00Z");
  it("picks the most important badge", () => {
    expect(cardBadge(item({ myStatus: "host" })).text).toBe("You're hosting");
    expect(cardBadge(item({ myStatus: "going" })).text).toBe("You're going");
    expect(cardBadge(item({ myStatus: "requested" })).text).toBe("Request pending");
    expect(cardBadge(item({ spotsLeft: 0 })).text).toBe("Full");
    expect(cardBadge(item({ spotsLeft: 1 })).text).toBe("1 spot left");
    expect(cardBadge(item({ joinMode: "request" })).text).toBe("Host approval");
    expect(cardBadge(item()).text).toBe("Open to all");
  });
  it("offers RSVP for open events and Request for approval-only ones", () => {
    expect(primaryAction(item(), now)).toBe("rsvp");
    expect(primaryAction(item({ joinMode: "request" }), now)).toBe("request");
    expect(primaryAction(item({ myStatus: "going" }), now)).toBe("cancel_rsvp");
    expect(primaryAction(item({ myStatus: "requested" }), now)).toBe("cancel_request");
    expect(primaryAction(item({ myStatus: "host" }), now)).toBe("manage");
    expect(primaryAction(item({ spotsLeft: 0 }), now)).toBe("full");
    expect(primaryAction(item({ myStatus: "declined" }), now)).toBe("declined");
    expect(primaryAction(item({ startsAt: "2026-12-01T00:00:00Z" }), now)).toBe("past");
  });
  it("hides the bottom nav only on full-screen detail views", () => {
    expect(hideNavOn("/activity/123")).toBe(true);
    expect(hideNavOn("/activities")).toBe(false);
    expect(hideNavOn("/create")).toBe(true);
    expect(hideNavOn("/create/done/x")).toBe(true);
    expect(hideNavOn("/")).toBe(false);
  });
});

describe("distance and radius", () => {
  it("computes distance from home when known, and filters by radius (inclusive)", () => {
    const home = { lat: 40.7201, lng: -73.9546 };
    const near = shapeActivity(raw({ lat: 40.7143, lng: -73.9677 }), "me", new Map(), home); // ~0.79 mi
    const far = shapeActivity(raw({ id: "far", lat: 40.7812, lng: -73.9665, neighborhood: "Central Park" }), "me", new Map(), home); // ~4.3 mi
    expect(near.distanceMi).toBeCloseTo(0.79, 1);
    expect(far.neighborhood).toBe("Central Park");
    expect(filterActivities([near, far], { category: "All", query: "", when: "all", maxMiles: 2 }).map((a) => a.id)).toEqual(["a"]);
    expect(filterActivities([near, far], { category: "All", query: "", when: "all", maxMiles: 10 })).toHaveLength(2);
    expect(filterActivities([near, far], { category: "All", query: "central park", when: "all" }).map((a) => a.id)).toEqual(["far"]);
  });
  it("lets activities with unknown distance through (viewer without a home)", () => {
    const a = shapeActivity(raw(), "me");
    expect(a.distanceMi).toBeNull();
    expect(filterActivities([a], { category: "All", query: "", when: "all", maxMiles: 1 })).toHaveLength(1);
  });
});

import { sortActivities, SORTS } from "@/lib/app/activity-shape";

describe("sorting", () => {
  const mk = (id: string, o: Partial<ActivityItem>) => item({ id, ...o });
  const base = [
    mk("a", { startsAt: "2026-12-05T15:00:00Z", distanceMi: 0.9, going: 3, spotsLeft: 7, createdAt: "2026-11-01T00:00:00Z", host: { id: "h1", name: "A", hue: 1, rating: 4.6, reviews: 10 } }),
    mk("b", { startsAt: "2026-12-04T15:00:00Z", distanceMi: 0.2, going: 8, spotsLeft: 2, createdAt: "2026-12-03T00:00:00Z", host: { id: "h2", name: "B", hue: 1, rating: 4.9, reviews: 3 } }),
    mk("c", { startsAt: "2026-12-06T15:00:00Z", distanceMi: null, going: 5, spotsLeft: 9, createdAt: "2026-11-15T00:00:00Z", host: { id: "h3", name: "C", hue: 1, rating: null, reviews: 0 } }),
    mk("d", { startsAt: "2026-12-04T12:00:00Z", distanceMi: 0.2, going: 5, spotsLeft: 9, createdAt: "2026-11-15T00:00:00Z", host: { id: "h4", name: "D", hue: 1, rating: 4.9, reviews: 30 } }),
  ];
  const ids = (k: Parameters<typeof sortActivities>[1]) => sortActivities(base, k).map((x) => x.id);

  it("sorts by date, earliest first", () => expect(ids("soonest")).toEqual(["d", "b", "a", "c"]));
  it("sorts by distance, closest first; unknown distance last; ties → sooner first", () => expect(ids("closest")).toEqual(["d", "b", "a", "c"]));
  it("sorts by host rating, best first; more reviews break ties; unrated last", () => expect(ids("rating")).toEqual(["d", "b", "a", "c"]));
  it("sorts by people going, most first", () => expect(ids("popular")).toEqual(["b", "d", "c", "a"]));
  it("sorts by spots open, most first", () => expect(ids("spots")).toEqual(["d", "c", "a", "b"]));
  it("sorts by newly added", () => expect(ids("newest")).toEqual(["b", "d", "c", "a"]));
  it("doesn't mutate the input and offers every sort in the menu", () => {
    const before = base.map((x) => x.id);
    sortActivities(base, "popular");
    expect(base.map((x) => x.id)).toEqual(before);
    expect(SORTS.map((s) => s.key)).toEqual(["soonest", "closest", "rating", "popular", "spots", "newest"]);
  });
});

import { groupMine } from "@/lib/app/activity-shape";
import { resultMessage } from "@/lib/app/rsvp-shape";

describe("My Activities grouping", () => {
  it("splits by my status, soonest first, and totals pending requests", () => {
    const g = groupMine([
      item({ id: "h1", myStatus: "host", requests: 2, startsAt: "2026-12-06T00:00:00Z" }),
      item({ id: "h2", myStatus: "host", requests: 0, startsAt: "2026-12-05T00:00:00Z" }),
      item({ id: "g1", myStatus: "going" }),
      item({ id: "r1", myStatus: "requested" }),
      item({ id: "x", myStatus: null }),
      item({ id: "d1", myStatus: "declined" }),
    ]);
    expect(g.hosting.map((a) => a.id)).toEqual(["h2", "h1"]);
    expect(g.toReview.map((a) => a.id)).toEqual(["h1"]);
    expect(g.pendingRequests).toBe(2);
    expect(g.going.map((a) => a.id)).toEqual(["g1"]);
    expect(g.requested.map((a) => a.id)).toEqual(["r1"]);
    expect(g.declined.map((a) => a.id)).toEqual(["d1"]);
  });
});

describe("join/leave/decide messages", () => {
  it("confirms success in plain language", () => {
    expect(resultMessage("join", { ok: true, status: "going" }, { day: "Friday" })).toBe("You’re in! See you Friday.");
    expect(resultMessage("join", { ok: true, status: "requested" }, { hostFirst: "Inés" })).toBe("Request sent. Inés will review it.");
    expect(resultMessage("leave", { ok: true, status: "cancelled" })).toMatch(/released/);
    expect(resultMessage("approve", { ok: true }, { person: "Maya" })).toBe("Maya is in. We’ll let them know.");
    expect(resultMessage("decline", { ok: true }, { person: "Maya" })).toMatch(/^Request declined/);
  });
  it("explains every failure", () => {
    expect(resultMessage("join", { ok: false, error: "full" })).toMatch(/last spot/);
    expect(resultMessage("approve", { ok: false, error: "full" })).toMatch(/no room/);
    for (const e of ["closed", "declined", "own_activity", "not_joined", "not_host", "not_pending", "not_found", "error"] as const) {
      expect(resultMessage("join", { ok: false, error: e }).length).toBeGreaterThan(10);
    }
  });
});
