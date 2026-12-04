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

type Pin = Pick<ActivityItem, "id" | "title" | "category" | "startsAt" | "venue" | "lat" | "lng" | "myStatus">;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export default function ActivityMap({ items, single = false, height = 460 }: { items: Pin[]; single?: boolean; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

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
    }).fitBounds([
      [b.south + 0.004, b.west + 0.003],
      [b.north - 0.002, b.east - 0.002],
    ]);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
      subdomains: "abcd",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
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
    else if (items.length) {
      // Street-level view centred on the middle of the activities (median, so one far-off pin
      // doesn't drag the map out to a zoom where all pins overlap). Pan/zoom to see the rest.
      const c = mapCenter(items);
      m.setView([c.lat, c.lng], items.length === 1 ? 16 : 15, { animate: false });
    }
  }, [items, single]);

  return <div ref={el} className={`activity-map ${single ? "single" : ""}`} style={{ height }} data-testid="activity-map" />;
}
