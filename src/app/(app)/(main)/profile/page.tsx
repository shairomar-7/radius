import { requireUser } from "@/lib/auth/require";
import { getProfile } from "@/lib/app/profile";
import { fmtMonthYear, fmtRating, plural } from "@/lib/app/format";
import { Avatar, Icon, Stars } from "@/components/app/ui";
import ProfileTabs from "./ProfileTabs";
import { logout } from "../../actions";
import ResetDemo from "./ResetDemo";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();
  const { stats, hosted, attended, reviews } = await getProfile(user);
  const hostRating = stats.host_rating === null ? null : Number(stats.host_rating);
  const guestRating = stats.attendee_rating === null ? null : Number(stats.attendee_rating);

  return (
    <main className="screen-content simple-page profile-page">
      <div className="profile-head">
        <div className="profile-photo-wrap">
          <Avatar name={user.display_name} hue={user.avatar_hue} size={90} className="profile-avatar" />
          <span className="verified profile-verified" title="Verified">
            <Icon name="check" size={12} />
          </span>
        </div>
        <h1>{user.display_name}</h1>
        <p>
          <Icon name="pin" size={15} /> {user.home_neighborhood ?? "Williamsburg"} · Member since {fmtMonthYear(user.created_at)}
        </p>
        <div className="badge-row">
          {stats.hosted_count > 0 && (
            <span className="role-badge host-badge">
              <Icon name="host" size={12} /> Verified host
            </span>
          )}
          {stats.attended_count >= 3 && (
            <span className="role-badge regular-badge">
              <Icon name="repeat" size={12} /> Regular
            </span>
          )}
        </div>
      </div>

      <section className="rating-cards" aria-label="Ratings">
        <div className="rating-card">
          <span className="overline">As a host</span>
          <strong>{fmtRating(hostRating)}</strong>
          <Stars value={hostRating} />
          <span className="muted-sm">{plural(stats.host_reviews, "review")}</span>
        </div>
        <div className="rating-card">
          <span className="overline">As an attendee</span>
          <strong>{fmtRating(guestRating)}</strong>
          <Stars value={guestRating} />
          <span className="muted-sm">{plural(stats.attendee_reviews, "review")}</span>
        </div>
      </section>

      <div className="stat-grid">
        <div>
          <strong>{stats.hosted_count}</strong>
          <span>Hosted</span>
        </div>
        <div>
          <strong>{stats.attended_count}</strong>
          <span>Attended</span>
        </div>
        <div>
          <strong>{stats.upcoming_hosting}</strong>
          <span>Hosting soon</span>
        </div>
      </div>

      {(user.bio || user.interests.length > 0) && (
        <section className="profile-section">
          <div className="section-title">
            <h2>About me</h2>
          </div>
          {user.bio && <p className="bio">{user.bio}</p>}
          <div className="interest-list">
            {user.interests.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>
        </section>
      )}

      <section className="profile-section">
        <ProfileTabs hosted={hosted} attended={attended} />
      </section>

      {reviews.length > 0 && (
        <section className="profile-section">
          <div className="section-title">
            <h2>What people say about {user.display_name.split(" ")[0]}</h2>
          </div>
          <ul className="review-list">
            {reviews.map((r, i) => (
              <li key={i} className="review">
                <div className="review-top">
                  <Avatar name={r.reviewer} hue={r.reviewerHue} size={30} />
                  <div>
                    <strong>{r.reviewer}</strong>
                    <span>{r.activity}</span>
                  </div>
                  <Stars value={r.stars} size={11} />
                </div>
                <p>“{r.comment}”</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {user.is_demo && <ResetDemo />}

      <section className="settings">
        <h2>Account</h2>
        <form action={logout}>
          <button type="submit" className="logout-button">
            Log out
            <Icon name="logout" size={17} />
          </button>
        </form>
      </section>
    </main>
  );
}
