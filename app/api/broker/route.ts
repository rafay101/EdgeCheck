import { currentUser } from "@/lib/auth";
import { getAccount, saveAccount, quotes, fxNeeds, sweep, valuation, snapshot } from "@/lib/broker";

export const dynamic = "force-dynamic";
export async function GET() {
  const u = await currentUser(); if (!u) return Response.json({ error: "login" }, { status: 401 });
  const a = await getAccount(u.id);
  const syms = [...Object.keys(a.positions), ...a.orders.filter((o) => o.status === "open").map((o) => o.sym)];
  const Q = await quotes([...syms, ...fxNeeds(syms), "GBPUSD=X"]);
  const swept = sweep(a, Q);
  const v = valuation(a, Q);
  snapshot(a, v.equity);
  await saveAccount(a);
  return Response.json({ account: { created: a.created, start: a.start, resets: a.resets, orders: [...a.orders].reverse().slice(0, 200), equity: a.equity }, v, swept }, { headers: { "cache-control": "no-store" } });
}
