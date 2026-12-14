/** Server-side rule backtester for the "test your own rule" tool. Same conventions as the site's Python engine:
 * signal at the close, position held from the next day, uninvested money earns SHY, cost per unit traded. */
import fs from "node:fs";
import path from "node:path";

import { SYMS } from "@/lib/markets";
export const ASSETS = SYMS;
export type Asset = string;
export type Cond =
  | { k: "rsi"; n: number; op: "<" | ">"; v: number }
  | { k: "price_ma"; n: number; ma: "sma" | "ema"; op: "<" | ">" }
  | { k: "ma_cross"; fast: number; slow: number; ma: "sma" | "ema"; op: "<" | ">" }
  | { k: "from_high"; n: number; op: "<" | ">"; v: number }
  | { k: "ret"; n: number; op: "<" | ">"; v: number }
  | { k: "nday"; n: number; which: "low" | "high" };
export type Rule = { asset: Asset; mode: "while" | "enter_exit"; entry: Cond[]; exit: Cond[]; hold: number; cost: number };

const START = "2008-06-01", MID = "2017-06-01";
export type Prices = { dates: string[]; px: Record<string, (number | null)[]> };
let cache: Prices | null = null;
export function prices() {
  if (cache) return cache;
  const f = path.join(process.cwd(), "data", "private", "prices.json");
  if (!fs.existsSync(f)) return null;
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  cache = { dates: j.dates, px: j };
  return cache;
}

const sma = (x: number[], n: number) => { const o = new Array(x.length).fill(NaN); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
const ema = (x: number[], n: number) => { const o = new Array(x.length).fill(NaN); const a = 2 / (n + 1); let e = x[0]; for (let i = 0; i < x.length; i++) { e = i ? a * x[i] + (1 - a) * e : x[i]; if (i >= n - 1) o[i] = e; } return o; };
const rsi = (x: number[], n: number) => { const o = new Array(x.length).fill(NaN); let au = 0, ad = 0; for (let i = 1; i < x.length; i++) { const d = x[i] - x[i - 1]; au += (Math.max(d, 0) - au) / n; ad += (Math.max(-d, 0) - ad) / n; if (i >= n) o[i] = 100 - 100 / (1 + au / (ad || 1e-12)); } return o; };
const rollMax = (x: number[], n: number) => x.map((_, i) => (i < n - 1 ? NaN : Math.max(...x.slice(i - n + 1, i + 1))));
const rollMin = (x: number[], n: number) => x.map((_, i) => (i < n - 1 ? NaN : Math.min(...x.slice(i - n + 1, i + 1))));
const cmp = (a: number, op: "<" | ">", b: number) => (op === "<" ? a < b : a > b);

function series(c: Cond, x: number[]): boolean[] {
  switch (c.k) {
    case "rsi": { const r = rsi(x, c.n); return r.map((v) => !isNaN(v) && cmp(v, c.op, c.v)); }
    case "price_ma": { const m = (c.ma === "ema" ? ema : sma)(x, c.n); return x.map((v, i) => !isNaN(m[i]) && cmp(v, c.op, m[i])); }
    case "ma_cross": { const f = (c.ma === "ema" ? ema : sma)(x, c.fast), s = (c.ma === "ema" ? ema : sma)(x, c.slow); return f.map((v, i) => !isNaN(v) && !isNaN(s[i]) && cmp(v, c.op, s[i])); }
    case "from_high": { const h = rollMax(x, c.n); return x.map((v, i) => !isNaN(h[i]) && cmp((h[i] - v) / h[i] * 100, c.op, c.v)); }
    case "ret": return x.map((v, i) => i >= c.n && cmp((v / x[i - c.n] - 1) * 100, c.op, c.v));
    case "nday": { const r = c.which === "low" ? rollMin(x, c.n) : rollMax(x, c.n); return x.map((v, i) => !isNaN(r[i]) && v === r[i]); }
  }
}

export function describe(c: Cond): string {
  const o = (op: string) => (op === "<" ? "below" : "above");
  switch (c.k) {
    case "rsi": return `${c.n}-day RSI ${o(c.op)} ${c.v}`;
    case "price_ma": return `price ${o(c.op)} its ${c.n}-day ${c.ma.toUpperCase()}`;
    case "ma_cross": return `${c.fast}-day ${c.ma.toUpperCase()} ${o(c.op)} the ${c.slow}-day ${c.ma.toUpperCase()}`;
    case "from_high": return `${c.op === ">" ? "more" : "less"} than ${c.v}% below its ${c.n}-day high`;
    case "ret": return `${c.n}-day return ${o(c.op)} ${c.v}%`;
    case "nday": return `a new ${c.n}-day ${c.which}`;
  }
}

function stat(eq: number[], cashEq: number[], years: number) {
  const d: number[] = [], ex: number[] = [];
  for (let i = 1; i < eq.length; i++) { const r = eq[i] / eq[i - 1] - 1; d.push(r); ex.push(r - (cashEq[i] / cashEq[i - 1] - 1)); }
  const mean = ex.reduce((a, b) => a + b, 0) / ex.length, sd = Math.sqrt(ex.reduce((a, b) => a + (b - mean) ** 2, 0) / (ex.length - 1));
  let peak = -Infinity, dd = 0; for (const v of eq) { peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); }
  const dm = d.reduce((a, b) => a + b, 0) / d.length, vol = Math.sqrt(d.reduce((a, b) => a + (b - dm) ** 2, 0) / (d.length - 1)) * Math.sqrt(252);
  return { cagr: Math.pow(eq[eq.length - 1] / eq[0], 1 / years) - 1, sharpe: sd > 0 ? (mean / sd) * Math.sqrt(252) : 0, maxdd: dd, vol };
}

