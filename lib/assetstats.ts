/** Deep statistics for one asset from daily closes: returns, risk, trend, seasonality, yearly returns, correlation. */
import type { Prices, Rule } from "@/lib/bt";
import { backtest } from "@/lib/bt";

export function series(P: Prices, sym: string) {
  const raw = P.px[sym]; if (!raw) return null;
  const d: string[] = [], x: number[] = [];
  raw.forEach((v, i) => { if (v != null && (i === 0 || v !== raw[i - 1] || d.length === 0)) { d.push(P.dates[i]); x.push(v); } });
  return d.length > 300 ? { d, x } : null;
}

const sma = (x: number[], n: number) => { const o: (number | null)[] = []; let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; o.push(i >= n - 1 ? s / n : null); } return o; };

export function assetStats(P: Prices, sym: string) {
  const S = series(P, sym); if (!S) return null;
  const { d, x } = S; const n = x.length - 1, last = x[n];
  const back = (days: number) => (n - days >= 0 ? last / x[n - days] - 1 : null);
  const yStart = d.findIndex((q) => q.slice(0, 4) === d[n].slice(0, 4));
  const ytd = yStart > 0 ? last / x[yStart - 1] - 1 : null;
  const yrs = (n) / 252;
  const cagrAll = Math.pow(last / x[0], 1 / yrs) - 1;
  const cagr5 = n >= 1260 ? Math.pow(last / x[n - 1260], 1 / 5) - 1 : null;
  const rets = x.slice(1).map((v, i) => v / x[i] - 1);
  const sd = (a: number[]) => { const m = a.reduce((p, q) => p + q, 0) / a.length; return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); };
  const vol1y = sd(rets.slice(-252)) * Math.sqrt(252), volAll = sd(rets) * Math.sqrt(252);
  let peak = x[0], maxdd = 0, ddStart = d[0], worstPeak = d[0], worstTrough = d[0];
  for (let i = 0; i <= n; i++) { if (x[i] > peak) { peak = x[i]; ddStart = d[i]; } const dd = x[i] / peak - 1; if (dd < maxdd) { maxdd = dd; worstPeak = ddStart; worstTrough = d[i]; } }
  const ath = Math.max(...x), fromAth = last / ath - 1;
  const hi52 = Math.max(...x.slice(-252)), lo52 = Math.min(...x.slice(-252));
  const m50 = sma(x, 50), m200 = sma(x, 200);
  let lastCross: { d: string; kind: "golden" | "death" } | null = null;
  for (let i = n; i > 200; i--) { const a = (m50[i]! > m200[i]!), b = (m50[i - 1]! > m200[i - 1]!); if (a !== b) { lastCross = { d: d[i], kind: a ? "golden" : "death" }; break; } }
  let au = 0, ad = 0; for (let i = 1; i <= n; i++) { const g = x[i] - x[i - 1]; au += (Math.max(g, 0) - au) / 14; ad += (Math.max(-g, 0) - ad) / 14; }
  const rsi = 100 - 100 / (1 + au / (ad || 1e-12));
  // best/worst days
  let best = { d: d[1], r: -1 }, worst = { d: d[1], r: 1 };
  rets.forEach((r, i) => { if (r > best.r) best = { d: d[i + 1], r }; if (r < worst.r) worst = { d: d[i + 1], r }; });
  // month-end closes -> seasonality and annual
  const monthEnd = new Map<string, number>(); d.forEach((q, i) => monthEnd.set(q.slice(0, 7), x[i]));
  const mk = [...monthEnd.keys()].sort();
  const byMonth: number[][] = Array.from({ length: 12 }, () => []);
  for (let i = 1; i < mk.length; i++) { const r = monthEnd.get(mk[i])! / monthEnd.get(mk[i - 1])! - 1; if (mk[i] !== d[n].slice(0, 7)) byMonth[+mk[i].slice(5) - 1].push(r); }
  const seasonal = byMonth.map((a) => ({ avg: a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0, up: a.length ? a.filter((r) => r > 0).length / a.length : 0, n: a.length }));
  const yearEnd = new Map<string, number>(); d.forEach((q, i) => yearEnd.set(q.slice(0, 4), x[i]));
  const yk = [...yearEnd.keys()].sort();
  const annual: [number, number][] = []; for (let i = 1; i < yk.length; i++) annual.push([+yk[i], yearEnd.get(yk[i])! / yearEnd.get(yk[i - 1])! - 1]);
  const upYears = annual.filter((a) => a[1] > 0).length;
  // correlation with the S&P 500 over the last 3 years (aligned on US days)
  let corr: number | null = null;
  const spy = P.px.SPY, me = P.px[sym];
  if (spy && me && sym !== "SPY") {
    const a: number[] = [], b: number[] = [];
    for (let i = Math.max(1, P.dates.length - 756); i < P.dates.length; i++) { if (spy[i] && spy[i - 1] && me[i] && me[i - 1]) { a.push(spy[i]! / spy[i - 1]! - 1); b.push(me[i]! / me[i - 1]! - 1); } }
    if (a.length > 200) { const ma = a.reduce((p, q) => p + q, 0) / a.length, mb = b.reduce((p, q) => p + q, 0) / b.length; let c = 0, va = 0, vb = 0; a.forEach((v, i) => { c += (v - ma) * (b[i] - mb); va += (v - ma) ** 2; vb += (b[i] - mb) ** 2; }); corr = c / Math.sqrt(va * vb); }
  }
  // weekly chart points with 200-day average
  const chart: [string, number, number | null][] = [];
  for (let i = 0; i <= n; i++) if (i % 5 === 0 || i === n) chart.push([d[i], x[i], m200[i]]);
  return {
    first: d[0], date: d[n], last, d1: back(1), w1: back(5), m1: back(21), m3: back(63), ytd, y1: back(252), cagr5, cagrAll, vol1y, volAll,
    maxdd, worstPeak, worstTrough, fromAth, hi52, lo52, above50: last > m50[n]!, above200: last > m200[n]!, ma50: m50[n]!, ma200: m200[n]!, lastCross, rsi,
    best, worst, seasonal, annual, upYears, corr, chart,
  };
}

