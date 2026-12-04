import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/require";
import { getActivity, homeOf } from "@/lib/app/activities";
import { fmtDay, fmtTime, plural } from "@/lib/app/format";
import { fmtApprox, fmtWalk, walkingRoute } from "@/lib/app/walking";
import { Avatar, Icon, Stars } from "@/components/app/ui";
import { CategoryCover } from "@/components/app/ActivityCard";
import ActionBar from "./ActionBar";
import DetailMap from "./DetailMap";

export const dynamic = "force-dynamic";

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const home = homeOf(user);
  const a = await getActivity(id, user.id, home);
  if (!a) notFound();
  // Real walking route along streets (FOSSGIS OSRM); falls back to a clearly-labelled estimate.
  const walk = home ? await walkingRoute(home, a) : null;

  const shown = a.attendees.slice(0, 5);
  const extra = a.attendees.length - shown.length;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.venue}, ${a.address}, ${a.neighborhood}, NY`)}`;

  return (
    <main className="detail-screen">
      <div className="detail-hero">
        <CategoryCover category={a.category} className="detail-cover" />
        <Link href="/" className="floating-back" aria-label="Back to Discover">
          <Icon name="arrow" />
        </Link>
        <div className="hero-fade" />
      </div>

      <div className="detail-body">
        <div className="eyebrow">{a.category}</div>
        <h1>{a.title}</h1>
        {home && (
          <p className={`walk-line ${walk ? "" : "approx"}`} data-testid="walk-line">
            <span aria-hidden>🚶</span> {walk ? `${fmtWalk(walk)} from home` : fmtApprox(home, a)}
          </p>
        )}
        {a.myStatus === "host" && <div className="going-pill"><Icon name="host" size={14} /> You’re hosting</div>}
        {a.myStatus === "going" && <div className="going-pill"><Icon name="check" size={14} /> You’re going</div>}
        {a.myStatus === "requested" && <div className="going-pill pending-pill"><Icon name="lock" size={14} /> Request pending</div>}

        <div className="info-list">
          <div className="info-row">
            <span className="info-icon"><Icon name="calendar" /></span>
            <div>
              <strong>{fmtDay(a.startsAt)}</strong>
              <span>{fmtTime(a.startsAt)} – {fmtTime(a.endsAt)}</span>
            </div>
          </div>
          {a.recurrence && (
            <div className="info-row">
              <span className="info-icon cream"><Icon name="repeat" /></span>
              <div>
                <strong>{a.recurrence}</strong>
                <span>A recurring group — come once, become a regular</span>
              </div>
            </div>
          )}
          <a className="info-row info-link" href={mapsUrl} target="_blank" rel="noopener noreferrer">
            <span className="info-icon peach"><Icon name="pin" /></span>
            <div>
              <strong>{a.venue}</strong>
              <span>
                {a.address} · {a.neighborhood}
              </span>
            </div>
            <span className="round-next"><Icon name="chevron" size={16} /></span>
          </a>
          <div className="info-row">
            <span className="info-icon cream"><Icon name="users" /></span>
            <div>
              <strong>{a.going} of {a.capacity} spots filled</strong>
              <span>{a.joinMode === "open" ? "Open to all — RSVP and you’re in" : "Host approves each request"}</span>
            </div>
          </div>
        </div>

        <section className="about">
          <h2>About this activity</h2>
          <p>{a.description}</p>
        </section>

        <section className="host-section">
          <h2>Hosted by</h2>
          <div className="host-card">
            <Avatar name={a.host.name} hue={a.host.hue} size={48} />
            <div>
              <strong>
                {a.host.name}{" "}
                <span className="verified"><Icon name="check" size={10} /></span>
              </strong>
              <span className="host-meta">
                <Stars value={a.host.rating} size={11} /> {a.host.rating !== null ? a.host.rating.toFixed(1) : "New"} · {plural(a.host.reviews, "review")} · {plural(a.hostHosted, "activity", "activities")} hosted
              </span>
            </div>
          </div>
          {a.hostBio && <p className="host-bio">{a.hostBio}</p>}
        </section>

        <section className="going-section">
          <div className="section-title">
            <h2>Who’s going</h2>
            <span>{plural(a.going, "person", "people")}</span>
          </div>
          {a.going === 0 ? (
            <p className="muted-sm">Be the first to join.</p>
          ) : (
            <div className="people-row">
              {shown.map((p) => (
                <span key={p.id} className="person-chip" title={p.name}>
                  <Avatar name={p.name} hue={p.hue} size={44} />
                  <span>{p.name.split(" ")[0]}</span>
                </span>
              ))}
              {extra > 0 && <span className="avatar more-avatar">+{extra}</span>}
            </div>
          )}
        </section>

        {a.myStatus === "host" && a.requesters.length > 0 && (
          <section className="going-section">
            <div className="section-title">
              <h2>Requests to join</h2>
              <span>{plural(a.requesters.length, "request")}</span>
            </div>
            <ul className="request-list">
              {a.requesters.map((p) => (
                <li key={p.id} className="request-row">
                  <Avatar name={p.name} hue={p.hue} size={36} />
                  <strong>{p.name}</strong>
                  <span className="muted-sm">Approve in Step 3</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="where-section">
          <h2>Where</h2>
          <DetailMap a={{ id: a.id, title: a.title, category: a.category, startsAt: a.startsAt, venue: a.venue, lat: a.lat, lng: a.lng, myStatus: a.myStatus }} />
        </section>
      </div>

      <ActionBar a={a} />
    </main>
  );
}
