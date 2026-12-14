/** Paper brokerage: one account per user, in US dollars, priced from live (delayed) quotes.
 * Every instrument is traded like a contract for difference: buying or selling short opens a position at the fill price,
 * profit and loss is (price - entry) x quantity in the quote currency, converted to dollars. Cash moves only when you
 * realise profit or loss, so long and short positions, shares and currencies all work the same way. */
import { randomBytes } from "node:crypto";
import { readJSON, writeJSON } from "@/lib/store";
import { SYMS, assetInfo } from "@/lib/markets";

export type Quote = { sym: string; px: number; prev: number; time: number; ccy: string; state: string; high?: number; low?: number };
export type Order = { id: string; sym: string; side: "buy" | "sell"; type: "market" | "limit" | "stop"; qty: number; price?: number; status: "open" | "filled" | "cancelled" | "rejected"; created: string; filledAt?: string; fillPx?: number; note?: string; realised?: number };
export type Position = { qty: number; entry: number; opened: string };
export type Account = { uid: string; created: string; start: number; cash: number; positions: Record<string, Position>; orders: Order[]; equity: [string, number][]; resets: number };

export const START_CASH = 100_000;
export const LEVERAGE: Record<string, number> = { forex: 30, crypto: 2, default: 5 };
export const leverageFor = (sym: string) => (assetInfo(sym)?.market === "forex" ? LEVERAGE.forex : assetInfo(sym)?.market === "crypto" ? LEVERAGE.crypto : LEVERAGE.default);

const key = (uid: string) => `broker/${uid}.json`;
export async function getAccount(uid: string): Promise<Account> {
  const a = await readJSON<Account>(key(uid));
  return a ?? { uid, created: new Date().toISOString(), start: START_CASH, cash: START_CASH, positions: {}, orders: [], equity: [], resets: 0 };
}
export const saveAccount = (a: Account) => writeJSON(key(a.uid), { ...a, orders: a.orders.slice(-500), equity: a.equity.slice(-1500) });

// ---- quotes ----------------------------------------------------------------
export async function quote(sym: string): Promise<Quote | null> {
  try {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`, { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: 15 } });
    if (!r.ok) return null;
    const m = (await r.json()).chart.result[0].meta;
    return { sym, px: m.regularMarketPrice, prev: m.chartPreviousClose ?? m.previousClose, time: m.regularMarketTime * 1000, ccy: m.currency, state: m.marketState ?? (m.currentTradingPeriod?.regular && Date.now() / 1000 >= m.currentTradingPeriod.regular.start && Date.now() / 1000 < m.currentTradingPeriod.regular.end ? "REGULAR" : "CLOSED"), high: m.regularMarketDayHigh, low: m.regularMarketDayLow };
  } catch { return null; }
}
export async function quotes(syms: string[]) {
  const out: Record<string, Quote> = {};
  await Promise.all(Array.from(new Set(syms)).filter((s) => SYMS.includes(s) || s === "SHY").map(async (s) => { const q = await quote(s); if (q) out[s] = q; }));
  return out;
}

/** Dollars per one unit of the instrument's quote currency. */
export function toUSD(sym: string, Q: Record<string, Quote>): number {
  if (sym === "ISF.L") return (Q["GBPUSD=X"]?.px ?? 1.27) / 100; // priced in pence
  if (sym === "EURGBP=X") return Q["GBPUSD=X"]?.px ?? 1.27;
  if (/^USD...=X$/.test(sym)) return 1 / (Q[sym]?.px ?? 1);
  return 1;
}
export const fxNeeds = (syms: string[]) => (syms.some((s) => s === "ISF.L" || s === "EURGBP=X") ? ["GBPUSD=X"] : []);

export function valuation(a: Account, Q: Record<string, Quote>) {
  let upnl = 0, notional = 0, margin = 0, day = 0;
  const rows = Object.entries(a.positions).map(([sym, p]) => {
    const q = Q[sym]; const px = q?.px ?? p.entry; const k = toUSD(sym, Q);
    const pnl = (px - p.entry) * p.qty * k; const value = Math.abs(p.qty * px * k);
    const today = q ? new Date(q.time).toISOString().slice(0, 10) : "";
    const dayPnl = q ? (px - (p.opened.slice(0, 10) < today ? q.prev : p.entry)) * p.qty * k : 0;
    upnl += pnl; notional += value; margin += value / leverageFor(sym); day += dayPnl;
    return { sym, qty: p.qty, entry: p.entry, px, pnl, pnlPct: (px / p.entry - 1) * Math.sign(p.qty), value, opened: p.opened, change: q ? px / q.prev - 1 : 0 };
  });
  const equity = a.cash + upnl;
  return { equity, cash: a.cash, upnl, notional, margin, free: equity - margin, buyingPower: Math.max(0, equity - margin), dayPnl: day, total: equity - a.start, rows };
}

/** Applies a fill to the account. Returns realised P&L in dollars. */
export function applyFill(a: Account, sym: string, side: "buy" | "sell", qty: number, px: number, Q: Record<string, Quote>, when: string) {
  const d = side === "buy" ? qty : -qty; const k = toUSD(sym, Q);
  const p = a.positions[sym]; let realised = 0;
  if (!p) { a.positions[sym] = { qty: d, entry: px, opened: when }; return 0; }
  if (Math.sign(p.qty) === Math.sign(d)) { const n = p.qty + d; p.entry = (p.entry * p.qty + px * d) / n; p.qty = n; return 0; }
  const closing = Math.min(Math.abs(d), Math.abs(p.qty));
  realised = (px - p.entry) * closing * Math.sign(p.qty) * k;
  a.cash += realised;
  const rest = p.qty + d;
  if (Math.abs(rest) < 1e-9) delete a.positions[sym];
  else if (Math.sign(rest) === Math.sign(p.qty)) p.qty = rest;
  else a.positions[sym] = { qty: rest, entry: px, opened: when };
  return realised;
}

export const newOrderId = () => randomBytes(5).toString("hex");

/** Fills any open limit or stop orders whose price has been reached. */
export function sweep(a: Account, Q: Record<string, Quote>) {
  let changed = false;
  for (const o of a.orders) {
    if (o.status !== "open" || !o.price) continue;
    const q = Q[o.sym]; if (!q) continue;
    const hit = o.type === "limit" ? (o.side === "buy" ? q.px <= o.price : q.px >= o.price) : (o.side === "buy" ? q.px >= o.price : q.px <= o.price);
    if (!hit) continue;
    const fill = o.type === "limit" ? (o.side === "buy" ? Math.min(o.price, q.px) : Math.max(o.price, q.px)) : q.px;
    const when = new Date(q.time).toISOString();
    o.realised = applyFill(a, o.sym, o.side, o.qty, fill, Q, when); o.status = "filled"; o.fillPx = fill; o.filledAt = when; changed = true;
  }
  return changed;
}

export function snapshot(a: Account, equity: number) {
  const d = new Date().toISOString().slice(0, 10);
  const last = a.equity[a.equity.length - 1];
  if (last && last[0] === d) last[1] = +equity.toFixed(2); else a.equity.push([d, +equity.toFixed(2)]);
}