const CRISES: [string, string, string][] = [
  ["2008 crash", "2008-06-01", "2009-03-09"], ["2011 euro crisis", "2011-04-29", "2011-10-03"], ["Late-2018 sell-off", "2018-09-20", "2018-12-24"],
  ["Covid crash", "2020-02-19", "2020-03-23"], ["Covid rebound", "2020-03-23", "2020-08-31"], ["2022 bear market", "2022-01-03", "2022-10-12"], ["2025 tariff shock", "2025-02-19", "2025-04-08"],
];

/** Daily 0/1 position from the rule, decided at each close. */
export function positions(rule: Rule, x: number[]) {
  const E = rule.entry.map((c) => series(c, x)), X = rule.exit.map((c) => series(c, x));
  const pos = new Array(x.length).fill(0); let on = false, held = 0;
  for (let i = 0; i < x.length; i++) {
    const allE = E.length > 0 && E.every((s) => s[i]);
    if (rule.mode === "while") on = allE;
    else if (!on) { if (allE) { on = true; held = 0; } }
    else { held++; if (X.some((s) => s[i]) || (rule.hold > 0 && held >= rule.hold)) on = false; }
    pos[i] = on ? 1 : 0;
  }
  return pos;
}

function align(P: Prices, sym: string) {
  const raw = P.px[sym]; if (!raw) return null;
  const first = raw.findIndex((v) => v != null); if (first < 0) return null;
  const cashRaw = P.px.SHY ?? raw.map(() => 1);
  const firstCash = cashRaw.find((q) => q != null) ?? 1;
  let lastCash = firstCash;
  const cash = cashRaw.slice(first).map((v) => (v == null ? lastCash : (lastCash = v)) as number);
  return { dates: P.dates.slice(first), x: raw.slice(first) as number[], cash };
}

/** Paper-trade a rule from a start date on the latest prices: what it would have done since it was published. */
export function paper(rule: Rule, since: string, P: Prices) {
  const A = align(P, rule.asset); if (!A) return null;
  const { dates, x, cash } = A; const pos = positions(rule, x);
  let s0 = dates.findIndex((d) => d >= since.slice(0, 10)); if (s0 < 1) s0 = dates.length - 1;
  let eq = 1, bh = 1; const curve: [string, number, number][] = [[dates[s0], 1, 1]]; const trades: { d: string; side: "buy" | "sell"; px: number }[] = [];
  for (let i = s0 + 1; i < x.length; i++) {
    const h = pos[i - 1], r = x[i] / x[i - 1] - 1, c = cash[i] / cash[i - 1] - 1, turn = Math.abs(pos[i - 1] - pos[i - 2]);
    eq *= 1 + h * r + (1 - h) * c - turn * rule.cost; bh *= 1 + r;
    curve.push([dates[i], +eq.toFixed(5), +bh.toFixed(5)]);
  }
  for (let i = s0; i < x.length; i++) if (pos[i] !== pos[i - 1]) trades.push({ d: dates[i], side: pos[i] ? "buy" : "sell", px: x[i] });
  const last = dates.length - 1;
  return { start: dates[s0], end: dates[last], days: last - s0, ret: eq - 1, bhRet: bh - 1, inNow: pos[last] === 1, changedToday: pos[last] !== pos[last - 1], curve, trades: trades.slice(-50) };
}

