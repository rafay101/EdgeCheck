/** Simple market snapshot from daily closes: recent changes and trend state. */
import type { Prices } from "@/lib/bt";
export function snapshot(P: Prices, sym: string) {
  const raw = P.px[sym]; if (!raw) return null;
  const idx = raw.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  if (idx.length < 260) return null;
  const x = idx.map((i) => raw[i] as number), d = idx.map((i) => P.dates[i]);
  const n = x.length - 1, last = x[n];
  const ch = (k: number) => last / x[Math.max(0, n - k)] - 1;
  const ma200 = x.slice(n - 199).reduce((a, b) => a + b, 0) / 200;
  const ma50 = x.slice(n - 49).reduce((a, b) => a + b, 0) / 50;
  let au = 0, ad = 0; for (let i = 1; i <= n; i++) { const g = x[i] - x[i - 1]; au += (Math.max(g, 0) - au) / 14; ad += (Math.max(-g, 0) - ad) / 14; }
  const rsi = 100 - 100 / (1 + au / (ad || 1e-12));
  const hi = Math.max(...x.slice(n - 251));
  const yr = x.slice(n - 252).map((v, i) => [d[n - 252 + i], v / x[n - 252]] as [string, number]);
  return { last, date: d[n], d1: ch(1), w1: ch(5), m1: ch(21), y1: ch(252), above200: last > ma200, above50: last > ma50, golden: ma50 > ma200, rsi, offHigh: last / hi - 1, yr };
}
