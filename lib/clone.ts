/** Built-in strategies that the rule builder can express, so visitors can clone and tweak them. Cost in percent. */
const sma = (n: number, op: "<" | ">" = ">") => ({ k: "price_ma", n, ma: "sma", op });
const W = (asset: string, entry: object[]) => ({ asset, mode: "while", entry, exit: [], hold: 0, cost: 0.1 });
const EX = (asset: string, entry: object[], exit: object[], hold = 0) => ({ asset, mode: "enter_exit", entry, exit, hold, cost: 0.1 });
export const CLONABLE: Record<string, object> = {
  d200: W("SPY", [sma(200)]),
  faber: W("SPY", [sma(210)]),
  golden: W("SPY", [{ k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }]),
  v_ema921: W("SPY", [{ k: "ma_cross", fast: 9, slow: 21, ma: "ema", op: ">" }]),
  v_high52: W("SPY", [{ k: "from_high", n: 252, op: "<", v: 5 }]),
  rsi30: EX("SPY", [{ k: "rsi", n: 14, op: "<", v: 30 }], [{ k: "rsi", n: 14, op: ">", v: 50 }]),
  rsi2: EX("SPY", [{ k: "rsi", n: 2, op: "<", v: 10 }, sma(200)], [sma(5)]),
  v_rsi2q: EX("QQQ", [{ k: "rsi", n: 2, op: "<", v: 10 }, sma(200)], [sma(5)]),
  low10: EX("SPY", [{ k: "nday", n: 10, which: "low" }, sma(200)], [], 10),
  v_dip10: EX("SPY", [{ k: "from_high", n: 252, op: ">", v: 10 }], [{ k: "from_high", n: 252, op: "<", v: 0.01 }]),
};
export const cloneHref = (id: string) => (CLONABLE[id] ? `/backtest/?r=${Buffer.from(JSON.stringify(CLONABLE[id])).toString("base64").replace(/=+$/, "")}&from=${id}` : null);

import { backtest, type Rule } from "@/lib/bt";
import { ASSET_LIST } from "@/lib/markets";
/** The same built-in rule run on every market we cover. */
export function acrossMarkets(id: string) {
  const f = CLONABLE[id] as (Rule & { cost: number }) | undefined; if (!f) return null;
  return ASSET_LIST.filter((a) => !a.sym.endsWith("=F")).map((a) => {
    const r = backtest({ ...f, asset: a.sym, cost: f.cost / 100 } as Rule); if (!r) return null;
    const s = r.stats;
    return { a, cagr: s.full.cagr, bcagr: s.bench.cagr, sharpe: s.full.sharpe, bsharpe: s.bench.sharpe, maxdd: s.full.maxdd, bmaxdd: s.bench.maxdd,
      pass: s.full.sharpe >= s.bench.sharpe + 0.07 && s.full.maxdd >= s.bench.maxdd * (2 / 3) && s.h1.sharpe > 0.4 && s.h2.sharpe > 0.4,
      href: `/backtest/?r=${Buffer.from(JSON.stringify({ ...f, asset: a.sym })).toString("base64").replace(/=+$/, "")}&from=${id}` };
  }).filter(Boolean) as { a: (typeof ASSET_LIST)[number]; cagr: number; bcagr: number; sharpe: number; bsharpe: number; maxdd: number; bmaxdd: number; pass: boolean; href: string }[];
}
