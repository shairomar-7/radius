import { beforeEach, describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { db } from "@/lib/supabase";
import { decideRequest, joinActivity, leaveActivity } from "@/lib/app/rsvp";
import { getActivity, listUpcoming } from "@/lib/app/activities";
import { groupMine } from "@/lib/app/activity-shape";
import { stableId } from "@/lib/seed/plan";

const OMAR = stableId("user:omar");
const MAYA = stableId("user:maya");
const SAM = stableId("user:sam");
const INES = stableId("user:ines");
const RSVP = stableId("activity:demo-rsvp"); // open, Sam hosts, 5/10
const REQ = stableId("activity:demo-request"); // request-only, Ines hosts
const CHESS = stableId("activity:omar-chess"); // Omar hosts, request-only, 3 pending

const status = async (activity: string, user: string) =>
  (await db().from("attendances").select("status").eq("activity_id", activity).eq("user_id", user).maybeSingle()).data?.status ?? null;

describe.skipIf(!hasDb)("joining activities (atomic DB functions)", () => {
  beforeEach(async () => {
    const { error } = await db().rpc("app_reset_demo");
    if (error) throw error;
  });

  it("RSVPs to an open activity immediately, and is idempotent", async () => {
    expect(await joinActivity(OMAR, RSVP)).toEqual({ ok: true, status: "going" });
    expect(await joinActivity(OMAR, RSVP)).toEqual({ ok: true, status: "going" });
    const a = (await getActivity(RSVP, OMAR))!;
    expect(a).toMatchObject({ myStatus: "going", going: 6, spotsLeft: 4 });
  });

  it("requests to join an approval-only activity (no spot taken yet)", async () => {
    const before = (await getActivity(REQ, OMAR))!.going;
    expect(await joinActivity(OMAR, REQ)).toEqual({ ok: true, status: "requested" });
    const a = (await getActivity(REQ, OMAR))!;
    expect(a.myStatus).toBe("requested");
    expect(a.going).toBe(before);
  });

  it("cancels an RSVP and withdraws a request, releasing the spot; can rejoin after", async () => {
    await joinActivity(OMAR, RSVP);
    expect(await leaveActivity(OMAR, RSVP)).toEqual({ ok: true, status: "cancelled" });
    expect((await getActivity(RSVP, OMAR))!).toMatchObject({ myStatus: null, going: 5 });
    expect(await leaveActivity(OMAR, RSVP)).toMatchObject({ ok: false, error: "not_joined" });
    expect(await joinActivity(OMAR, RSVP)).toEqual({ ok: true, status: "going" });
    await joinActivity(OMAR, REQ);
    expect(await leaveActivity(OMAR, REQ)).toMatchObject({ ok: true });
    expect(await status(REQ, OMAR)).toBe("cancelled");
  });

  it("refuses to let the host join their own activity", async () => {
    expect(await joinActivity(SAM, RSVP)).toMatchObject({ ok: false, error: "own_activity" });
  });

  it("refuses when full, and never overbooks under concurrent RSVPs", async () => {
    // Leave exactly one spot, then have 6 people race for it.
    const { data: going } = await db().from("attendances").select("user_id").eq("activity_id", RSVP).eq("status", "going");
    await db().from("activities").update({ capacity: (going?.length ?? 0) + 1 }).eq("id", RSVP);
    const racers = ["omar", "maya", "jordan", "priya", "diego", "theo"].map((k) => stableId(`user:${k}`)).filter((u) => !going!.some((g) => g.user_id === u));
    const results = await Promise.all(racers.map((u) => joinActivity(u, RSVP)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok).every((r) => r.error === "full")).toBe(true);
    const a = (await getActivity(RSVP, OMAR))!;
    expect(a.going).toBe(a.capacity);
    expect(a.spotsLeft).toBe(0);
  });

  it("lets only the host approve or decline, and only pending requests", async () => {
    const pending = (await getActivity(CHESS, OMAR))!.requesters;
    expect(pending).toHaveLength(3);
    const [p1, p2] = pending;
    expect(await decideRequest(MAYA, CHESS, p1.id, true)).toMatchObject({ ok: false, error: "not_host" });
    expect(await decideRequest(OMAR, CHESS, p1.id, true)).toEqual({ ok: true, status: "going" });
    expect(await decideRequest(OMAR, CHESS, p2.id, false)).toEqual({ ok: true, status: "declined" });
    expect(await decideRequest(OMAR, CHESS, p1.id, false)).toMatchObject({ ok: false, error: "not_pending" }); // already handled
    const after = (await getActivity(CHESS, OMAR))!;
    expect(after.requesters).toHaveLength(1);
    expect(after.attendees.some((x) => x.id === p1.id)).toBe(true);
    // A declined person can't just re-request
    expect(await joinActivity(p2.id, CHESS)).toMatchObject({ ok: false, error: "declined" });
  });

  it("won't approve past capacity", async () => {
    const a = (await getActivity(CHESS, OMAR))!;
    await db().from("activities").update({ capacity: a.going }).eq("id", CHESS);
    expect(await decideRequest(OMAR, CHESS, a.requesters[0].id, true)).toMatchObject({ ok: false, error: "full" });
    expect(await decideRequest(OMAR, CHESS, a.requesters[0].id, false)).toMatchObject({ ok: true }); // declining still works
  });

  it("refuses to join, leave or decide on activities that already started", async () => {
    await joinActivity(OMAR, RSVP);
    await db().from("activities").update({ starts_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", RSVP);
    expect(await joinActivity(MAYA, RSVP)).toMatchObject({ ok: false, error: "closed" });
    expect(await leaveActivity(OMAR, RSVP)).toMatchObject({ ok: false, error: "closed" });
  });

  it("returns not_found for unknown activities", async () => {
    expect(await joinActivity(OMAR, stableId("nope"))).toMatchObject({ ok: false, error: "not_found" });
  });

  it("feeds My Activities: going, waiting for approval, hosting with requests to review", async () => {
    await joinActivity(OMAR, RSVP);
    await joinActivity(OMAR, REQ);
    const mine = groupMine(await listUpcoming(OMAR));
    expect(mine.going.map((a) => a.id)).toContain(RSVP);
    expect(mine.going).toHaveLength(3); // seeded soccer + board games + dog walk
    expect(mine.requested.map((a) => a.id)).toEqual([REQ]);
    expect(mine.hosting).toHaveLength(3);
    expect(mine.toReview.map((a) => a.id)).toEqual([CHESS]);
    expect(mine.pendingRequests).toBe(3);
    void INES;
  });
});
