import raw from "@/data/results.json";

export type Stats = { cagr: number; sharpe: number; maxdd: number; vol: number; years: number };
export type PerAsset = { asset: string; cagr: number; sharpe: number; maxdd: number; bh_cagr: number; bh_sharpe: number; bh_maxdd: number; trades: number; exposure: number; years: number };
export type Strategy = {
  id: string; name: string; family: string; origin: string; rules: string; benchmark: string; kind: "portfolio" | "single";
  stats: Stats; bench: Stats; halves: (Stats | null)[]; bench_halves: (Stats | null)[]; dsr: number; verdict: string;
  curve: [string, number][]; bench_curve: [string, number][]; per_asset?: PerAsset[]; beat_count?: number; sharpe_beat_count?: number;
  trades?: number; exposure?: number; rebalances?: number; designed?: boolean;
};
export type Meta = { start: string; split: string; end: string; cost: number; n_trials: number; generated: string; assets: string[] };

const data = raw as unknown as { meta: Meta; strategies: Strategy[] };
export const meta = data.meta;
export const strategies = data.strategies;
export const byId = (id: string) => strategies.find((s) => s.id === id);

export const pct = (x: number | null | undefined, d = 1) => (x == null ? "–" : `${(x * 100).toFixed(d)}%`);
export const num = (x: number | null | undefined, d = 2) => (x == null ? "–" : x.toFixed(d));

export const VERDICT_INFO: Record<string, { tone: "good" | "ok" | "warn" | "bad" | "neutral"; text: string }> = {
  "Beat holding": { tone: "good", text: "Higher return and better risk-adjusted return than buy & hold in both halves of the test." },
  "Smoother ride": { tone: "ok", text: "Better risk-adjusted return than buy & hold in both halves, with much smaller crashes, but lower total return." },
  "Smoother ride (one period)": { tone: "ok", text: "Better risk-adjusted return over the full test and smaller crashes, but it did not hold up in both halves." },
  "No edge": { tone: "warn", text: "Worse risk-adjusted return than simply holding." },
  "Lost to cash": { tone: "bad", text: "Returned less than short-term Treasury bonds (cash)." },
  Benchmark: { tone: "neutral", text: "The yardstick every strategy is measured against." },
};
