"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ASSET_LIST, MARKETS, assetInfo } from "@/lib/markets";

type Q = { sym: string; px: number; prev: number; time: number; ccy: string; state: string; high?: number; low?: number };
type Row = { sym: string; qty: number; entry: number; px: number; pnl: number; pnlPct: number; value: number; opened: string; change: number };
type V = { equity: number; cash: number; upnl: number; notional: number; margin: number; free: number; buyingPower: number; dayPnl: number; total: number; rows: Row[] };
type O = { id: string; sym: string; side: "buy" | "sell"; type: string; qty: number; price?: number; status: string; created: string; filledAt?: string; fillPx?: number; note?: string; realised?: number };
type Acc = { created: string; start: number; resets: number; orders: O[]; equity: [string, number][] };

const SYMS = ASSET_LIST.map((a) => a.sym);
const usd = (v: number, d = 2) => `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const sgn = (v: number, d = 2) => `${v > 0 ? "+" : v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const pc = (v: number, d = 2) => `${v > 0 ? "+" : ""}${(v * 100).toFixed(d)}%`;
const fp = (v: number) => v.toLocaleString("en-GB", { maximumFractionDigits: v < 2 ? 5 : v < 100 ? 3 : 2, minimumFractionDigits: v < 2 ? 4 : 2 });
const short = (s: string) => assetInfo(s)?.short ?? s;
const t = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function LineChart({ pts, prev, range }: { pts: [number, number][]; prev?: number; range: string }) {
  const [hi, setHi] = useState<number | null>(null); const ref = useRef<SVGSVGElement>(null);
  if (pts.length < 2) return <div className="chartempty">No chart data yet.</div>;
  const W = 900, H = 300, L = 8, R = 64, T = 12, B = 24;
  const vals = pts.map((p) => p[1]); const base = range === "1d" && prev ? prev : vals[0];
  let lo = Math.min(...vals, base), hv = Math.max(...vals, base); const pad = (hv - lo) * 0.08 || hv * 0.01; lo -= pad; hv += pad;
  const x = (i: number) => L + (i / (pts.length - 1)) * (W - L - R), y = (v: number) => T + (1 - (v - lo) / (hv - lo)) * (H - T - B);
  const up = vals[vals.length - 1] >= base; const col = up ? "var(--good)" : "var(--bad)";
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join("");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + pad + f * (hv - lo - 2 * pad));
  const lab = (ms: number) => { const dt = new Date(ms); return range === "1d" ? dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : range === "5d" ? dt.toLocaleString("en-GB", { weekday: "short", hour: "2-digit" }) : dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: range === "5y" ? "2-digit" : undefined }); };
  const h = hi != null ? pts[hi] : null;
  return (
    <div className="lc">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" onPointerMove={(e) => { const r = ref.current!.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHi(Math.max(0, Math.min(pts.length - 1, Math.round(((px - L) / (W - L - R)) * (pts.length - 1))))); }} onPointerLeave={() => setHi(null)} style={{ display: "block", touchAction: "pan-y" }}>
        <defs><linearGradient id="lcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={col} stopOpacity=".18" /><stop offset=".5" stopColor={col} stopOpacity=".07" /><stop offset="1" stopColor={col} stopOpacity="0" /></linearGradient></defs>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--grid)" /><text x={W - R + 8} y={y(v) + 4} fontSize={12} fill="var(--ink-2)">{fp(v)}</text></g>)}
        <line x1={L} x2={W - R} y1={y(base)} y2={y(base)} stroke="var(--axis)" strokeDasharray="3 4" />
        <path d={`${d}L${x(pts.length - 1)},${H - B}L${x(0)},${H - B}Z`} fill="url(#lcg)" />
        <path d={d} fill="none" stroke={col} strokeWidth={2} strokeLinejoin="round" />
        {[0, Math.floor(pts.length / 2), pts.length - 1].map((i) => <text key={i} x={x(i)} y={H - 6} fontSize={12} fill="var(--ink-2)" textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}>{lab(pts[i][0])}</text>)}
        {h && hi != null && <g><line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="var(--axis)" /><circle cx={x(hi)} cy={y(h[1])} r={4.5} fill={col} stroke="var(--surface)" strokeWidth={2} /></g>}
      </svg>
      {h && <div className="lctip"><b>{fp(h[1])}</b> <span className="muted">{new Date(h[0]).toLocaleString("en-GB", { day: "numeric", month: "short", year: range === "5y" || range === "1y" ? "numeric" : undefined, hour: range === "1d" || range === "5d" ? "2-digit" : undefined, minute: range === "1d" || range === "5d" ? "2-digit" : undefined })}</span></div>}
    </div>
  );
}

