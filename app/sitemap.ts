import type { MetadataRoute } from "next";
import { all, SITE } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-13");
  return [
    ...["", "strategies/", "test/", "dropped/", "research/", "method/"].map((p) => ({ url: `${SITE}/${p}`, lastModified: now, priority: p === "" ? 1 : 0.8 })),
    ...all.map((s) => ({ url: `${SITE}/s/${s.id}/`, lastModified: now, priority: 0.7 })),
  ];
}
