import { describe, expect, it } from "vitest";
import { clampRadius, distanceMiles, fmtMiles, milesToMeters, RADIUS_DEFAULT } from "@/lib/app/geo";
import { mapCenter } from "@/lib/app/map-center";

describe("geo", () => {
  it("measures distances in miles", () => {
    // The Berkley → Domino Park is about 0.8 mi; Williamsburg → Central Park Great Lawn about 4.3 mi
    expect(distanceMiles({ lat: 40.7201, lng: -73.9546 }, { lat: 40.7143, lng: -73.9677 })).toBeCloseTo(0.79, 1);
    expect(distanceMiles({ lat: 40.7201, lng: -73.9546 }, { lat: 40.7812, lng: -73.9665 })).toBeCloseTo(4.27, 1);
    expect(distanceMiles({ lat: 1, lng: 1 }, { lat: 1, lng: 1 })).toBe(0);
  });
  it("keeps the radius within 1–10 mi in half-mile steps", () => {
    expect(clampRadius(0)).toBe(1);
    expect(clampRadius(42)).toBe(10);
    expect(clampRadius(2.3)).toBe(2.5);
    expect(clampRadius("3")).toBe(3);
    expect(clampRadius("nope")).toBe(RADIUS_DEFAULT);
    expect(clampRadius(undefined)).toBe(2);
  });
  it("formats miles and converts to meters", () => {
    expect(fmtMiles(0.04)).toBe("< 0.1 mi");
    expect(fmtMiles(0.79)).toBe("0.8 mi");
    expect(fmtMiles(12.4)).toBe("12 mi");
    expect(fmtMiles(null)).toBe("");
    expect(milesToMeters(1)).toBeCloseTo(1609.344);
  });
  it("centres on the median point", () => {
    expect(mapCenter([{ lat: 1, lng: 1 }, { lat: 2, lng: 2 }, { lat: 3, lng: 3 }, { lat: 100, lng: 100 }])).toEqual({ lat: 2.5, lng: 2.5 });
  });
});
