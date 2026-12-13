/** Validates rules coming from the browser. Shared by the tester and the community. */
import { ASSETS, type Rule, type Cond } from "@/lib/bt";

const int = (v: unknown, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, Number(v) || lo)));
const numv = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));
const op = (v: unknown) => (v === "<" ? "<" : ">") as "<" | ">";
function cond(c: Record<string, unknown>): Cond | null {
  switch (c?.k) {
    case "rsi": return { k: "rsi", n: int(c.n, 2, 100), op: op(c.op), v: numv(c.v, 0, 100) };
    case "price_ma": return { k: "price_ma", n: int(c.n, 2, 400), ma: c.ma === "ema" ? "ema" : "sma", op: op(c.op) };
    case "ma_cross": return { k: "ma_cross", fast: int(c.fast, 2, 400), slow: int(c.slow, 2, 400), ma: c.ma === "ema" ? "ema" : "sma", op: op(c.op) };
    case "from_high": return { k: "from_high", n: int(c.n, 5, 400), op: op(c.op), v: numv(c.v, 0, 90) };
    case "ret": return { k: "ret", n: int(c.n, 1, 400), op: op(c.op), v: numv(c.v, -90, 500) };
    case "nday": return { k: "nday", n: int(c.n, 2, 400), which: c.which === "high" ? "high" : "low" };
    default: return null;
  }
}
/** Returns the clean rule (cost as a fraction) or an error message. */
export function parseRule(b: Record<string, unknown>): Rule | string {
  const asset = ASSETS.includes(b.asset as string) ? (b.asset as string) : "SPY";
  const entry = (Array.isArray(b.entry) ? b.entry : []).slice(0, 3).map(cond).filter(Boolean) as Cond[];
  const exit = (Array.isArray(b.exit) ? b.exit : []).slice(0, 3).map(cond).filter(Boolean) as Cond[];
  if (!entry.length) return "Add at least one condition.";
  const rule: Rule = { asset, mode: b.mode === "enter_exit" ? "enter_exit" : "while", entry, exit: b.mode === "enter_exit" ? exit : [], hold: b.mode === "enter_exit" ? int(b.hold, 0, 500) : 0, cost: numv(b.cost, 0, 1) / 100 };
  if (rule.mode === "enter_exit" && !exit.length && !rule.hold) return "Add an exit condition or a holding period.";
  return rule;
}
/** The rule as the browser form expects it (cost in percent). */
export const toForm = (r: Rule) => ({ ...r, cost: +(r.cost * 100).toFixed(3) });
