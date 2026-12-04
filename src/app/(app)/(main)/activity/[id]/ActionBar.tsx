"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActivityItem } from "@/lib/app/activity-shape";
import { primaryAction } from "@/lib/app/activity-shape";
import { resultMessage } from "@/lib/app/rsvp-shape";
import { fmtDay } from "@/lib/app/format";
import { joinAction, leaveAction } from "./actions";
import { useToast } from "./Toast";

export default function ActionBar({ a }: { a: ActivityItem }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (confirmTimer.current) clearTimeout(confirmTimer.current); }, []);

  const action = primaryAction(a);
  const weekday = fmtDay(a.startsAt).split(",")[0];
  const hostFirst = a.host.name.split(" ")[0];

  const join = () =>
    start(async () => {
      const r = await joinAction(a.id);
      toast(resultMessage("join", r, { hostFirst, day: weekday }), r.ok ? "ok" : "warn");
      router.refresh();
    });

  // Cancelling needs a second tap within 4 s (no browser dialogs).
  const leave = () => {
    if (!confirming) {
      setConfirming(true);
      confirmTimer.current = setTimeout(() => setConfirming(false), 4000);
      return;
    }
    setConfirming(false);
    start(async () => {
      const r = await leaveAction(a.id);
      toast(resultMessage("leave", r), r.ok ? "ok" : "warn");
      router.refresh();
    });
  };

  const spots = a.spotsLeft === 0 ? "No spots left" : `${a.spotsLeft} spot${a.spotsLeft === 1 ? "" : "s"} left`;
  let sub: string;
  let main: string = spots;
  let button: React.ReactNode;

  switch (action) {
    case "rsvp":
      sub = "Free · open to all";
      button = <button className="primary-button" onClick={join} disabled={pending}>{pending ? "Joining…" : "RSVP"}</button>;
      break;
    case "request":
      sub = `Free · ${hostFirst} approves requests`;
      button = <button className="primary-button" onClick={join} disabled={pending}>{pending ? "Sending…" : "Request to join"}</button>;
      break;
    case "cancel_rsvp":
      sub = "You’re going";
      main = `See you ${weekday}`;
      button = (
        <button className={`secondary-button cancel-button ${confirming ? "confirming" : ""}`} onClick={leave} disabled={pending}>
          {pending ? "Cancelling…" : confirming ? "Tap to confirm" : "Cancel RSVP"}
        </button>
      );
      break;
    case "cancel_request":
      sub = "Request sent";
      main = `Waiting for ${hostFirst}`;
      button = (
        <button className={`secondary-button cancel-button ${confirming ? "confirming" : ""}`} onClick={leave} disabled={pending}>
          {pending ? "Withdrawing…" : confirming ? "Tap to confirm" : "Withdraw request"}
        </button>
      );
      break;
    case "manage":
      sub = "You’re hosting";
      main = a.requests ? `${a.requests} request${a.requests === 1 ? "" : "s"} to review` : spots;
      button = a.requests ? (
        <a className="primary-button" href="#requests">Review requests</a>
      ) : (
        <button className="primary-button" disabled>You’re hosting</button>
      );
      break;
    case "full":
      sub = "This group is full";
      button = <button className="primary-button" disabled>Full</button>;
      break;
    case "declined":
      sub = "Not this time";
      main = "Try another group";
      button = <button className="primary-button" disabled>Not available</button>;
      break;
    default:
      sub = "This already happened";
      button = <button className="primary-button" disabled>Ended</button>;
  }

  return (
    <div className="sticky-action" data-testid="action-bar">
      <div>
        <span>{sub}</span>
        <strong>{main}</strong>
      </div>
      {button}
    </div>
  );
}
