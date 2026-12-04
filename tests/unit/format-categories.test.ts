import { describe, expect, it } from "vitest";
import { fmtDay, fmtRating, fmtShort, fmtTime, plural } from "@/lib/app/format";
import { CATEGORIES, CATEGORY_STYLE, categoryStyle } from "@/lib/app/categories";
import { NAV_ITEMS } from "@/components/app/BottomNav";

describe("formatting (always New York time)", () => {
  const iso = "2026-12-06T00:30:00Z"; // Dec 5, 7:30 PM in New York
  it("formats day, short date and time in New York regardless of server zone", () => {
    expect(fmtDay(iso)).toBe("Saturday, Dec 5");
    expect(fmtShort(iso)).toBe("Dec 5");
    expect(fmtTime(iso)).toBe("7:30 PM");
  });
  it("formats ratings and plurals", () => {
    expect(fmtRating(4.94)).toBe("4.9");
    expect(fmtRating("4.90")).toBe("4.9");
    expect(fmtRating(null)).toBe("—");
    expect(plural(1, "review")).toBe("1 review");
    expect(plural(34, "review")).toBe("34 reviews");
  });
});

describe("categories", () => {
  it("has a style for every category and a fallback", () => {
    for (const c of CATEGORIES) expect(CATEGORY_STYLE[c]).toBeDefined();
    expect(categoryStyle("Unknown").emoji).toBeTruthy();
  });
});

describe("bottom nav", () => {
  it("highlights exactly one tab per screen", () => {
    for (const [path, label] of [["/", "Discover"], ["/activity/abc", "Discover"], ["/activities", "My Activities"], ["/create", "Host"], ["/profile", "Profile"]]) {
      const active = NAV_ITEMS.filter((n) => n.match(path)).map((n) => n.label);
      expect(active, path).toEqual([label]);
    }
  });
});
