import "server-only";
import { db } from "../supabase";
import type { RsvpResult } from "./rsvp-shape";

async function call(fn: string, args: Record<string, unknown>): Promise<RsvpResult> {
  const { data, error } = await db().rpc(fn, args);
  if (error) {
    console.error(`${fn} failed`, error);
    return { ok: false, error: "error" };
  }
  return data as RsvpResult;
}

/** RSVP to an open activity, or request to join an approval-only one. */
export const joinActivity = (userId: string, activityId: string) => call("app_join", { p_user: userId, p_activity: activityId });

/** Cancel an RSVP or withdraw a request. */
export const leaveActivity = (userId: string, activityId: string) => call("app_leave", { p_user: userId, p_activity: activityId });

/** Host approves or declines a pending request. */
export const decideRequest = (hostId: string, activityId: string, userId: string, approve: boolean) =>
  call("app_decide", { p_host: hostId, p_activity: activityId, p_user: userId, p_approve: approve });
