import { describe, expect, it } from "vitest";
import { defaultForm, nyLocalToDate, nyYmd, suggestPlaces, validateNewActivity, NewActivityInput } from "@/lib/app/create-shape";
import { HOME } from "@/lib/seed/plan";
import { PLACE_BY_KEY } from "@/lib/seed/places";

const NOW = new Date("2026-12-03T23:00:00Z"); // Thu Dec 3, 6pm New York
const good: NewActivityInput = {
  title: "  Sunday   Frisbee  ", category: "Sports", description: "Bring a disc", date: "2026-12-06", time: "11:00",
  durationMin: 90, capacity: 10, joinMode: "open", weekly: false, placeKey: "mccarren-field",
};

describe("New York time", () => {
  it("converts NY wall-clock to UTC in winter and summer (DST)", () => {
    expect(nyLocalToDate("2026-12-06", "11:00")!.toISOString()).toBe("2026-12-06T16:00:00.000Z"); // EST -5
    expect(nyLocalToDate("2026-07-04", "11:00")!.toISOString()).toBe("2026-07-04T15:00:00.000Z"); // EDT -4
    expect(nyLocalToDate("2026-11-01", "12:00")!.toISOString()).toBe("2026-11-01T17:00:00.000Z"); // day DST ends
  });
  it("rejects malformed or impossible dates", () => {
    expect(nyLocalToDate("2026-02-31", "10:00")).toBeNull();
    expect(nyLocalToDate("12/06/2026", "10:00")).toBeNull();
    expect(nyLocalToDate("2026-12-06", "25:00")).toBeNull();
    expect(nyLocalToDate("", "")).toBeNull();
  });
  it("reads the NY calendar day", () => {
    expect(nyYmd(new Date("2026-12-04T03:00:00Z"))).toEqual({ ymd: "2026-12-03", dow: 4 });
  });
});

describe("defaults", () => {
  it("starts on the coming Saturday at 10:00 (next week's if today is Saturday)", () => {
    expect(defaultForm(NOW)).toMatchObject({ date: "2026-12-05", time: "10:00", durationMin: 90, capacity: 8, joinMode: "open" });
    expect(defaultForm(new Date("2026-12-05T15:00:00Z")).date).toBe("2026-12-12");
  });
});

describe("place suggestions", () => {
  it("suggests places that suit the category, nearest to home first", () => {
    const sports = suggestPlaces("Sports", HOME).map((p) => p.kind);
    expect(new Set(sports)).toEqual(new Set(["field", "bowling"]));
    expect(suggestPlaces("Sports", HOME)[0].key).toBe("mccarren-field"); // fields suit more sports than bowling
    expect(sports.indexOf("bowling")).toBeGreaterThan(sports.lastIndexOf("field") - 1);
    const games = suggestPlaces("Games", HOME);
    expect(games.every((p) => ["library", "cafe", "game_cafe", "plaza", "bar"].includes(p.kind))).toBe(true);
    const pets = suggestPlaces("Pets", HOME);
    expect(pets[0].key).toBe("mccarren-dogrun"); // closest dog run to The Berkley
    expect(suggestPlaces("Nope", HOME)).toEqual([]);
  });
});

describe("validateNewActivity", () => {
  it("accepts a good form and normalises it", () => {
    const r = validateNewActivity(good, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({
      title: "Sunday Frisbee", category: "Sports", starts_at: "2026-12-06T16:00:00.000Z", ends_at: "2026-12-06T17:30:00.000Z",
      venue_name: PLACE_BY_KEY.get("mccarren-field")!.name, capacity: 10, join_mode: "open", recurrence: null, neighborhood: "Williamsburg",
    });
  });
  it("sets the weekly recurrence from the chosen day", () => {
    const r = validateNewActivity({ ...good, weekly: "on", joinMode: "request" }, NOW);
    expect(r.ok && r.value.recurrence).toBe("Every Sunday");
    expect(r.ok && r.value.join_mode).toBe("request");
  });
  it("flags every bad field", () => {
    const r = validateNewActivity({ ...good, title: "x", category: "Knitting", date: "2026-12-03", time: "17:00", durationMin: 5, capacity: 1, placeKey: "nowhere" }, NOW);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["capacity", "category", "date", "duration", "place", "title"]);
  });
  it("rejects times in the past or too soon, and too far ahead", () => {
    expect(validateNewActivity({ ...good, date: "2026-12-03", time: "18:05" }, NOW).ok).toBe(false); // 5 min from now
    expect(validateNewActivity({ ...good, date: "2027-08-01" }, NOW).ok).toBe(false);
  });
  it("supports a custom pin in NYC and rejects pins elsewhere", () => {
    const custom = { ...good, placeKey: "custom", customName: "My rooftop", customAddress: "N 8th St", customLat: 40.72, customLng: -73.955 };
    const r = validateNewActivity(custom, NOW);
    expect(r.ok && r.value.venue_name).toBe("My rooftop");
    expect(validateNewActivity({ ...custom, customLat: 51.5, customLng: -0.12 }, NOW).ok).toBe(false); // London
    expect(validateNewActivity({ ...custom, customLat: "" }, NOW).ok).toBe(false);
    expect(validateNewActivity({ ...custom, customName: "" }, NOW).ok).toBe(false);
  });
});