export function backtest(rule: Rule, src?: Prices) {
  const P = src ?? prices(); if (!P) return null;
  const A = align(P, rule.asset); if (!A) return null;
  const { dates, x, cash } = A;
  const pos = positions(rule, x);
  const s0 = Math.max(dates.findIndex((d) => d >= START), 252);
  const out: { d: string; eq: number; bh: number }[] = []; let eq = 1, bh = 1, trades = 0, inDays = 0;
  const cashEq: number[] = [1];
  for (let i = s0; i < x.length; i++) {
    if (i > s0) {
      const h = pos[i - 1], r = x[i] / x[i - 1] - 1, c = cash[i] / cash[i - 1] - 1;
      const turn = Math.abs(pos[i - 1] - (i - 2 >= 0 ? pos[i - 2] : 0));
      if (pos[i - 1] > (i - 2 >= 0 ? pos[i - 2] : 0)) trades++;
      eq *= 1 + h * r + (1 - h) * c - turn * rule.cost; bh *= 1 + r; inDays += h;
      cashEq.push(cashEq[cashEq.length - 1] * (1 + c));
    }
    out.push({ d: dates[i], eq, bh });
  }
  const yrs = (n: number) => n / 252;
  const E1 = out.map((o) => o.eq), B1 = out.map((o) => o.bh);
  const mid = out.findIndex((o) => o.d >= MID);
  const part = (a: number[], s: number, e: number) => a.slice(s, e).map((v, _, arr) => v / arr[0]);
  const st = { full: stat(E1, cashEq, yrs(E1.length)), bench: stat(B1, cashEq, yrs(B1.length)),
    h1: stat(part(E1, 0, mid), part(cashEq, 0, mid), yrs(mid)), bh1: stat(part(B1, 0, mid), part(cashEq, 0, mid), yrs(mid)),
    h2: stat(part(E1, mid, E1.length), part(cashEq, mid, E1.length), yrs(E1.length - mid)), bh2: stat(part(B1, mid, B1.length), part(cashEq, mid, B1.length), yrs(B1.length - mid)) };
  // weekly series
  const weekly: [string, number, number, number, number][] = []; let pk = 0, pkb = 0;
  out.forEach((o, i) => { pk = Math.max(pk, o.eq); pkb = Math.max(pkb, o.bh); if (i % 5 === 0 || i === out.length - 1) weekly.push([o.d, +o.eq.toFixed(4), +o.bh.toFixed(4), +(o.eq / pk - 1).toFixed(4), +(o.bh / pkb - 1).toFixed(4)]); });
  const at = (d: string) => out.findIndex((o) => o.d >= d);
  const crises = CRISES.filter(([, a]) => a >= out[0].d).map(([n, a, b]) => { const i = at(a), j = at(b); return [n, a, b, out[j].eq / out[i].eq - 1, out[j].bh / out[i].bh - 1] as [string, string, string, number, number]; });
  const annual: [number, number, number][] = []; let ys = 0;
  for (let i = 1; i <= out.length; i++) if (i === out.length || out[i].d.slice(0, 4) !== out[i - 1].d.slice(0, 4)) { annual.push([+out[i - 1].d.slice(0, 4), out[i - 1].eq / out[ys].eq - 1, out[i - 1].bh / out[ys].bh - 1]); ys = i - 1; }
  const band = weekly.map((w) => pos[dates.indexOf(w[0])] ?? 0);
  // individual trades (entry at a signal close, exit at the close the position is dropped)
  const list: { in: string; out: string | null; ret: number; days: number }[] = []; let open: { j: number } | null = null;
  for (let j = 0; j < out.length; j++) {
    const i = s0 + j, now = pos[i], before = j === 0 ? 0 : pos[i - 1];
    if (now && !before) open = { j };
    if (!now && before && open) { list.push({ in: out[open.j].d, out: out[j].d, ret: out[j].eq / out[open.j].eq - 1, days: j - open.j }); open = null; }
  }
  if (open) list.push({ in: out[open.j].d, out: null, ret: out[out.length - 1].eq / out[open.j].eq - 1, days: out.length - 1 - open.j });
  const done = list.filter((t) => t.out), w = done.filter((t) => t.ret > 0), l = done.filter((t) => t.ret <= 0);
  const avg = (a: number[]) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);
  const tradeStats = { n: done.length, winRate: done.length ? w.length / done.length : 0, avgWin: avg(w.map((t) => t.ret)), avgLoss: avg(l.map((t) => t.ret)), best: Math.max(0, ...done.map((t) => t.ret)), worst: Math.min(0, ...done.map((t) => t.ret)), avgDays: avg(done.map((t) => t.days)), profitFactor: l.length && avg(l.map((t) => t.ret)) ? -(w.reduce((p, t) => p + t.ret, 0) / l.reduce((p, t) => p + t.ret, 0)) : null };
  return { stats: st, weekly, crises, annual, trades, exposure: inDays / (out.length - 1), band, start: out[0].d, end: out[out.length - 1].d, tradeStats, tradeList: list.slice(-40).reverse() };
}
