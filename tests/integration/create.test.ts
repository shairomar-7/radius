import { beforeEach, describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { db } from "@/lib/supabase";
import { insertActivity } from "@/lib/app/create";
import { validateNewActivity, defaultForm } from "@/lib/app/create-shape";
import { getActivity, listUpcoming } from "@/lib/app/activities";
import { filterActivities, groupMine, sortActivities } from "@/lib/app/activity-shape";
import { joinActivity } from "@/lib/app/rsvp";
import { HOME, stableId } from "@/lib/seed/plan";

const OMAR = stableId("user:omar");
const MAYA = stableId("user:maya");

function valid(over: Record<string, unknown> = {}) {
  const d = defaultForm();
  const r = validateNewActivity({ title: "Saturday Frisbee Jam", category: "Sports", description: "Bring a disc!", date: d.date, time: d.time,
    durationMin: 90, capacity: 6, joinMode: "open", weekly: true, placeKey: "mccarren-field", ...over });
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.value;
}

describe.skipIf(!hasDb)("creating activities", () => {
  beforeEach(async () => {
    const { error } = await db().rpc("app_reset_demo");
    if (error) throw error;
  });

  it("publishes an activity hosted by the creator, visible in Discover, the map radius and Hosting", async () => {
    const id = await insertActivity(OMAR, valid());
    const a = (await getActivity(id, OMAR, HOME))!;
    expect(a).toMatchObject({ title: "Saturday Frisbee Jam", myStatus: "host", going: 0, capacity: 6, joinMode: "open", recurrence: "Every Saturday" });
    const items = await listUpcoming(OMAR, HOME);
    expect(items).toHaveLength(39);
    expect(filterActivities(items, { category: "All", query: "", when: "all", maxMiles: 2 }).some((x) => x.id === id)).toBe(true);
    expect(sortActivities(items, "newest")[0].id).toBe(id); // "Newly added" puts it first
    expect(groupMine(items).hosting.map((x) => x.id)).toContain(id);
  });

  it("lets neighbors RSVP to the new activity right away", async () => {
    const id = await insertActivity(OMAR, valid());
    expect(await joinActivity(MAYA, id)).toEqual({ ok: true, status: "going" });
    expect((await getActivity(id, OMAR))!.attendees.map((p) => p.id)).toEqual([MAYA]);
  });

  it("supports approval-only events with a custom pin", async () => {
    const id = await insertActivity(OMAR, valid({ joinMode: "request", placeKey: "custom", customName: "The Berkley roof deck", customAddress: "223 N 8th St", customLat: 40.7201, customLng: -73.9546 }));
    const a = (await getActivity(id, OMAR))!;
    expect(a).toMatchObject({ venue: "The Berkley roof deck", joinMode: "request", lat: 40.7201 });
    expect(await joinActivity(MAYA, id)).toEqual({ ok: true, status: "requested" });
  });

  it("the database itself rejects invalid rows (defence in depth)", async () => {
    const bad = valid();
    const { error: e1 } = await db().from("activities").insert({ ...bad, host_id: OMAR, capacity: 1 });
    expect(e1).not.toBeNull();
    const { error: e2 } = await db().from("activities").insert({ ...bad, host_id: OMAR, ends_at: bad.starts_at });
    expect(e2).not.toBeNull();
    const { error: e3 } = await db().from("activities").insert({ ...bad, host_id: OMAR, category: "Knitting" });
    expect(e3).not.toBeNull();
  });

  it("resetting the demo removes activities created during a rehearsal", async () => {
    const id = await insertActivity(OMAR, valid());
    await db().rpc("app_reset_demo");
    expect(await getActivity(id, OMAR)).toBeNull();
    expect(await listUpcoming(OMAR)).toHaveLength(38);
  });
});
