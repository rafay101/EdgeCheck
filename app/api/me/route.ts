import { currentUser, saveUser, pub } from "@/lib/auth";
import { moderate, cleanText } from "@/lib/community";

export async function GET() {
  const u = await currentUser();
  return Response.json({ user: u ? { ...pub(u), email: u.email ?? "", follows: u.follows } : null }, { headers: { "cache-control": "no-store" } });
}
export async function PATCH(req: Request) {
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const name = cleanText(b.name ?? u.name, 40) || u.handle, bio = cleanText(b.bio ?? u.bio, 280);
  const email = String(b.email ?? u.email ?? "").trim().toLowerCase();
  const bad = moderate(name + " " + bio); if (bad) return Response.json({ error: bad }, { status: 400 });
  if (email && !/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(email)) return Response.json({ error: "That email address doesn't look right." }, { status: 400 });
  Object.assign(u, { name, bio, email: email || undefined });
  await saveUser(u);
  return Response.json({ ok: true });
}
