import "server-only";
import { db } from "../supabase";
import { ActivityItem, hostRatingMap, RawListActivity, shapeActivity } from "./activity-shape";
import type { LatLng } from "./geo";

export function homeOf(u: { home_lat: number | null; home_lng: number | null }): LatLng | null {
  return u.home_lat !== null && u.home_lng !== null ? { lat: u.home_lat, lng: u.home_lng } : null;
}

const COLS =
  "id, title, description, category, starts_at, ends_at, venue_name, address, lat, lng, neighborhood, capacity, join_mode, recurrence, status, host_id, created_at, " +
  "host:users!activities_host_id_fkey (id, display_name, avatar_hue), attendances (user_id, status)";

async function ratingsFor(hostIds: string[]) {
  if (!hostIds.length) return new Map();
  const { data, error } = await db().from("ratings").select("ratee_id, stars").eq("role", "host").in("ratee_id", hostIds);
  if (error) throw error;
  return hostRatingMap(data ?? []);
}

/** Upcoming, open activities (soonest first), shaped for the viewer. */
export async function listUpcoming(userId: string, home: LatLng | null = null): Promise<ActivityItem[]> {
  const { data, error } = await db()
    .from("activities")
    .select(COLS)
    .eq("status", "open")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(200);
  if (error) throw error;
  const rows = (data ?? []) as unknown as RawListActivity[];
  const ratings = await ratingsFor([...new Set(rows.map((r) => r.host_id))]);
  return rows.map((r) => shapeActivity(r, userId, ratings, home));
}

export interface Attendee {
  id: string;
  name: string;
  hue: number;
}

export interface ActivityDetail extends ActivityItem {
  attendees: Attendee[]; // confirmed
  requesters: Attendee[]; // pending (only filled in for the host)
  hostBio: string | null;
  hostHosted: number;
}

export async function getActivity(id: string, userId: string, home: LatLng | null = null): Promise<ActivityDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await db()
    .from("activities")
    .select(
      COLS.replace("attendances (user_id, status)", "attendances (user_id, status, created_at, user:users!attendances_user_id_fkey (id, display_name, avatar_hue))").replace(
        "host:users!activities_host_id_fkey (id, display_name, avatar_hue)",
        "host:users!activities_host_id_fkey (id, display_name, avatar_hue, bio)"
      )
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  type DetailAttendance = { user_id: string; status: string; created_at: string; user: { id: string; display_name: string; avatar_hue: number } | null };
  const raw = data as unknown as Omit<RawListActivity, "host" | "attendances"> & {
    host: { id: string; display_name: string; avatar_hue: number; bio: string | null } | null;
    attendances: DetailAttendance[];
  };
  const [ratings, hosted] = await Promise.all([
    ratingsFor([raw.host_id]),
    db().from("activities").select("id", { count: "exact", head: true }).eq("host_id", raw.host_id).eq("status", "completed"),
  ]);
  const item = shapeActivity(raw as unknown as RawListActivity, userId, ratings, home);
  const toPerson = (t: DetailAttendance): Attendee => ({ id: t.user_id, name: t.user?.display_name ?? "Neighbor", hue: t.user?.avatar_hue ?? 150 });
  const byTime = (a: { created_at: string }, b: { created_at: string }) => a.created_at.localeCompare(b.created_at);
  return {
    ...item,
    attendees: raw.attendances.filter((t) => t.status === "going").sort(byTime).map(toPerson),
    requesters: item.myStatus === "host" ? raw.attendances.filter((t) => t.status === "requested").sort(byTime).map(toPerson) : [],
    hostBio: raw.host?.bio ?? null,
    hostHosted: hosted.count ?? 0,
  };
}
