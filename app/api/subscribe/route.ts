import { put } from "@vercel/blob";
import { createHash } from "node:crypto";

export async function POST(req: Request) {
  let body: { email?: string; website?: string; page?: string };
  try { body = await req.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  const email = String(body.email ?? "").trim().toLowerCase();
  if (body.website) return Response.json({ ok: true }); // honeypot: bots fill the hidden field
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(email)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  const id = createHash("sha256").update(email).digest("hex").slice(0, 24);
  await put(`signups/${id}.json`, JSON.stringify({ email, page: String(body.page ?? "").slice(0, 120), at: new Date().toISOString() }), {
    access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false,
  });
  return Response.json({ ok: true });
}
