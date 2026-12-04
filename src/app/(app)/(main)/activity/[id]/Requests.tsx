"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Icon } from "@/components/app/ui";
import { resultMessage } from "@/lib/app/rsvp-shape";
import { decideAction } from "./actions";
import { useToast } from "./Toast";

interface Person {
  id: string;
  name: string;
  hue: number;
}

export default function Requests({ activityId, people, spotsLeft }: { activityId: string; people: Person[]; spotsLeft: number }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const decide = (p: Person, approve: boolean) => {
    setBusy(p.id);
    start(async () => {
      const r = await decideAction(activityId, p.id, approve);
      toast(resultMessage(approve ? "approve" : "decline", r, { person: p.name.split(" ")[0] }), r.ok ? "ok" : "warn");
      setBusy(null);
      router.refresh();
    });
  };

  return (
    <section className="going-section" id="requests">
      <div className="section-title">
        <h2>Requests to join</h2>
        <span>{spotsLeft} spot{spotsLeft === 1 ? "" : "s"} left</span>
      </div>
      <ul className="request-list">
        {people.map((p) => (
          <li key={p.id} className="request-row" data-testid="request-row">
            <Avatar name={p.name} hue={p.hue} size={36} />
            <strong>{p.name}</strong>
            <div className="request-actions">
              <button className="req-btn decline" onClick={() => decide(p, false)} disabled={busy !== null} aria-label={`Decline ${p.name}`}>
                Decline
              </button>
              <button className="req-btn approve" onClick={() => decide(p, true)} disabled={busy !== null || spotsLeft === 0} aria-label={`Approve ${p.name}`}>
                {busy === p.id ? "…" : <><Icon name="check" size={14} /> Approve</>}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
