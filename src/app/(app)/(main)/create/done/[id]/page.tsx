import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/require";
import { getActivity, homeOf } from "@/lib/app/activities";
import { CategoryCover } from "@/components/app/ActivityCard";
import { Icon } from "@/components/app/ui";
import { fmtDay, fmtTime } from "@/lib/app/format";

export const dynamic = "force-dynamic";

// The Figma "Your activity is live!" screen, with the real new activity.
export default async function CreatedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const a = await getActivity(id, user.id, homeOf(user));
  if (!a || a.myStatus !== "host") notFound();
  return (
    <main className="success-screen">
      <div className="success-mark">
        <Icon name="check" size={35} strokeWidth={2.2} />
      </div>
      <p className="overline">Nice work</p>
      <h1>Your activity is live!</h1>
      <p>Neighbors within your radius can now discover and join it.</p>
      <div className="mini-preview" data-testid="created-preview">
        <CategoryCover category={a.category} className="mini-cover" />
        <div>
          <span>
            {fmtDay(a.startsAt).toUpperCase()} · {fmtTime(a.startsAt)}
          </span>
          <strong>{a.title}</strong>
          <p>
            {a.venue}
            {a.recurrence ? ` · ${a.recurrence}` : ""}
          </p>
        </div>
      </div>
      <Link className="primary-button wide" href={`/activity/${a.id}`}>
        View Activity
      </Link>
      <Link className="secondary-button wide" href="/">
        Back to Discover
      </Link>
    </main>
  );
}
