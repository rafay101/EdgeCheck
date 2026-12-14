import { createHash } from "node:crypto";
import { currentUser, checkPassword, userKey, handleKey, endSession } from "@/lib/auth";
import { allStrategies, saveStrategy, sKey } from "@/lib/community";
import { remove, keys } from "@/lib/store";

/** Deletes the account and everything tied to it. Needs the password again. */
export async function POST(req: Request) {
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!checkPassword(u, String(b.password ?? ""))) return Response.json({ error: "That password is wrong." }, { status: 403 });
  const all = await allStrategies(true);
  for (const s of all) {
    if (s.uid === u.id) await remove(sKey(s.id));
    else if (s.followers.includes(u.id)) { s.followers = s.followers.filter((x) => x !== u.id); await saveStrategy(s); }
  }
  for (const k of await keys("reports/")) if (k.endsWith(`-${u.id}.json`)) await remove(k);
  if (u.email) await remove(`signups/${createHash("sha256").update(u.email).digest("hex").slice(0, 24)}.json`);
  await remove(`broker/${u.id}.json`);
  await remove(handleKey(u.handle));
  await remove(userKey(u.id));
  await endSession();
  return Response.json({ ok: true });
}
