import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", () => {
    const h = hashPassword("correct horse");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("correct horse", h)).toBe(true);
    expect(verifyPassword("wrong horse", h)).toBe(false);
  });
  it("uses a random salt by default", () => {
    expect(hashPassword("same-password")).not.toBe(hashPassword("same-password"));
  });
  it("is deterministic with a fixed salt (used for the seeded demo account)", () => {
    const salt = Buffer.from("fixed-salt");
    expect(hashPassword("radius-demo", salt)).toBe(hashPassword("radius-demo", salt));
  });
  it("rejects malformed or missing hashes and short passwords", () => {
    expect(verifyPassword("x", null)).toBe(false);
    expect(verifyPassword("x", "not-a-hash")).toBe(false);
    expect(verifyPassword("x", "scrypt$1$2$3$bad")).toBe(false);
    expect(() => hashPassword("123")).toThrow();
  });
});
