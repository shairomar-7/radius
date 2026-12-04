// Pure shaping functions for the profile page (no I/O, unit-tested).

export interface ProfileStats {
  host_rating: number | null;
  host_reviews: number;
  attendee_rating: number | null;
  attendee_reviews: number;
  hosted_count: number;
  attended_count: number;
  upcoming_hosting: number;
}

export interface RawRating {
  stars: number;
  role: "host" | "attendee";
  comment: string | null;
  ratee_id: string;
  rater_id?: string;
  rater?: { display_name: string; avatar_hue: number } | null;
}

export interface RawActivity {
  id: string;
  title: string;
  category: string;
  starts_at: string;
  ends_at: string;
  venue_name: string;
  recurrence: string | null;
  status: string;
  host_id: string;
  attendances?: { status: string }[];
  ratings?: RawRating[];
  host?: { display_name: string; avatar_hue: number } | null;
}

export interface HostedItem {
  id: string;
  title: string;
  category: string;
  startsAt: string;
  venue: string;
  attendees: number;
  avgRating: number | null;
  reviewCount: number;
}

export interface AttendedItem {
  id: string;
  title: string;
  category: string;
  startsAt: string;
  venue: string;
  hostName: string;
  hostHue: number;
  ratingReceived: number | null; // what the host gave this user
  ratingGiven: number | null; // what this user gave the host
}

export interface Review {
  stars: number;
  comment: string;
  reviewer: string;
  reviewerHue: number;
  activity: string;
  date: string;
}

export interface ProfileData {
  stats: ProfileStats;
  hosted: HostedItem[];
  attended: AttendedItem[];
  reviews: Review[];
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const byDateDesc = <T extends { startsAt: string }>(a: T, b: T) => b.startsAt.localeCompare(a.startsAt);

export function summarizeHosted(acts: RawActivity[], userId: string): HostedItem[] {
  return acts
    .filter((a) => a.host_id === userId)
    .map((a) => {
      const hostRatings = (a.ratings ?? []).filter((r) => r.role === "host" && r.ratee_id === userId).map((r) => r.stars);
      return {
        id: a.id,
        title: a.title,
        category: a.category,
        startsAt: a.starts_at,
        venue: a.venue_name,
        attendees: (a.attendances ?? []).filter((t) => t.status === "going").length,
        avgRating: avg(hostRatings),
        reviewCount: hostRatings.length,
      };
    })
    .sort(byDateDesc);
}

export function summarizeAttended(acts: RawActivity[], userId: string): AttendedItem[] {
  return acts
    .filter((a) => a.host_id !== userId)
    .map((a) => {
      const rs = a.ratings ?? [];
      const received = rs.find((r) => r.role === "attendee" && r.ratee_id === userId);
      const given = rs.find((r) => r.role === "host" && r.rater_id === userId);
      return {
        id: a.id,
        title: a.title,
        category: a.category,
        startsAt: a.starts_at,
        venue: a.venue_name,
        hostName: a.host?.display_name ?? "Host",
        hostHue: a.host?.avatar_hue ?? 150,
        ratingReceived: received?.stars ?? null,
        ratingGiven: given?.stars ?? null,
      };
    })
    .sort(byDateDesc);
}

/** Most recent written reviews of the user as a host. */
export function recentHostReviews(acts: RawActivity[], userId: string, limit = 6): Review[] {
  const out: Review[] = [];
  for (const a of acts) {
    for (const r of a.ratings ?? []) {
      if (r.role === "host" && r.ratee_id === userId && r.comment) {
        out.push({
          stars: r.stars,
          comment: r.comment,
          reviewer: r.rater?.display_name ?? "Neighbor",
          reviewerHue: r.rater?.avatar_hue ?? 150,
          activity: a.title,
          date: a.starts_at,
        });
      }
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
