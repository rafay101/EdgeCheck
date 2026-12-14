import { SYMS } from "@/lib/markets";
const R: Record<string, string> = { "1d": "5m", "5d": "30m", "1mo": "1d", "6mo": "1d", "1y": "1d", "5y": "1wk" };
export async function GET(req: Request) {
  const u = new URL(req.url); const s = u.searchParams.get("s") ?? ""; const r = u.searchParams.get("r") ?? "1d";
  if (!SYMS.includes(s) || !R[r]) return Response.json({ error: "bad request" }, { status: 400 });
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=${r}&interval=${R[r]}`, { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: r === "1d" ? 60 : 3600 } });
  if (!res.ok) return Response.json({ error: "unavailable" }, { status: 503 });
  const j = (await res.json()).chart.result[0];
  const c: (number | null)[] = j.indicators.quote[0].close;
  const pts = (j.timestamp as number[] ?? []).map((t, i) => [t * 1000, c[i]] as [number, number | null]).filter((p) => p[1] != null);
  return Response.json({ sym: s, range: r, prev: j.meta.chartPreviousClose, pts }, { headers: { "cache-control": `public, s-maxage=${r === "1d" ? 60 : 3600}` } });
}
