import { backtest, ASSETS, type Rule, type Cond } from "@/lib/bt";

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

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "bad request" }, { status: 400 }); }
  const asset = ASSETS.includes(b.asset as never) ? (b.asset as Rule["asset"]) : "SPY";
  const entry = (Array.isArray(b.entry) ? b.entry : []).slice(0, 3).map(cond).filter(Boolean) as Cond[];
  const exit = (Array.isArray(b.exit) ? b.exit : []).slice(0, 3).map(cond).filter(Boolean) as Cond[];
  if (!entry.length) return Response.json({ error: "Add at least one condition." }, { status: 400 });
  const rule: Rule = { asset, mode: b.mode === "enter_exit" ? "enter_exit" : "while", entry, exit, hold: int(b.hold, 0, 500), cost: numv(b.cost, 0, 1) / 100 };
  if (rule.mode === "enter_exit" && !exit.length && !rule.hold) return Response.json({ error: "Add an exit condition or a holding period." }, { status: 400 });
  const r = backtest(rule);
  if (!r) return Response.json({ error: "The tester is temporarily unavailable." }, { status: 503 });
  return Response.json(r, { headers: { "cache-control": "public, s-maxage=86400" } });
}