function Equity({ e, start }: { e: [string, number][]; start: number }) {
  if (e.length < 2) return <p className="small muted">Your account value is recorded each day you trade or open this page. The chart appears from the second day.</p>;
  return <LineChart pts={e.map(([d, v]) => [new Date(d).getTime(), v])} prev={start} range="1y" />;
}

export default function Trade() {
  const [me, setMe] = useState<{ handle: string } | null | undefined>();
  const [Qs, setQs] = useState<Record<string, Q>>({});
  const [sel, setSel] = useState("SPY");
  const [range, setRange] = useState("1d");
  const [pts, setPts] = useState<[number, number][]>([]);
  const [prevClose, setPrevClose] = useState<number | undefined>();
  const [acc, setAcc] = useState<Acc | null>(null);
  const [v, setV] = useState<V | null>(null);
  const [tab, setTab] = useState<"pos" | "open" | "hist" | "perf">("pos");
  const [mk, setMk] = useState<string>("all");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"market" | "limit" | "stop">("market");
  const [by, setBy] = useState<"qty" | "amount">("amount");
  const [size, setSize] = useState("1000");
  const [price, setPrice] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/me/").then((r) => r.json()).then((j) => setMe(j.user)).catch(() => setMe(null)); const s = new URLSearchParams(location.search).get("s"); if (s && SYMS.includes(s)) setSel(s); }, []);
  const loadQ = useCallback(() => fetch(`/api/quotes/?s=${encodeURIComponent(SYMS.join(","))}`).then((r) => r.json()).then(setQs).catch(() => {}), []);
  const loadA = useCallback(() => fetch("/api/broker/", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) { setAcc(j.account); setV(j.v); } }).catch(() => {}), []);
  useEffect(() => { loadQ(); const i = setInterval(loadQ, 20000); return () => clearInterval(i); }, [loadQ]);
  useEffect(() => { if (me) { loadA(); const i = setInterval(loadA, 30000); return () => clearInterval(i); } }, [me, loadA]);
  useEffect(() => { setPts([]); fetch(`/api/chart/?s=${encodeURIComponent(sel)}&r=${range}`).then((r) => r.json()).then((j) => { setPts(j.pts ?? []); setPrevClose(j.prev); }).catch(() => {}); }, [sel, range]);

  const q = Qs[sel]; const info = assetInfo(sel)!;
  const pos = v?.rows.find((r) => r.sym === sel);
  const lev = info.market === "forex" ? 30 : info.market === "crypto" ? 2 : 5;
  const k = useMemo(() => { if (sel === "ISF.L") return (Qs["GBPUSD=X"]?.px ?? 1.27) / 100; if (sel === "EURGBP=X") return Qs["GBPUSD=X"]?.px ?? 1.27; if (/^USD...=X$/.test(sel)) return 1 / (q?.px ?? 1); return 1; }, [sel, Qs, q]);
  const px = type === "market" ? q?.px ?? 0 : Number(price) || q?.px || 0;
  const qty = by === "qty" ? Number(size) || 0 : px ? (Number(size) || 0) / (px * k) : 0;
  const notional = qty * px * k;
  const list = ASSET_LIST.filter((a) => mk === "all" || a.market === mk);

  async function place(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/broker/order/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sym: sel, side, type, price: type === "market" ? undefined : Number(price), ...(by === "qty" ? { qty: Number(size) } : { amount: Number(size) }) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { const o: O = j.order; setMsg({ ok: true, text: o.status === "filled" ? `${o.side === "buy" ? "Bought" : "Sold"} ${o.qty} ${short(o.sym)} at ${fp(o.fillPx!)}${o.note ? ` (${o.note.toLowerCase()})` : ""}.` : `${o.type === "limit" ? "Limit" : "Stop"} order placed at ${fp(o.price!)}.` }); loadA(); }
    else setMsg({ ok: false, text: j.error ?? "The order didn't go through." });
    setBusy(false);
  }
  async function closePos(r: Row) {
    if (!confirm(`Close your ${short(r.sym)} position at the market price?`)) return;
    await fetch("/api/broker/order/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sym: r.sym, side: r.qty > 0 ? "sell" : "buy", type: "market", qty: Math.abs(r.qty) }) }); loadA();
  }
  async function cancel(id: string) { await fetch("/api/broker/cancel/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }); loadA(); }
  async function reset() { if (!confirm("Reset your paper account to $100,000? Your positions and history will be cleared.")) return; await fetch("/api/broker/reset/", { method: "POST" }); loadA(); }

  const open = acc?.orders.filter((o) => o.status === "open") ?? [];
  const hist = acc?.orders.filter((o) => o.status !== "open") ?? [];
  const closed = hist.filter((o) => o.status === "filled" && o.realised);
  const wins = closed.filter((o) => (o.realised ?? 0) > 0).length;

  return (
    <div className="broker">
      {/* account strip */}
      <div className="acctbar">
        {me === null ? <div className="small"><b>You&apos;re viewing live prices.</b> <Link href="/join/?next=/trade/">Create a free profile</Link> or <Link href="/login/?next=/trade/">log in</Link> to get a $100,000 paper account.</div> : v ? <>
          <div><div className="k">Account value</div><div className="big">{usd(v.equity)}</div></div>
          <div><div className="k">Today</div><div className={`m ${v.dayPnl >= 0 ? "pos" : "neg"}`}>{sgn(v.dayPnl)}</div></div>
          <div><div className="k">Total P&amp;L</div><div className={`m ${v.total >= 0 ? "pos" : "neg"}`}>{sgn(v.total)} <span className="tiny">({pc(v.total / (acc?.start ?? 1e5))})</span></div></div>
          <div><div className="k">Open P&amp;L</div><div className={`m ${v.upnl >= 0 ? "pos" : "neg"}`}>{sgn(v.upnl)}</div></div>
          <div><div className="k">Buying power</div><div className="m">{usd(v.free, 0)}</div></div>
          <div><div className="k">Exposure</div><div className="m">{usd(v.notional, 0)}</div></div>
        </> : <div className="small muted">Loading your account…</div>}
      </div>

      <div className="bgrid">
        {/* watchlist */}
        <aside className="card wl">
          <select value={mk} onChange={(e) => setMk(e.target.value)} aria-label="Filter markets"><option value="all">All markets</option>{MARKETS.map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}<option value="global">Bonds and world</option></select>
          <ul>{list.map((a) => { const qq = Qs[a.sym]; const ch = qq ? qq.px / qq.prev - 1 : 0; return (
            <li key={a.sym}><button className={a.sym === sel ? "on" : ""} onClick={() => { setSel(a.sym); setMsg(null); }}>
              <span><b>{a.short}</b><span className="tiny muted">{a.sym.replace("=X", "").replace("=F", " fut")}</span></span>
              <span className="r"><span>{qq ? fp(qq.px) : "…"}</span><span className={`tiny ${ch >= 0 ? "pos" : "neg"}`}>{qq ? pc(ch) : ""}</span></span>
            </button></li>); })}</ul>
        </aside>

        {/* chart */}
        <section className="card center">
          <div className="qhead">
            <div><div className="tiny muted">{info.name} · <Link href={`/a/${info.slug}/`}>In depth</Link></div>
              <div className="qpx">{q ? fp(q.px) : "…"} {q && <span className={`qch ${q.px >= q.prev ? "pos" : "neg"}`}>{q.px >= q.prev ? "▲" : "▼"} {fp(Math.abs(q.px - q.prev))} ({pc(q.px / q.prev - 1)}) today</span>}</div>
              {q && <div className="tiny muted">{q.state === "REGULAR" || sel === "BTC-USD" ? "Market open" : sel.endsWith("=X") ? (q.state === "CLOSED" ? "Weekend: forex closed" : "Market open") : "Market closed"} · priced {new Date(q.time).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })} · {q.ccy === "GBp" ? "pence" : q.ccy} · delayed up to 15 min</div>}
            </div>
            <div className="seg">{["1d", "5d", "1mo", "6mo", "1y", "5y"].map((r) => <button key={r} className={range === r ? "on" : ""} onClick={() => setRange(r)}>{r.toUpperCase()}</button>)}</div>
          </div>
          <LineChart pts={pts} prev={prevClose} range={range} />
          {q && <div className="qstats tiny"><span>Prev close <b>{fp(q.prev)}</b></span>{q.low && <span>Day range <b>{fp(q.low)} to {fp(q.high!)}</b></span>}<span>Max leverage <b>{lev}:1</b></span>{pos && <span>Your position <b className={pos.pnl >= 0 ? "pos" : "neg"}>{pos.qty > 0 ? "long" : "short"} {Math.abs(pos.qty)} ({sgn(pos.pnl)})</b></span>}</div>}
        </section>

        {/* ticket */}
        <form className="card ticket" onSubmit={place}>
          <div className="seg full"><button type="button" className={side === "buy" ? "on buy" : ""} onClick={() => setSide("buy")}>Buy</button><button type="button" className={side === "sell" ? "on sell" : ""} onClick={() => setSide("sell")}>Sell</button></div>
          <label>Order type<select value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="market">Market</option><option value="limit">Limit</option><option value="stop">Stop</option></select></label>
          {type !== "market" && <label>{type === "limit" ? "Limit price" : "Stop price"}<input type="number" step="any" required value={price} placeholder={q ? fp(q.px) : ""} onChange={(e) => setPrice(e.target.value)} /></label>}
          <label><span style={{ display: "flex", justifyContent: "space-between" }}>{by === "amount" ? "Amount (USD)" : "Quantity"}<button type="button" className="linkbtn tiny" onClick={() => { setBy(by === "amount" ? "qty" : "amount"); setSize(by === "amount" ? (qty ? String(+qty.toFixed(4)) : "") : String(Math.round(notional))); }}>{by === "amount" ? "Use quantity" : "Use dollars"}</button></span>
            <input type="number" step="any" min="0" required value={size} onChange={(e) => setSize(e.target.value)} /></label>
          <div className="presetrow">{[500, 1000, 5000, 10000].map((n) => <button type="button" key={n} className="chipbtn" onClick={() => { setBy("amount"); setSize(String(n)); }}>${n >= 1000 ? `${n / 1000}k` : n}</button>)}</div>
          <dl className="tsum"><dt>Quantity</dt><dd>{qty ? +qty.toFixed(sel.endsWith("=X") ? 0 : 4) : "–"}</dd><dt>Value</dt><dd>{usd(notional)}</dd><dt>Margin used</dt><dd>{usd(notional / lev)}</dd><dt>Buying power</dt><dd>{v ? usd(v.free, 0) : "–"}</dd></dl>
          <button className={`runbtn ${side}`} disabled={busy || !me || !q}>{!me ? "Log in to trade" : busy ? "Sending…" : `${side === "buy" ? "Buy" : "Sell"} ${short(sel)}`}</button>
          {msg && <p className={`small ${msg.ok ? "pos" : "neg"}`} role="status">{msg.text}</p>}
          <p className="tiny muted">Paper money only. Selling something you don&apos;t own opens a short position. Limit and stop orders fill when the price is reached, checked each time you open this page and after each US close.</p>
        </form>
      </div>

      {me && <section className="card" style={{ marginTop: 18 }}>
        <div className="tabs">{([["pos", `Positions (${v?.rows.length ?? 0})`], ["open", `Open orders (${open.length})`], ["hist", "History"], ["perf", "Performance"]] as const).map(([k2, l]) => <button key={k2} className={tab === k2 ? "on" : ""} onClick={() => setTab(k2)}>{l}</button>)}<span className="spacer" /><button className="linkbtn tiny" onClick={reset}>Reset account</button></div>
        {tab === "pos" && (v && v.rows.length ? <div className="scroll"><table><thead><tr><th>Market</th><th className="n">Quantity</th><th className="n">Avg price</th><th className="n">Last</th><th className="n">Today</th><th className="n">Value</th><th className="n">P&amp;L</th><th></th></tr></thead>
          <tbody>{v.rows.map((r) => <tr key={r.sym}><td><button className="linkbtn" style={{ textDecoration: "none", color: "var(--ink)" }} onClick={() => setSel(r.sym)}><b>{short(r.sym)}</b></button> <span className={`badge ${r.qty > 0 ? "good" : "warn"}`}>{r.qty > 0 ? "Long" : "Short"}</span></td><td className="n">{Math.abs(r.qty)}</td><td className="n">{fp(r.entry)}</td><td className="n">{fp(r.px)}</td><td className={`n ${r.change >= 0 ? "pos" : "neg"}`}>{pc(r.change)}</td><td className="n">{usd(r.value, 0)}</td><td className={`n ${r.pnl >= 0 ? "pos" : "neg"}`}><b>{sgn(r.pnl)}</b> <span className="tiny">{pc(r.pnlPct)}</span></td><td><button className="chipbtn" onClick={() => closePos(r)}>Close</button></td></tr>)}</tbody></table></div>
          : <p className="small muted">No positions yet. Pick a market on the left and place a trade.</p>)}
        {tab === "open" && (open.length ? <div className="scroll"><table><thead><tr><th>Placed</th><th>Market</th><th>Order</th><th className="n">Quantity</th><th className="n">Price</th><th className="n">Last</th><th></th></tr></thead>
          <tbody>{open.map((o) => <tr key={o.id}><td className="small">{t(o.created)}</td><td>{short(o.sym)}</td><td className={o.side === "buy" ? "pos" : "neg"}>{o.side === "buy" ? "Buy" : "Sell"} {o.type}</td><td className="n">{o.qty}</td><td className="n">{fp(o.price!)}</td><td className="n muted">{Qs[o.sym] ? fp(Qs[o.sym].px) : "–"}</td><td><button className="chipbtn" onClick={() => cancel(o.id)}>Cancel</button></td></tr>)}</tbody></table></div>
          : <p className="small muted">No open orders.</p>)}
        {tab === "hist" && (hist.length ? <div className="scroll"><table><thead><tr><th>Time</th><th>Market</th><th>Order</th><th className="n">Quantity</th><th className="n">Fill price</th><th className="n">Realised P&amp;L</th><th>Status</th></tr></thead>
          <tbody>{hist.slice(0, 100).map((o) => <tr key={o.id}><td className="small">{t(o.filledAt ?? o.created)}</td><td>{short(o.sym)}</td><td className={o.side === "buy" ? "pos" : "neg"}>{o.side === "buy" ? "Buy" : "Sell"} {o.type}</td><td className="n">{o.qty}</td><td className="n">{o.fillPx ? fp(o.fillPx) : "–"}</td><td className={`n ${(o.realised ?? 0) >= 0 ? "pos" : "neg"}`}>{o.realised ? sgn(o.realised) : "–"}</td><td className="small">{o.status === "filled" ? "Filled" : o.status === "cancelled" ? "Cancelled" : o.status}{o.note ? <span className="tiny muted"> · {o.note}</span> : null}</td></tr>)}</tbody></table></div>
          : <p className="small muted">Your trades will show here.</p>)}
        {tab === "perf" && acc && v && <div>
          <div className="grid4" style={{ marginBottom: 14 }}>
            <div className="tile"><div className="k">Return since start</div><div className={`v ${v.total >= 0 ? "pos" : "neg"}`}>{pc(v.total / acc.start)}</div><div className="s">Started {acc.created.slice(0, 10)}{acc.resets ? ` · reset ${acc.resets}×` : ""}</div></div>
            <div className="tile"><div className="k">Closed trades</div><div className="v">{closed.length}</div><div className="s">{closed.length ? `${Math.round((wins / closed.length) * 100)}% winners` : "None yet"}</div></div>
            <div className="tile"><div className="k">Realised P&amp;L</div><div className={`v ${v.cash - acc.start >= 0 ? "pos" : "neg"}`}>{sgn(v.cash - acc.start, 0)}</div></div>
            <div className="tile"><div className="k">Leverage in use</div><div className="v">{v.equity > 0 ? (v.notional / v.equity).toFixed(2) : "–"}×</div></div>
          </div>
          <Equity e={acc.equity} start={acc.start} />
        </div>}
      </section>}
    </div>
  );
}
