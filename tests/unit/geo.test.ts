import { describe, expect, it } from "vitest";
import { clampRadius, distanceMiles, fmtMiles, fmtRadius, milesToMeters, milesToSlider, RADIUS_DEFAULT, SLIDER_STEPS, sliderToMiles } from "@/lib/app/geo";
import { mapCenter } from "@/lib/app/map-center";

describe("geo", () => {
  it("measures distances in miles", () => {
    // The Berkley → Domino Park is about 0.8 mi; Williamsburg → Central Park Great Lawn about 4.3 mi
    expect(distanceMiles({ lat: 40.7201, lng: -73.9546 }, { lat: 40.7143, lng: -73.9677 })).toBeCloseTo(0.79, 1);
    expect(distanceMiles({ lat: 40.7201, lng: -73.9546 }, { lat: 40.7812, lng: -73.9665 })).toBeCloseTo(4.27, 1);
    expect(distanceMiles({ lat: 1, lng: 1 }, { lat: 1, lng: 1 })).toBe(0);
  });
  it("keeps the radius within 0.1–10 mi: 0.1 mi steps under a mile, 0.5 mi steps above", () => {
    expect(clampRadius(0)).toBe(0.1);
    expect(clampRadius(0.04)).toBe(0.1);
    expect(clampRadius(0.33)).toBe(0.3);
    expect(clampRadius(0.96)).toBe(1);
    expect(clampRadius(42)).toBe(10);
    expect(clampRadius(2.3)).toBe(2.5);
    expect(clampRadius("3")).toBe(3);
    expect(clampRadius("nope")).toBe(RADIUS_DEFAULT);
    expect(clampRadius(undefined)).toBe(2);
  });
  it("maps the logarithmic slider: ends are 0.1 and 10 mi, 1 mi sits in the middle", () => {
    expect(sliderToMiles(0)).toBe(0.1);
    expect(sliderToMiles(SLIDER_STEPS)).toBe(10);
    expect(sliderToMiles(SLIDER_STEPS / 2)).toBe(1);
    expect(sliderToMiles(-50)).toBe(0.1);
    expect(sliderToMiles(5000)).toBe(10);
    expect(milesToSlider(0.1)).toBe(0);
    expect(milesToSlider(10)).toBe(SLIDER_STEPS);
    expect(milesToSlider(1)).toBe(SLIDER_STEPS / 2);
  });
  it("round-trips every reachable radius through the slider", () => {
    const reachable = new Set<number>();
    for (let p = 0; p <= SLIDER_STEPS; p++) reachable.add(sliderToMiles(p));
    for (const m of reachable) expect(sliderToMiles(milesToSlider(m))).toBe(m);
    // every 0.1 step below a mile and every 0.5 step above is reachable, including the 2 mi default
    for (const m of [0.1, 0.2, 0.3, 0.5, 0.9, 1, 1.5, 2, 3.5, 7, 10]) expect(reachable.has(m), String(m)).toBe(true);
  });
  it("formats the radius label", () => {
    expect(fmtRadius(0.3)).toBe("0.3 mi");
    expect(fmtRadius(2)).toBe("2 mi");
    expect(fmtRadius(2.5)).toBe("2.5 mi");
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
