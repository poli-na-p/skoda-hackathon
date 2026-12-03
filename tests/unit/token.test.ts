import { describe, expect, it } from "vitest";
import { createToken, verifyToken } from "@/server/auth/token";

const KEY = "test-secret-at-least-16";

describe("session token", () => {
  it("round-trips uid and role", () => {
    const t = createToken("u1", "PILOT", 60, KEY);
    expect(verifyToken(t, KEY)).toMatchObject({ uid: "u1", role: "PILOT" });
  });
  it("rejects tampering (e.g. changing role to HR)", () => {
    const t = createToken("u1", "PILOT", 60, KEY);
    const [, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ uid: "u1", role: "HR", exp: 9e9 })).toString("base64url");
    expect(verifyToken(`${forged}.${sig}`, KEY)).toBeNull();
  });
  it("rejects expired tokens", () => {
    expect(verifyToken(createToken("u1", "HR", -1, KEY), KEY)).toBeNull();
  });
});
