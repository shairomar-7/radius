import { beforeEach, describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { db } from "@/lib/supabase";
import { resetDemo } from "@/lib/app/demo";
import { joinActivity, decideRequest } from "@/lib/app/rsvp";
import { getActivity } from "@/lib/app/activities";
import { stableId } from "@/lib/seed/plan";

const OMAR = stableId("user:omar");

describe.skipIf(!hasDb)("reset demo", () => {
  beforeEach(async () => {
    await db().rpc("app_reset_demo");
  });

  it("only the demo account may reset", async () => {
    await expect(resetDemo({ is_demo: false })).rejects.toThrow(/demo account/);
  });

  it("restores RSVPs, requests and capacity after a rehearsal", async () => {
    const rsvp = stableId("activity:demo-rsvp");
    const chess = stableId("activity:omar-chess");
    await joinActivity(OMAR, rsvp);
    const req = (await getActivity(chess, OMAR))!.requesters[0];
    await decideRequest(OMAR, chess, req.id, true);
    await db().from("users").update({ search_radius_mi: 7 }).eq("id", OMAR);
    await resetDemo({ is_demo: true });
    expect((await getActivity(rsvp, OMAR))!).toMatchObject({ myStatus: null, going: 5 });
    expect((await getActivity(chess, OMAR))!.requesters).toHaveLength(3);
    const { data } = await db().from("users").select("search_radius_mi").eq("id", OMAR).single();
    expect(Number(data!.search_radius_mi)).toBe(2);
  });

  it("puts the RSVP demo target tomorrow at 5:30 pm New York time", async () => {
    const a = (await getActivity(stableId("activity:demo-rsvp"), OMAR))!;
    const ny = new Date(new Date(a.startsAt).toLocaleString("en-US", { timeZone: "America/New_York" }));
    const today = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    expect([ny.getFullYear(), ny.getMonth(), ny.getDate(), ny.getHours(), ny.getMinutes()]).toEqual([tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 17, 30]);
  });
});
