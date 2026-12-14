import { randomBytes } from "node:crypto";
import { HANDLE_RE, RESERVED, hashPassword, saveUser, startSession, handleKey, type User } from "@/lib/auth";
import { readJSON, writeJSON } from "@/lib/store";
import { moderate, cleanText } from "@/lib/community";

export async function POST(req: Request) {
  let b: Record<string, string> & { acceptTerms?: unknown };
  try { b = await req.json(); } catch { return Response.json({ error: "Bad request." }, { status: 400 }); }
  if (b.website) return Response.json({ ok: true });
  const handle = String(b.handle ?? "").trim().toLowerCase();
  const name = cleanText(b.name || handle, 40);
  const email = String(b.email ?? "").trim().toLowerCase();
  const pw = String(b.password ?? "");
  if (!HANDLE_RE.test(handle)) return Response.json({ error: "Usernames are 3 to 20 letters, numbers or underscores." }, { status: 400 });
  if (RESERVED.has(handle)) return Response.json({ error: "That username is reserved." }, { status: 400 });
  const bad = moderate(handle + " " + name); if (bad) return Response.json({ error: bad }, { status: 400 });
  if (b.acceptTerms !== true) return Response.json({ error: "Please tick the box to accept the terms and privacy policy." }, { status: 400 });
  if (pw.length < 8) return Response.json({ error: "Use a password of at least 8 characters." }, { status: 400 });
  if (email && !/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(email)) return Response.json({ error: "That email address doesn't look right." }, { status: 400 });
  if (await readJSON(handleKey(handle))) return Response.json({ error: "That username is taken." }, { status: 409 });
  const id = randomBytes(8).toString("hex");
  const u: User = { id, handle, name, bio: "", email: email || undefined, created: new Date().toISOString(), ...hashPassword(pw), follows: [], acceptedTermsAt: new Date().toISOString() };
  await saveUser(u);
  await writeJSON(handleKey(handle), { id });
  await startSession(id);
  return Response.json({ ok: true, handle });
}
