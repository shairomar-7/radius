import Link from "next/link";
import { requireUser } from "@/lib/auth/require";
import { homeOf, listUpcoming } from "@/lib/app/activities";
import { ActivityItem, dayLabel, groupMine } from "@/lib/app/activity-shape";
import { categoryStyle } from "@/lib/app/categories";
import { fmtTime, plural } from "@/lib/app/format";
import { Icon } from "@/components/app/ui";

export const dynamic = "force-dynamic";

function Row({ a, role, note }: { a: ActivityItem; role: { text: string; cls: string }; note?: string }) {
  const s = categoryStyle(a.category);
  return (
    <Link href={`/activity/${a.id}`} className="compact-activity mine-row" data-testid="mine-row">
      <span className="cat-thumb" style={{ background: `hsl(${s.hue} 45% 90%)` }} aria-hidden>
        {s.emoji}
      </span>
      <div>
        <span className={`role ${role.cls}`}>{role.text}</span>
        <h3>{a.title}</h3>
        <p>
          {dayLabel(a.startsAt)} · {fmtTime(a.startsAt)} · {a.going}/{a.capacity} going
        </p>
        {note && (
          <div className="host-note">
            <span className="pulse" /> {note}
          </div>
        )}
      </div>
      <Icon name="chevron" size={18} />
    </Link>
  );
}

export default async function MyActivitiesPage() {
  const user = await requireUser();
  const mine = groupMine(await listUpcoming(user.id, homeOf(user)));
  const nothing = !mine.hosting.length && !mine.going.length && !mine.requested.length;

  return (
    <main className="screen-content simple-page">
      <p className="overline">Plans in one place</p>
      <h1>My Activities</h1>

      {mine.toReview.length > 0 && (
        <section className="mine-section" data-testid="to-review">
          <div className="notice review-notice">
            <div>
              <strong>{plural(mine.pendingRequests, "request")} to review</strong>
              <p>Neighbors want to join your activities.</p>
            </div>
          </div>
          {mine.toReview.map((a) => (
            <Row key={a.id} a={a} role={{ text: "Hosting", cls: "peach-role" }} note={`${plural(a.requests, "request")} waiting`} />
          ))}
        </section>
      )}

      {nothing && (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="calendar" />
          </div>
          <h3>No plans yet</h3>
          <p>Find a group nearby and RSVP, or host your own.</p>
          <Link className="text-button" href="/">Browse activities</Link>
        </div>
      )}

      {[
        { key: "going", title: "Going", items: mine.going, role: { text: "Going", cls: "" } },
        { key: "requested", title: "Waiting for approval", items: mine.requested, role: { text: "Requested", cls: "pending-role" } },
        { key: "hosting", title: "Hosting", items: mine.hosting, role: { text: "Hosting", cls: "peach-role" } },
      ]
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.key} className="mine-section" data-testid={`mine-${g.key}`}>
            <h2 className="list-title">
              {g.title} <span className="count">{g.items.length}</span>
            </h2>
            {g.items.map((a) => (
              <Row key={a.id} a={a} role={g.role} />
            ))}
          </section>
        ))}

      <Link href="/profile" className="history-link">
        <span>
          <strong>Past activities</strong>
          <small>Your hosting and attendance history, with ratings</small>
        </span>
        <Icon name="chevron" size={17} />
      </Link>
    </main>
  );
}
