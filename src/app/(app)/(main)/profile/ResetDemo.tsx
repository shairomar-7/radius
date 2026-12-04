"use client";

import { useState, useTransition } from "react";
import { resetDemoAction } from "./reset-action";
import { Icon } from "@/components/app/ui";

/** Two-tap "Reset demo data" (no browser dialogs). */
export default function ResetDemo() {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const click = () => {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    start(async () => {
      const r = await resetDemoAction();
      if (r?.error) setError(r.error);
    });
  };
  return (
    <section className="settings demo-tools">
      <h2>Demo tools</h2>
      <button type="button" className={`reset-button ${armed ? "armed" : ""}`} onClick={click} disabled={pending} data-testid="reset-demo">
        <span>
          <strong>{pending ? "Resetting…" : armed ? "Tap again to reset" : "Reset demo data"}</strong>
          <small>Restores RSVPs, requests and activities to the starting point. Dates move to today.</small>
        </span>
        <Icon name="repeat" size={17} />
      </button>
      {error && <p className="form-error">{error}</p>}
    </section>
  );
}
