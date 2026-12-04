import { describe, expect, it, vi } from "vitest";
import { fmtApprox, fmtWalk, parseRoute, routeUrl, walkingRoute } from "@/lib/app/walking";

const HOME = { lat: 40.7201, lng: -73.9546 };
const DOG_RUN = { lat: 40.7197, lng: -73.9493 };
// Shape of a real OSRM /route response (trimmed).
const OK = { code: "Ok", routes: [{ distance: 998.4, duration: 718.9, weight: 718.9, legs: [] }], waypoints: [{}, {}] };

const resp = (body: unknown, ok = true) => ({ ok, json: async () => body }) as unknown as Response;

describe("walking distance", () => {
  it("builds an OSRM foot-route URL in lng,lat order", () => {
    const u = routeUrl(HOME, DOG_RUN);
    expect(u).toBe("https://routing.openstreetmap.de/routed-foot/route/v1/foot/-73.954600,40.720100;-73.949300,40.719700?overview=false&alternatives=false&steps=false");
  });

  it("parses a route and rejects errors/garbage", () => {
    expect(parseRoute(OK)).toEqual({ meters: 998.4, seconds: 718.9 });
    expect(parseRoute({ code: "NoRoute", routes: [] })).toBeNull();
    expect(parseRoute({ code: "Ok", routes: [] })).toBeNull();
    expect(parseRoute({ code: "Ok", routes: [{ distance: "far" }] })).toBeNull();
    expect(parseRoute(null)).toBeNull();
  });

  it("formats exact walking distance and time (feet for very short walks)", () => {
    expect(fmtWalk({ meters: 998.4, seconds: 718.9 })).toBe("0.62 mi walk · 12 min");
    expect(fmtWalk({ meters: 120, seconds: 95 })).toBe("390 ft walk · 2 min");
    expect(fmtWalk({ meters: 7000, seconds: 5100 })).toBe("4.35 mi walk · 1 hr 25 min");
    expect(fmtWalk({ meters: 3, seconds: 2 })).toBe("10 ft walk · 1 min");
  });

  it("labels the fallback as approximate straight-line, never as walking", () => {
    const s = fmtApprox(HOME, DOG_RUN);
    expect(s).toMatch(/^≈ 0\.3 mi away \(straight line\)$/);
    expect(s).not.toContain("walk");
  });

  it("fetches the route once, with a timeout, and returns metres + seconds", async () => {
    const f = vi.fn(async () => resp(OK));
    expect(await walkingRoute(HOME, DOG_RUN, f as unknown as typeof fetch)).toEqual({ meters: 998.4, seconds: 718.9 });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit & { next?: { revalidate: number } }];
    expect(url).toBe(routeUrl(HOME, DOG_RUN));
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(init.next?.revalidate).toBe(86400); // cached for a day
  });

  it("returns null (never throws) when the router errors, times out or sends junk", async () => {
    expect(await walkingRoute(HOME, DOG_RUN, (async () => resp({}, false)) as unknown as typeof fetch)).toBeNull();
    expect(await walkingRoute(HOME, DOG_RUN, (async () => { throw new Error("timeout"); }) as unknown as typeof fetch)).toBeNull();
    expect(await walkingRoute(HOME, DOG_RUN, (async () => ({ ok: true, json: async () => { throw new SyntaxError("bad"); } })) as unknown as typeof fetch)).toBeNull();
  });
});
