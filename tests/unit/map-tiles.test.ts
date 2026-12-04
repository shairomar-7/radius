import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";

describe("map tiles", () => {
  it("uses a keyless tile provider (OpenStreetMap), not one that needs an API key", () => {
    const src = readFileSync("src/components/app/ActivityMap.tsx", "utf8");
    expect(src).toContain('"https://tile.openstreetmap.org/{z}/{x}/{y}.png"');
    expect(src).not.toMatch(/cartocdn|api_key|apikey|access_token/i);
    expect(src).toContain("OpenStreetMap</a> contributors"); // required attribution
  });
});
