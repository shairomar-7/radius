"use client";

// Leaflet map of activities. Loaded client-side only (see Discover / detail via next/dynamic).
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ActivityItem } from "@/lib/app/activity-shape";
import { categoryStyle } from "@/lib/app/categories";
import { fmtTime } from "@/lib/app/format";
import { WILLIAMSBURG_BOUNDS } from "@/lib/seed/places";
import { dayLabel } from "@/lib/app/activity-shape";
import { mapCenter } from "@/lib/app/map-center";
import { milesToMeters } from "@/lib/app/geo";

type Pin = Pick<ActivityItem, "id" | "title" | "category" | "startsAt" | "venue" | "lat" | "lng" | "myStatus">;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export interface Home {
  lat: number;
  lng: number;
  address: string;
}

export default function ActivityMap({
  items,
  single = false,
  height = 460,
  home = null,
  radiusMi = null,
  visible = true,
}: {
  items: Pin[];
  single?: boolean;
  height?: number;
  home?: Home | null;
  radiusMi?: number | null;
  visible?: boolean; // the map stays mounted while hidden (List view); refit when shown again
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const homeMarker = useRef<L.Marker | null>(null);
  const radiusMode = !single && !!home && radiusMi !== null;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  useEffect(() => {
    if (!el.current || map.current) return;
    const b = WILLIAMSBURG_BOUNDS;
    map.current = L.map(el.current, {
      zoomControl: !single,
      attributionControl: true,
      scrollWheelZoom: !single,
      dragging: !single || !L.Browser.mobile,
      // The small detail-page map never animates, so navigating away mid-zoom can't break teardown.
      zoomAnimation: !single,
      fadeAnimation: !single,
      markerZoomAnimation: !single,
      // No keyboard handler: it focuses the map on mousedown, which makes the page scroll the map
      // into view mid-tap — the tap then lands elsewhere and pin popups never open.
      keyboard: false,
      zoomSnap: 0.25, // smooth zoom steps as the radius slider moves
      zoomDelta: 0.5,
    }).fitBounds([
      [b.south + 0.004, b.west + 0.003],
      [b.north - 0.002, b.east - 0.002],
    ]);
    // OpenStreetMap's standard tiles: free, no API key (attribution required). Softened via CSS.
    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    (el.current as unknown as { _rxMap?: L.Map })._rxMap = map.current; // handle for e2e tests
    return () => {
      // Stop any pan/zoom animation (e.g. a popup auto-panning) before tearing down, or Leaflet
      // throws "_leaflet_pos of undefined" when the List tab unmounts the map mid-animation.
      const m = map.current;
      if (m) {
        m.closePopup();
        m.stop();
        m.off();
        m.remove();
      }
      map.current = null;
      layer.current = null;
      circle.current = null;
      homeMarker.current = null;
    };
  }, [single]);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    // Spread pins that share a venue slightly so all of them can be tapped.
    const seen = new Map<string, number>();
    for (const a of items) {
      const key = `${a.lat},${a.lng}`;
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      const lat = a.lat + (n ? 0.00022 * Math.sin(n * 2.1) : 0);
      const lng = a.lng + (n ? 0.0003 * Math.cos(n * 2.1) : 0);
      const s = categoryStyle(a.category);
      const mine = a.myStatus === "host" || a.myStatus === "going" || a.myStatus === "requested";
      const icon = L.divIcon({
        className: "map-pin-wrap",
        html: `<span class="map-pin${mine ? " mine" : ""}" style="--h:${s.hue}"><span>${s.emoji}</span></span>`,
        iconSize: [38, 44],
        iconAnchor: [19, 42],
        popupAnchor: [0, -38],
      });
      const marker = L.marker([lat, lng], { icon, title: a.title, alt: a.title }).addTo(g);
      if (!single) {
        marker.bindPopup(
          `<a class="map-pop" href="/activity/${a.id}"><span class="map-pop-cat">${esc(a.category)}</span><strong>${esc(a.title)}</strong><span>${esc(dayLabel(a.startsAt))} · ${esc(fmtTime(a.startsAt))}</span><span>${esc(a.venue)}</span><em>View activity →</em></a>`,
          { closeButton: false, minWidth: 190 }
        );
      }
    }
    if (single && items[0]) m.setView([items[0].lat, items[0].lng], 16, { animate: false });
    else if (radiusMode) {
      /* framing is handled by the radius effect below */
    } else if (items.length) {
      // Street-level view centred on the middle of the activities (median, so one far-off pin
      // doesn't drag the map out to a zoom where all pins overlap). Pan/zoom to see the rest.
      const c = mapCenter(items);
      m.setView([c.lat, c.lng], items.length === 1 ? 16 : 15, { animate: false });
    }
  }, [items, single, radiusMode]);

  // Home marker + radius circle; the map zooms to fit the circle whenever the radius changes.
  useEffect(() => {
    const m = map.current;
    if (!m || !radiusMode || !home || radiusMi === null) return;
    const meters = milesToMeters(radiusMi);
    if (!circle.current) {
      circle.current = L.circle([home.lat, home.lng], {
        radius: meters,
        color: "#4f6f60",
        weight: 1.5,
        dashArray: "5 6",
        fillColor: "#7c9a89",
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(m);
      homeMarker.current = L.marker([home.lat, home.lng], {
        icon: L.divIcon({ className: "map-pin-wrap", html: '<span class="home-pin" aria-label="Home">🏠</span>', iconSize: [34, 34], iconAnchor: [17, 17] }),
        title: home.address,
        zIndexOffset: 1000,
        keyboard: false,
      })
        .bindTooltip(`Home · ${esc(home.address)}`, { direction: "top", offset: [0, -14] })
        .addTo(m);
      m.fitBounds(circle.current.getBounds(), { padding: [10, 10], animate: false });
    } else {
      circle.current.setRadius(meters);
      // While hidden (List view) just resize the circle; it's re-framed when the map is shown.
      if (visibleRef.current) m.fitBounds(circle.current.getBounds(), { padding: [10, 10], animate: true, duration: 0.35 });
    }
  }, [radiusMode, home, radiusMi]);

  // Coming back from List view: Leaflet measured a hidden (0×0) box, so re-measure and re-frame.
  useEffect(() => {
    const m = map.current;
    if (!m || !visible) return;
    m.invalidateSize({ animate: false });
    if (circle.current) m.fitBounds(circle.current.getBounds(), { padding: [10, 10], animate: false });
  }, [visible]);

  return <div ref={el} className={`activity-map ${single ? "single" : ""}`} style={{ height, display: visible ? undefined : "none" }} data-testid="activity-map" />;
}
