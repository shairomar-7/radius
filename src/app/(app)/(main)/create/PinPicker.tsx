"use client";

// Tap the map to drop a pin for a custom meeting place.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TILE_URL } from "@/components/app/ActivityMap";

export default function PinPicker({ center, value, onPick }: { center: { lat: number; lng: number }; value: { lat: number; lng: number } | null; onPick: (p: { lat: number; lng: number }) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { keyboard: false, zoomSnap: 0.5, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([center.lat, center.lng], 15);
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => pickRef.current({ lat: Math.round(e.latlng.lat * 1e6) / 1e6, lng: Math.round(e.latlng.lng * 1e6) / 1e6 }));
    map.current = m;
    (el.current as unknown as { _rxMap?: L.Map })._rxMap = m; // handle for e2e tests
    return () => {
      m.off();
      m.remove();
      map.current = null;
      pin.current = null;
    };
  }, [center.lat, center.lng]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      pin.current?.remove();
      pin.current = null;
      return;
    }
    const icon = L.divIcon({ className: "map-pin-wrap", html: '<span class="map-pin mine" style="--h:150"><span>📍</span></span>', iconSize: [38, 44], iconAnchor: [19, 42] });
    if (!pin.current) pin.current = L.marker([value.lat, value.lng], { icon, keyboard: false }).addTo(m);
    else pin.current.setLatLng([value.lat, value.lng]);
  }, [value]);

  return <div ref={el} className="activity-map pin-picker" style={{ height: 220 }} data-testid="pin-picker" />;
}
