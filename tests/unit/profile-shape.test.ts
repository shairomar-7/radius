import { describe, expect, it } from "vitest";
import { initials, firstName, recentHostReviews, summarizeAttended, summarizeHosted, RawActivity } from "@/lib/app/profile-shape";

const me = "me";
const base = { category: "Games", ends_at: "", venue_name: "Library", recurrence: null, status: "completed" };
const hosted: RawActivity[] = [
  {
    ...base, id: "a1", title: "Chess", starts_at: "2026-11-20T23:30:00Z", host_id: me,
    attendances: [{ status: "going" }, { status: "going" }, { status: "requested" }],
    ratings: [
      { stars: 5, role: "host", comment: "Great!", ratee_id: me, rater: { display_name: "Kofi A", avatar_hue: 45 } },
      { stars: 4, role: "host", comment: null, ratee_id: me, rater: { display_name: "Lena P", avatar_hue: 190 } },
      { stars: 3, role: "attendee", comment: "n/a", ratee_id: "someone" },
    ],
  },
  { ...base, id: "a2", title: "Run", starts_at: "2026-11-27T14:00:00Z", host_id: me, attendances: [], ratings: [] },
];

describe("profile shaping", () => {
  it("summarizes hosted events: going count, host-rating average, newest first", () => {
    const out = summarizeHosted(hosted, me);
    expect(out.map((h) => h.id)).toEqual(["a2", "a1"]);
    expect(out[1]).toMatchObject({ attendees: 2, avgRating: 4.5, reviewCount: 2 });
    expect(out[0]).toMatchObject({ attendees: 0, avgRating: null, reviewCount: 0 });
  });

  it("summarizes attended events with ratings received and given", () => {
    const attended: RawActivity[] = [
      {
        ...base, id: "b1", title: "Soccer", starts_at: "2026-11-21T15:00:00Z", host_id: "h",
        host: { display_name: "Jordan Kim", avatar_hue: 210 },
        ratings: [
          { stars: 5, role: "attendee", comment: null, ratee_id: me, rater_id: "h" },
          { stars: 4, role: "host", comment: null, ratee_id: "h", rater_id: me },
        ],
      },
      { ...base, id: "x", title: "Mine", starts_at: "2026-11-22T15:00:00Z", host_id: me },
    ];
    const out = summarizeAttended(attended, me);
    expect(out).toHaveLength(1); // own events aren't "attended"
    expect(out[0]).toMatchObject({ hostName: "Jordan Kim", ratingReceived: 5, ratingGiven: 4 });
  });

  it("lists only written host reviews about the user", () => {
    const r = recentHostReviews(hosted, me);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ stars: 5, comment: "Great!", reviewer: "Kofi A", activity: "Chess" });
  });

  it("formats names", () => {
    expect(initials("Omar Shair")).toBe("OS");
    expect(initials("Cher")).toBe("C");
    expect(firstName("  Omar Shair ")).toBe("Omar");
  });
});
