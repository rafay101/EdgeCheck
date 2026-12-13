import raw from "@/data/results.json";
import rawA from "@/data/analysis.json";
import rawX from "@/data/explainers.json";

export type Stats = { cagr: number; sharpe: number; maxdd: number; vol: number; years: number };
export type PerAsset = { asset: string; cagr: number; sharpe: number; maxdd: number; bh_cagr: number; bh_sharpe: number; bh_maxdd: number; trades: number; exposure: number; years: number };
export type Strategy = {
  id: string; name: string; family: string; origin: string; rules: string; benchmark: string; kind: "portfolio" | "single";
  stats: Stats; bench: Stats; halves: (Stats | null)[]; bench_halves: (Stats | null)[]; dsr: number; verdict: string;
  curve: [string, number][]; bench_curve: [string, number][]; per_asset?: PerAsset[]; beat_count?: number; sharpe_beat_count?: number;
  trades?: number; exposure?: number; rebalances?: number; designed?: boolean; viral?: boolean;
};
export type Meta = { start: string; split: string; end: string; cost: number; n_trials: number; generated: string; assets: string[] };
export type Analysis = {
  weekly: [string, number, number, number, number][];
  annual: [number, number, number][];
  crises: [string, string, string, number | null, number | null][];
  rolling3: [string, number, number][];
  roll5: { windows: number; beat_return: number; beat_sharpe: number };
  holdings: { assets: string[]; rows: (string | number)[][] };
  avg_exposure: number; time_out: number; best_year: [number, number]; worst_year: [number, number];
  worst_day: [string, number]; up_years_vs_spy: number; years_counted: number;
  costs: [number, number][];
  variants?: { title: string; rows: [string, number, number, number, number, number, number, number][] };
};
export type Evidence = { text: string; source: string; url: string };
export type Explainer = {
  tagline: string; summary: string; how: string[]; why: string[]; evidence: Evidence[]; our_result: string[];
  risks: string[]; how_to_run: string[]; who_for: string; faq?: { q: string; a: string }[];
};

const data = raw as unknown as { meta: Meta; strategies: Strategy[] };
export const analysis = rawA as unknown as Record<string, Analysis>;
const X = rawX as unknown as { strategies: Record<string, Explainer>; graveyard: Record<string, { reason: string; evidence: Evidence | null }> };
export const explainers = X.strategies;
export const graveyard = X.graveyard;
export const meta = data.meta;
export const all = data.strategies;
export const byId = (id: string) => all.find((s) => s.id === id);

/** Kept strategies, grouped by what they are good for. Selection rule is explained on the method page. */
export const GROUPS: { key: string; title: string; blurb: string; ids: string[] }[] = [
  { key: "return", title: "Kept up with the market", blurb: "Roughly matched the S&P 500's 11.2% a year, with worst falls of 20 to 32% instead of 51%. Two of them use modest borrowing.", ids: ["new_rotlev", "new_voltlev", "rot3"] },
  { key: "smooth", title: "Smoother ride", blurb: "Gave up 2 to 3 points a year of return to roughly halve the worst fall.", ids: ["voltgt", "new_trendvol", "new_rotens", "faber", "d200", "new_trendens"] },
  { key: "defend", title: "Defensive", blurb: "Static mixes and part-time dip rules. Returns of 6 to 8% a year, for investors who would otherwise sell in a crash.", ids: ["6040", "perm", "new_coredip", "low10"] },
];
export const KEPT = GROUPS.flatMap((g) => g.ids);
export const kept = KEPT.map((id) => byId(id)!);
export const spy = byId("bh_spy")!;
export const dropped = all.filter((s) => s.id !== "bh_spy" && !KEPT.includes(s.id));
export const viral = all.filter((s) => s.viral);
export const isKept = (id: string) => id === "bh_spy" || KEPT.includes(id);
export const SITE = "https://edgecheck-uk.vercel.app";
/** Short reason a strategy failed the keep rule, computed from its numbers. */
export function failReason(s: Strategy): string {
  const bs = s.benchmark === "QQQ" ? 0.69 : spy.stats.sharpe;
  const out: string[] = [];
  if (s.stats.sharpe < bs + 0.07) out.push(`return per unit of risk (Sharpe ${s.stats.sharpe.toFixed(2)}) no better than holding (${bs.toFixed(2)})`);
  if (s.stats.maxdd < spy.stats.maxdd * (2 / 3)) out.push(`worst fall of ${(s.stats.maxdd * 100).toFixed(0)}%`);
  const h = s.halves.map((x) => x?.sharpe ?? 0);
  if (Math.min(...h) <= 0.4) out.push(`weak in ${h[0] <= 0.4 && h[1] <= 0.4 ? "both halves" : h[0] <= 0.4 ? "2008–2017" : "2017–2026"} (Sharpe ${Math.min(...h).toFixed(2)})`);
  return out.join("; ");
}
export const groupOf = (id: string) => GROUPS.find((g) => g.ids.includes(id));

export const pct = (x: number | null | undefined, d = 1) => (x == null ? "–" : `${(x * 100).toFixed(d)}%`);
export const spct = (x: number | null | undefined, d = 1) => (x == null ? "–" : `${x > 0 ? "+" : ""}${(x * 100).toFixed(d)}%`);
export const num = (x: number | null | undefined, d = 2) => (x == null ? "–" : x.toFixed(d));

/** Fixed colour per asset so an ETF keeps its colour on every page. */
export const ASSET_COLOR: Record<string, string> = {
  SPY: "var(--c1)", TLT: "var(--c2)", IEF: "var(--c2)", GLD: "var(--c3)", QQQ: "var(--c4)", EFA: "var(--c5)",
  IWM: "var(--c6)", EEM: "var(--c7)", VNQ: "var(--c8)", SHY: "var(--cash)",
};
export const ASSET_NAME: Record<string, string> = {
  SPY: "US large caps (SPY)", QQQ: "Nasdaq 100 (QQQ)", IWM: "US small caps (IWM)", EFA: "Developed ex-US (EFA)", EEM: "Emerging markets (EEM)",
  TLT: "Long Treasuries (TLT)", IEF: "7-10y Treasuries (IEF)", GLD: "Gold (GLD)", VNQ: "US property (VNQ)", SHY: "Cash / T-bills (SHY)",
};
