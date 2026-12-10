// Passwords/PINs (scrypt), login tokens (HS256 JWT), random codes. Node built-ins only.
import { createHmac, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashSecret(value) {
  const salt = randomBytes(16);
  const key = await scrypt(String(value), salt, 32, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifySecret(stored, value) {
  const [kind, saltB64, keyB64] = String(stored).split("$");
  if (kind !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(String(value), Buffer.from(saltB64, "base64"), expected.length, SCRYPT);
  return timingSafeEqual(key, expected);
}

// Class codes avoid look-alike characters (0/O, 1/I/L) so kids can type them.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const SLUG_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const pick = (alphabet, n) => Array.from({ length: n }, () => alphabet[randomInt(alphabet.length)]).join("");

export const newPin = () => String(randomInt(10000)).padStart(4, "0");
export const newClassCode = () => pick(CODE_ALPHABET, 6);
export const newSlug = () => pick(SLUG_ALPHABET, 10);
export const newSecret = () => randomBytes(48).toString("base64url");

const b64url = (buf) => Buffer.from(buf).toString("base64url");

export function makeToken(secret, role, id, hours) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(JSON.stringify({ sub: `${role}:${id}`, iat: now, exp: now + hours * 3600 }));
  const sig = createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

export function readToken(secret, token) {
  const parts = String(token).split(".");
  if (parts.length !== 3) return null;
  const expected = createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest();
  const given = Buffer.from(parts[2], "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    const [role, id] = String(payload.sub).split(":");
    if ((role === "student" || role === "teacher" || role === "learner") && /^\d+$/.test(id)) return { role, id: Number(id) };
  } catch {
    /* bad token */
  }
  return null;
}

/** In-memory rate limiter (Hostinger web apps run one Node process). */
export class RateLimiter {
  constructor() {
    this.hits = new Map();
  }
  allow(key, limit, windowSeconds) {
    const now = Date.now();
    const entry = this.hits.get(key);
    if (!entry || now - entry.start >= windowSeconds * 1000) {
      this.hits.set(key, { start: now, count: 1 });
      if (this.hits.size > 50_000) this.prune(now);
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  }
  clear(key) {
    this.hits.delete(key);
  }
  prune(now) {
    for (const [k, v] of this.hits) if (now - v.start > 3600_000) this.hits.delete(k);
  }
}
