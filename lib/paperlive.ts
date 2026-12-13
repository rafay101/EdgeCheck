/** Paper results for community strategies on the latest prices (live from Yahoo, falling back to the build file). */
import { paper, prices, type Prices } from "@/lib/bt";
import { livePrices } from "@/lib/live";
import type { CStrategy } from "@/lib/community";

let memo: { at: number; p: Prices } | null = null;
export async function latestPrices(): Promise<Prices | null> {
  if (memo && Date.now() - memo.at < 30 * 60 * 1000) return memo.p;
  const live = await livePrices();
  const p = live ?? prices();
  if (p) memo = { at: Date.now(), p };
  return p;
}
export type Paper = NonNullable<ReturnType<typeof paper>>;
export async function paperFor(list: CStrategy[]) {
  const P = await latestPrices();
  const out: Record<string, Paper | null> = {};
  for (const s of list) out[s.id] = P ? paper(s.rule, s.created, P) : null;
  return out;
}
export const MIN_DAYS = 20;
