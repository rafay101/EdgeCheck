/** Latest daily prices straight from Yahoo, cached for an hour. Used for paper trading and market pages. */
import { SYMS } from "@/lib/markets";
import type { Prices } from "@/lib/bt";

async function one(sym: string, range: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=1d&events=div,split`;
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: 3600 } });
  if (!r.ok) throw new Error(`${sym} ${r.status}`);
  const j = (await r.json()).chart.result[0];
  const adj: (number | null)[] = j.indicators.adjclose?.[0]?.adjclose ?? j.indicators.quote[0].close;
  const m = new Map<string, number>();
  (j.timestamp as number[]).forEach((t, i) => { if (adj[i] != null) m.set(new Date(t * 1000).toISOString().slice(0, 10), +adj[i]!.toFixed(4)); });
  return m;
}

/** Aligned to US trading days (SPY), forward-filled, like the build-time file. */
export async function livePrices(syms: string[] = [...SYMS, "SHY"], range = "5y"): Promise<Prices | null> {
  try {
    const want = Array.from(new Set(["SPY", "SHY", ...syms]));
    const maps: Record<string, Map<string, number>> = {};
    await Promise.all(want.map(async (s) => { try { maps[s] = await one(s, range); } catch { maps[s] = new Map(); } }));
    const dates = [...maps.SPY.keys()].sort();
    if (dates.length < 300) return null;
    const px: Record<string, (number | null)[]> = {};
    for (const s of want) { let last: number | null = null; px[s] = dates.map((d) => (maps[s].has(d) ? (last = maps[s].get(d)!) : last)); }
    return { dates, px };
  } catch {
    return null;
  }
}
