import { createHmac, timingSafeEqual } from "node:crypto";

/** Signed, expiring session token: base64url(payload).signature */
export type SessionPayload = { uid: string; role: "PILOT" | "HR"; exp: number };

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (16+ chars)");
  return s;
}

function sign(data: string, key = secret()): string {
  return createHmac("sha256", key).update(data).digest("base64url");
}

export function createToken(uid: string, role: SessionPayload["role"], ttlSeconds = 60 * 60 * 24 * 14, key?: string): string {
  const payload: SessionPayload = { uid, role, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, key)}`;
}

export function verifyToken(token: string | undefined | null, key?: string): SessionPayload | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data, key));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as SessionPayload;
    if (typeof payload.uid !== "string" || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}
