"use client";

import { useActionState, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CATEGORIES } from "@/lib/seed/templates";
import { categoryStyle } from "@/lib/app/categories";
import { DURATIONS, suggestPlaces } from "@/lib/app/create-shape";
import { distanceMiles, fmtMiles, type LatLng } from "@/lib/app/geo";
import { Icon } from "@/components/app/ui";
import { createAction } from "./actions";

const PinPicker = dynamic(() => import("./PinPicker"), { ssr: false, loading: () => <div className="activity-map map-loading" style={{ height: 220 }}>Loading map…</div> });

const fmtDur = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);
const WILLIAMSBURG = { lat: 40.7172, lng: -73.957 };

export default function CreateForm({
  defaults,
  home,
}: {
  defaults: { date: string; time: string; durationMin: number; capacity: number; joinMode: "open" | "request"; weekly: boolean };
  home: LatLng | null;
}) {
  const [state, action, pending] = useActionState(createAction, undefined);
  const [category, setCategory] = useState("");
  const [placeKey, setPlaceKey] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [capacity, setCapacity] = useState(defaults.capacity);
  const [joinMode, setJoinMode] = useState<"open" | "request">(defaults.joinMode);
  const [weekly, setWeekly] = useState(defaults.weekly);
  // Errors from the last submit; cleared as soon as the user edits the form again.
  const [dirtyAfterSubmit, setDirty] = useState(false);
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    setDirty(false);
  }
  const e = dirtyAfterSubmit ? {} : (state?.errors ?? {});

  const places = useMemo(() => (category ? suggestPlaces(category, home) : []), [category, home]);
  const pickCategory = (c: string) => {
    setCategory(c);
    const first = suggestPlaces(c, home)[0];
    setPlaceKey(first ? first.key : "custom"); // pre-select the best-fitting nearby place
  };

  return (
    <main className="form-screen create-screen">
      <header className="top-bar">
        <Link className="icon-button" href="/" aria-label="Back to Discover">
          <Icon name="arrow" />
        </Link>
        <h1>Host an activity</h1>
        <span className="top-spacer" />
      </header>

      <form action={action} noValidate onChange={() => setDirty(true)} onClick={(ev) => (ev.target as HTMLElement).closest("button[type=button]") && setDirty(true)}>
        <div className="form-intro">
          <p className="overline">Bring people together</p>
          <h2>What should we do?</h2>
          <p>Create a simple plan for a small group nearby. Recurring plans turn newcomers into regulars.</p>
        </div>

        <label className="field">
          <span>Activity name</span>
          <input name="title" required maxLength={80} placeholder="e.g. Saturday morning tennis" aria-invalid={!!e.title} />
          {e.title && <small className="field-error">{e.title}</small>}
        </label>

        <div className="field">
          <span>Category</span>
          <div className="cat-picker" role="radiogroup" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c}
                role="radio"
                aria-checked={category === c}
                className={`cat-option ${category === c ? "on" : ""}`}
                onClick={() => pickCategory(c)}
                style={{ ["--h" as string]: categoryStyle(c).hue }}
              >
                <span aria-hidden>{categoryStyle(c).emoji}</span> {c}
              </button>
            ))}
          </div>
          <input type="hidden" name="category" value={category} />
          {e.category && <small className="field-error">{e.category}</small>}
        </div>

        <label className="field">
          <span>Description</span>
          <textarea name="description" maxLength={1000} placeholder="What's the plan? Is it beginner-friendly? What should people bring?" />
          {e.description && <small className="field-error">{e.description}</small>}
        </label>

        <div className="field-grid">
          <label className="field">
            <span>Date</span>
            <input name="date" type="date" required defaultValue={defaults.date} aria-invalid={!!e.date} />
          </label>
          <label className="field">
            <span>Start time</span>
            <input name="time" type="time" required defaultValue={defaults.time} />
          </label>
        </div>
        {e.date && <small className="field-error under-grid">{e.date}</small>}

        <label className="field">
          <span>How long</span>
          <select name="durationMin" defaultValue={defaults.durationMin} className="select-input">
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {fmtDur(d)}
              </option>
            ))}
          </select>
          {e.duration && <small className="field-error">{e.duration}</small>}
        </label>

        <div className="field">
          <span>Meeting place</span>
          {!category ? (
            <p className="field-hint">Pick a category first and we’ll suggest places that fit.</p>
          ) : (
            <div className="place-list" role="radiogroup" aria-label="Meeting place">
              {places.slice(0, 6).map((p) => (
                <button type="button" key={p.key} role="radio" aria-checked={placeKey === p.key} className={`place-option ${placeKey === p.key ? "on" : ""}`} onClick={() => setPlaceKey(p.key)}>
                  <span className="place-main">
                    <strong>{p.name}</strong>
                    <small>
                      {p.address}
                      {p.neighborhood && p.neighborhood !== "Williamsburg" ? ` · ${p.neighborhood}` : ""}
                    </small>
                  </span>
                  {home && <span className="place-dist">{fmtMiles(distanceMiles(home, p))}</span>}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={placeKey === "custom"} className={`place-option ${placeKey === "custom" ? "on" : ""}`} onClick={() => setPlaceKey("custom")}>
                <span className="place-main">
                  <strong>📍 Somewhere else</strong>
                  <small>Name it and drop a pin on the map</small>
                </span>
              </button>
            </div>
          )}
          <input type="hidden" name="placeKey" value={placeKey} />
          {placeKey === "custom" && (
            <div className="custom-place">
              <input name="customName" placeholder="Place name (e.g. My building’s rooftop)" maxLength={120} aria-label="Place name" />
              <input name="customAddress" placeholder="Address or cross streets (optional)" maxLength={160} aria-label="Address" />
              <PinPicker center={home ?? WILLIAMSBURG} value={pin} onPick={setPin} />
              <small className="field-hint">{pin ? "Pin dropped. Tap again to move it." : "Tap the map where you’ll meet."}</small>
              <input type="hidden" name="customLat" value={pin?.lat ?? ""} />
              <input type="hidden" name="customLng" value={pin?.lng ?? ""} />
            </div>
          )}
          {e.place && <small className="field-error">{e.place}</small>}
        </div>

        <div className="field">
          <span>Group size</span>
          <div className="capacity">
            <button type="button" onClick={() => setCapacity((s) => Math.max(2, s - 1))} aria-label="Fewer people">
              −
            </button>
            <strong data-testid="capacity">{capacity} people</strong>
            <button type="button" onClick={() => setCapacity((s) => Math.min(50, s + 1))} aria-label="More people">
              +
            </button>
          </div>
          <input type="hidden" name="capacity" value={capacity} />
          <small>Small groups make it easier to connect.</small>
          {e.capacity && <small className="field-error">{e.capacity}</small>}
        </div>

        <div className="field">
          <span>Who can join</span>
          <div className="seg2" role="radiogroup" aria-label="Who can join">
            <button type="button" role="radio" aria-checked={joinMode === "open"} className={joinMode === "open" ? "on" : ""} onClick={() => setJoinMode("open")}>
              <strong>Open to all</strong>
              <small>RSVP and they’re in</small>
            </button>
            <button type="button" role="radio" aria-checked={joinMode === "request"} className={joinMode === "request" ? "on" : ""} onClick={() => setJoinMode("request")}>
              <strong>I approve requests</strong>
              <small>You review each person</small>
            </button>
          </div>
          <input type="hidden" name="joinMode" value={joinMode} />
        </div>

        <label className="toggle-row">
          <span>
            <strong>Repeat every week</strong>
            <small>Same day and time, so people can become regulars</small>
          </span>
          <input type="checkbox" name="weekly" checked={weekly} onChange={(ev) => setWeekly(ev.target.checked)} />
          <span className="switch-ui" aria-hidden />
        </label>

        {state?.formError && !dirtyAfterSubmit && <p className="form-error">{state.formError}</p>}
        {Object.keys(e).length > 0 && <p className="form-error">Please fix the highlighted fields.</p>}

        <div className="form-action">
          <button type="submit" className="primary-button wide" disabled={pending}>
            {pending ? "Publishing…" : "Publish Activity"}
          </button>
        </div>
      </form>
    </main>
  );
}
