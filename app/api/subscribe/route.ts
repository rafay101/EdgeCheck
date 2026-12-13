import { createHash } from "node:crypto";
import { readJSON, writeJSON } from "@/lib/store";
import { MARKET_KEYS } from "@/lib/markets";

export type Sub = { email: string; markets: string[]; monthly: boolean; page: string; at: string; updated?: string };

export async function POST(req: Request) {
  let body: { email?: string; website?: string; page?: string; markets?: string[]; monthly?: boolean };
  try { body = await req.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  const email = String(body.email ?? "").trim().toLowerCase();
  if (body.website) return Response.json({ ok: true }); // honeypot: bots fill the hidden field
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(email)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  const id = createHash("sha256").update(email).digest("hex").slice(0, 24);
  const prev = await readJSON<Sub>(`signups/${id}.json`);
  const markets = (Array.isArray(body.markets) ? body.markets : []).filter((m) => MARKET_KEYS.includes(m as never));
  const sub: Sub = {
    email, markets: Array.from(new Set([...(prev?.markets ?? []), ...markets])), monthly: body.monthly !== false || !!prev?.monthly,
    page: prev?.page ?? String(body.page ?? "").slice(0, 120), at: prev?.at ?? new Date().toISOString(), updated: new Date().toISOString(),
  };
  await writeJSON(`signups/${id}.json`, sub);
  return Response.json({ ok: true });
}
