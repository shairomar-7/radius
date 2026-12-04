"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth/session";
import { decideRequest, joinActivity, leaveActivity } from "@/lib/app/rsvp";
import type { RsvpResult } from "@/lib/app/rsvp-shape";

const UUID = /^[0-9a-f-]{36}$/i;

function refresh(activityId: string) {
  revalidatePath(`/activity/${activityId}`);
  revalidatePath("/");
  revalidatePath("/activities");
  revalidatePath("/profile");
}

// The acting user always comes from the server session — never from the client.
async function me() {
  const u = await currentUser();
  if (!u) throw new Error("unauthorized");
  return u;
}

export async function joinAction(activityId: string): Promise<RsvpResult> {
  if (!UUID.test(activityId)) return { ok: false, error: "not_found" };
  const r = await joinActivity((await me()).id, activityId);
  refresh(activityId);
  return r;
}

export async function leaveAction(activityId: string): Promise<RsvpResult> {
  if (!UUID.test(activityId)) return { ok: false, error: "not_found" };
  const r = await leaveActivity((await me()).id, activityId);
  refresh(activityId);
  return r;
}

export async function decideAction(activityId: string, userId: string, approve: boolean): Promise<RsvpResult> {
  if (!UUID.test(activityId) || !UUID.test(userId)) return { ok: false, error: "not_found" };
  const r = await decideRequest((await me()).id, activityId, userId, approve);
  refresh(activityId);
  return r;
}
