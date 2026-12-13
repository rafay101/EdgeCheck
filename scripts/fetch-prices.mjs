// Build step: download daily adjusted closes for the "test your own rule" tool into data/private/prices.json.
// The file is not committed; if the download fails the build continues and the tool reports it is unavailable.
import fs from "node:fs";
const A = ["SPY", "QQQ", "IWM", "EFA", "EEM", "TLT", "IEF", "GLD", "VNQ", "SHY", "ISF.L", "BTC-USD", "GC=F", "SLV", "SI=F", "GBPUSD=X", "EURUSD=X", "USDJPY=X", "EURGBP=X", "AUDUSD=X", "USDCAD=X", "USDCHF=X", "NZDUSD=X"];
const p2 = Math.floor(Date.now() / 1000);
async function get(sym) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=1009843200&period2=${p2}&interval=1d&events=div,split`;
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`${sym} ${r.status}`);
  const j = (await r.json()).chart.result[0];
  const adj = j.indicators.adjclose?.[0]?.adjclose ?? j.indicators.quote[0].close;
  const m = new Map();
  j.timestamp.forEach((t, i) => { if (adj[i] != null) m.set(new Date(t * 1000).toISOString().slice(0, 10), +adj[i].toFixed(4)); });
  return m;
}
try {
  const maps = {};
  for (const s of A) { try { maps[s] = await get(s); } catch (e) { console.warn("skip", s, e.message); maps[s] = new Map(); } await new Promise((r) => setTimeout(r, 250)); }
  const dates = [...maps.SPY.keys()].sort();
  const out = { dates };
  for (const s of A) { let last = null; out[s] = dates.map((d) => (maps[s].has(d) ? (last = maps[s].get(d)) : last)); }
  fs.mkdirSync("data/private", { recursive: true });
  fs.writeFileSync("data/private/prices.json", JSON.stringify(out));
  console.log("prices", dates.length, dates[0], dates[dates.length - 1]);
} catch (e) {
  console.warn("price download failed, rule tester will be unavailable:", e.message);
}
