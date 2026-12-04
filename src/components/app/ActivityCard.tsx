import Link from "next/link";
import type { ActivityItem } from "@/lib/app/activity-shape";
import { cardBadge } from "@/lib/app/activity-shape";
import { categoryStyle } from "@/lib/app/categories";
import { fmtShort, fmtTime } from "@/lib/app/format";
import { dayLabel } from "@/lib/app/activity-shape";
import { fmtMiles } from "@/lib/app/geo";
import { Avatar, Icon } from "./ui";

/** "Today" / "Tomorrow" / "Sat, Dec 5" for flat (non-grouped) lists. */
function relDay(iso: string) {
  const l = dayLabel(iso);
  return l === "Today" || l === "Tomorrow" ? l : `${l.split(",")[0].slice(0, 3)}, ${fmtShort(iso)}`;
}

export function CategoryCover({ category, className = "" }: { category: string; className?: string }) {
  const s = categoryStyle(category);
  return (
    <div
      className={`cat-cover ${className}`}
      style={{ background: `radial-gradient(circle at 78% 28%, hsl(${s.hue} 55% 92%) 0, hsl(${s.hue} 38% 80%) 58%, hsl(${s.hue} 30% 70%) 100%)` }}
      aria-hidden
    >
      <span className="cat-cover-emoji">{s.emoji}</span>
      <span className="cat-cover-dots" />
    </div>
  );
}

export default function ActivityCard({ a, showDate = false }: { a: ActivityItem; showDate?: boolean }) {
  const badge = cardBadge(a);
  return (
    <Link href={`/activity/${a.id}`} className="activity-card" data-testid="activity-card">
      <div className="card-image-wrap">
        <CategoryCover category={a.category} className="card-image" />
        <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
        {a.joinMode === "request" && a.myStatus === null && (
          <span className="lock-chip" title="Host approves each request">
            <Icon name="lock" size={12} />
          </span>
        )}
      </div>
      <div className="card-content">
        <div className="eyebrow">
          {a.category}
          {a.recurrence ? ` · ${a.recurrence}` : ""}
        </div>
        <h3>{a.title}</h3>
        <div className="meta-line">
          <Icon name="calendar" size={16} />
          {showDate ? `${relDay(a.startsAt)} · ` : ""}
          {fmtTime(a.startsAt)} – {fmtTime(a.endsAt)}
        </div>
        <div className="meta-line">
          <Icon name="pin" size={16} />
          {a.venue}
          {a.neighborhood !== "Williamsburg" ? ` · ${a.neighborhood}` : ""}
          {a.distanceMi !== null && <span className="dist"> · {fmtMiles(a.distanceMi)}</span>}
        </div>
        <div className="card-footer">
          <Avatar name={a.host.name} hue={a.host.hue} size={24} />
          <span className="host-line">
            {a.host.name.split(" ")[0]}
            {a.host.rating !== null && <span className="host-rating">★ {a.host.rating.toFixed(1)}</span>}
          </span>
          <span className="spots-line">
            {a.going}/{a.capacity} going
          </span>
        </div>
      </div>
    </Link>
  );
}
