import { backtest } from "@/lib/bt";
import { parseRule } from "@/lib/rules";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "bad request" }, { status: 400 }); }
  const rule = parseRule(b);
  if (typeof rule === "string") return Response.json({ error: rule }, { status: 400 });
  const r = backtest(rule);
  if (!r) return Response.json({ error: "The tester is temporarily unavailable." }, { status: 503 });
  return Response.json(r, { headers: { "cache-control": "public, s-maxage=86400" } });
}
