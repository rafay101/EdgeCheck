/** Accounts: handle + password (scrypt), signed session cookie. No third-party auth needed. */
import { scryptSync, randomBytes, timingSafeEqual, createHmac, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { readJSON, writeJSON } from "@/lib/store";

export type User = {
  id: string; handle: string; name: string; bio: string; email?: string; created: string;
  salt: string; hash: string; follows: string[]; banned?: boolean; postsToday?: { d: string; n: number }; acceptedTermsAt?: string;
};
export type PublicUser = Pick<User, "id" | "handle" | "name" | "bio" | "created">;
export const pub = (u: User): PublicUser => ({ id: u.id, handle: u.handle, name: u.name, bio: u.bio, created: u.created });

const secret = () => process.env.SESSION_SECRET || createHash("sha256").update("ec-" + (process.env.BLOB_READ_WRITE_TOKEN ?? "dev")).digest("hex");
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function hashPassword(pw: string) { const salt = randomBytes(16).toString("hex"); return { salt, hash: scryptSync(pw, salt, 32).toString("hex") }; }
export function checkPassword(u: User, pw: string) { const h = scryptSync(pw, u.salt, 32); return timingSafeEqual(h, Buffer.from(u.hash, "hex")); }

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
export const RESERVED = new Set(["admin", "edgecheck", "support", "moderator", "mod", "staff", "official", "system", "api", "root"]);

export const userKey = (id: string) => `users/${id}.json`;
export const handleKey = (h: string) => `handles/${h}.json`;
export async function getUser(id: string) { return readJSON<User>(userKey(id)); }
export async function userByHandle(h: string) { const r = await readJSON<{ id: string }>(handleKey(h.toLowerCase())); return r ? getUser(r.id) : null; }
export async function saveUser(u: User) { await writeJSON(userKey(u.id), u); }

const COOKIE = "ec_s";
export async function startSession(uid: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 60;
  const v = `${uid}.${exp}`;
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
}
export async function endSession() { (await cookies()).delete(COOKIE); }
export async function currentUser(): Promise<User | null> {
  const c = (await cookies()).get(COOKIE)?.value; if (!c) return null;
  const [uid, exp, sig] = c.split("."); if (!uid || !exp || !sig) return null;
  const v = `${uid}.${exp}`; const want = sign(v);
  if (want.length !== sig.length || !timingSafeEqual(Buffer.from(want), Buffer.from(sig)) || Number(exp) < Date.now()) return null;
  const u = await getUser(uid);
  return u && !u.banned ? u : null;
}

/** Admin: a separate cookie unlocked with ADMIN_KEY (set in Vercel). */
export async function isAdmin() {
  const k = process.env.ADMIN_KEY; if (!k) return false;
  const c = (await cookies()).get("ec_admin")?.value;
  return !!c && c === sign("admin:" + k);
}
export async function grantAdmin(key: string) {
  const k = process.env.ADMIN_KEY; if (!k || key !== k) return false;
  (await cookies()).set("ec_admin", sign("admin:" + k), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return true;
}
