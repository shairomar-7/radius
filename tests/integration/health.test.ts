import { describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { GET } from "@/app/api/health/route";

describe.skipIf(!hasDb)("setup health check", () => {
  it("reports all tables, the demo account and the profile function as ok", async () => {
    const res = await GET();
    const body = await res.json();
    expect(res.status, JSON.stringify(body)).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.demo_account).toBe("ok");
    expect(body.join_functions).toBe("ok");
    expect(String(body.users)).toMatch(/^ok/);
    expect(JSON.stringify(body)).not.toMatch(/scrypt|password_hash/); // never leaks secrets
  });
});
