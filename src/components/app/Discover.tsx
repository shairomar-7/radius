"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { ActivityItem, WhenFilter } from "@/lib/app/activity-shape";
import { filterActivities, groupByDay } from "@/lib/app/activity-shape";
import { CATEGORIES } from "@/lib/app/categories";
import ActivityCard from "./ActivityCard";
import { Icon } from "./ui";

const ActivityMap = dynamic(() => import("./ActivityMap"), {
  ssr: false,
  loading: () => <div className="activity-map map-loading">Loading map…</div>,
});

const WHEN: { key: WhenFilter; label: string }[] = [
  { key: "all", label: "Anytime" },
  { key: "today", label: "Today" },
  { key: "weekend", label: "This weekend" },
  { key: "week", label: "Next 7 days" },
];

export default function Discover({ items, firstName }: { items: ActivityItem[]; firstName: string }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState<WhenFilter>("all");
  const [view, setView] = useState<"list" | "map">("list");

  const filtered = useMemo(() => filterActivities(items, { category, query, when }), [items, category, query, when]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const clear = () => {
    setCategory("All");
    setQuery("");
    setWhen("all");
  };

  return (
    <main className="screen-content discover">
      <header className="discover-header">
        <div>
          <div className="wordmark">
            <span className="logo-mark">R</span>radius
          </div>
          <span className="location-button" aria-label="Neighborhood">
            <Icon name="pin" size={14} /> Williamsburg, Brooklyn
          </span>
        </div>
        <Link href="/create" className="create-button" aria-label="Host an activity">
          <Icon name="plus" size={25} strokeWidth={2.2} />
        </Link>
      </header>

      <section className="intro">
        <p className="overline">Hi {firstName} · your neighborhood, your people</p>
        <h1>
          Find your next
          <br />
          <em>good time.</em>
        </h1>
        <p>Small groups that already meet every week, right around the corner. Join as a regular from day one.</p>
      </section>

      <label className="search-box">
        <Icon name="search" size={21} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search activities, places or hosts" aria-label="Search" />
      </label>

      <div className="category-row" role="group" aria-label="Category">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} className={`chip ${category === c ? "selected" : ""}`} onClick={() => setCategory(c)} aria-pressed={category === c}>
            {c}
          </button>
        ))}
      </div>

      <div className="refine-row" role="group" aria-label="When">
        {WHEN.map((w) => (
          <button key={w.key} className={`mini-chip ${when === w.key ? "selected" : ""}`} onClick={() => setWhen(w.key)} aria-pressed={when === w.key}>
            {w.key === "all" ? <Icon name="calendar" size={14} /> : null} {w.label}
          </button>
        ))}
      </div>

      <div className="section-heading">
        <div>
          <p className="overline">Near you in Williamsburg</p>
          <h2>
            {filtered.length} {filtered.length === 1 ? "activity" : "activities"}
          </h2>
        </div>
        <div className="view-toggle" role="tablist" aria-label="View">
          <button role="tab" aria-selected={view === "list"} className={view === "list" ? "on" : ""} onClick={() => setView("list")}>
            List
          </button>
          <button role="tab" aria-selected={view === "map"} className={view === "map" ? "on" : ""} onClick={() => setView("map")}>
            Map
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="search" />
          </div>
          <h3>Nothing matches just yet</h3>
          <p>Try another category or time, or clear your search.</p>
          <button className="text-button" onClick={clear}>
            Clear filters
          </button>
        </div>
      ) : view === "map" ? (
        <div className="map-wrap">
          <ActivityMap items={filtered} />
          <p className="map-hint">Tap a pin to see the activity. Pins with a dark ring are yours.</p>
        </div>
      ) : (
        <div className="feed">
          {groups.map((g) => (
            <section key={g.label} className="day-group">
              <h3 className="day-label">{g.label}</h3>
              {g.items.map((a) => (
                <ActivityCard key={a.id} a={a} />
              ))}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
