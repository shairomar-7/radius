import "server-only";
import { db } from "../supabase";
import type { NewActivity } from "./create-shape";

/** Insert a validated activity hosted by `hostId`; returns its id. */
export async function insertActivity(hostId: string, value: NewActivity): Promise<string> {
  const { data, error } = await db()
    .from("activities")
    .insert({ ...value, host_id: hostId, status: "open" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}
