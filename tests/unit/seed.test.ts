import { describe, expect, it } from "vitest";
import { buildSeed, dayOffset, resolveStart, DEMO_EMAIL, HOME, stableId } from "@/lib/seed/plan";
import { distanceMiles, RADIUS_DEFAULT, RADIUS_MAX } from "@/lib/app/geo";
import { PLACE_BY_KEY, WILLIAMSBURG_BOUNDS } from "@/lib/seed/places";
import { TEMPLATE_BY_KEY } from "@/lib/seed/templates";

const seed = buildSeed();
const omar = seed.users.find((u) => u.email === DEMO_EMAIL)!;
const upcoming = seed.activities.filter((a) => a.status === "open");
const wburg = upcoming.filter((a) => a.neighborhood === "Williamsburg");
const farther = upcoming.filter((a) => a.neighborhood !== "Williamsburg");
const past = seed.activities.filter((a) => a.status === "completed");
const att = (activityId: string, status?: string) =>
  seed.attendances.filter((t) => t.activityId === activityId && (!status || t.status === status));

describe("demo seed: Williamsburg activities", () => {
  it("has exactly 30 upcoming activities in Williamsburg, plus 8 farther out", () => {
    expect(wburg).toHaveLength(30);
    expect(farther).toHaveLength(8);
  });

  it("puts every Williamsburg activity inside Williamsburg", () => {
    const b = WILLIAMSBURG_BOUNDS;
    for (const a of seed.activities.filter((x) => x.neighborhood === "Williamsburg")) {
      expect(a.lat, a.key).toBeGreaterThan(b.south);
      expect(a.lat, a.key).toBeLessThan(b.north);
      expect(a.lng, a.key).toBeGreaterThan(b.west);
      expect(a.lng, a.key).toBeLessThan(b.east);
    }
  });

  it("shows exactly the 30 Williamsburg activities at the default 2-mile radius from home", () => {
    for (const a of wburg) expect(distanceMiles(HOME, a), a.key).toBeLessThanOrEqual(RADIUS_DEFAULT);
    for (const a of farther) {
      const d = distanceMiles(HOME, a);
      expect(d, a.key).toBeGreaterThan(RADIUS_DEFAULT);
      expect(d, a.key).toBeLessThanOrEqual(RADIUS_MAX);
    }
  });

  it("sets Omar's home to The Berkley on N 8th St, near Bedford Ave", () => {
    const home = seed.users.find((u) => u.isDemo)!.home!;
    expect(home.address).toContain("223 N 8th St");
    expect(distanceMiles(home, { lat: 40.7178, lng: -73.9576 })).toBeLessThan(0.3); // Bedford & N 7th
    expect(seed.users.filter((u) => u.home)).toHaveLength(1);
  });

  it("only places activities where they make sense (e.g. soccer on a field, chess indoors)", () => {
    for (const a of seed.activities) {
      const t = TEMPLATE_BY_KEY.get(a.template)!;
      const p = PLACE_BY_KEY.get(a.place)!;
      expect(t.kinds, `${a.title} @ ${p.name}`).toContain(p.kind);
    }
  });

  it("parks host sports/outdoor/fitness/pets activities only", () => {
    const parkKinds = new Set(["field", "track", "dog_run", "lawn", "waterfront", "bridge"]);
    const ok = new Set(["Sports", "Outdoors", "Fitness", "Pets", "Arts & Crafts"]);
    for (const a of seed.activities.filter((x) => parkKinds.has(PLACE_BY_KEY.get(x.place)!.kind))) {
      expect(ok.has(a.category), `${a.title} in a park`).toBe(true);
    }
  });

  it("covers every category and mixes open and request-to-join", () => {
    expect(new Set(wburg.map((a) => a.category)).size).toBe(8);
    expect(wburg.filter((a) => a.joinMode === "request").length).toBeGreaterThanOrEqual(5);
    expect(wburg.filter((a) => a.joinMode === "open").length).toBeGreaterThanOrEqual(15);
  });

  it("never double-books a place and keeps upcoming events within the next 2 weeks", () => {
    for (let dow = 0; dow < 7; dow++) {
      const today = new Date(2026, 11, 6 + dow); // Dec 6 2026 is a Sunday
      const slots = upcoming.map((a) => {
        const s = resolveStart(a.when, today);
        return { a, s: s.getTime(), e: s.getTime() + a.durationMin * 60000 };
      });
      for (const x of slots) {
        const days = (x.s - today.getTime()) / 86400000;
        expect(days, x.a.key).toBeGreaterThan(0);
        expect(days, x.a.key).toBeLessThan(15);
        for (const y of slots) {
          if (x.a.id !== y.a.id && x.a.place === y.a.place) expect(x.e <= y.s || y.e <= x.s, `${x.a.key} vs ${y.a.key}`).toBe(true);
        }
      }
    }
  });

  it("puts every past activity in the past, whatever weekday today is", () => {
    for (let dow = 0; dow < 7; dow++) {
      for (const a of past) expect(dayOffset(a.when, dow), a.key).toBeLessThan(0);
    }
  });

  it("never overbooks and always leaves spots on upcoming events", () => {
    for (const a of upcoming) {
      const going = att(a.id, "going").length;
      expect(going, a.key).toBeLessThanOrEqual(a.capacity - 2);
      expect(going, a.key).toBeGreaterThanOrEqual(2);
    }
  });

  it("gives recurring labels only to weekday-based activities, matching their weekday", () => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    for (const a of seed.activities.filter((x) => x.recurrence)) {
      expect("weekday" in a.when).toBe(true);
      if ("weekday" in a.when) expect(a.recurrence).toBe(`Every ${days[a.when.weekday]}`);
    }
  });

  it("is deterministic", () => {
    expect(JSON.stringify(buildSeed())).toBe(JSON.stringify(seed));
    expect(stableId("x")).toBe(stableId("x"));
    expect(stableId("x")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("demo seed: Omar (presenter) is both host and regular", () => {
  it("hosts 3 upcoming events, one request-only with 3 pending requests to approve", () => {
    const hosting = upcoming.filter((a) => a.hostId === omar.id);
    expect(hosting).toHaveLength(3);
    const chess = hosting.find((a) => a.joinMode === "request")!;
    expect(att(chess.id, "requested")).toHaveLength(3);
  });

  it("is already going to two upcoming events hosted by others", () => {
    const mine = seed.attendances.filter((t) => t.userId === omar.id && t.status === "going").map((t) => seed.activities.find((a) => a.id === t.activityId)!);
    expect(mine.filter((a) => a.status === "open" && a.hostId !== omar.id)).toHaveLength(2);
  });

  it("has a host history with ratings and an attendee history with ratings", () => {
    const hostedPast = past.filter((a) => a.hostId === omar.id);
    const attendedPast = past.filter((a) => a.hostId !== omar.id && att(a.id, "going").some((t) => t.userId === omar.id));
    expect(hostedPast).toHaveLength(8);
    expect(attendedPast).toHaveLength(10);
    const asHost = seed.ratings.filter((r) => r.rateeId === omar.id && r.role === "host");
    const asAttendee = seed.ratings.filter((r) => r.rateeId === omar.id && r.role === "attendee");
    expect(asHost.length).toBeGreaterThanOrEqual(15);
    expect(asAttendee).toHaveLength(10);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean(asHost.map((r) => r.stars))).toBeGreaterThan(4.5);
    expect(asHost.some((r) => r.comment)).toBe(true);
  });

  it("only lets people rate events they took part in, never themselves", () => {
    for (const r of seed.ratings) {
      const a = seed.activities.find((x) => x.id === r.activityId)!;
      const participants = new Set([a.hostId, ...att(a.id, "going").map((t) => t.userId)]);
      expect(participants.has(r.raterId)).toBe(true);
      expect(participants.has(r.rateeId)).toBe(true);
      expect(r.raterId).not.toBe(r.rateeId);
      expect(r.role === "host" ? r.rateeId === a.hostId : r.rateeId !== a.hostId).toBe(true);
    }
  });

  it("keeps demo targets upcoming all of the next day, whenever the demo was reset", () => {
    for (const key of ["demo-rsvp", "demo-request"]) {
      const a = upcoming.find((x) => x.key === key)!;
      expect("day" in a.when && a.when.day).toBeGreaterThanOrEqual(1);
      // Reset at 23:59 → presented next day up to 5 pm → still in the future.
      const resetAt = new Date(2026, 11, 3, 23, 59);
      const presentAt = new Date(2026, 11, 4, 17, 0);
      expect(resolveStart(a.when, resetAt).getTime()).toBeGreaterThan(presentAt.getTime());
    }
  });

  it("has clean demo targets: an open event to RSVP and a request-only event, Omar in neither", () => {
    const rsvp = upcoming.find((a) => a.key === "demo-rsvp")!;
    const req = upcoming.find((a) => a.key === "demo-request")!;
    expect(rsvp.joinMode).toBe("open");
    expect(req.joinMode).toBe("request");
    for (const a of [rsvp, req]) {
      expect(a.hostId).not.toBe(omar.id);
      expect(att(a.id).some((t) => t.userId === omar.id)).toBe(false);
      expect(att(a.id, "going").length).toBeLessThan(a.capacity);
    }
  });
});
