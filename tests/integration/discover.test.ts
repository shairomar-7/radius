import { beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { db } from "@/lib/supabase";
import { listUpcoming, getActivity } from "@/lib/app/activities";
import { buildSeed, HOME, stableId } from "@/lib/seed/plan";
import { filterActivities } from "@/lib/app/activity-shape";

const OMAR = stableId("user:omar");
const MAYA = stableId("user:maya");

describe.skipIf(!hasDb)("discover + activity detail against the database", () => {
  beforeAll(async () => {
    const { error } = await db().rpc("app_reset_demo");
    if (error) throw error;
  });

  it("lists all 38 upcoming activities, soonest first, all in the future", async () => {
    const items = await listUpcoming(OMAR);
    expect(items).toHaveLength(38);
    const now = Date.now();
    for (let i = 0; i < items.length; i++) {
      expect(new Date(items[i].startsAt).getTime()).toBeGreaterThan(now);
      if (i) expect(items[i].startsAt >= items[i - 1].startsAt).toBe(true);
    }
  });

  it("shapes items for the viewer: Omar hosts 3, is going to 2, host ratings attached", async () => {
    const items = await listUpcoming(OMAR);
    expect(items.filter((a) => a.myStatus === "host")).toHaveLength(3);
    expect(items.filter((a) => a.myStatus === "going")).toHaveLength(2);
    const omarHosted = items.find((a) => a.myStatus === "host")!;
    expect(omarHosted.host.rating).toBeGreaterThan(4.5);
    expect(items.every((a) => a.spotsLeft === a.capacity - a.going)).toBe(true);
  });

  it("shows the same activity differently to different viewers", async () => {
    const chessId = stableId("activity:omar-chess");
    const asHost = (await getActivity(chessId, OMAR))!;
    expect(asHost.myStatus).toBe("host");
    expect(asHost.requesters).toHaveLength(3);
    const asOther = (await getActivity(chessId, MAYA))!;
    expect(asOther.requesters).toHaveLength(0); // only the host sees who's asking
    expect(asOther.attendees.length).toBe(asHost.going);
  });

  it("returns host info and attendees for the RSVP demo target", async () => {
    const a = (await getActivity(stableId("activity:demo-rsvp"), OMAR))!;
    expect(a.title).toBe("Dog Walk & Coffee");
    expect(a.joinMode).toBe("open");
    expect(a.myStatus).toBeNull();
    expect(a.attendees).toHaveLength(5);
    expect(a.host.name).toBe("Sam Lopez");
    expect(a.hostBio).toBeTruthy();
  });

  it("computes distance from home; the 2-mile radius shows exactly the 30 Williamsburg activities", async () => {
    const items = await listUpcoming(OMAR, HOME);
    expect(items.every((a) => a.distanceMi !== null)).toBe(true);
    const near = filterActivities(items, { category: "All", query: "", when: "all", maxMiles: 2 });
    expect(near).toHaveLength(30);
    expect(near.every((a) => a.neighborhood === "Williamsburg")).toBe(true);
    expect(filterActivities(items, { category: "All", query: "", when: "all", maxMiles: 10 })).toHaveLength(38);
    expect(filterActivities(items, { category: "All", query: "", when: "all", maxMiles: 3 }).length).toBeGreaterThan(30);
    expect((await listUpcoming(OMAR)).every((a) => a.distanceMi === null)).toBe(true); // no home → no distances
  });

  it("returns null for unknown or malformed ids", async () => {
    expect(await getActivity("not-a-uuid", OMAR)).toBeNull();
    expect(await getActivity(stableId("nope"), OMAR)).toBeNull();
  });

  it("keeps seed and database in agreement on titles", async () => {
    const titles = new Set((await listUpcoming(OMAR)).map((a) => a.title));
    for (const a of buildSeed().activities.filter((x) => x.status === "open")) expect(titles.has(a.title)).toBe(true);
  });
});
