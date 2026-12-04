"use client";

import { useState } from "react";
import type { AttendedItem, HostedItem } from "@/lib/app/profile-shape";
import { categoryStyle } from "@/lib/app/categories";
import { fmtShort, fmtRating, plural } from "@/lib/app/format";
import { Stars } from "@/components/app/ui";

function Thumb({ category }: { category: string }) {
  const s = categoryStyle(category);
  return (
    <span className="cat-thumb" style={{ background: `hsl(${s.hue} 45% 90%)` }} aria-hidden>
      {s.emoji}
    </span>
  );
}

export default function ProfileTabs({ hosted, attended }: { hosted: HostedItem[]; attended: AttendedItem[] }) {
  const [tab, setTab] = useState<"hosted" | "attended">("hosted");
  return (
    <>
      <div className="segment" role="tablist">
        <button role="tab" aria-selected={tab === "hosted"} className={tab === "hosted" ? "active" : ""} onClick={() => setTab("hosted")}>
          Hosted ({hosted.length})
        </button>
        <button role="tab" aria-selected={tab === "attended"} className={tab === "attended" ? "active" : ""} onClick={() => setTab("attended")}>
          Attended ({attended.length})
        </button>
      </div>

      {tab === "hosted" ? (
        <ul className="history-list">
          {hosted.length === 0 && <li className="muted-sm">No hosted activities yet.</li>}
          {hosted.map((h) => (
            <li key={h.id} className="history-row">
              <Thumb category={h.category} />
              <div className="history-main">
                <strong>{h.title}</strong>
                <span>
                  {fmtShort(h.startsAt)} · {h.venue}
                </span>
                <span>{plural(h.attendees, "attendee")}</span>
              </div>
              <div className="history-side">
                <strong>{fmtRating(h.avgRating)}</strong>
                <Stars value={h.avgRating} size={10} />
                <span>{plural(h.reviewCount, "rating")}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="history-list">
          {attended.length === 0 && <li className="muted-sm">No attended activities yet.</li>}
          {attended.map((a) => (
            <li key={a.id} className="history-row">
              <Thumb category={a.category} />
              <div className="history-main">
                <strong>{a.title}</strong>
                <span>
                  {fmtShort(a.startsAt)} · {a.venue}
                </span>
                <span>Hosted by {a.hostName}</span>
              </div>
              <div className="history-side">
                <span className="side-label">Host rated you</span>
                <Stars value={a.ratingReceived} size={10} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