/** Classic rules run on any asset, for the "what works on this market" table. Costs in percent. */
export const CLASSICS: { key: string; name: string; why: string; rule: Omit<Rule, "asset"> }[] = [
  { key: "200d", name: "Hold above the 200-day average", why: "Trend following: be out during long slides.", rule: { mode: "while", entry: [{ k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 } },
  { key: "golden", name: "Golden cross (50/200)", why: "Slower trend signal, fewer trades.", rule: { mode: "while", entry: [{ k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 } },
  { key: "ema", name: "9/21 EMA cross", why: "Fast trend signal popular with day traders.", rule: { mode: "while", entry: [{ k: "ma_cross", fast: 9, slow: 21, ma: "ema", op: ">" }], exit: [], hold: 0, cost: 0.1 } },
  { key: "mom", name: "6-month momentum", why: "Hold only after a positive 6 months.", rule: { mode: "while", entry: [{ k: "ret", n: 126, op: ">", v: 0 }], exit: [], hold: 0, cost: 0.1 } },
  { key: "rsi2", name: "RSI(2) dip in an uptrend", why: "Buy short sharp dips, sell the bounce.", rule: { mode: "enter_exit", entry: [{ k: "rsi", n: 2, op: "<", v: 10 }, { k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [{ k: "price_ma", n: 5, ma: "sma", op: ">" }], hold: 0, cost: 0.1 } },
  { key: "dip10", name: "Buy a 10% dip, sell at the high", why: "The classic 'buy the dip'.", rule: { mode: "enter_exit", entry: [{ k: "from_high", n: 252, op: ">", v: 10 }], exit: [{ k: "from_high", n: 252, op: "<", v: 0.01 }], hold: 0, cost: 0.1 } },
  { key: "brk", name: "20-day breakout", why: "Turtle-style: buy new highs, sell new 10-day lows.", rule: { mode: "enter_exit", entry: [{ k: "nday", n: 20, which: "high" }], exit: [{ k: "nday", n: 10, which: "low" }], hold: 0, cost: 0.1 } },
];

export function classicsFor(sym: string, P?: Prices) {
  return CLASSICS.map((c) => {
    const rule = { ...c.rule, asset: sym, cost: c.rule.cost / 100 } as Rule;
    const r = backtest(rule, P);
    if (!r) return { ...c, res: null, form: { ...c.rule, asset: sym } };
    const s = r.stats;
    const pass = s.full.sharpe >= s.bench.sharpe + 0.07 && s.full.maxdd >= s.bench.maxdd * (2 / 3) && s.h1.sharpe > 0.4 && s.h2.sharpe > 0.4;
    return { ...c, form: { ...c.rule, asset: sym }, res: { cagr: s.full.cagr, sharpe: s.full.sharpe, maxdd: s.full.maxdd, bcagr: s.bench.cagr, bsharpe: s.bench.sharpe, bmaxdd: s.bench.maxdd, trades: r.trades, exposure: r.exposure, start: r.start, pass, beatBoth: s.h1.sharpe > s.bh1.sharpe && s.h2.sharpe > s.bh2.sharpe } };
  });
}
