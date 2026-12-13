/** Headlines from public RSS feeds, refreshed every 3 hours. We show the headline, source and time, and link to the original. */
export type Headline = { title: string; link: string; source: string; at: string };

const dec = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'").trim();
const tag = (x: string, t: string) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? dec(m[1]) : ""; };

export async function headlines(feeds: { name: string; url: string }[], max = 10): Promise<Headline[]> {
  const all = await Promise.all(feeds.map(async (f) => {
    try {
      const r = await fetch(f.url, { headers: { "User-Agent": "Mozilla/5.0 EdgeCheck news digest" }, next: { revalidate: 10800 }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) return [];
      const xml = await r.text();
      return (xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? []).slice(0, 15).map((it) => {
        const link = tag(it, "link") || (it.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "");
        const d = new Date(tag(it, "pubDate") || tag(it, "dc:date") || Date.now());
        return { title: tag(it, "title"), link, source: f.name, at: isNaN(+d) ? new Date().toISOString() : d.toISOString() };
      }).filter((h) => h.title && /^https:\/\//.test(h.link));
    } catch { return []; }
  }));
  const seen = new Set<string>(); const out: Headline[] = [];
  for (const h of all.flat().sort((a, b) => b.at.localeCompare(a.at))) { const k = h.title.toLowerCase().slice(0, 60); if (!seen.has(k)) { seen.add(k); out.push(h); } }
  return out.slice(0, max);
}
export const ago = (iso: string) => { const m = Math.max(1, Math.round((Date.now() - +new Date(iso)) / 60000)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
