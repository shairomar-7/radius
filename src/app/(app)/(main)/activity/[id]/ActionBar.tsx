"use client";

import type { ActivityItem } from "@/lib/app/activity-shape";
import { primaryAction } from "@/lib/app/activity-shape";
import { fmtDay } from "@/lib/app/format";

// Step 2: shows the right state/label. Step 3 wires RSVP / request / cancel / manage.
const LABEL: Record<ReturnType<typeof primaryAction>, string> = {
  rsvp: "RSVP",
  request: "Request to join",
  cancel_rsvp: "You’re going",
  cancel_request: "Request pending",
  manage: "You’re hosting",
  full: "Full",
  declined: "Not this time",
  past: "Already happened",
};

export default function ActionBar({ a }: { a: ActivityItem }) {
  const action = primaryAction(a);
  const sub =
    action === "manage"
      ? `${a.requests} pending request${a.requests === 1 ? "" : "s"}`
      : action === "cancel_rsvp"
        ? `See you ${fmtDay(a.startsAt).split(",")[0]}`
        : a.joinMode === "open"
          ? "Free · open to all"
          : "Free · host approval";
  return (
    <div className="sticky-action">
      <div>
        <span>{sub}</span>
        <strong>{a.spotsLeft === 0 ? "No spots left" : `${a.spotsLeft} spot${a.spotsLeft === 1 ? "" : "s"} left`}</strong>
      </div>
      <button className="primary-button" disabled title="Joining is wired up in Step 3">
        {LABEL[action]}
      </button>
    </div>
  );
}
