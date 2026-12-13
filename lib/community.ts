/** Community strategies: storage, moderation and the honesty score. */
import { randomBytes } from "node:crypto";
import { readJSON, writeJSON, readAll } from "@/lib/store";
import type { Rule, Cond } from "@/lib/bt";

export type BtSummary = { cagr: number; sharpe: number; maxdd: number; bcagr: number; bsharpe: number; bmaxdd: number; h1: number; h2: number; trades: number; exposure: number; start: string };
export type Honesty = { score: number; label: "Robust" | "Mixed" | "Fragile"; checks: { ok: boolean; text: string }[] };
export type CStrategy = {
  id: string; uid: string; handle: string; title: string; desc: string; rule: Rule; created: string;
  status: "live" | "hidden" | "removed"; reports: string[]; followers: string[]; clonedFrom?: string; bt: BtSummary; honesty: Honesty;
  lastPos?: number; lastSignal?: string; private?: boolean;
};

export const newId = () => randomBytes(5).toString("hex");
export const sKey = (id: string) => `strategies/${id}.json`;
export const getStrategy = (id: string) => readJSON<CStrategy>(sKey(id));
export const saveStrategy = (s: CStrategy) => writeJSON(sKey(s.id), s);
export async function allStrategies(includeHidden = false, viewer?: string) {
  const a = await readAll<CStrategy>("strategies/");
  return a.filter((s) => s.status !== "removed" && (includeHidden || s.status === "live") && (!s.private || includeHidden || s.uid === viewer)).sort((x, y) => y.created.localeCompare(x.created));
}

// ---- moderation -------------------------------------------------------------
const BAD = ["fuck", "shit", "cunt", "nigg", "faggot", "retard", "whore", "slut", "bitch", "rape", "nazi", "kys"];
const SPAM = [/https?:\/\//i, /www\./i, /\.(com|io|net|org|co|uk|xyz|app|gg)\b/i, /t\.me|telegram|whatsapp|discord\.gg|dm me|inbox me/i, /guarantee/i, /\b\d{3,}% (a|per) (day|week|month)/i, /@[a-z0-9_]{3,}/i];
export function moderate(text: string): string | null {
  const t = text.toLowerCase();
  if (BAD.some((w) => t.includes(w))) return "Please keep it clean: that wording isn't allowed.";
  if (SPAM.some((r) => r.test(text))) return "Links, contact details, social handles and guaranteed-return claims aren't allowed.";
  return null;
}
export const cleanText = (s: unknown, max: number) => String(s ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
export const REPORT_HIDE = 3;

// ---- honesty score ----------------------------------------------------------
const roundish = (n: number) => n % 5 === 0 || [2, 3, 9, 12, 14, 21, 26, 50, 63, 126, 252].includes(n);
function params(c: Cond): number[] {
  switch (c.k) {
    case "rsi": return [c.n, c.v]; case "price_ma": return [c.n]; case "ma_cross": return [c.fast, c.slow];
    case "from_high": return [c.n, c.v]; case "ret": return [c.n, c.v]; case "nday": return [c.n];
  }
}
export function honesty(rule: Rule, b: BtSummary): Honesty {
  const conds = [...rule.entry, ...rule.exit];
  const odd = conds.flatMap(params).filter((n) => !roundish(Math.round(Math.abs(n))));
  const checks = [
    { ok: b.h1 > 0.4 && b.h2 > 0.4, w: 30, text: b.h1 > 0.4 && b.h2 > 0.4 ? "Worked in both halves of the history, not just one lucky stretch" : "Only worked in one half of the history (Sharpe below 0.4 in the other)" },
    { ok: b.sharpe >= b.bsharpe + 0.07, w: 25, text: b.sharpe >= b.bsharpe + 0.07 ? "Better return for the risk than simply holding" : "No better return for the risk than simply holding" },
    { ok: b.maxdd >= b.bmaxdd * (2 / 3), w: 15, text: b.maxdd >= b.bmaxdd * (2 / 3) ? "Worst fall at least a third smaller than holding" : "Worst fall about as bad as holding, or worse" },
    { ok: b.trades >= 20, w: 15, text: b.trades >= 20 ? `${b.trades} trades: enough to judge` : `Only ${b.trades} trades: too few to tell skill from luck` },
    { ok: conds.length <= 3 && odd.length === 0, w: 15, text: conds.length <= 3 && odd.length === 0 ? "Simple rule with standard settings" : odd.length ? `Unusual settings (${odd.join(", ")}) can be a sign of tuning to the past` : "Many conditions: more room to fit the past by chance" },
  ];
  const score = checks.reduce((a, c) => a + (c.ok ? c.w : 0), 0);
  return { score, label: score >= 75 ? "Robust" : score >= 45 ? "Mixed" : "Fragile", checks: checks.map(({ ok, text }) => ({ ok, text })) };
}

export function summarise(r: NonNullable<ReturnType<typeof import("@/lib/bt").backtest>>): BtSummary {
  const s = r.stats;
  return { cagr: s.full.cagr, sharpe: s.full.sharpe, maxdd: s.full.maxdd, bcagr: s.bench.cagr, bsharpe: s.bench.sharpe, bmaxdd: s.bench.maxdd, h1: s.h1.sharpe, h2: s.h2.sharpe, trades: r.trades, exposure: r.exposure, start: r.start };
}
