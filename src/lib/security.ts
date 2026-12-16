import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
export function hashPassword(password: string) { const salt = randomBytes(16).toString("hex"); return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`; }
export function verifyPassword(password: string, hash: string) { try { const [method, salt, expected] = hash.split(":"); if (method !== "scrypt") return false; const actual = scryptSync(password, salt, 64); const value = Buffer.from(expected, "hex"); return value.length === actual.length && timingSafeEqual(value, actual); } catch { return false; } }
export function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }
export function secret() { return randomBytes(32).toString("base64url"); }
export class AppError extends Error { constructor(public status: number, message: string) { super(message); } }
export function assert(condition: unknown, status: number, message: string): asserts condition { if (!condition) throw new AppError(status, message); }
export function guardOrigin(request: Request) {
  const origin = request.headers.get("origin");
  // Next's internal URL can use localhost while the browser uses 127.0.0.1.
  // The actual Host header is browser-controlled and cannot be changed by fetch.
  const expected = process.env.APP_URL || `${new URL(request.url).protocol}//${request.headers.get("host") || new URL(request.url).host}`;
  assert(origin && origin === new URL(expected).origin, 403, "درخواست از مبدأ نامعتبر است.");
}
