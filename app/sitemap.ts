import type { MetadataRoute } from "next";
import { all, SITE } from "@/lib/data";
import { MARKETS, ASSET_LIST } from "@/lib/markets";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-13");
  return [
    ...["", "strategies/", "backtest/", "trade/", "dropped/", "research/", "method/", "community/", "community/rules/", "markets/", "monthly/", ...MARKETS.map((m) => `markets/${m.key}/`)].map((p) => ({ url: `${SITE}/${p}`, lastModified: now, priority: p === "" ? 1 : 0.8 })),
    ...ASSET_LIST.map((a) => ({ url: `${SITE}/a/${a.slug}/`, lastModified: now, priority: 0.7 })),
    ...all.map((s) => ({ url: `${SITE}/s/${s.id}/`, lastModified: now, priority: 0.7 })),
  ];
}
