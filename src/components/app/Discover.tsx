"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { ActivityItem, SortKey, WhenFilter } from "@/lib/app/activity-shape";
import { filterActivities, groupByDay, SORTS, sortActivities } from "@/lib/app/activity-shape";
import { CATEGORIES } from "@/lib/app/categories";
import { fmtRadius, milesToSlider, SLIDER_STEPS, sliderToMiles } from "@/lib/app/geo";
import { saveRadius } from "@/app/(app)/(main)/radius-action";
import type { Home } from "./ActivityMap";
import ActivityCard from "./ActivityCard";
import { Icon } from "./ui";

const ActivityMap = dynamic(() => import("./ActivityMap"), {
  ssr: false,
  loading: () => <div className="activity-map map-loading discover-map-loading">Loading map…</div>,
});

const WHEN: { key: WhenFilter; label: string }[] = [
  { key: "all", label: "Anytime" },
  { key: "today", label: "Today" },
  { key: "weekend", label: "This weekend" },
  { key: "week", label: "Next 7 days" },
];

export default function Discover({
  items,
  firstName,
  home,
  initialRadius,
  notice = null,
}: {
  items: ActivityItem[];
  firstName: string;
  home: Home | null;
  initialRadius: number;
  notice?: string | null;
}) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState<WhenFilter>("all");
  const [radius, setRadius] = useState(initialRadius); // shared by Map and List
  const [view, setView] = useState<"map" | "list">("map");
  const [sort, setSort] = useState<SortKey>("soonest");

  // Remember the radius, debounced so dragging the slider doesn't spam the server.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (radius === initialRadius && !saveTimer.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveRadius(radius).catch(() => {}), 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [radius, initialRadius]);

  const maxMiles = home ? radius : undefined;
  const filtered = useMemo(() => filterActivities(items, { category, query, when, maxMiles }), [items, category, query, when, maxMiles]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const sorted = useMemo(() => sortActivities(filtered, sort), [filtered, sort]);
  const outside = home ? filterActivities(items, { category, query, when }).length - filtered.length : 0;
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
          <span className="location-button" aria-label="Home">
            <Icon name="pin" size={14} /> {home ? home.address : "Williamsburg, Brooklyn"}
          </span>
        </div>
        <Link href="/create" className="create-button" aria-label="Host an activity">
          <Icon name="plus" size={25} strokeWidth={2.2} />
        </Link>
      </header>

      {notice && (
        <div className="notice reset-notice" role="status" data-testid="reset-notice">
          <div className="success-mark small">
            <Icon name="check" />
          </div>
          <div>
            <strong>{notice}</strong>
          </div>
        </div>
      )}

      <section className="intro discover-intro">
        <p className="overline">Hi {firstName} · your neighborhood, your people</p>
        <h1>
          Find your next <em>good time.</em>
        </h1>
      </section>

      <label className="search-box">
        <Icon name="search" size={21} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search activities, places or hosts" aria-label="Search" />
      </label>

      {home && (
        <div className="radius-card">
          <div className="radius-top">
            <label htmlFor="radius">
              Within <strong data-testid="radius-value">{fmtRadius(radius)}</strong> of home
            </label>
            <span className="radius-count">
              {filtered.length} {filtered.length === 1 ? "activity" : "activities"}
            </span>
          </div>
          <input
            id="radius"
            type="range"
            min={0}
            max={SLIDER_STEPS}
            step={1}
            value={milesToSlider(radius)}
            onChange={(e) => setRadius(sliderToMiles(Number(e.target.value)))}
            aria-label="Search radius"
            aria-valuetext={fmtRadius(radius)}
            style={{ ["--fill" as string]: `${(milesToSlider(radius) / SLIDER_STEPS) * 100}%` }}
          />
          <div className="radius-scale" aria-hidden>
            {[0.1, 0.5, 1, 2, 5, 10].map((m) => (
              <span key={m} style={{ left: `${(milesToSlider(m) / SLIDER_STEPS) * 100}%` }}>
                {m === 10 ? "10 mi" : m}
              </span>
            ))}
          </div>
        </div>
      )}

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
          <p className="overline">{home ? `Within ${fmtRadius(radius)} of home` : "Near you"}</p>
          <h2>
            {filtered.length} {filtered.length === 1 ? "activity" : "activities"}
          </h2>
        </div>
        <div className="view-toggle" role="tablist" aria-label="View">
          <button role="tab" aria-selected={view === "map"} className={view === "map" ? "on" : ""} onClick={() => setView("map")}>
            Map
          </button>
          <button role="tab" aria-selected={view === "list"} className={view === "list" ? "on" : ""} onClick={() => setView("list")}>
            List
          </button>
        </div>
      </div>

      {/* The map stays mounted in List view (hidden), so switching back is instant and keeps its state. */}
      <div className="map-wrap" hidden={view !== "map"}>
        <ActivityMap items={filtered} home={home} radiusMi={home ? radius : null} height={380} visible={view === "map"} />
        <p className="map-hint">
          {filtered.length === 0 ? "No activities in this radius. Slide it wider." : "Tap a pin to see the activity. Pins with a dark ring are yours."}
          {outside > 0 && filtered.length > 0 ? ` ${outside} more farther out.` : ""}
        </p>
      </div>

      {view === "list" && (
        <>
          <div className="sort-row">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {SORTS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Icon name="search" />
              </div>
              <h3>Nothing matches just yet</h3>
              <p>{outside > 0 ? `${outside} more ${outside === 1 ? "is" : "are"} a bit farther out. Try widening your radius.` : "Try another category or time, or clear your search."}</p>
              <button className="text-button" onClick={clear}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="feed">
              {sort === "soonest"
                ? groups.map((g) => (
                    <section key={g.label} className="day-group">
                      <h3 className="day-label">{g.label}</h3>
                      {g.items.map((a) => (
                        <ActivityCard key={a.id} a={a} />
                      ))}
                    </section>
                  ))
                : sorted.map((a) => <ActivityCard key={a.id} a={a} showDate />)}
              {outside > 0 && (
                <p className="farther-hint">
                  {outside} more {outside === 1 ? "activity is" : "activities are"} farther out. Slide the radius up to see {outside === 1 ? "it" : "them"}.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
