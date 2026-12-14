import { currentUser } from "@/lib/auth";
import { SYMS } from "@/lib/markets";
import { getAccount, saveAccount, quotes, fxNeeds, toUSD, valuation, applyFill, newOrderId, leverageFor, snapshot, type Order } from "@/lib/broker";

export async function POST(req: Request) {
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in to trade." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const sym = String(b.sym ?? ""); if (!SYMS.includes(sym)) return Response.json({ error: "Unknown market." }, { status: 400 });
  const side = b.side === "sell" ? "sell" : "buy";
  const type = b.type === "limit" || b.type === "stop" ? b.type : "market";
  const price = type === "market" ? undefined : Number(b.price);
  if (type !== "market" && !(price! > 0)) return Response.json({ error: "Enter a price for the order." }, { status: 400 });
  const a = await getAccount(u.id);
  const Q = await quotes([sym, ...fxNeeds([sym, ...Object.keys(a.positions)]), ...Object.keys(a.positions)]);
  const q = Q[sym]; if (!q) return Response.json({ error: "No price for this market right now. Try again in a minute." }, { status: 503 });
  const k = toUSD(sym, Q);
  let qty = Number(b.qty);
  if (!(qty > 0) && Number(b.amount) > 0) qty = Number(b.amount) / ((price ?? q.px) * k);
  qty = +qty.toFixed(sym.endsWith("=X") ? 0 : sym === "BTC-USD" ? 6 : 4);
  if (!(qty > 0)) return Response.json({ error: "Enter a quantity or an amount." }, { status: 400 });
  // margin check on the position this order would leave
  const v = valuation(a, Q);
  const cur = a.positions[sym]?.qty ?? 0, next = cur + (side === "buy" ? qty : -qty);
  const extra = (Math.abs(next) - Math.abs(cur)) * (price ?? q.px) * k / leverageFor(sym);
  if (extra > 0 && extra > v.free) return Response.json({ error: `Not enough buying power. This needs $${extra.toFixed(0)} of margin and you have $${Math.max(0, v.free).toFixed(0)} free.` }, { status: 400 });
  const now = new Date().toISOString();
  const o: Order = { id: newOrderId(), sym, side, type, qty, price, status: "open", created: now };
  if (type === "market") { o.realised = applyFill(a, sym, side, qty, q.px, Q, now); o.status = "filled"; o.fillPx = q.px; o.filledAt = now; if (q.state && q.state !== "REGULAR" && !sym.endsWith("=X") && sym !== "BTC-USD") o.note = "Market closed: filled at the last price"; }
  a.orders.push(o);
  snapshot(a, valuation(a, Q).equity);
  await saveAccount(a);
  return Response.json({ ok: true, order: o });
}
