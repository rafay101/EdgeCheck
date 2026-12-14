import { createHash } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { allStrategies } from "@/lib/community";
import { getAccount } from "@/lib/broker";
import { readJSON } from "@/lib/store";

/** Everything we hold about the logged-in user, as one JSON download. */
export async function GET() {
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in." }, { status: 401 });
  const { salt: _s, hash: _h, ...profile } = u;
  const strategies = (await allStrategies(true, u.id)).filter((s) => s.uid === u.id);
  const paperAccount = await getAccount(u.id);
  const signup = u.email ? await readJSON(`signups/${createHash("sha256").update(u.email).digest("hex").slice(0, 24)}.json`) : null;
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), note: "Your password is stored only as a one-way hash, so it is not included.", profile, strategies, paperAccount, emailSignup: signup }, null, 2);
  return new Response(body, { headers: { "content-type": "application/json", "content-disposition": `attachment; filename="edgecheck-${u.handle}.json"`, "cache-control": "no-store" } });
}
